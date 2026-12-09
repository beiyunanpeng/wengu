import {
  Alert,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Loader,
  Progress,
  SimpleGrid,
  Stack,
  Table,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { Fragment, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import { getDashboard, getParentReports } from "../api/endpoints";
import ScheduleBrief from "../components/ScheduleBrief";
import { chartTokens } from "../lib/colorScheme";
import { mistakesSubjectHref, reviewCta } from "../lib/dashboard";
import { useParentSession } from "../parent/ParentSession";
import type {
  DashboardConceptMastery,
  DashboardCurvePoint,
  DashboardErrorCause,
  DashboardResponse,
  DashboardStreak,
  DashboardSubjectInventory,
  ParentReportView,
} from "../api/types";

const percent = (value: number) => `${Math.round(value * 100)}%`;

function MetricCard({
  label,
  value,
  hint,
}: {
  label: string;
  value: string | number;
  hint?: string;
}) {
  return (
    <Card withBorder padding="md">
      <Stack gap={2}>
        <Text size="sub" c="dimmed">
          {label}
        </Text>
        <Text size="xl" fw={700}>
          {value}
        </Text>
        {hint && (
          <Text size="sub" c="dimmed">
            {hint}
          </Text>
        )}
      </Stack>
    </Card>
  );
}

function MasteryCurve({ points }: { points: DashboardCurvePoint[] }) {
  if (points.length === 0) {
    return (
      <Alert color="gray" variant="light" title="暂无掌握度曲线">
        先在核对页确认知识点，复习作答后这里会从 learning_events 重算曲线。
      </Alert>
    );
  }

  const width = 640;
  const height = 180;
  const paddingX = 28;
  const paddingY = 20;
  const plotWidth = width - paddingX * 2;
  const plotHeight = height - paddingY * 2;
  const step = points.length > 1 ? plotWidth / (points.length - 1) : 0;
  const coords = points.map((point, index) => ({
    ...point,
    x: paddingX + step * index,
    y: height - paddingY - point.mastery * plotHeight,
  }));
  const polyline = coords
    .map(({ x, y }) => `${x.toFixed(1)},${y.toFixed(1)}`)
    .join(" ");
  const last = coords[coords.length - 1];

  return (
    <Stack gap={4}>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        width="100%"
        height={180}
        role="img"
        aria-label={`近 ${points.length} 天掌握度曲线`}
      >
        {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
          const y = height - paddingY - ratio * plotHeight;
          return (
            <line
              key={ratio}
              x1={paddingX}
              x2={width - paddingX}
              y1={y}
              y2={y}
              stroke={chartTokens.grid}
              strokeWidth={1}
            />
          );
        })}
        <polyline
          points={polyline}
          fill="none"
          stroke={chartTokens.line}
          strokeWidth={2}
        />
        <circle cx={last.x} cy={last.y} r={3.5} fill={chartTokens.point} />
      </svg>
      <Group justify="space-between">
        <Text size="sub" c="dimmed">
          {points[0].date}
        </Text>
        <Text size="sub" c="dimmed">
          当前 {percent(last.mastery)}
        </Text>
        <Text size="sub" c="dimmed">
          {last.date}
        </Text>
      </Group>
    </Stack>
  );
}

