import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Progress,
  SegmentedControl,
  Stack,
  Tabs,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useRef, useState } from "react";

import { errorMessage } from "../api/client";
import {
  getDashboard,
  getDueRecitations,
  getVocabDetail,
  reviewRecitation,
} from "../api/endpoints";
import type {
  RecitationDueItem,
  RecitationDueResponse,
  RecitationVerdict,
  VocabDetailResponse,
} from "../api/types";
import VocabCard from "../components/VocabCard";
import { toISODate } from "../lib/dates";
import {
  directionBack,
  directionFront,
  type RecitationDirection,
} from "../lib/recitationDirections";
import { useSubjects } from "../lib/useSubjects";
import { collectPagePrompts } from "../lib/vocabCard";

const KIND_LABELS: Record<string, string> = {
  word: "单词",
  phrase: "短语",
  passage: "背诵段",
  formula: "公式",
  concept: "概念",
};

// 孩子页只做今日复习自评；条目维护/导入/组卷/回录已整体移至家长区（P8-13）。
// A 形态护栏：到期复习保持卡片流 + 「记得 / 没记住」，不得表格化。
export default function RecitationsPage() {
  const [due, setDue] = useState<RecitationDueResponse | null>(null);
  const subjects = useSubjects();
  // P8-32/D29：到期复习纯筛选（只收窄展示子集；goal/上限仍取全局配置）。
  const [dueSubject, setDueSubject] = useState<string | null>(null);
  // P8-37/Q2：英语复习卡片双向（看英默中 / 看中默英）；中文侧仅屏幕展示，不进打印卷。
  const [direction, setDirection] = useState<RecitationDirection>("en_zh");
  const [progress, setProgress] = useState<{ today: number; limit: number } | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [cardExpanded, setCardExpanded] = useState<Record<number, boolean>>({});
  const [vocabDetails, setVocabDetails] = useState<VocabDetailResponse | null>(null);
  const [vocabLoading, setVocabLoading] = useState(false);
  const [vocabError, setVocabError] = useState<string | null>(null);
  const vocabRequested = useRef(false);

  async function load(showSpinner = true) {
    if (showSpinner) {
      setLoading(true);
    }
    try {
      const today = toISODate(new Date());
      const [dueResponse, dashboard] = await Promise.all([
        getDueRecitations(today, dueSubject ?? undefined),
        getDashboard({ today }),
      ]);
      setDue(dueResponse);
      setProgress({
        today: dashboard.recitations_today,
        limit: dashboard.recitation_limit,
      });
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, [dueSubject]);

  function toggleCard(itemId: number) {
    const shown = cardExpanded[itemId] ?? false;
    if (!shown && !vocabRequested.current) {
      vocabRequested.current = true;
      setVocabLoading(true);
      setVocabError(null);
      void getVocabDetail(collectPagePrompts(due?.items ?? []))
        .then(setVocabDetails)
        .catch((cause: unknown) => setVocabError(errorMessage(cause)))
        .finally(() => setVocabLoading(false));
    }
    setCardExpanded((current) => ({ ...current, [itemId]: !shown }));
  }

  async function mark(itemId: number, verdict: RecitationVerdict) {
    if (busyId !== null) {
      return;
    }
    setBusyId(itemId);
    setActionError(null);
    setLastResult(null);
    try {
      const result = await reviewRecitation(itemId, { verdict });
      setLastResult(
        result.graduated
          ? `「${result.item.prompt}」已背熟并毕业，不用再排期。`
          : `「${result.item.prompt}」下次复习：${result.scheduled_next ?? "—"}（第 ${result.rung + 1} 档）`,
      );
      await load(false);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }

  const goal = progress?.limit ?? 0;
  const todayDone = progress?.today ?? 0;

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>背诵与默写</Title>
        <Text size="sm" c="dimmed">
          孩子按记忆阶梯自评（1/3/7/14/30 天）：“记得”进一档，“没记住”保持当前档；
          背诵不是错题，也不计入掌握度。条目维护、组卷与回录已移至家长区。
        </Text>
      </Stack>

      {actionError && (
        <Alert color="red" variant="light">
          {actionError}
        </Alert>
      )}
      {lastResult && (
        <Alert color="teal" variant="light">
          {lastResult}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light" title="加载失败">
          {error}
        </Alert>
      )}

      {loading ? (
        <Group justify="center" py="xl">
          <Loader />
        </Group>
      ) : (
        <>
          <Card withBorder>
            <Stack gap="sm">
              <Group justify="space-between" align="center" wrap="wrap">
                <Text fw={600}>今日背诵</Text>
                <Text size="sm" c="dimmed">
                  {todayDone}/{goal} 已完成 · 今日到期 {due?.due_total ?? 0} 条
                </Text>
              </Group>
              <Progress
                value={goal > 0 ? Math.min(100, (todayDone / goal) * 100) : 0}
                color={goal > 0 && todayDone >= goal ? "teal" : "blue"}
                radius="xl"
                aria-label={`今日背诵进度 ${todayDone}/${goal}`}
              />
              {due && due.due_total === 0 ? (
                <Text size="sm" c="dimmed">
                  {dueSubject
                    ? "该学科今天没有到期条目。"
                    : "今天没有到期条目。新录入的条目当天就会出现。"}
                </Text>
              ) : (
                <Text size="sub" c="dimmed">
                  先背，再点“记得 / 没记住”；同一天重复点不会重复计数。
                </Text>
              )}
            </Stack>
          </Card>

          <Group justify="space-between" align="center" wrap="wrap">
            <Text size="sm" c="dimmed">
              英语卡片方向（只影响屏幕复习，不影响默写打印卷）
            </Text>
            <SegmentedControl
              size="xs"
              value={direction}
              onChange={(value) =>
                setDirection(value === "zh_en" ? "zh_en" : "en_zh")
              }
              data={[
                { value: "en_zh", label: "看英默中" },
                { value: "zh_en", label: "看中默英" },
              ]}
            />
          </Group>

          {/* P8-36：分科 tab（全部 + 各学科）；纯筛选，goal/上限仍全局。 */}
          <Tabs
            value={dueSubject ?? "all"}
            onChange={(value) => setDueSubject(value === "all" ? null : value)}
          >
            <Tabs.List>
              <Tabs.Tab value="all">全部</Tabs.Tab>
              {subjects.map((name) => (
                <Tabs.Tab key={name} value={name}>
                  {name}
                </Tabs.Tab>
              ))}
            </Tabs.List>
          </Tabs>

          {due?.items.map((entry: RecitationDueItem) => {
            const shown = revealed[entry.item.id] ?? false;
            const cardShown = cardExpanded[entry.item.id] ?? false;
            return (
              <Card key={entry.item.id} withBorder>
                <Stack gap="sm">
                  <Group justify="space-between" align="flex-start" wrap="wrap">
                    <Group gap="xs" wrap="wrap">
                      <Badge variant="light">{entry.item.subject}</Badge>
                      {entry.item.kind && (
                        <Badge color="blue" variant="outline">
                          {KIND_LABELS[entry.item.kind] ?? entry.item.kind}
                        </Badge>
                      )}
                      {entry.item.unit && (
                        <Badge color="gray" variant="light">
                          {entry.item.unit}
                        </Badge>
                      )}
                      <Badge color="grape" variant="light">
                        第 {entry.rung + 1} 档
                      </Badge>
                    </Group>
                    <Text size="sub" c="dimmed">
                      {entry.reviewed_on
                        ? `上次自评 ${entry.reviewed_on}`
                        : "新条目"}
                    </Text>
                  </Group>
                  <Text size="lg" fw={600} style={{ whiteSpace: "pre-wrap" }}>
                    {entry.item.subject === "英语"
                      ? directionFront(
                          entry.item.prompt,
                          entry.item.answer,
                          direction,
                        )
                      : entry.item.prompt}
                  </Text>
                  {entry.item.context && (
                    <Text size="sm" c="dimmed" style={{ whiteSpace: "pre-wrap" }}>
                      例句：{entry.item.context}
                    </Text>
                  )}
                  {entry.item.answer && (
                    <Group gap="xs" align="center" wrap="wrap">
                      <Button
                        size="compact-sm"
                        variant="subtle"
                        onClick={() =>
                          setRevealed((current) => ({
                            ...current,
                            [entry.item.id]: !shown,
                          }))
                        }
                      >
                        {shown
                          ? "收起答案"
                          : entry.item.subject === "英语" &&
                              direction === "zh_en"
                            ? "看英文"
                            : entry.item.kind === "formula"
                              ? "看公式"
                              : entry.item.kind === "concept"
                                ? "看定义"
                                : "看答案"}
                      </Button>
                      {shown && (
                        <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                          {entry.item.subject === "英语"
                            ? directionBack(
                                entry.item.prompt,
                                entry.item.answer,
                                direction,
                              )
                            : entry.item.answer}
                        </Text>
                      )}
                    </Group>
                  )}
                  <Stack gap="xs">
                    <Button
                      size="compact-sm"
                      variant="light"
                      w="fit-content"
                      onClick={() => toggleCard(entry.item.id)}
                    >
                      {cardShown ? "收起词卡" : "看词卡"}
                    </Button>
                    {cardShown && (
                      <VocabCard
                        detail={
                          vocabDetails?.items.find(
                            (item) => item.prompt === entry.item.prompt,
                          ) ?? null
                        }
                        loading={vocabLoading}
                        error={vocabError}
                        unavailable={
                          vocabDetails !== null && !vocabDetails.vocab_available
                        }
                      />
                    )}
                  </Stack>
                  <Group gap="xs">
                    <Button
                      color="teal"
                      onClick={() => void mark(entry.item.id, "remembered")}
                      loading={busyId === entry.item.id}
                      disabled={busyId !== null}
                    >
                      记得
                    </Button>
                    <Button
                      color="orange"
                      variant="light"
                      onClick={() => void mark(entry.item.id, "forgot")}
                      loading={busyId === entry.item.id}
                      disabled={busyId !== null}
                    >
                      没记住
                    </Button>
                  </Group>
                </Stack>
              </Card>
            );
          })}
        </>
      )}
    </Stack>
  );
}