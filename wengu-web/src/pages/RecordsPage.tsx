import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Loader,
  Pagination,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Tabs,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useEffect, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import {
  getPracticeStats,
  listAttempts,
  listPractice,
} from "../api/endpoints";
import type {
  AttemptInfo,
  PracticeRecordInfo,
  PracticeStatsResponse,
} from "../api/types";
import MathText from "../components/MathText";
import { useSubjects } from "../lib/useSubjects";

const PAGE_SIZE = 20;
const PRACTICE_KIND_LABELS: Record<string, string> = {
  variant: "变式",
  extra: "加练",
};
const UNGROUPED = "__ungrouped__";
// 双列表列头唯一真源（recordsPage.test 静态断言与渲染一致）。排序键：记录 id 倒序。
// 考核行 answer_text 恒 NULL（作答不入库）——不摆「作答」空列，改为表下说明。
const ATTEMPT_COLUMNS = ["时间", "结果", "来源", "学科", "题目", "操作"] as const;
const PRACTICE_COLUMNS = ["时间", "类型", "结果", "学科", "题目", "作答", "操作"] as const;
// D10=A：只对操作列 sticky（行尾固定），标题与其余列随滚动走。
const STICKY_OPERATION: CSSProperties = {
  position: "sticky",
  right: 0,
  backgroundColor: "var(--mantine-color-body)",
};

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function correctnessLabel(correct: boolean | null): string {
  return correct === null ? "未判" : correct ? "答对" : "答错";
}

