import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Loader,
  NumberInput,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";

import { errorMessage } from "../api/client";
import {
  copyTimetable,
  createCalendarEvent,
  createTimetableSlot,
  deleteCalendarEvent,
  deleteTimetableSlot,
  getCalendarEvents,
  getTimetable,
} from "../api/endpoints";
import type { CalendarEvent, CalendarKind, TimetableSlot } from "../api/types";
import { KIND_LABELS } from "../components/ScheduleBrief";
import { toISODate } from "../lib/dates";
import { useSubjects } from "../lib/useSubjects";
import { useParentSession } from "../parent/ParentSession";

const WEEKDAY_LABELS = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];

const WEEKDAY_OPTIONS = WEEKDAY_LABELS.map((label, index) => ({
  value: String(index + 1),
  label,
}));

const KIND_OPTIONS = (
  ["exam", "competition", "leave", "deadline", "other"] as CalendarKind[]
).map((kind) => ({ value: kind, label: KIND_LABELS[kind] }));

const KIND_COLORS: Record<CalendarKind, string> = {
  exam: "red",
  competition: "grape",
  leave: "gray",
  deadline: "orange",
  other: "blue",
};

export default function SchedulePage() {
  const { unlocked } = useParentSession();
  const subjects = useSubjects();
  const [slots, setSlots] = useState<TimetableSlot[]>([]);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  // P8-17/D29：视图级纯筛选（只影响展示，不改课表/事件数据）。
  const [subjectFilter, setSubjectFilter] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const [weekday, setWeekday] = useState<string>("1");
  const [period, setPeriod] = useState<string | number>(1);
  const [subject, setSubject] = useState("");
  const [note, setNote] = useState("");
  const todayISO = toISODate(new Date());
  const [termStart, setTermStart] = useState(todayISO);
  const [termEnd, setTermEnd] = useState(
    toISODate(new Date(Date.now() + 140 * 24 * 3600 * 1000)),
  );

  // P8-19 copy：整学期复制 / 周课表复制到目标周。
  const [copyMode, setCopyMode] = useState<"term" | "week">("term");
  const [copySource, setCopySource] = useState(todayISO);
  const [copyTargetStart, setCopyTargetStart] = useState(termStart);
  const [copyTargetEnd, setCopyTargetEnd] = useState(termEnd);
  const [copyTargetDate, setCopyTargetDate] = useState(
    toISODate(new Date(Date.now() + 7 * 24 * 3600 * 1000)),
  );
  const [copyNotice, setCopyNotice] = useState<string | null>(null);

  const [date, setDate] = useState(toISODate(new Date()));
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState<string>("exam");
  const [eventSubject, setEventSubject] = useState("");
  const [eventNote, setEventNote] = useState("");
  // P9-2：作业截止单独录入，kind 固定 deadline（只参与临近置顶，不放宽上限）。
  const [deadlineDate, setDeadlineDate] = useState(toISODate(new Date()));
  const [deadlineTitle, setDeadlineTitle] = useState("");
  const [deadlineSubject, setDeadlineSubject] = useState("");
  const [deadlineNote, setDeadlineNote] = useState("");

  async function load() {
    setLoading(true);
    try {
      const [timetable, calendar] = await Promise.all([
        getTimetable(todayISO),
        getCalendarEvents(),
      ]);
      setSlots(timetable.items);
      setEvents(calendar.items);
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function addSlot() {
    if (busy) {
      return;
    }
    const periodValue = Number(period);
    if (!subject.trim()) {
      setActionError("请填写科目");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      if (termEnd < termStart) {
        setActionError("学期结束日期不能早于开始日期");
        return;
      }
      await createTimetableSlot({
        weekday: Number(weekday),
        period: periodValue,
        subject: subject.trim(),
        note: note.trim() || null,
        date_start: termStart,
        date_end: termEnd,
      });
      setSubject("");
      setNote("");
      await load();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function runCopy() {
    if (busy) {
      return;
    }
    setBusy(true);
    setActionError(null);
    setCopyNotice(null);
    try {
      const response = await copyTimetable(
        copyMode === "term"
          ? {
              mode: "term",
              source_date: copySource,
              target_date_start: copyTargetStart,
              target_date_end: copyTargetEnd,
            }
          : {
              mode: "week",
              source_date: copySource,
              target_date: copyTargetDate,
            },
      );
      setCopyNotice(
        `已复制 ${response.copied} 节（跳过 ${response.skipped} 节）；目标区间 ${response.date_start} ~ ${response.date_end}`,
      );
      await load();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function removeSlot(slotId: number) {
    if (busy) {
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await deleteTimetableSlot(slotId);
      await load();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function addEvent() {
    if (busy) {
      return;
    }
    if (!title.trim()) {
      setActionError("请填写事件标题");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await createCalendarEvent({
        date,
        title: title.trim(),
        kind: kind as CalendarKind,
        subject: eventSubject.trim() || null,
        note: eventNote.trim() || null,
      });
      setTitle("");
      setEventSubject("");
      setEventNote("");
      await load();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function addDeadline() {
    if (busy) {
      return;
    }
    if (!deadlineTitle.trim()) {
      setActionError("请填写作业名称");
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await createCalendarEvent({
        date: deadlineDate,
        title: deadlineTitle.trim(),
        kind: "deadline",
        subject: deadlineSubject.trim() || null,
        note: deadlineNote.trim() || null,
      });
      setDeadlineTitle("");
      setDeadlineSubject("");
      setDeadlineNote("");
      await load();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  async function removeEvent(eventId: number) {
    if (busy) {
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      await deleteCalendarEvent(eventId);
      await load();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  const periodValue = Number(period);
  const periodValid =
    Number.isInteger(periodValue) && periodValue >= 1 && periodValue <= 16;

  // 纯筛选：只收窄两个视图的展示子集（不改数据、不写库）。
  const visibleSlots = subjectFilter
    ? slots.filter((slot) => slot.subject === subjectFilter)
    : slots;
  const visibleEvents = subjectFilter
    ? events.filter((event) => event.subject === subjectFilter)
    : events;

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>课表 / 日历</Title>
        <Text size="sm" c="dimmed">
          课表与硬事件只是约束层：用来展示“今天有什么课、最近有什么考试”，
          并让考试日临时放宽复习上限；不会自动排课、不生成任务。
        </Text>
      </Stack>

      {!unlocked && (
        <Alert color="gray" variant="light" title="课表/日历为只读">
          在右上角「家长区」输入 PIN 解锁后可增删课表与事件；孩子查看不受影响。
        </Alert>
      )}
      {actionError && (
        <Alert color="red" variant="light">
          {actionError}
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
          <Group align="flex-end" gap="sm" wrap="wrap">
            <Select
              label="按学科筛选"
              data={subjects.map((name) => ({ value: name, label: name }))}
              value={subjectFilter}
              onChange={setSubjectFilter}
              clearable
              placeholder="全部学科"
              w={160}
            />
          </Group>
          <Card withBorder>
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Text fw={600}>每周课表</Text>
                <Text size="sub" c="dimmed">
                  按学期区间生效（查看今天）；一节一科，改课请先删除再添加
                </Text>
              </Group>

              {visibleSlots.length === 0 ? (
                <Text size="sm" c="dimmed">
                  {subjectFilter ? "该学科下没有课表。" : "还没有课表。"}
                </Text>
              ) : (
                <Table striped withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>星期</Table.Th>
                      <Table.Th>节次</Table.Th>
                      <Table.Th>科目</Table.Th>
                      <Table.Th>备注</Table.Th>
                      <Table.Th>生效区间</Table.Th>
                      {unlocked && <Table.Th />}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {visibleSlots.map((slot) => (
                      <Table.Tr key={slot.id}>
                        <Table.Td>
                          {WEEKDAY_LABELS[slot.weekday - 1] ?? slot.weekday}
                        </Table.Td>
                        <Table.Td>第{slot.period}节</Table.Td>
                        <Table.Td>{slot.subject}</Table.Td>
                        <Table.Td>{slot.note ?? "—"}</Table.Td>
                        <Table.Td>
                          {slot.date_start} ~ {slot.date_end}
                        </Table.Td>
                        {unlocked && (
                          <Table.Td>
                            <Button
                              size="compact-sm"
                              color="red"
                              variant="light"
                              onClick={() => void removeSlot(slot.id)}
                              disabled={busy}
                            >
                              删除
                            </Button>
                          </Table.Td>
                        )}
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              )}

              {unlocked && (
                <>
                  <Divider my="xs" />
                  <Group align="flex-end" wrap="wrap">
                    <Select
                      label="星期"
                      data={WEEKDAY_OPTIONS}
                      value={weekday}
                      onChange={(value) => setWeekday(value ?? "1")}
                      w={110}
                      allowDeselect={false}
                    />
                    <NumberInput
                      label="节次"
                      value={period}
                      onChange={setPeriod}
                      min={1}
                      max={16}
                      w={100}
                    />
                    <Select
                      label="科目"
                      data={subjects}
                      value={subject || null}
                      onChange={(value) => setSubject(value ?? "")}
                      clearable
                      searchable
                      placeholder="选择科目"
                      w={160}
                    />
                    <TextInput
                      label="备注（可选）"
                      value={note}
                      onChange={(event) => setNote(event.currentTarget.value)}
                      w={220}
                    />
                    <TextInput
                      label="学期开始"
                      type="date"
                      value={termStart}
                      onChange={(event) => setTermStart(event.currentTarget.value)}
                      w={170}
                    />
                    <TextInput
                      label="学期结束"
                      type="date"
                      value={termEnd}
                      onChange={(event) => setTermEnd(event.currentTarget.value)}
                      w={170}
                    />
                    <Button
                      onClick={() => void addSlot()}
                      loading={busy}
                      disabled={!subject.trim() || !periodValid}
                    >
                      添加课
                    </Button>
                  </Group>
                  <Divider my="xs" label="复制课表" labelPosition="left" />
                  {copyNotice && (
                    <Text size="sm" c="teal">
                      {copyNotice}
                    </Text>
                  )}
                  <Group align="flex-end" wrap="wrap">
                    <Select
                      label="复制模式"
                      data={[
                        { value: "term", label: "整学期复制" },
                        { value: "week", label: "周课表复制到目标周" },
                      ]}
                      value={copyMode}
                      onChange={(value) =>
                        setCopyMode(value === "week" ? "week" : "term")
                      }
                      w={200}
                      allowDeselect={false}
                    />
                    <TextInput
                      label="源日期"
                      type="date"
                      value={copySource}
                      onChange={(event) => setCopySource(event.currentTarget.value)}
                      w={170}
                    />
                    {copyMode === "term" ? (
                      <>
                        <TextInput
                          label="目标学期开始"
                          type="date"
                          value={copyTargetStart}
                          onChange={(event) =>
                            setCopyTargetStart(event.currentTarget.value)
                          }
                          w={170}
                        />
                        <TextInput
                          label="目标学期结束"
                          type="date"
                          value={copyTargetEnd}
                          onChange={(event) =>
                            setCopyTargetEnd(event.currentTarget.value)
                          }
                          w={170}
                        />
                      </>
                    ) : (
                      <TextInput
                        label="目标周内任一日期"
                        type="date"
                        value={copyTargetDate}
                        onChange={(event) =>
                          setCopyTargetDate(event.currentTarget.value)
                        }
                        w={190}
                      />
                    )}
                    <Button
                      variant="light"
                      onClick={() => void runCopy()}
                      loading={busy}
                      disabled={!copySource}
                    >
                      复制课表
                    </Button>
                  </Group>
                </>
              )}
            </Stack>
          </Card>

          <Card withBorder>
            <Stack gap="sm">
              <Group justify="space-between" align="center">
                <Text fw={600}>日历硬事件</Text>
                <Text size="sub" c="dimmed">
                  默认显示今天起 30 天；考试日当天会临时放宽复习上限
                </Text>
              </Group>

              {visibleEvents.length === 0 ? (
                <Text size="sm" c="dimmed">
                  {subjectFilter
                    ? "该学科下未来 30 天没有事件。"
                    : "未来 30 天没有事件。"}
                </Text>
              ) : (
                <Table striped withTableBorder>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>日期</Table.Th>
                      <Table.Th>类型</Table.Th>
                      <Table.Th>标题</Table.Th>
                      <Table.Th>学科</Table.Th>
                      <Table.Th>备注</Table.Th>
                      <Table.Th>生效区间</Table.Th>
                      {unlocked && <Table.Th />}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {visibleEvents.map((event) => (
                      <Table.Tr key={event.id}>
                        <Table.Td>{event.date}</Table.Td>
                        <Table.Td>
                          <Badge
                            color={KIND_COLORS[event.kind]}
                            variant="light"
                          >
                            {KIND_LABELS[event.kind]}
                          </Badge>
                        </Table.Td>
                        <Table.Td>{event.title}</Table.Td>
                        <Table.Td>{event.subject ?? "—"}</Table.Td>
                        <Table.Td>{event.note ?? "—"}</Table.Td>
                        {unlocked && (
                          <Table.Td>
                            <Button
                              size="compact-sm"
                              color="red"
                              variant="light"
                              onClick={() => void removeEvent(event.id)}
                              disabled={busy}
                            >
                              删除
                            </Button>
                          </Table.Td>
                        )}
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              )}

              {unlocked && (
                <>
                  <Divider my="xs" />
                  <Group align="flex-end" wrap="wrap">
                    <TextInput
                      label="日期"
                      type="date"
                      value={date}
                      onChange={(event) => setDate(event.currentTarget.value)}
                      w={170}
                    />
                    <Select
                      label="类型"
                      data={KIND_OPTIONS}
                      value={kind}
                      onChange={(value) => setKind(value ?? "exam")}
                      w={120}
                      allowDeselect={false}
                    />
                    <TextInput
                      label="标题"
                      value={title}
                      onChange={(event) => setTitle(event.currentTarget.value)}
                      placeholder="月考"
                      w={180}
                    />
                    <Select
                      label="学科（可选）"
                      data={subjects}
                      value={eventSubject || null}
                      onChange={(value) => setEventSubject(value ?? "")}
                      clearable
                      searchable
                      placeholder="选择学科"
                      w={140}
                    />
                    <TextInput
                      label="备注（可选）"
                      value={eventNote}
                      onChange={(event) =>
                        setEventNote(event.currentTarget.value)
                      }
                      w={220}
                    />
                    <Button
                      onClick={() => void addEvent()}
                      loading={busy}
                      disabled={!title.trim() || !date}
                    >
                      添加事件
                    </Button>
                  </Group>
                  <Divider my="xs" />
                  <Text fw={600}>作业截止（deadline）</Text>
                  <Text c="dimmed" fz="sm">
                    截止前 3 天内，该学科到期复习会置顶；只调展示顺序，不放宽每日复习上限。
                  </Text>
                  <Group align="flex-end" wrap="wrap">
                    <TextInput
                      label="截止日期"
                      type="date"
                      value={deadlineDate}
                      onChange={(event) =>
                        setDeadlineDate(event.currentTarget.value)
                      }
                      w={170}
                    />
                    <TextInput
                      label="作业名称"
                      value={deadlineTitle}
                      onChange={(event) =>
                        setDeadlineTitle(event.currentTarget.value)
                      }
                      placeholder="例如：数学练习册 P20"
                      w={220}
                    />
                    <Select
                      label="学科（可选）"
                      data={subjects}
                      value={deadlineSubject || null}
                      onChange={(value) => setDeadlineSubject(value ?? "")}
                      clearable
                      searchable
                      placeholder="选择学科"
                      w={140}
                    />
                    <TextInput
                      label="备注（可选）"
                      value={deadlineNote}
                      onChange={(event) =>
                        setDeadlineNote(event.currentTarget.value)
                      }
                      w={220}
                    />
                    <Button
                      onClick={() => void addDeadline()}
                      loading={busy}
                      disabled={!deadlineTitle.trim() || !deadlineDate}
                    >
                      添加截止
                    </Button>
                  </Group>
                </>
              )}
            </Stack>
          </Card>
        </>
      )}
    </Stack>
  );
}
