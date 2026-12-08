import {
  Alert,
  Badge,
  Button,
  Card,
  Divider,
  Group,
  Loader,
  Progress,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import {
  FORMULA_FALLBACK_MESSAGE,
  errorMessage,
  isFormulaFallback,
} from "../api/client";
import {
  completeReview,
  getDashboard,
  getDueRecitations,
  getDueReviews,
  getQuizPaper,
  submitQuizPaper,
  submitReviewQuiz,
} from "../api/endpoints";
import type {
  CompleteReviewResponse,
  DueReviewItem,
  DueReviewResponse,
  PaperSubmitAnswer,
  PaperSubmitResponse,
  QuizPaperResponse,
  QuizQuestionView,
  RecitationDueResponse,
  ReviewTask,
} from "../api/types";
import ExplanationSlot from "../components/ExplanationSlot";
import MathText from "../components/MathText";
import PrerequisiteTree from "../components/PrerequisiteTree";
import QuizQuestionCard from "../components/QuizQuestionCard";
import QuizTopicPicker from "../components/QuizTopicPicker";
import ScheduleBrief from "../components/ScheduleBrief";
import { toISODate } from "../lib/dates";
import { parseReviewDate } from "../lib/reviewDate";
import { useSubjects } from "../lib/useSubjects";
import { useParentSession } from "../parent/ParentSession";

const TASK_LABELS: Record<ReviewTask, string> = {
  quiz: "同类题考核",
  self_eval: "纸上自评",
  redo: "原题重做",
};

const PAPER_STATUS: Record<
  PaperSubmitResponse["items"][number]["status"],
  { label: string; color: string }
> = {
  correct: { label: "答对", color: "green" },
  wrong: { label: "答错", color: "red" },
  uncertain: { label: "无法判定", color: "yellow" },
  skipped: { label: "已跳过", color: "gray" },
};

interface DueResult {
  scheduleId: number;
  mistakeId: number;
  completion: CompleteReviewResponse;
  verdict: "correct" | "wrong";
}

function taskInstruction(item: DueReviewItem): string {
  if (item.task === "quiz") {
    return "在页面内作答，提交后由服务端比对题库答案判分（前端拿不到答案）。";
  }
  if (item.task === "self_eval") {
    return "这道题无法在页面内键入（解答大题或依赖图形）：请在纸上完成，再对照卷面自评。";
  }
  return "该知识点题库暂无同类题（缺口）：请重做原题，再对照卷面自评。";
}

export default function ReviewPage() {
  const navigate = useNavigate();
  const { unlocked: parentUnlocked } = useParentSession();
  const [searchParams] = useSearchParams();
  const reviewDate = parseReviewDate(searchParams.get("date"));
  const isProjected = reviewDate !== toISODate(new Date());
  const [due, setDue] = useState<DueReviewResponse | null>(null);
  const subjects = useSubjects();
  // P8-33/D29：复习队列纯筛选（只收窄展示子集）；goal 分母仍按全局 due_total。
  const [reviewSubject, setReviewSubject] = useState<string | null>(null);
  const [globalDueTotal, setGlobalDueTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);
  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [results, setResults] = useState<DueResult[]>([]);
  const [formulaFallback, setFormulaFallback] = useState<
    Record<number, boolean>
  >({});

  const [topicId, setTopicId] = useState<string | null>(null);
  const [paperCount, setPaperCount] = useState("1");
  const [paper, setPaper] = useState<QuizPaperResponse | null>(null);
  const [paperAnswers, setPaperAnswers] = useState<
    Record<string, { answer: string; correct: boolean | null }>
  >({});
  const [paperBusy, setPaperBusy] = useState(false);
  const [paperError, setPaperError] = useState<string | null>(null);
  const [paperResult, setPaperResult] = useState<PaperSubmitResponse | null>(
    null,
  );
  const [focus, setFocus] = useState<{
    today: number;
    weekMinutes: number;
  } | null>(null);
  const [focusError, setFocusError] = useState<string | null>(null);
  const [recitationDue, setRecitationDue] =
    useState<RecitationDueResponse | null>(null);

  useEffect(() => {
    getDueRecitations(reviewDate)
      .then(setRecitationDue)
      .catch(() => setRecitationDue(null));
  }, [reviewDate]);

  async function loadFocus() {
    try {
      const dashboard = await getDashboard();
      setFocus({
        today: dashboard.pomodoros_today,
        weekMinutes: dashboard.focus_minutes_this_week,
      });
      setFocusError(null);
    } catch (cause) {
      setFocusError(errorMessage(cause));
    }
  }

  async function load(showSpinner = true) {
    if (showSpinner) {
      setLoading(true);
    }
    try {
      const filtered = await getDueReviews(
        reviewDate,
        reviewSubject ?? undefined,
      );
      setDue(filtered);
      if (reviewSubject) {
        // 进度分母仍全局：筛选时另取一次未筛 due_total（不改 daily_limit/排期）。
        const globalResponse = await getDueReviews(reviewDate);
        setGlobalDueTotal(globalResponse.due_total);
      } else {
        setGlobalDueTotal(filtered.due_total);
      }
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
    void loadFocus();
  }

  useEffect(() => {
    void load();
  }, [reviewDate, reviewSubject]);

  function removeDue(scheduleId: number) {
    setGlobalDueTotal((value) => Math.max(0, value - 1));
    setDue((previous) =>
      previous
        ? {
            ...previous,
            items: previous.items.filter(
              (entry) => entry.schedule_id !== scheduleId,
            ),
            due_total: Math.max(0, previous.due_total - 1),
            returned: Math.max(0, previous.returned - 1),
            today_completed: previous.today_completed + 1,
          }
        : previous,
    );
    setAnswers((previous) => {
      const next = { ...previous };
      delete next[scheduleId];
      return next;
    });
    setFormulaFallback((previous) => {
      const next = { ...previous };
      delete next[scheduleId];
      return next;
    });
  }

  async function finishQuiz(item: DueReviewItem) {
    if (!item.quiz || busyId !== null) {
      return;
    }
    if (item.task === "quiz" && !(answers[item.schedule_id] ?? "").trim()) {
      setActionError("请先作答再提交");
      return;
    }
    setBusyId(item.schedule_id);
    setActionError(null);
    try {
      const response = await submitReviewQuiz(item.mistake_id, {
        schedule_id: item.schedule_id,
        question_id: item.quiz.question_id,
        answer:
          item.task === "quiz" ? answers[item.schedule_id] ?? "" : undefined,
      });
      setResults((previous) => [
        {
          scheduleId: item.schedule_id,
          mistakeId: item.mistake_id,
          completion: response.completion,
          verdict: response.verdict,
        },
        ...previous,
      ]);
      removeDue(item.schedule_id);
    } catch (cause) {
      if (isFormulaFallback(cause)) {
        setFormulaFallback((previous) => ({
          ...previous,
          [item.schedule_id]: true,
        }));
      } else {
        setActionError(errorMessage(cause));
      }
    } finally {
      setBusyId(null);
    }
  }

  async function finishQuizSelfEval(item: DueReviewItem, correct: boolean) {
    if (!item.quiz || busyId !== null) {
      return;
    }
    setBusyId(item.schedule_id);
    setActionError(null);
    try {
      const response = await submitReviewQuiz(item.mistake_id, {
        schedule_id: item.schedule_id,
        question_id: item.quiz.question_id,
        answer: answers[item.schedule_id] ?? "",
        correct,
      });
      setResults((previous) => [
        {
          scheduleId: item.schedule_id,
          mistakeId: item.mistake_id,
          completion: response.completion,
          verdict: response.verdict,
        },
        ...previous,
      ]);
      removeDue(item.schedule_id);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }

  async function finishSelfEval(item: DueReviewItem, correct: boolean) {
    if (busyId !== null) {
      return;
    }
    setBusyId(item.schedule_id);
    setActionError(null);
    try {
      const completion =
        item.task === "self_eval" && item.quiz
          ? (
              await submitReviewQuiz(item.mistake_id, {
                schedule_id: item.schedule_id,
                question_id: item.quiz.question_id,
                correct,
              })
            ).completion
          : await completeReview(item.mistake_id, {
              schedule_id: item.schedule_id,
              correct,
            });
      setResults((previous) => [
        {
          scheduleId: item.schedule_id,
          mistakeId: item.mistake_id,
          completion,
          verdict: completion.correct ? "correct" : "wrong",
        },
        ...previous,
      ]);
      removeDue(item.schedule_id);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }

  async function drawPaper() {
    if (!topicId || paperBusy) {
      return;
    }
    setPaperBusy(true);
    setPaperError(null);
    try {
      const response = await getQuizPaper({
        topicId,
        count: Number(paperCount),
      });
      setPaper(response);
      setPaperAnswers({});
      setPaperResult(null);
    } catch (cause) {
      setPaperError(errorMessage(cause));
    } finally {
      setPaperBusy(false);
    }
  }

  function setPaperAnswer(questionId: string, answer: string) {
    setPaperAnswers((previous) => ({
      ...previous,
      [questionId]: {
        answer,
        correct: previous[questionId]?.correct ?? null,
      },
    }));
  }

  function setPaperVerdict(questionId: string, correct: boolean) {
    setPaperAnswers((previous) => ({
      ...previous,
      [questionId]: {
        answer: previous[questionId]?.answer ?? "",
        correct,
      },
    }));
  }

  async function submitPaper() {
    if (!paper || paperBusy) {
      return;
    }
    const answers: PaperSubmitAnswer[] = paper.items.map((question) => {
      const entry = paperAnswers[question.question_id];
      const status = paperStatus(question);
      const isFallback =
        status?.formula_fallback === true && status.status === "uncertain";
      const needsSelfEval = question.mode === "self_eval" || isFallback;
      return {
        question_id: question.question_id,
        answer:
          question.mode === "system" && entry?.answer.trim()
            ? entry.answer.trim()
            : null,
        correct: needsSelfEval ? entry?.correct ?? null : null,
      };
    });
    if (
      !answers.some(
        (entry) => entry.answer !== null || entry.correct !== null,
      )
    ) {
      setPaperError("至少作答一题（或对解答大题自评）后再提交");
      return;
    }
    setPaperBusy(true);
    setPaperError(null);
    try {
      setPaperResult(
        await submitQuizPaper({
          topic_id: paper.topic_id,
          seed: paper.seed,
          count: paper.count,
          answers,
        }),
      );
    } catch (cause) {
      setPaperError(errorMessage(cause));
    } finally {
      setPaperBusy(false);
    }
  }

  function paperStatus(question: QuizQuestionView) {
    return paperResult?.items.find(
      (entry) => entry.question_id === question.question_id,
    );
  }

  const paperPendingFallback =
    paperResult?.items.some(
      (item) => item.formula_fallback && item.status === "uncertain",
    ) ?? false;

  // 今日工作量 = 剩余到期 + 今天已完成，再按每日上限截断；
  // 完成一项时 due_total 减 1、today_completed 加 1，分母保持不变。
  // 筛选学科只收窄展示：分母用全局 due_total（globalDueTotal），不随筛选变。
  const goal = due
    ? Math.min(globalDueTotal + due.today_completed, due.daily_limit)
    : 0;
  const done = Math.min(due?.today_completed ?? 0, goal);
  const deferred = due ? Math.max(0, due.due_total - due.items.length) : 0;

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Title order={2}>复习与考核</Title>
        <Group gap="xs">
          {focus && (
            <Text size="sm" c="dimmed">
              今日番茄 {focus.today} 个 · 本周专注 {focus.weekMinutes} 分钟
            </Text>
          )}
          {due && (
            <Text size="sm" c="dimmed">
              今天 {due.today} · 到期 {due.due_total} 道
            </Text>
          )}
          <Button size="compact-sm" variant="subtle" onClick={() => void load()}>
            刷新
          </Button>
        </Group>
      </Group>

      <Group align="flex-end" gap="sm" wrap="wrap">
        <Select
          label="按学科筛选"
          data={subjects.map((name) => ({ value: name, label: name }))}
          value={reviewSubject}
          onChange={setReviewSubject}
          clearable
          placeholder="全部学科"
          w={160}
        />
      </Group>

      {isProjected && (
        <Alert color="blue" variant="light" title={`正在查看 ${reviewDate} 的队列`}>
          这是投影日期（非今天）：来自复习日历的「去复习」跳转，查看当天到期任务。
        </Alert>
      )}

      {focusError && (
        <Text size="sub" c="red">
          番茄统计读取失败：{focusError}
        </Text>
      )}

      <Text size="sm" c="dimmed">
        到期任务：能按主考点取到同类题就考（服务端判分，计入掌握度）；
        解答大题或依赖图形则在纸上做、照卷面自评；题库缺口则重做原题。
        考核结果不新建错题本条目。
      </Text>

      <ScheduleBrief />

      {due?.exam_today && (
        <Alert color="red" variant="light" title="今日有考试">
          复习上限已临时放宽到 {due.daily_limit} 道；考试日只是多给一点余量，不做任何排课或重排。
        </Alert>
      )}

      {due && goal > 0 && (
        <Card withBorder>
          <Stack gap="xs">
            <Group justify="space-between" align="center" wrap="wrap">
              <Text fw={600}>
                今日任务 {done}/{goal} 完成
              </Text>
              <Text size="sub" c="dimmed">
                一次只做上限内的量，做完就收工
              </Text>
            </Group>
            <Progress
              value={goal > 0 ? (done / goal) * 100 : 0}
              color={done >= goal ? "teal" : "blue"}
              radius="xl"
              aria-label={`今日任务进度 ${done}/${goal}`}
            />
            {deferred > 0 && (
              <Alert color="blue" variant="light">
                今日已到上限 {due.daily_limit}，其余 {deferred} 项顺延（明天还在，不会丢）
              </Alert>
            )}
          </Stack>
        </Card>
      )}

      {loading && (
        <Group justify="center" py="xl">
          <Loader />
        </Group>
      )}
      {error && (
        <Alert color="red" variant="light" title="加载失败">
          {error}
        </Alert>
      )}
      {actionError && (
        <Alert color="red" variant="light">
          {actionError}
        </Alert>
      )}

      {results.map((result) => (
        <Alert
          key={result.scheduleId}
          color={result.verdict === "correct" ? "green" : "orange"}
          variant="light"
          title={
            result.completion.graduated
              ? "答对了 · 这道题已毕业"
              : result.verdict === "correct"
                ? "答对了"
                : "这次没答对（排期不倒退）"
          }
        >
          <Stack gap={4}>
            {!result.completion.graduated && (
              <Text size="sm">
                下一次复习：{result.completion.due_on ?? "待定"}
                {result.completion.interval_days !== null
                  ? `（间隔 ${result.completion.interval_days} 天）`
                  : ""}
              </Text>
            )}
            <Text size="sub" c="dimmed">
              掌握度 {Math.round(result.completion.mastery * 100)}% · 等级{" "}
              {result.completion.state.rung + 1} · 连对{" "}
              {result.completion.state.trailing_correct} · 来源{" "}
              {result.completion.source === "system_quiz"
                ? "系统判分"
                : "学生自评"}
            </Text>
          </Stack>
        </Alert>
      ))}

      {!loading && !error && due && due.due_total === 0 && (
        due.today_completed > 0 ? (
          <Alert color="teal" variant="light" title="今天的到期复习已完成">
            到期时间按实际完成日起算，新的排期会按间隔自动出现。
          </Alert>
        ) : (
          <Alert color="blue" variant="light" title="今天没有到期复习">
            到期时间按实际完成日起算。可以去导入页转录新错题；家长解锁后还可手动组卷练习。
          </Alert>
        )
      )}

      {due?.items.map((item) => (
        <Card key={item.schedule_id} withBorder>
          <Stack gap="sm">
            <Group justify="space-between" align="flex-start" wrap="wrap">
              <Group gap="xs" wrap="wrap">
                <Badge variant="light">复习 #{item.mistake_id}</Badge>
                <Badge
                  color={item.task === "quiz" ? "blue" : "grape"}
                  variant="light"
                >
                  {TASK_LABELS[item.task]}
                </Badge>
                {item.coverage === "gap" && (
                  <Badge color="gray" variant="light">
                    该知识点题库缺口
                  </Badge>
                )}
                {item.coverage_hint && (
                  <Badge color="yellow" variant="light">
                    {item.coverage_hint}
                  </Badge>
                )}
              </Group>
              <Text size="sub" c="dimmed">
                到期 {item.due_date} · 等级 {item.rung + 1} · 基础间隔{" "}
                {item.base_interval_days} 天
              </Text>
            </Group>

            <Text size="sub" c="dimmed">
              {taskInstruction(item)}
            </Text>

            {item.task === "redo" ? (
              <Text size="md" component="div">
                <MathText text={item.problem_text || "（题目文本缺失）"} />
              </Text>
            ) : item.quiz ? (
              <QuizQuestionCard
                question={item.quiz}
                answer={answers[item.schedule_id] ?? ""}
                onAnswer={(value) =>
                  setAnswers((previous) => ({
                    ...previous,
                    [item.schedule_id]: value,
                  }))
                }
                disabled={busyId !== null}
              />
            ) : (
              <Alert color="orange" variant="light">
                取题失败：请刷新到期任务。
              </Alert>
            )}

            <Group>
              {item.task === "quiz" && !formulaFallback[item.schedule_id] ? (
                <Button
                  onClick={() => void finishQuiz(item)}
                  loading={busyId === item.schedule_id}
                  disabled={busyId !== null}
                >
                  提交答案（服务端判分）
                </Button>
              ) : item.task === "quiz" ? (
                <>
                  <Text size="sub" c="orange">
                    {FORMULA_FALLBACK_MESSAGE}
                  </Text>
                  <Button
                    color="green"
                    onClick={() => void finishQuizSelfEval(item, true)}
                    loading={busyId === item.schedule_id}
                    disabled={busyId !== null}
                  >
                    做对了
                  </Button>
                  <Button
                    color="red"
                    variant="light"
                    onClick={() => void finishQuizSelfEval(item, false)}
                    loading={busyId === item.schedule_id}
                    disabled={busyId !== null}
                  >
                    没做对
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    color="green"
                    onClick={() => void finishSelfEval(item, true)}
                    loading={busyId === item.schedule_id}
                    disabled={busyId !== null}
                  >
                    对照卷面：做对了
                  </Button>
                  <Button
                    color="red"
                    variant="light"
                    onClick={() => void finishSelfEval(item, false)}
                    loading={busyId === item.schedule_id}
                    disabled={busyId !== null}
                  >
                    没做对
                  </Button>
                </>
              )}
            </Group>

            <ExplanationSlot mistakeId={item.mistake_id} />
            <PrerequisiteTree topicId={item.primary_topic_id} />
          </Stack>
        </Card>
      ))}

      {recitationDue && recitationDue.due_total > 0 && (
        <Card withBorder>
          <Group justify="space-between" align="center" wrap="wrap">
            <Stack gap={2}>
              <Text fw={600}>今日背诵 {recitationDue.due_total} 条</Text>
              <Text size="sub" c="dimmed">
                排在考核任务之后：背完到背诵页自评，不占复习上限。
              </Text>
            </Stack>
            <Button variant="light" onClick={() => navigate("/recitations")}>
              去背诵
            </Button>
          </Group>
        </Card>
      )}

      <Divider my="sm" />

      {!parentUnlocked && (
        <Alert color="gray" variant="light" title="手动组卷属于家长操作">
          在右上角「家长区」输入 PIN 解锁后可组卷；孩子的到期复习与考核不受影响。
        </Alert>
      )}

      {parentUnlocked && (
      <Card withBorder>
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap">
            <Text fw={600}>手动组卷（选知识点 → 出 1..N 题）</Text>
            <Text size="sub" c="dimmed">
              结果计入该知识点掌握度，不新建错题
            </Text>
          </Group>
          <Group align="flex-end" wrap="wrap">
            <div style={{ flex: "1 1 320px", minWidth: 260 }}>
              <QuizTopicPicker value={topicId} onChange={setTopicId} />
            </div>
            <Select
              label="题量"
              data={["1", "2", "3", "4", "5"]}
              value={paperCount}
              onChange={(value) => setPaperCount(value ?? "1")}
              w={100}
            />
            <Button
              onClick={() => void drawPaper()}
              loading={paperBusy}
              disabled={!topicId}
            >
              抽题
            </Button>
          </Group>

          {paperError && (
            <Alert color="red" variant="light">
              {paperError}
            </Alert>
          )}

          {paper && (
            <Stack gap="sm">
              <Group gap="xs" wrap="wrap">
                <Text size="sub" c="dimmed">
                  知识点 {paper.topic_id} · seed {paper.seed} · 可答题{" "}
                  {paper.answerable_total}/{paper.pool_total}
                </Text>
                {paper.coverage === "thin" && (
                  <Badge color="yellow" variant="light">
                    该学科题库覆盖偏薄
                  </Badge>
                )}
                {paper.shortfall && (
                  <Badge color="orange" variant="light">
                    题库不足，只出 {paper.items.length} 题
                  </Badge>
                )}
                {paper.items.length > 0 && !paper.bank_gap && (
                  <Button
                    size="compact-sm"
                    variant="light"
                    onClick={() =>
                      navigate(
                        `/print/paper?topic_id=${encodeURIComponent(paper.topic_id)}&count=${paper.count}&seed=${paper.seed}`,
                      )
                    }
                  >
                    导出练习卷
                  </Button>
                )}
              </Group>
              {paper.bank_gap || paper.items.length === 0 ? (
                <Alert color="gray" variant="light">
                  该知识点题库缺口，抽不出题；请改用错题原题重做。
                </Alert>
              ) : (
                <>
                  {paper.items.map((question, index) => {
                    const status = paperStatus(question);
                    const entry = paperAnswers[question.question_id];
                    const isFallback =
                      status?.formula_fallback === true &&
                      status.status === "uncertain";
                    return (
                      <Stack key={question.question_id} gap={6}>
                        <QuizQuestionCard
                          question={question}
                          index={index}
                          answer={entry?.answer ?? ""}
                          onAnswer={(value) =>
                            setPaperAnswer(question.question_id, value)
                          }
                          disabled={paperResult !== null}
                        />
                        {(question.mode === "self_eval" || isFallback) && (
                          <Group gap="xs">
                            <Text size="sub" c={isFallback ? "orange" : "dimmed"}>
                              {isFallback
                                ? FORMULA_FALLBACK_MESSAGE
                                : "纸上完成，自评："}
                            </Text>
                            <Button
                              size="compact-sm"
                              color="green"
                              variant={
                                entry?.correct === true ? "filled" : "light"
                              }
                              onClick={() =>
                                setPaperVerdict(question.question_id, true)
                              }
                              disabled={paperResult !== null && !isFallback}
                            >
                              做对了
                            </Button>
                            <Button
                              size="compact-sm"
                              color="red"
                              variant={
                                entry?.correct === false ? "filled" : "light"
                              }
                              onClick={() =>
                                setPaperVerdict(question.question_id, false)
                              }
                              disabled={paperResult !== null && !isFallback}
                            >
                              没做对
                            </Button>
                          </Group>
                        )}
                        {status && (
                          <Group gap={6}>
                            <Badge
                              color={PAPER_STATUS[status.status].color}
                              variant="light"
                            >
                              {PAPER_STATUS[status.status].label}
                            </Badge>
                            <Text size="sub" c="dimmed">
                              {status.replayed
                                ? "已提交过，按记录回放"
                                : status.mode === "system" &&
                                    !status.formula_fallback
                                  ? "服务端判分"
                                  : "学生自评"}
                            </Text>
                          </Group>
                        )}
                      </Stack>
                    );
                  })}
                  {paperResult && paperPendingFallback ? (
                    <Group>
                      <Button
                        onClick={() => void submitPaper()}
                        loading={paperBusy}
                      >
                        提交自评
                      </Button>
                      <Text size="sub" c="dimmed">
                        公式题系统未判定，请在上面自评后提交；其余题已记录。
                      </Text>
                    </Group>
                  ) : paperResult ? (
                    <Group>
                      <Badge color="green" variant="light">
                        答对 {paperResult.correct}
                      </Badge>
                      <Badge color="red" variant="light">
                        答错 {paperResult.wrong}
                      </Badge>
                      <Button
                        size="compact-sm"
                        variant="light"
                        onClick={() => void drawPaper()}
                        loading={paperBusy}
                      >
                        再抽一张
                      </Button>
                    </Group>
                  ) : (
                    <Group>
                      <Button
                        onClick={() => void submitPaper()}
                        loading={paperBusy}
                      >
                        提交本卷
                      </Button>
                      <Text size="sub" c="dimmed">
                        留空的题会跳过；提交后同 seed 重放同一张卷。
                      </Text>
                    </Group>
                  )}
                </>
              )}
            </Stack>
          )}
        </Stack>
      </Card>
      )}
    </Stack>
  );
}