function ConceptTable({
  concepts,
  emptyText = "还没有已确认的知识点，掌握度暂不计算。",
}: {
  concepts: DashboardConceptMastery[];
  emptyText?: string;
}) {
  if (concepts.length === 0) {
    return (
      <Alert color="gray" variant="light">
        {emptyText}
      </Alert>
    );
  }
  return (
    <Table.ScrollContainer minWidth={480}>
      <Table striped highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>知识点</Table.Th>
            <Table.Th>分类</Table.Th>
            <Table.Th w={180}>掌握度</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {concepts.map((item) => (
            <Table.Tr key={item.concept_id}>
              <Table.Td>{item.name}</Table.Td>
              <Table.Td>
                <Text size="sm" c="dimmed">
                  {item.category_name ?? item.category_id}
                </Text>
              </Table.Td>
              <Table.Td>
                <Group gap="xs" wrap="nowrap">
                  <Progress
                    value={item.mastery * 100}
                    size="sm"
                    style={{ flex: 1 }}
                  />
                  <Text size="xs" w={36} ta="right">
                    {percent(item.mastery)}
                  </Text>
                </Group>
              </Table.Td>
            </Table.Tr>
          ))}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function StreakCalendar({ days }: { days: DashboardStreak["recent_days"] }) {
  const doneCount = days.filter((day) => day.done).length;
  return (
    <Stack gap={4}>
      <Group justify="space-between">
        <Text size="sub" c="dimmed">
          近 30 天
        </Text>
        <Text size="sub" c="dimmed">
          点亮 {doneCount} 天
        </Text>
      </Group>
      <Group
        gap={4}
        wrap="wrap"
        role="img"
        aria-label={`近 30 天打卡日历，已点亮 ${doneCount} 天`}
      >
        {days.map((day) => (
          <Box
            key={day.date}
            title={`${day.date}${day.done ? " · 已打卡" : ""}`}
            w={14}
            h={14}
            style={{
              borderRadius: 3,
              backgroundColor: day.done
                ? chartTokens.streakDone
                : chartTokens.streakIdle,
            }}
          />
        ))}
      </Group>
    </Stack>
  );
}

function StreakCard({ streak }: { streak: DashboardStreak }) {
  const status = streak.today_done
    ? "今天已打卡 ✓"
    : streak.current_streak > 0
      ? "今天还没打卡 · 连续纪录还留着"
      : "今天还没打卡 · 随时可以开始";
  return (
    <Card withBorder padding="md">
      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap">
          <Text fw={600}>每日打卡</Text>
          <Text size="sm" fw={600} c={streak.today_done ? "teal" : "dimmed"}>
            {status}
          </Text>
        </Group>
        <Group gap="xl">
          <Stack gap={0}>
            <Text size="sub" c="dimmed">
              连续
            </Text>
            <Text size="lg" fw={700}>
              {streak.current_streak} 天
            </Text>
          </Stack>
          <Stack gap={0}>
            <Text size="sub" c="dimmed">
              最长连续
            </Text>
            <Text size="lg" fw={700}>
              {streak.longest_streak} 天
            </Text>
          </Stack>
          <Stack gap={0}>
            <Text size="sub" c="dimmed">
              累计学习
            </Text>
            <Text size="lg" fw={700}>
              {streak.learning_days_total} 天
            </Text>
          </Stack>
        </Group>
        <StreakCalendar days={streak.recent_days} />
        <Text size="sub" c="dimmed">
          当天做过任意一道题或背诵自评就算打卡（答错也算）；它只记录“来了”，不代表掌握程度。
        </Text>
      </Stack>
    </Card>
  );
}

function SubjectTable({
  subjects,
  concepts,
  expanded,
  onToggle,
  onOpen,
}: {
  subjects: DashboardSubjectInventory[];
  concepts: DashboardConceptMastery[];
  expanded: string | null;
  onToggle: (subject: string) => void;
  onOpen: (subject: string) => void;
}) {
  return (
    <Table.ScrollContainer minWidth={720}>
      <Table withTableBorder striped highlightOnHover>
        <Table.Thead>
          <Table.Tr>
            <Table.Th>学科</Table.Th>
            <Table.Th>收录</Table.Th>
            <Table.Th>已掌握</Table.Th>
            <Table.Th>未掌握</Table.Th>
            <Table.Th w={200}>掌握率</Table.Th>
            <Table.Th ta="right">操作</Table.Th>
          </Table.Tr>
        </Table.Thead>
        <Table.Tbody>
          {subjects.map((item) => {
            const open = expanded === item.subject;
            const ratio = item.graduated / item.total;
            const rows = concepts.filter(
              (concept) => concept.subject === item.subject,
            );
            return (
              <Fragment key={item.subject}>
                <Table.Tr>
                  <Table.Td>
                    <Text fw={600}>{item.subject}</Text>
                  </Table.Td>
                  <Table.Td>{item.total}</Table.Td>
                  <Table.Td>{item.graduated}</Table.Td>
                  <Table.Td>{item.active}</Table.Td>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Progress
                        value={ratio * 100}
                        size="sm"
                        color="teal"
                        style={{ flex: 1 }}
                      />
                      <Text size="xs" w={36} ta="right">
                        {percent(ratio)}
                      </Text>
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Group gap="xs" justify="flex-end" wrap="nowrap">
                      <Button
                        size="compact-sm"
                        variant="light"
                        aria-expanded={open}
                        aria-label={`${open ? "收起" : "展开"}${item.subject}知识点掌握度`}
                        onClick={() => onToggle(item.subject)}
                      >
                        {open ? "收起" : "展开"}
                      </Button>
                      <Button
                        size="compact-sm"
                        variant="subtle"
                        onClick={() => onOpen(item.subject)}
                      >
                        错题本
                      </Button>
                    </Group>
                  </Table.Td>
                </Table.Tr>
                {open && (
                  <Table.Tr>
                    <Table.Td colSpan={6}>
                      <ConceptTable
                        concepts={rows}
                        emptyText={`${item.subject}还没有已确认的知识点，掌握度暂不计算。`}
                      />
                    </Table.Td>
                  </Table.Tr>
                )}
              </Fragment>
            );
          })}
        </Table.Tbody>
      </Table>
    </Table.ScrollContainer>
  );
}

function ErrorCauseCard({
  items,
  onOpen,
}: {
  items: DashboardErrorCause[];
  onOpen: (cause: string) => void;
}) {
  const max = items.reduce((acc, item) => Math.max(acc, item.count), 0);
  return (
    <Card withBorder padding="md">
      <Stack gap="sm">
        <Group justify="space-between" wrap="wrap">
          <Text fw={600}>错因分布</Text>
          <Text size="sm" c="dimmed">
            在册未掌握 · 点错因进错题本筛选
          </Text>
        </Group>
        {items.length === 0 ? (
          <Alert color="gray" variant="light">
            暂无活跃错题。
          </Alert>
        ) : (
          <Stack gap={6}>
            {items.map((item) => {
              const unlabeled = item.cause === "unlabeled";
              const value = max > 0 ? (item.count / max) * 100 : 0;
              const row = (
                <Group gap="xs" wrap="nowrap">
                  <Text size="sm" w={96} c={unlabeled ? "dimmed" : undefined}>
                    {item.label}
                  </Text>
                  <Progress
                    value={value}
                    size="sm"
                    color={unlabeled ? "gray" : "orange"}
                    style={{ flex: 1 }}
                  />
                  <Text size="xs" w={36} ta="right">
                    {item.count}
                  </Text>
                </Group>
              );
              return unlabeled ? (
                <Box
                  key={item.cause}
                  aria-label={`${item.label} ${item.count} 道（未标注错因，不可筛选）`}
                >
                  {row}
                </Box>
              ) : (
                <UnstyledButton
                  key={item.cause}
                  onClick={() => onOpen(item.cause)}
                  aria-label={`${item.label} ${item.count} 道，进入错题本按此错因筛选`}
                  style={{ width: "100%" }}
                >
                  {row}
                </UnstyledButton>
              );
            })}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

function LatestParentReport() {
  const [report, setReport] = useState<ParentReportView | null>(null);

  useEffect(() => {
    let active = true;
    getParentReports()
      .then((response) => {
        if (active) {
          setReport(response.items[0] ?? null);
        }
      })
      .catch(() => {
        // 周报读取失败不影响看板其余只读统计。
        if (active) {
          setReport(null);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (!report) {
    return null;
  }

  return (
    <Card withBorder padding="md">
      <Stack gap="xs">
        <Group justify="space-between" align="center" wrap="wrap">
          <Text fw={600}>最新家长周报（{report.week_start} 起）</Text>
          <Badge color="grape" variant="light">
            来源 {report.source}
          </Badge>
        </Group>
        <Text style={{ whiteSpace: "pre-wrap" }}>{report.narrative}</Text>
        <Text c="dimmed" fz="sm">
          由外部 agent 生成、家长粘贴；只读展示，不参与判分、复习排期或掌握度。
        </Text>
      </Stack>
    </Card>
  );
}

export default function DashboardPage() {
  const navigate = useNavigate();
  // D26=A：中断率只在家长解锁后展示；孩子页不显示中断次数。
  const { unlocked } = useParentSession();
  const [expandedSubject, setExpandedSubject] = useState<string | null>(null);
  const [data, setData] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    getDashboard()
      .then((response) => {
        if (active) {
          setData(response);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  if (error || !data) {
    return (
      <Alert color="red" variant="light" title="看板加载失败">
        {error ?? "未知错误"}
      </Alert>
    );
  }

  const cta = reviewCta(data.due.total);

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>看板</Title>
        <Text size="sm" c="dimmed">
          只读确定性统计：孩子与家长看同一份，全部从事件事实现算，不调模型。
        </Text>
      </Stack>

      <Group justify="space-between" wrap="wrap">
        <Button size="md" onClick={() => navigate(cta.to)}>
          {cta.label}
        </Button>
        <Text size="sm" c="dimmed">
          到期合计 {data.due.total} · 今日 {data.due.today} · 逾期{" "}
          {data.due.overdue}
        </Text>
      </Group>

      {data.subjects.length > 0 && (
        <Stack gap="xs">
          <Group justify="space-between" wrap="wrap">
            <Text fw={600}>各科错题</Text>
            <Text size="sm" c="dimmed">
              展开看该科知识点掌握度；行内按钮进该科错题本
            </Text>
          </Group>
          <SubjectTable
            subjects={data.subjects}
            concepts={data.mastery.concepts}
            expanded={expandedSubject}
            onToggle={(subject) =>
              setExpandedSubject((current) =>
                current === subject ? null : subject,
              )
            }
            onOpen={(subject) => navigate(mistakesSubjectHref(subject))}
          />
        </Stack>
      )}

      <ScheduleBrief />

      <LatestParentReport />

      <StreakCard streak={data.streak} />

      <SimpleGrid cols={{ base: 2, sm: 3, md: 4, lg: 4, xl: 5 }}>
        <MetricCard
          label="活跃错题"
          value={data.inventory.active}
          hint={`已作废 ${data.inventory.voided}`}
        />
        <MetricCard
          label="今日到期"
          value={data.due.today}
          hint={`逾期 ${data.due.overdue} · 合计 ${data.due.total}`}
        />
        <MetricCard label="本周完成复习" value={data.completion.reviews_this_week} />
        <MetricCard
          label="已毕业错题"
          value={data.completion.graduated_total}
          hint={`本周 ${data.completion.graduated_this_week}`}
        />
        <MetricCard
          label="申诉"
          value={data.governance.appeal_count}
          hint={`涉及 ${data.governance.appealed_gradings} 条批改`}
        />
        <MetricCard
          label="作废"
          value={data.governance.void_events}
          hint={`撤销 ${data.governance.reactivate_events} 次`}
        />
        <MetricCard
          label="今日番茄"
          value={data.pomodoros_today}
          hint={`本周专注 ${data.focus_minutes_this_week} 分钟`}
        />
        {unlocked && (
          <MetricCard
            label="专注中断率"
            value={percent(data.pomodoro_interrupt_rate)}
            hint={`今日中断 ${data.pomodoros_abandoned_today} 次 · 仅家长可见`}
          />
        )}
        <MetricCard
          label="今日背诵"
          value={`${data.recitations_today}/${data.recitation_limit}`}
          hint="记忆阶梯自评 · 不计入掌握度"
        />
        <MetricCard
          label="本周专注"
          value={`${data.focus_minutes_this_week} 分钟`}
          hint="只统计番茄完成事实"
        />
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2, lg: 2, xl: 2 }}>
        <Card withBorder padding="md">
          <Stack gap="sm">
            <Group justify="space-between">
              <Text fw={600}>掌握度曲线</Text>
              <Text size="sm" c="dimmed">
                近 {data.mastery.curve_days} 天 · 当前{" "}
                {percent(data.mastery.overall)}
              </Text>
            </Group>
            <MasteryCurve points={data.mastery.curve} />
            <Text size="sub" c="dimmed">
              每个点 = 当日之前所有作答事实重算后，已确认知识点的平均掌握度。
            </Text>
          </Stack>
        </Card>

        <Card withBorder padding="md">
          <Stack gap="sm">
            <Text fw={600}>知识点掌握度（弱项在前）</Text>
            <ConceptTable concepts={data.mastery.concepts} />
          </Stack>
        </Card>
      </SimpleGrid>

      <SimpleGrid cols={{ base: 1, md: 2, lg: 2, xl: 2 }}>
        <Card withBorder padding="md">
          <Stack gap="sm">
            <Group justify="space-between">
              <Text fw={600}>薄弱分布</Text>
              <Text size="sm" c="dimmed">
                未挂考点 {data.inventory.unassigned_active}
              </Text>
            </Group>
            {data.weak_subjects.length > 0 && (
              <Group gap="xs">
                {data.weak_subjects.map((item) => (
                  <Text key={item.subject} size="sm">
                    {item.subject} {item.active_mistakes}
                  </Text>
                ))}
              </Group>
            )}
            {data.weak_topics.length === 0 ? (
              <Alert color="gray" variant="light">
                暂无活跃错题。
              </Alert>
            ) : (
              <Table.ScrollContainer minWidth={420}>
                <Table striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>知识点</Table.Th>
                      <Table.Th>学科</Table.Th>
                      <Table.Th>活跃错题</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {data.weak_topics.map((item) => (
                      <Table.Tr key={item.topic_id}>
                        <Table.Td>{item.name ?? item.topic_id}</Table.Td>
                        <Table.Td>{item.subject ?? "—"}</Table.Td>
                        <Table.Td>{item.active_mistakes}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
            )}
          </Stack>
        </Card>

        <Card withBorder padding="md">
          <Stack gap="sm">
            <Group justify="space-between">
              <Text fw={600}>题库覆盖缺口</Text>
              <Text size="sm" c="dimmed">
                未挂考点排期 {data.bank_gap.unassigned_open}
              </Text>
            </Group>
            {data.bank_gap.topics.length === 0 ? (
              <Alert color="gray" variant="light">
                当前到期主考点都有 seed 题库题目。
              </Alert>
            ) : (
              <>
                <Table.ScrollContainer minWidth={420}>
                  <Table striped highlightOnHover>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>知识点</Table.Th>
                        <Table.Th>活跃错题</Table.Th>
                        <Table.Th>未完成排期</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {data.bank_gap.topics.map((item) => (
                        <Table.Tr key={item.topic_id}>
                          <Table.Td>
                            <Stack gap={0}>
                              <Text size="sm">{item.name ?? item.topic_id}</Text>
                              <Text size="sub" c="dimmed">
                                {item.subject ?? item.topic_id}
                              </Text>
                            </Stack>
                          </Table.Td>
                          <Table.Td>{item.active_mistakes}</Table.Td>
                          <Table.Td>{item.open_schedules}</Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
                <Text size="sub" c="dimmed">
                  这些主考点在 seed 题库里 0 题，到期会退回原题重做；可通过教材包补题。
                </Text>
              </>
            )}
          </Stack>
        </Card>
      </SimpleGrid>

      <ErrorCauseCard
        items={data.error_cause_distribution}
        onOpen={(cause) =>
          navigate(`/mistakes?error_cause=${encodeURIComponent(cause)}`)
        }
      />

      <Card withBorder padding="md">
        <Group justify="space-between" wrap="wrap">
          <Text fw={600}>事件事实</Text>
          <Text size="sm" c="dimmed">
            共 {data.event_stats.total_events} 条 · 作答正确率{" "}
            {data.event_stats.attempt_accuracy === null
              ? "—"
              : percent(data.event_stats.attempt_accuracy)}{" "}
            · 对 {data.event_stats.attempts_correct} / 错{" "}
            {data.event_stats.attempts_wrong}
          </Text>
        </Group>
      </Card>
    </Stack>
  );
}