function attemptCsv(items: AttemptInfo[]): string {
  const header = ["ID", "时间", "结果", "来源", "学科", "错题ID", "考点", "题目"];
  const lines = [header.map(csvCell).join(",")];
  for (const item of items) {
    lines.push(
      [
        String(item.id),
        item.created_at,
        correctnessLabel(item.is_correct),
        item.mistake_id !== null ? `错题 #${item.mistake_id}` : "手动组卷",
        item.subject ?? "未分科",
        item.mistake_id !== null ? String(item.mistake_id) : "",
        item.topic_id ?? "",
        item.problem_text ?? "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

function practiceCsv(items: PracticeRecordInfo[]): string {
  const header = [
    "ID",
    "时间",
    "类型",
    "结果",
    "学科",
    "题目",
    "作答",
    "考点",
    "seed",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const item of items) {
    lines.push(
      [
        String(item.id),
        item.created_at,
        PRACTICE_KIND_LABELS[item.kind] ?? item.kind,
        correctnessLabel(item.is_correct),
        item.subject ?? "未分科",
        item.problem_text,
        item.student_answer ?? "",
        item.topic_id ?? "",
        item.seed !== null ? String(item.seed) : "",
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

interface PracticeGroup {
  key: string;
  topicId: string | null;
  seed: number | null;
  items: PracticeRecordInfo[];
}

function groupPractice(records: PracticeRecordInfo[]): PracticeGroup[] {
  const groups = new Map<string, PracticeGroup>();
  for (const item of records) {
    const key =
      item.topic_id !== null && item.seed !== null
        ? `${item.topic_id}:${item.seed}`
        : UNGROUPED;
    const existing = groups.get(key);
    if (existing) {
      existing.items.push(item);
      continue;
    }
    groups.set(key, {
      key,
      topicId: item.topic_id,
      seed: item.seed,
      items: [item],
    });
  }
  return [...groups.values()];
}

function SubjectBadge({ subject }: { subject: string | null }) {
  if (subject === null) {
    return (
      <Badge color="gray" variant="light">
        未分科
      </Badge>
    );
  }
  return <Badge variant="outline">{subject}</Badge>;
}

function CorrectnessBadge({ correct }: { correct: boolean | null }) {
  if (correct === null) {
    return (
      <Badge color="gray" variant="light">
        未判
      </Badge>
    );
  }
  return (
    <Badge color={correct ? "green" : "red"} variant="light">
      {correct ? "答对" : "答错"}
    </Badge>
  );
}

function rateText(stat: { answered: number; correct: number }): string {
  if (stat.answered === 0) {
    return "—";
  }
  return `${stat.correct}/${stat.answered}（${Math.round((stat.correct / stat.answered) * 100)}%）`;
}

function coverageText(stat: {
  visible_topics: number;
  covered_topics: number;
}): string {
  if (stat.visible_topics === 0) {
    return "—";
  }
  return `${stat.covered_topics}/${stat.visible_topics}（${Math.round(
    (stat.covered_topics / stat.visible_topics) * 100,
  )}%）`;
}

function PracticeStatsCard() {
  const subjects = useSubjects();
  const [statsSubject, setStatsSubject] = useState<string | null>(null);
  const [stats, setStats] = useState<PracticeStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setStatsLoading(true);
    getPracticeStats({ subject: statsSubject ?? undefined })
      .then((response) => {
        if (active) {
          setStats(response);
          setStatsError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setStatsError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (active) {
          setStatsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [statsSubject]);

  return (
    <Card withBorder>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-end" wrap="wrap">
          <Text fw={600}>练习效果聚合</Text>
          <Select
            label="按学科筛选"
            data={subjects.map((name) => ({ value: name, label: name }))}
            value={statsSubject}
            onChange={setStatsSubject}
            clearable
            placeholder="全部学科"
            w={160}
          />
        </Group>
        <Text size="sub" c="dimmed">
          正确率只反映已作答部分（空白未答不建作答记录）；客观判分（考核/手填）与自评（含公式题降级自评）
          正确率分列显示、不混算；样本不足 3 条时结论仅供参考（反虚假精确）。覆盖率分母 = 当前学段作用域内
          可见知识点。
        </Text>
        {statsLoading && (
          <Group justify="center" py="md">
            <Loader size="sm" />
          </Group>
        )}
        {statsError && (
          <Alert color="red" variant="light" title="加载失败">
            {statsError}
          </Alert>
        )}
        {stats && !statsLoading && (
          <>
            <Table withTableBorder striped>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>学科</Table.Th>
                  <Table.Th>已答</Table.Th>
                  <Table.Th>客观正确率</Table.Th>
                  <Table.Th>自评正确率</Table.Th>
                  <Table.Th>练习（加练）</Table.Th>
                  <Table.Th>覆盖率</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {stats.subjects.map((row) => (
                  <Table.Tr key={row.subject ?? "__unassigned__"}>
                    <Table.Td>
                      <SubjectBadge subject={row.subject} />
                    </Table.Td>
                    <Table.Td>{row.answered}</Table.Td>
                    <Table.Td>{rateText(row.objective)}</Table.Td>
                    <Table.Td>{rateText(row.self_eval)}</Table.Td>
                    <Table.Td>{rateText(row.practice)}</Table.Td>
                    <Table.Td>{coverageText(row)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
            <Divider label="按知识点" labelPosition="left" />
            <Table withTableBorder striped>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>学科</Table.Th>
                  <Table.Th>知识点</Table.Th>
                  <Table.Th>已答</Table.Th>
                  <Table.Th>客观正确率</Table.Th>
                  <Table.Th>自评正确率</Table.Th>
                  <Table.Th>练习（加练）</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {stats.topics.map((row) => (
                  <Table.Tr key={`${row.subject ?? ""}:${row.topic_id ?? ""}`}>
                    <Table.Td>
                      <SubjectBadge subject={row.subject} />
                    </Table.Td>
                    <Table.Td>{row.topic_id ?? "未挂考点"}</Table.Td>
                    <Table.Td>{row.answered}</Table.Td>
                    <Table.Td>{rateText(row.objective)}</Table.Td>
                    <Table.Td>{rateText(row.self_eval)}</Table.Td>
                    <Table.Td>{rateText(row.practice)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </>
        )}
      </Stack>
    </Card>
  );
}

export default function RecordsPage() {
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [tab, setTab] = useState<string | null>("quiz");

  const [attempts, setAttempts] = useState<AttemptInfo[]>([]);
  const [attemptTotal, setAttemptTotal] = useState(0);
  const [attemptOffset, setAttemptOffset] = useState(0);
  const [attemptLoading, setAttemptLoading] = useState(false);
  const [attemptError, setAttemptError] = useState<string | null>(null);

  const [practiceKind, setPracticeKind] = useState<"all" | "variant" | "extra">(
    "all",
  );
  const [practice, setPractice] = useState<PracticeRecordInfo[]>([]);
  const [practiceTotal, setPracticeTotal] = useState(0);
  const [practiceOffset, setPracticeOffset] = useState(0);
  const [practiceLoading, setPracticeLoading] = useState(false);
  const [practiceError, setPracticeError] = useState<string | null>(null);
  const [attemptExporting, setAttemptExporting] = useState(false);
  const [practiceExporting, setPracticeExporting] = useState(false);
  // P8-20：纯筛选/搜索（学科三路派生由后端；未分科行照常展示不丢弃）。
  const [attemptSubject, setAttemptSubject] = useState<string | null>(null);
  const [attemptQInput, setAttemptQInput] = useState("");
  const [attemptQ, setAttemptQ] = useState("");
  const [practiceSubject, setPracticeSubject] = useState<string | null>(null);
  const [practiceQInput, setPracticeQInput] = useState("");
  const [practiceQ, setPracticeQ] = useState("");

  useEffect(() => {
    if (tab !== "quiz") {
      return;
    }
    let active = true;
    setAttemptLoading(true);
    listAttempts({
      source: "system_quiz",
      subject: attemptSubject ?? undefined,
      q: attemptQ || undefined,
      limit: PAGE_SIZE,
      offset: attemptOffset,
    })
      .then((response) => {
        if (!active) {
          return;
        }
        setAttempts(response.items);
        setAttemptTotal(response.total);
        setAttemptError(null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setAttemptError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (active) {
          setAttemptLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [tab, attemptOffset, attemptSubject, attemptQ]);

  useEffect(() => {
    if (tab !== "practice") {
      return;
    }
    let active = true;
    setPracticeLoading(true);
    listPractice({
      kind: practiceKind === "all" ? undefined : practiceKind,
      subject: practiceSubject ?? undefined,
      q: practiceQ || undefined,
      limit: PAGE_SIZE,
      offset: practiceOffset,
    })
      .then((response) => {
        if (!active) {
          return;
        }
        setPractice(response.items);
        setPracticeTotal(response.total);
        setPracticeError(null);
      })
      .catch((cause: unknown) => {
        if (active) {
          setPracticeError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (active) {
          setPracticeLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [tab, practiceKind, practiceOffset, practiceSubject, practiceQ]);

  async function handleExportAttempts() {
    if (attemptExporting) {
      return;
    }
    setAttemptExporting(true);
    try {
      const all: AttemptInfo[] = [];
      let fetched = 0;
      while (true) {
        const page = await listAttempts({
          source: "system_quiz",
          subject: attemptSubject ?? undefined,
          q: attemptQ || undefined,
          limit: 200,
          offset: fetched,
        });
        all.push(...page.items);
        fetched += page.items.length;
        if (page.items.length === 0 || fetched >= page.total) {
          break;
        }
      }
      const blob = new Blob([`\uFEFF${attemptCsv(all)}`], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `attempts-${all.length}-${Date.now()}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setAttemptError(errorMessage(cause));
    } finally {
      setAttemptExporting(false);
    }
  }

  async function handleExportPractice() {
    if (practiceExporting) {
      return;
    }
    setPracticeExporting(true);
    try {
      const all: PracticeRecordInfo[] = [];
      let fetched = 0;
      while (true) {
        const page = await listPractice({
          kind: practiceKind === "all" ? undefined : practiceKind,
          subject: practiceSubject ?? undefined,
          q: practiceQ || undefined,
          limit: 200,
          offset: fetched,
        });
        all.push(...page.items);
        fetched += page.items.length;
        if (page.items.length === 0 || fetched >= page.total) {
          break;
        }
      }
      const blob = new Blob([`\uFEFF${practiceCsv(all)}`], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `practice-${all.length}-${Date.now()}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (cause) {
      setPracticeError(errorMessage(cause));
    } finally {
      setPracticeExporting(false);
    }
  }

  return (
    <Stack gap="md">
      <Title order={2}>练习记录</Title>
      <Text size="sm" c="dimmed">
        只读回看：同类题考核结果与变式/加练作答都不进错题本、不排复习。
      </Text>

      <PracticeStatsCard />

      <Tabs value={tab} onChange={setTab}>
        <Tabs.List>
          <Tabs.Tab value="quiz">同类题考核</Tabs.Tab>
          <Tabs.Tab value="practice">变式 / 加练</Tabs.Tab>
        </Tabs.List>

        <Tabs.Panel value="quiz" pt="md">
          <Stack gap="sm">
            <Group justify="space-between" align="flex-end" wrap="wrap">
              <Group gap="xs" wrap="wrap">
                <Text size="sm" c="dimmed">
                  共 {attemptTotal} 条（source=system_quiz）
                </Text>
                <Text size="sm" c="dimmed">
                  作答不入库（考核只记对错）
                </Text>
              </Group>
              <Group gap="xs" wrap="wrap">
                <Badge color="blue" variant="light">
                  考核结果计入掌握度，不新建错题
                </Badge>
                <Button
                  size="compact-sm"
                  variant="light"
                  onClick={() => void handleExportAttempts()}
                  loading={attemptExporting}
                  disabled={attemptTotal === 0}
                >
                  导出当前筛选全部
                </Button>
              </Group>
            </Group>
            <Alert color="orange" variant="light" title="导出含题目全文">
              导出含全部题目与作答全文，请勿上传到任何外部服务。
            </Alert>
            <Group align="flex-end" gap="sm" wrap="wrap">
              <Select
                label="按学科筛选"
                data={subjects.map((name) => ({ value: name, label: name }))}
                value={attemptSubject}
                onChange={(value) => {
                  setAttemptSubject(value);
                  setAttemptOffset(0);
                }}
                clearable
                placeholder="全部学科"
                w={160}
              />
              <TextInput
                label="题目关键词"
                placeholder="按题干搜索"
                value={attemptQInput}
                onChange={(event) => setAttemptQInput(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setAttemptQ(attemptQInput.trim());
                    setAttemptOffset(0);
                  }
                }}
                w={240}
              />
              <Button
                size="compact-sm"
                variant="light"
                onClick={() => {
                  setAttemptQ(attemptQInput.trim());
                  setAttemptOffset(0);
                }}
              >
                搜索
              </Button>
            </Group>
            {attemptLoading && (
              <Group justify="center" py="xl">
                <Loader />
              </Group>
            )}
            {attemptError && (
              <Alert color="red" variant="light" title="加载失败">
                {attemptError}
              </Alert>
            )}
            {!attemptLoading && !attemptError && attempts.length === 0 && (
              <Alert color="gray" variant="light" title="还没有考核记录">
                到期考核或手动组卷提交后，服务端判分结果会出现在这里。
              </Alert>
            )}
            {attempts.length > 0 && (
              <Table striped highlightOnHover verticalSpacing="sm">
                <Table.Thead>
                  <Table.Tr>
                    {ATTEMPT_COLUMNS.map((column) => (
                      <Table.Th
                        key={column}
                        style={column === "操作" ? STICKY_OPERATION : undefined}
                      >
                        {column}
                      </Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {attempts.map((item) => (
                    <Table.Tr key={item.id}>
                      <Table.Td>
                        <Text size="sm">
                          {new Date(item.created_at).toLocaleString()}
                        </Text>
                      </Table.Td>
                      <Table.Td>
                        <CorrectnessBadge correct={item.is_correct} />
                      </Table.Td>
                      <Table.Td>
                        <Stack gap={2} align="flex-start">
                          {item.mistake_id !== null ? (
                            <Badge variant="outline">
                              错题 #{item.mistake_id}
                            </Badge>
                          ) : (
                            <Badge color="blue" variant="outline">
                              手动组卷
                            </Badge>
                          )}
                          {item.topic_id && (
                            <Badge color="gray" variant="light">
                              {item.topic_id}
                            </Badge>
                          )}
                        </Stack>
                      </Table.Td>
                      <Table.Td>
                        <SubjectBadge subject={item.subject} />
                      </Table.Td>
                      <Table.Td>
                        <Text size="md" component="div">
                          <MathText
                            text={item.problem_text || "（题目文本缺失）"}
                          />
                        </Text>
                      </Table.Td>
                      <Table.Td style={STICKY_OPERATION}>
                        {item.mistake_id !== null ? (
                          <Button
                            size="compact-sm"
                            variant="subtle"
                            onClick={() =>
                              navigate(`/mistakes/${item.mistake_id}`)
                            }
                          >
                            查看来源错题
                          </Button>
                        ) : (
                          <Text size="sm" c="dimmed">
                            —
                          </Text>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            )}
            {attemptTotal > PAGE_SIZE && (
              <Group justify="center">
                <Pagination
                  total={Math.ceil(attemptTotal / PAGE_SIZE)}
                  value={Math.floor(attemptOffset / PAGE_SIZE) + 1}
                  onChange={(page) => setAttemptOffset((page - 1) * PAGE_SIZE)}
                />
              </Group>
            )}
          </Stack>
        </Tabs.Panel>

        <Tabs.Panel value="practice" pt="md">
          <Stack gap="sm">
            <Group justify="space-between" wrap="wrap">
              <Text size="sm" c="dimmed">
                共 {practiceTotal} 条
              </Text>
              <Group gap="xs">
                <SegmentedControl
                  size="xs"
                  value={practiceKind}
                  onChange={(value) => {
                    setPracticeKind(value as "all" | "variant" | "extra");
                    setPracticeOffset(0);
                  }}
                  data={[
                    { value: "all", label: "全部" },
                    { value: "variant", label: "变式" },
                    { value: "extra", label: "加练" },
                  ]}
                />
                <Button
                  size="compact-sm"
                  variant="light"
                  onClick={() => void handleExportPractice()}
                  loading={practiceExporting}
                  disabled={practiceTotal === 0}
                >
                  导出当前筛选全部
                </Button>
              </Group>
            </Group>
            <Alert color="orange" variant="light" title="导出含题目全文">
              导出含全部题目与作答全文，请勿上传到任何外部服务。
            </Alert>
            <Group align="flex-end" gap="sm" wrap="wrap">
              <Select
                label="按学科筛选"
                data={subjects.map((name) => ({ value: name, label: name }))}
                value={practiceSubject}
                onChange={(value) => {
                  setPracticeSubject(value);
                  setPracticeOffset(0);
                }}
                clearable
                placeholder="全部学科"
                w={160}
              />
              <TextInput
                label="题目关键词"
                placeholder="按题干搜索"
                value={practiceQInput}
                onChange={(event) => setPracticeQInput(event.currentTarget.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    setPracticeQ(practiceQInput.trim());
                    setPracticeOffset(0);
                  }
                }}
                w={240}
              />
              <Button
                size="compact-sm"
                variant="light"
                onClick={() => {
                  setPracticeQ(practiceQInput.trim());
                  setPracticeOffset(0);
                }}
              >
                搜索
              </Button>
            </Group>
            {practiceLoading && (
              <Group justify="center" py="xl">
                <Loader />
              </Group>
            )}
            {practiceError && (
              <Alert color="red" variant="light" title="加载失败">
                {practiceError}
              </Alert>
            )}
            {!practiceLoading && !practiceError && practice.length === 0 && (
              practiceKind !== "all" ? (
                <Alert color="gray" variant="light" title="没有匹配的变式/加练记录">
                  换个类型筛选（或切回「全部」）再看。
                </Alert>
              ) : (
                <Alert color="gray" variant="light" title="还没有变式/加练记录">
                  这些记录只作回看，不影响错题本与复习排期。
                </Alert>
              )
            )}
            {groupPractice(practice).map((group) => (
              <Stack key={group.key} gap="xs">
                <Group gap="xs" wrap="wrap">
                  {group.topicId !== null && group.seed !== null ? (
                    <>
                      <Badge color="blue" variant="light">
                        知识点 {group.topicId}
                      </Badge>
                      <Badge color="gray" variant="light">
                        seed {group.seed}
                      </Badge>
                      <Text size="sub" c="dimmed">
                        这一组 {group.items.length} 条
                      </Text>
                    </>
                  ) : (
                    <Badge color="gray" variant="light">
                      历史记录（无分组）
                    </Badge>
                  )}
                </Group>
                <Table striped highlightOnHover verticalSpacing="sm">
                  <Table.Thead>
                    <Table.Tr>
                      {PRACTICE_COLUMNS.map((column) => (
                        <Table.Th
                          key={column}
                          style={
                            column === "操作" ? STICKY_OPERATION : undefined
                          }
                        >
                          {column}
                        </Table.Th>
                      ))}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {group.items.map((item) => (
                      <Table.Tr key={item.id}>
                        <Table.Td>
                          <Text size="sm">
                            {new Date(item.created_at).toLocaleString()}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge variant="light">
                            {PRACTICE_KIND_LABELS[item.kind] ?? item.kind}
                          </Badge>
                        </Table.Td>
                        <Table.Td>
                          <CorrectnessBadge correct={item.is_correct} />
                        </Table.Td>
                        <Table.Td>
                          <SubjectBadge subject={item.subject} />
                        </Table.Td>
                        <Table.Td>
                          <Text size="md" component="div">
                            <MathText text={item.problem_text} />
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" c="dimmed">
                            {item.student_answer || "（未记录）"}
                          </Text>
                        </Table.Td>
                        <Table.Td style={STICKY_OPERATION}>
                          {item.source_mistake_id ? (
                            <Button
                              size="compact-sm"
                              variant="subtle"
                              onClick={() =>
                                navigate(`/mistakes/${item.source_mistake_id}`)
                              }
                            >
                              查看来源错题 #{item.source_mistake_id}
                            </Button>
                          ) : (
                            <Text size="sm" c="dimmed">
                              —
                            </Text>
                          )}
                        </Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Stack>
            ))}
            {practiceTotal > PAGE_SIZE && (
              <Group justify="center">
                <Pagination
                  total={Math.ceil(practiceTotal / PAGE_SIZE)}
                  value={Math.floor(practiceOffset / PAGE_SIZE) + 1}
                  onChange={(page) =>
                    setPracticeOffset((page - 1) * PAGE_SIZE)
                  }
                />
              </Group>
            )}
          </Stack>
        </Tabs.Panel>
      </Tabs>
    </Stack>
  );
}
