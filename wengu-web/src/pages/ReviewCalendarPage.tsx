import {
  Alert,
  Anchor,
  Badge,
  Box,
  Button,
  Card,
  Divider,
  Group,
  Loader,
  Modal,
  Select,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from "@mantine/core";
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import { deferReviewDay, getReviewCalendar } from "../api/endpoints";
import type { ReviewCalendarResponse, ReviewTask } from "../api/types";
import { shiftDays, toISODate, weekdayNumber } from "../lib/dates";
import { useSubjects } from "../lib/useSubjects";

const WEEKDAY_LABELS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const KIND_LABELS: Record<ReviewTask, string> = {
  quiz: "同类题考核",
  self_eval: "纸上自评",
  redo: "原题重做",
};

const KIND_COLORS: Record<ReviewTask, string> = {
  quiz: "blue",
  self_eval: "grape",
  redo: "gray",
};

const DONE_LABELS: Record<string, string> = {
  attempt_correct: "答对",
  attempt_wrong: "答错",
  recitation_reviewed: "背诵自评",
  pomodoro_completed: "番茄钟完成",
  review_scheduled: "排复习",
  mistake_labeled: "标注错因",
  mistake_voided: "作废错题",
  mistake_reactivated: "恢复错题",
  mistake_primary_topic_set: "设主考点",
};

const EVENT_KIND_COLORS: Record<string, string> = {
  exam: "red",
  competition: "yellow",
  leave: "gray",
  other: "blue",
};

const EVENT_KIND_LABELS: Record<string, string> = {
  exam: "考试",
  competition: "竞赛",
  leave: "请假",
  other: "事件",
};

function firstOfMonth(value: Date): Date {
  return new Date(value.getFullYear(), value.getMonth(), 1);
}

function dayLabel(iso: string): string {
  const date = new Date(`${iso}T00:00:00`);
  const weekday = WEEKDAY_LABELS[weekdayNumber(date) - 1];
  return `${Number(iso.slice(5, 7))}月${Number(iso.slice(8, 10))}日 · ${weekday}`;
}

export default function ReviewCalendarPage() {
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [anchor, setAnchor] = useState<Date>(() => firstOfMonth(new Date()));
  const [data, setData] = useState<ReviewCalendarResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  // P8-23/D22=C：整天顺延是唯一写动作；确认后刷新只读投影。
  const [deferOpen, setDeferOpen] = useState(false);
  const [deferring, setDeferring] = useState(false);
  const [deferError, setDeferError] = useState<string | null>(null);
  const [deferNotice, setDeferNotice] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);
  // P8-17/D29：纯筛选（只收窄展示与格内计数；done 无 subject 字段，照实不筛）。
  const [calendarSubject, setCalendarSubject] = useState<string | null>(null);

  const { cells, gridStartISO, gridEndISO, monthLabel } = useMemo(() => {
    const year = anchor.getFullYear();
    const month = anchor.getMonth();
    const first = new Date(year, month, 1);
    const last = new Date(year, month + 1, 0);
    const start = shiftDays(first, -(weekdayNumber(first) - 1));
    const end = shiftDays(last, 7 - weekdayNumber(last));
    const count =
      Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1;
    return {
      cells: Array.from({ length: count }, (_, index) => shiftDays(start, index)),
      gridStartISO: toISODate(start),
      gridEndISO: toISODate(end),
      monthLabel: `${year}年${month + 1}月`,
    };
  }, [anchor]);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const response = await getReviewCalendar({
          from: gridStartISO,
          to: gridEndISO,
        });
        if (cancelled) {
          return;
        }
        const map = new Map(response.days.map((day) => [day.date, day]));
        setData(response);
        setError(null);
        setSelected((prev) =>
          prev && map.has(prev)
            ? prev
            : map.has(response.today)
              ? response.today
              : null,
        );
      } catch (cause) {
        if (!cancelled) {
          setError(errorMessage(cause));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, [gridStartISO, gridEndISO, refreshKey]);

  const dayMap = useMemo(
    () => new Map((data?.days ?? []).map((day) => [day.date, day])),
    [data],
  );
  const selectedDay = selected ? dayMap.get(selected) : undefined;
  const todayISO = toISODate(new Date());

  const bySubject = <T extends { subject: string | null }>(items: T[]) =>
    calendarSubject ? items.filter((item) => item.subject === calendarSubject) : items;
  // 格子与选中日面板共用同一筛选；done 条目无 subject 字段，不能按学科筛。
  const selectedPlanned = selectedDay ? bySubject(selectedDay.planned) : [];
  const selectedEvents = selectedDay ? bySubject(selectedDay.events) : [];
  // 顺延是整天动作：计数取未筛全量，不因学科筛选少顺延。
  const openPlannedCount = selectedDay
    ? selectedDay.planned.filter((item) => !item.completed).length
    : 0;
  const nextDayISO = selectedDay
    ? toISODate(shiftDays(new Date(`${selectedDay.date}T00:00:00`), 1))
    : null;

  async function handleDeferDay() {
    if (!selectedDay) {
      return;
    }
    setDeferring(true);
    setDeferError(null);
    try {
      const result = await deferReviewDay({ date: selectedDay.date });
      setDeferOpen(false);
      setDeferNotice(
        result.deferred > 0
          ? `已把 ${result.deferred} 道未完成计划顺延到 ${result.next_date}。`
          : "当天没有可顺延的未完成计划。",
      );
      setRefreshKey((value) => value + 1);
    } catch (cause) {
      setDeferError(errorMessage(cause));
    } finally {
      setDeferring(false);
    }
  }

  function goToday() {
    setAnchor(firstOfMonth(new Date()));
    setSelected(todayISO);
  }

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>复习日历</Title>
        <Text size="sm" c="dimmed">
          只读投影：计划来自复习排期、完成来自学习事实，按日归属。唯一写动作是
          「整天顺延」（写事件、可重算），不是自动排课，也不生成任务；点任意一天查看
          当日清单，再去「复习考核」做题。
        </Text>
      </Stack>

      {error && (
        <Alert color="red" variant="light" title="加载失败">
          {error}
        </Alert>
      )}

      <Group align="flex-end" gap="sm" wrap="wrap">
        <Select
          label="按学科筛选"
          data={subjects.map((name) => ({ value: name, label: name }))}
          value={calendarSubject}
          onChange={setCalendarSubject}
          clearable
          placeholder="全部学科"
          w={160}
        />
      </Group>

      <Group justify="space-between" align="center" wrap="nowrap">
        <Button
          variant="default"
          size="compact-sm"
          onClick={() =>
            setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() - 1, 1))
          }
        >
          ‹ 上月
        </Button>
        <Title order={4}>{monthLabel}</Title>
        <Group gap="xs" wrap="nowrap">
          <Button variant="subtle" size="compact-sm" onClick={goToday}>
            回到今天
          </Button>
          <Button
            variant="default"
            size="compact-sm"
            onClick={() =>
              setAnchor(new Date(anchor.getFullYear(), anchor.getMonth() + 1, 1))
            }
          >
            下月 ›
          </Button>
        </Group>
      </Group>

      {loading ? (
        <Group justify="center" py="xl">
          <Loader />
        </Group>
      ) : (
        <>
          <SimpleGrid cols={7} spacing={4}>
            {WEEKDAY_LABELS.map((label) => (
              <Text key={label} size="sub" c="dimmed" ta="center">
                {label}
              </Text>
            ))}
          </SimpleGrid>

          <SimpleGrid cols={7} spacing={4}>
            {cells.map((date) => {
              const iso = toISODate(date);
              const day = dayMap.get(iso);
              const planned = bySubject(day?.planned ?? []);
              const plannedCount = planned.length;
              const overdueCount = planned.filter((p) => p.overdue).length;
              // done 条目无 subject 字段：完成计数保持全量（卡面与盘上不符，已上报）。
              const doneCount = day?.done.length ?? 0;
              const events = bySubject(day?.events ?? []);
              const hasLeave = events.some((event) => event.kind === "leave");
              const inMonth = date.getMonth() === anchor.getMonth();
              const isToday = iso === (data?.today ?? todayISO);
              const isSelected = iso === selected;
              return (
                <UnstyledButton
                  key={iso}
                  onClick={() => setSelected(iso)}
                  aria-label={`${iso}，${plannedCount} 道计划`}
                  aria-pressed={isSelected}
                  style={{ width: "100%", minWidth: 0 }}
                >
                  <Box
                    p={4}
                    style={{
                      minWidth: 0,
                      overflow: "hidden",
                      minHeight: 58,
                      borderRadius: 8,
                      border: `1px solid ${
                        isSelected
                          ? "var(--mantine-primary-color-filled)"
                          : "var(--mantine-color-default-border)"
                      }`,
                      background: isSelected
                        ? "var(--mantine-primary-color-light)"
                        : isToday
                          ? "var(--mantine-color-default-hover)"
                          : undefined,
                      opacity: inMonth ? 1 : 0.45,
                    }}
                  >
                    <Text
                      size="xs"
                      ta="center"
                      fw={isToday ? 700 : 500}
                      c={inMonth ? undefined : "dimmed"}
                    >
                      {date.getDate()}
                    </Text>
                    {events.length > 0 && (
                      <Group
                        gap={2}
                        justify="center"
                        wrap="wrap"
                        style={{ marginTop: 2 }}
                      >
                        {events.slice(0, 2).map((event, index) => (
                          <Badge
                            key={`${event.kind}-${event.title}-${index}`}
                            size="xs"
                            variant="light"
                            color={EVENT_KIND_COLORS[event.kind] ?? "gray"}
                          >
                            {EVENT_KIND_LABELS[event.kind] ?? event.kind}
                          </Badge>
                        ))}
                        {events.length > 2 && (
                          <Text size="sub" c="dimmed" style={{ fontSize: "0.65rem" }}>
                            +{events.length - 2}
                          </Text>
                        )}
                      </Group>
                    )}
                    {plannedCount > 0 && (
                      <Badge
                        size="xs"
                        variant="light"
                        color={
                          hasLeave
                            ? "gray"
                            : overdueCount > 0
                              ? "red"
                              : "blue"
                        }
                        title={`${plannedCount} 道计划`}
                        style={{
                          display: "block",
                          maxWidth: "100%",
                          margin: "2px auto 0",
                        }}
                      >
                        {plannedCount} 道
                      </Badge>
                    )}
                    {doneCount > 0 && (
                      <Text
                        size="xs"
                        c="teal.6"
                        ta="center"
                        style={{ fontSize: "0.65rem" }}
                      >
                        ✓{doneCount}
                      </Text>
                    )}
                  </Box>
                </UnstyledButton>
              );
            })}
          </SimpleGrid>

          <Text size="sub" c="dimmed">
            格中「N 道」= 当日计划道数（红色含逾期）；✓N = 当日完成事实数。
          </Text>

          <Card withBorder>
            {selectedDay ? (
              <Stack gap="sm">
                <Group justify="space-between" align="center" wrap="wrap">
                  <Group gap="xs">
                    <Text fw={600}>{dayLabel(selectedDay.date)}</Text>
                    <Badge variant="light" color="blue">
                      {selectedPlanned.length} 道计划
                    </Badge>
                  </Group>
                  <Group gap="xs" wrap="nowrap">
                    <Button
                      variant="default"
                      disabled={openPlannedCount === 0}
                      onClick={() => {
                        setDeferError(null);
                        setDeferNotice(null);
                        setDeferOpen(true);
                      }}
                    >
                      整天顺延
                    </Button>
                    <Button
                      size="compact-sm"
                      onClick={() => navigate(`/review?date=${selectedDay.date}`)}
                    >
                      去复习
                    </Button>
                  </Group>
                </Group>

                {deferNotice && (
                  <Alert color="teal" variant="light">
                    {deferNotice}
                  </Alert>
                )}
                {deferError && !deferOpen && (
                  <Alert color="red" variant="light">
                    {deferError}
                  </Alert>
                )}

                {selectedPlanned.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    {calendarSubject ? "该学科当日无计划排期。" : "当日无计划排期。"}
                  </Text>
                ) : (
                  <Stack gap={6}>
                    {selectedPlanned.map((item) => (
                      <Stack
                        key={`${item.mistake_id}-${item.due_date}`}
                        gap={4}
                      >
                        <Group gap="xs" wrap="wrap">
                          <Badge
                            variant="light"
                            color={KIND_COLORS[item.kind]}
                            size="sm"
                          >
                            {KIND_LABELS[item.kind]}
                          </Badge>
                          {item.overdue && (
                            <Badge variant="light" color="red" size="sm">
                              逾期
                            </Badge>
                          )}
                          {item.completed && (
                            <Badge variant="light" color="teal" size="sm">
                              已完成
                            </Badge>
                          )}
                          {item.subject ? (
                            <Badge variant="outline" size="sm">
                              {item.subject}
                            </Badge>
                          ) : (
                            <Badge variant="outline" color="gray" size="sm">
                              未分科
                            </Badge>
                          )}
                          <Anchor
                            component={Link}
                            to={`/mistakes/${item.mistake_id}`}
                            size="sm"
                          >
                            错题 #{item.mistake_id}
                          </Anchor>
                          <Text size="sub" c="dimmed">
                            到期 {item.due_date}
                          </Text>
                        </Group>
                        {item.problem_text && (
                          <Text size="sub" c="dimmed">
                            {item.problem_text}
                          </Text>
                        )}
                      </Stack>
                    ))}
                  </Stack>
                )}

                {selectedEvents.length > 0 && (
                  <>
                    <Divider />
                    <Text fw={600} size="sm">
                      当日事件
                    </Text>
                    <Stack gap={6}>
                      {selectedEvents.map((event, index) => (
                        <Group
                          key={`${event.kind}-${event.title}-${index}`}
                          gap="xs"
                          wrap="wrap"
                        >
                          <Badge
                            variant="light"
                            color={EVENT_KIND_COLORS[event.kind] ?? "gray"}
                            size="sm"
                          >
                            {EVENT_KIND_LABELS[event.kind] ?? event.kind}
                          </Badge>
                          <Text size="sm">{event.title}</Text>
                          {event.subject && (
                            <Text size="sub" c="dimmed">
                              · {event.subject}
                            </Text>
                          )}
                        </Group>
                      ))}
                    </Stack>
                  </>
                )}

                <Divider />

                <Text fw={600} size="sm">
                  当日完成事实
                </Text>
                {selectedDay.done.length === 0 ? (
                  <Text size="sm" c="dimmed">
                    无。
                  </Text>
                ) : (
                  <Group gap="xs" wrap="wrap">
                    {selectedDay.done.map((item, index) => (
                      <Group
                        key={`${item.type}-${item.mistake_id ?? "none"}-${index}`}
                        gap={4}
                        wrap="nowrap"
                      >
                        <Badge variant="light" color="gray" size="sm">
                          {DONE_LABELS[item.type] ?? item.type}
                        </Badge>
                        {item.mistake_id !== null && (
                          <Anchor
                            component={Link}
                            to={`/mistakes/${item.mistake_id}`}
                            size="xs"
                          >
                            #{item.mistake_id}
                          </Anchor>
                        )}
                      </Group>
                    ))}
                  </Group>
                )}
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">
                点月历中任意一天，查看当日计划与完成清单。
              </Text>
            )}
          </Card>

          <Modal
            opened={deferOpen}
            onClose={() => setDeferOpen(false)}
            title="整天顺延 1 天"
          >
            {selectedDay && (
              <Stack gap="sm">
                <Text>
                  将把 {dayLabel(selectedDay.date)} 到期的 {openPlannedCount}{" "}
                  道未完成复习计划整体顺延到 {nextDayISO}
                  （所有学科，不逐条改日期）。顺延写入学习事件，排期可重算。
                </Text>
                {deferError && (
                  <Alert color="red" variant="light">
                    {deferError}
                  </Alert>
                )}
                <Group justify="flex-end" gap="xs">
                  <Button variant="default" onClick={() => setDeferOpen(false)}>
                    取消
                  </Button>
                  <Button
                    loading={deferring}
                    onClick={() => void handleDeferDay()}
                  >
                    确认顺延
                  </Button>
                </Group>
              </Stack>
            )}
          </Modal>
        </>
      )}
    </Stack>
  );
}