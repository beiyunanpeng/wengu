"""P1-7a 复习排期服务：用户触发、事实可重放、写入幂等。

事实源只有两类 learning_events：
- review_scheduled（仅首次排期）记录 subject/ladder/mastery 与初始到期日；
- attempt_correct / attempt_wrong 且 payload.kind="review" 记录每次复习结果。

ReviewState 不落库：derive_review_state() 从 initial_state() 起逐条调用
review_policy.decide() 重放事件；review_schedules 只是派生排期快照，完成前会校验
rung 与重放结果一致。P1-7c 的自动排复习不在本模块开启，schedule_initial() 只由
用户确认 wrong 触发。
"""

from __future__ import annotations

import contextlib
import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime, timedelta
from typing import Any, Literal

from sqlalchemy import and_, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.subjects import valid_subject_names
from app.core.runtime_config import (
    MAX_DAILY_REVIEW_LIMIT,
    daily_review_limit,
    exam_day_limit_factor,
)
from app.judge.normalize import judge_answer
from app.models import (
    Attempt,
    CalendarEvent,
    GradingResult,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    MistakeVersion,
    ProblemBankItem,
    ReviewSchedule,
)
from app.models.mistakes import MISTAKE_ACTIVE
from app.seed.bank import BankQuestion, QuestionBank
from app.services.bank import (
    AnswerMode,
    BankPick,
    Coverage,
    find_same_type,
    get_runtime_bank,
)
from app.services.events import record_event
from app.services.recompute import (
    ATTEMPT_CORRECT,
    ATTEMPT_WRONG,
    mastery,
)
from app.services.recompute import (
    Event as RecomputeEvent,
)
from app.services.review_policy import (
    ReviewState,
    canonical_subject,
    decide,
    initial_state,
    ladder_for,
    mastery_state,
    review_interval,
)

REVIEW_SCHEDULED = "review_scheduled"
REVIEW_DEFERRED = "review_deferred"
REVIEW_EVENT_KIND = "review"
REVIEW_ATTEMPT_KIND = "review"
MAX_DEFER_DAYS = 30
# P8-41 / P9-2：考试日、作业截止日临近 N 天内（含当天）该学科到期项置顶展示。
# 常量而非运行时配置（保持零配置面）；N 值经审核方确认，如要可配再另票。
PIN_WITHIN_DAYS = 3

AttemptSource = Literal["student_self", "system_quiz"]
DueTask = Literal["quiz", "self_eval", "redo"]
QuizVerdict = Literal["correct", "wrong"]

FORMULA_FALLBACK_MESSAGE = "公式题：系统未自动判定，请自评或家长核对"


class ReviewError(Exception):
    pass


class ReviewNotFound(ReviewError):
    pass


class ReviewConflict(ReviewError):
    pass


class ReviewStateError(ReviewError):
    pass


class ReviewSubjectError(ReviewError):
    pass


class ReviewSubjectMissing(ReviewSubjectError):
    pass


class ReviewSubjectUnsupported(ReviewSubjectError):
    pass


class ReviewQuizError(ReviewError):
    pass


class ReviewQuizUnavailable(ReviewQuizError):
    """该错题没有可用同类题 / 已按原题重做完成，不能走考核提交。"""


class ReviewQuizStale(ReviewQuizError):
    """客户端看到的题与当前题库选择不一致（题库热更新），必须刷新。"""


class ReviewQuizInvalid(ReviewQuizError):
    """提交内容不完整（缺作答 / 解答大题缺自评）。"""


class ReviewQuizUncertain(ReviewQuizError):
    """judgeAnswer 无法确定（占位符等），绝不猜对错。"""


class ReviewQuizFormulaFallback(ReviewQuizUncertain):
    """公式题超出受限子集/不可判：降级卷面自评，需客户端回传 correct，绝不猜对错。"""


@dataclass(frozen=True)
class ReviewFact:
    correct: bool
    completed_on: date
    mastery: float


@dataclass(frozen=True)
class ReviewHistory:
    state: ReviewState
    ladder: tuple[int, ...]


@dataclass(frozen=True)
class DeferDayResult:
    """整天顺延结果：只报事实数量，不改任何排期算法。"""

    target: date
    days: int
    next_date: date
    deferred_ids: tuple[int, ...]
    unchanged_ids: tuple[int, ...]


@dataclass(frozen=True)
class QuizFact:
    """完成事件里记录的考核信息（服务端判分结果），用于幂等回放。"""

    question_id: str
    topic_id: str | None
    mode: AnswerMode
    verdict: QuizVerdict
    verify_status: str | None
    formula_fallback: bool = False


@dataclass(frozen=True)
class CompleteResult:
    mistake_id: int
    schedule_id: int
    attempt_id: int
    graduated: bool
    state: ReviewState
    mastery: float
    interval_days: int | None
    due_on: date | None
    next_schedule: ReviewSchedule | None
    correct: bool
    source: str = "student_self"
    quiz: QuizFact | None = None


@dataclass(frozen=True)
class ReviewQuizResult:
    completion: CompleteResult
    question: BankQuestion
    mode: AnswerMode
    verdict: QuizVerdict
    seed: int
    pool_size: int
    formula_fallback: bool = False


@dataclass(frozen=True)
class ReviveInfo:
    """毕业态复活入口只读信息：是否可复活 + 当前状态 + 可选同类题。"""

    mistake_id: int
    graduated: bool
    state: ReviewState
    quiz: BankPick | None


@dataclass(frozen=True)
class ReviveResult:
    """复活写入结果：新开一条 rung=0 的复习周期，不新建错题。"""

    mistake_id: int
    revived_from_schedule_id: int
    attempt_id: int
    schedule: ReviewSchedule
    state: ReviewState
    mastery: float
    interval_days: int
    due_on: date
    source: str
    quiz: QuizFact | None = None


@dataclass(frozen=True)
class DueReview:
    schedule: ReviewSchedule
    mistake: Mistake
    problem_text: str | None
    primary_topic_id: str | None
    task: DueTask
    coverage: Coverage
    bank_gap: bool
    seed: int
    quiz: BankPick | None
    coverage_hint: str | None
    # 派生学科（_resolve_subject 权威源；self_eval/redo 无 quiz 也覆盖）
    subject: str | None


@dataclass(frozen=True)
class DueQueue:
    """到期队列快照：只读、不落库；`items` 已按每日上限截断。"""

    items: tuple[DueReview, ...]
    due_total: int
    today_completed: int
    daily_limit: int
    exam_today: bool = False

    @property
    def returned(self) -> int:
        return len(self.items)


async def _get_mistake(session: AsyncSession, mistake_id: int) -> Mistake:
    mistake = await session.get(Mistake, mistake_id)
    if mistake is None:
        raise ReviewNotFound("错题不存在")
    return mistake


async def _latest_version(
    session: AsyncSession, mistake_id: int
) -> MistakeVersion:
    version = (
        await session.execute(
            select(MistakeVersion)
            .where(MistakeVersion.mistake_id == mistake_id)
            .order_by(MistakeVersion.version.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if version is None:
        raise ReviewStateError("错题内容版本缺失")
    return version


async def _schedule_by_id(
    session: AsyncSession, mistake_id: int, schedule_id: int
) -> ReviewSchedule:
    schedule = await session.get(ReviewSchedule, schedule_id)
    if schedule is None or schedule.mistake_id != mistake_id:
        raise ReviewNotFound("排期不存在")
    return schedule


async def _open_schedule(
    session: AsyncSession, mistake_id: int
) -> ReviewSchedule | None:
    rows = (
        await session.scalars(
            select(ReviewSchedule)
            .where(
                ReviewSchedule.mistake_id == mistake_id,
                ReviewSchedule.completed_at.is_(None),
            )
            .order_by(ReviewSchedule.id)
        )
    ).all()
    if len(rows) > 1:
        raise ReviewStateError("同一错题存在多条未完成排期")
    return rows[0] if rows else None


async def _schedule_for_event(
    session: AsyncSession, event_id: int
) -> ReviewSchedule | None:
    return (
        await session.execute(
            select(ReviewSchedule).where(ReviewSchedule.source_event_id == event_id)
        )
    ).scalar_one_or_none()


async def _insert_schedule(
    session: AsyncSession, schedule: ReviewSchedule
) -> ReviewSchedule:
    """唯一索引兜底：重试/并发命中时返回已有排期。"""

    try:
        async with session.begin_nested():
            session.add(schedule)
            await session.flush()
        return schedule
    except IntegrityError:
        existing = await _schedule_for_event(session, schedule.source_event_id)
        if existing is None:
            existing = await _open_schedule(session, schedule.mistake_id)
        if existing is None:
            raise
        return existing


def _decode_payload(event: LearningEvent) -> dict[str, Any]:
    if not event.payload:
        raise ReviewStateError("复习事件缺少 payload")
    try:
        data = json.loads(event.payload)
    except (TypeError, json.JSONDecodeError) as exc:
        raise ReviewStateError("复习事件 payload 非法") from exc
    if not isinstance(data, dict):
        raise ReviewStateError("复习事件 payload 必须是对象")
    return data


def _confirmed_concepts(version: MistakeVersion) -> tuple[int, ...]:
    if version.confirmed_by is None:
        return ()
    try:
        raw = json.loads(version.confirmed_concept_ids_json)
    except (TypeError, json.JSONDecodeError):
        return ()
    if not isinstance(raw, list):
        return ()
    return tuple(
        sorted(
            {
                item
                for item in raw
                if isinstance(item, int) and not isinstance(item, bool)
            }
        )
    )


def _category_id(version: MistakeVersion) -> str | None:
    if version.confirmed_by is not None:
        return version.confirmed_category_id
    return version.suggested_category_id


async def _resolve_subject(
    session: AsyncSession,
    mistake: Mistake,
    version: MistakeVersion,
    *,
    subject_hint: str | None = None,
) -> tuple[str, str]:
    grading = await session.get(GradingResult, mistake.source_grading_id)
    if grading is not None and grading.problem_bank_id is not None:
        item = await session.get(ProblemBankItem, grading.problem_bank_id)
        if item is not None and item.subject.strip():
            return item.subject.strip(), "problem_bank"

    category_id = _category_id(version)
    if category_id:
        seed = await session.get(KnowledgeSeed, category_id)
        if seed is not None and seed.subject.strip():
            source = (
                "confirmed_category"
                if version.confirmed_by is not None
                else "suggested_category"
            )
            return seed.subject.strip(), source

    # 未确认主考点时，用转录草稿自带的学科定阶梯（只决定复习节奏，不等于挂知识点）
    hint = (subject_hint or "").strip()
    if hint:
        # P8-30：校验集合与 /api/subjects 同一 manifest 派生；道法归并为道德与法治。
        canonical = canonical_subject(hint, await valid_subject_names(session))
        if canonical is not None:
            return canonical, "source_subject"

    raise ReviewSubjectMissing(
        "无法确定学科，未创建错题与复习排期："
        "请先关联题库题目或补全知识点分类后重试"
    )


async def _ladder_for_subject(
    session: AsyncSession, subject: str
) -> tuple[int, ...]:
    try:
        return ladder_for(subject, await valid_subject_names(session))
    except ValueError as exc:
        raise ReviewSubjectUnsupported(
            f"{exc}；未创建错题与复习排期"
        ) from None


async def _mastery_for(
    session: AsyncSession, concept_ids: Sequence[int]
) -> float:
    if not concept_ids:
        return 0.0
    rows = (await session.scalars(select(LearningEvent))).all()
    events = [
        RecomputeEvent(
            type=row.type,
            actor=row.actor,
            mistake_id=row.mistake_id,
            payload=row.payload,
            occurred_at=row.occurred_at,
        )
        for row in rows
    ]
    return min(mastery(events, concept_id) for concept_id in concept_ids)


def _ladder_from_event(event: LearningEvent) -> tuple[int, ...]:
    payload = _decode_payload(event)
    raw = payload.get("ladder")
    if (
        not isinstance(raw, list)
        or not raw
        or any(
            isinstance(step, bool) or not isinstance(step, int) or step < 1
            for step in raw
        )
    ):
        raise ReviewStateError("首次排期事件 ladder 非法")
    return tuple(raw)


def _review_fact(event: LearningEvent) -> ReviewFact | None:
    payload = _decode_payload(event)
    if payload.get("kind") != REVIEW_EVENT_KIND:
        return None
    correct = payload.get("correct")
    if not isinstance(correct, bool):
        raise ReviewStateError("复习事件缺少 correct")
    raw_date = payload.get("completed_on")
    if not isinstance(raw_date, str):
        raise ReviewStateError("复习事件缺少 completed_on")
    try:
        completed_on = date.fromisoformat(raw_date)
    except ValueError:
        raise ReviewStateError("复习事件 completed_on 非法") from None
    raw_mastery = payload.get("mastery", 0.0)
    if isinstance(raw_mastery, bool) or not isinstance(
        raw_mastery, int | float
    ):
        raise ReviewStateError("复习事件 mastery 非法")
    return ReviewFact(
        correct=correct,
        completed_on=completed_on,
        mastery=float(raw_mastery),
    )


def replay_review_state(
    facts: Sequence[ReviewFact], ladder: tuple[int, ...]
) -> ReviewState:
    """纯重放：同 facts + ladder 必得同 state。

    U3（P8-43）：毕业后仅允许新的答错事件（复活：重开 rung=0 新周期）；
    毕业后出现答对完成事件仍是数据损坏（已毕业无排期不该有完成事件），仍抛错。
    """

    state = initial_state()
    for fact in facts:
        if mastery_state(state) == "graduated" and fact.correct:
            raise ReviewStateError("毕业后仍有复习事件")
        try:
            decision = decide(
                state,
                correct=fact.correct,
                completed_on=fact.completed_on,
                mastery=fact.mastery,
                ladder=ladder,
            )
        except ValueError as exc:
            raise ReviewStateError(str(exc)) from None
        state = decision.state
    return state


async def _load_history(
    session: AsyncSession, mistake_id: int
) -> ReviewHistory:
    init = (
        await session.execute(
            select(LearningEvent)
            .where(
                LearningEvent.mistake_id == mistake_id,
                LearningEvent.type == REVIEW_SCHEDULED,
            )
            .order_by(LearningEvent.id.desc())
            .limit(1)
        )
    ).scalar_one_or_none()
    if init is None:
        raise ReviewStateError("错题缺少首次排期事件")
    ladder = _ladder_from_event(init)

    events = (
        await session.scalars(
            select(LearningEvent)
            .where(
                LearningEvent.mistake_id == mistake_id,
                LearningEvent.type.in_((ATTEMPT_CORRECT, ATTEMPT_WRONG)),
                LearningEvent.id > init.id,
            )
            .order_by(LearningEvent.occurred_at, LearningEvent.id)
        )
    ).all()
    facts = []
    for event in events:
        fact = _review_fact(event)
        if fact is not None:
            facts.append(fact)
    return ReviewHistory(state=replay_review_state(facts, ladder), ladder=ladder)


async def derive_review_state(
    session: AsyncSession, mistake_id: int
) -> ReviewState:
    """当前复习状态 = 首次排期后的复习作答事件重放结果（不读易变列）。"""

    return (await _load_history(session, mistake_id)).state


async def schedule_initial(
    session: AsyncSession,
    mistake_id: int,
    completed_on: date,
    *,
    actor: Literal["student", "parent"] = "student",
    now: datetime | None = None,
    subject_hint: str | None = None,
) -> ReviewSchedule:
    """用户确认 wrong 后建首次排期；同一错题最多一次。

    首次排期不调用 decide(correct=False)：initial_state() 的 times_wrong=1 已经
    代表首次答错，再消费一次会把同一事实计两遍。首次到期日直接用
    review_interval(第一档, mastery, times_wrong=1) 计算。
    """

    if actor not in ("student", "parent"):
        raise ReviewConflict("只有 student/parent 可以排复习")
    mistake = await _get_mistake(session, mistake_id)
    if mistake.status != MISTAKE_ACTIVE:
        raise ReviewConflict("已作废错题不能排复习")

    existing = (
        await session.execute(
            select(ReviewSchedule)
            .where(ReviewSchedule.mistake_id == mistake_id)
            .order_by(ReviewSchedule.id)
            .limit(1)
        )
    ).scalar_one_or_none()
    if existing is not None:
        return existing

    version = await _latest_version(session, mistake_id)
    subject, subject_source = await _resolve_subject(
        session, mistake, version, subject_hint=subject_hint
    )
    ladder = await _ladder_for_subject(session, subject)
    mastery_value = await _mastery_for(
        session, _confirmed_concepts(version)
    )

    state = initial_state()
    base_days = ladder[state.rung]
    interval = review_interval(
        base_days, mastery=mastery_value, times_wrong=state.times_wrong
    )
    due_on = completed_on + timedelta(days=interval)
    moment = now or datetime.now(UTC)

    event, _ = await record_event(
        session,
        REVIEW_SCHEDULED,
        actor,
        idempotency_key=f"review:schedule:{mistake_id}:init",
        mistake_id=mistake_id,
        payload={
            "mistake_id": mistake_id,
            "kind": "initial",
            "subject": subject,
            "subject_source": subject_source,
            "ladder": list(ladder),
            "ladder_source": subject_source,
            "mastery": mastery_value,
            "rung": state.rung,
            "times_wrong": state.times_wrong,
            "trailing_correct": state.trailing_correct,
            "base_interval_days": base_days,
            "interval_days": interval,
            "due_on": due_on.isoformat(),
            "trigger": "user_confirmed_wrong",
        },
    )

    schedule = await _schedule_for_event(session, event.id)
    if schedule is not None:
        return schedule

    payload = _decode_payload(event)
    event_due = payload.get("due_on")
    if isinstance(event_due, str):
        with contextlib.suppress(ValueError):
            due_on = date.fromisoformat(event_due)
    event_rung = payload.get("rung")
    event_base = payload.get("base_interval_days")
    if isinstance(event_rung, int) and not isinstance(event_rung, bool):
        state = ReviewState(
            rung=event_rung,
            times_wrong=state.times_wrong,
            trailing_correct=state.trailing_correct,
        )
    if isinstance(event_base, int) and not isinstance(event_base, bool):
        base_days = event_base

    schedule = ReviewSchedule(
        mistake_id=mistake_id,
        rung=state.rung,
        base_interval_days=base_days,
        due_date=due_on,
        source_event_id=event.id,
        created_at=moment,
    )
    return await _insert_schedule(session, schedule)


def replay_due_date(base_due: date, defer_days: Sequence[int]) -> date:
    """到期日重放：基准日 + 依次叠加顺延天数（纯函数，同输入必同输出）。"""

    current = base_due
    for days in defer_days:
        if (
            isinstance(days, bool)
            or not isinstance(days, int)
            or not 1 <= days <= MAX_DEFER_DAYS
        ):
            raise ReviewStateError("顺延事件 defer_days 非法")
        current = current + timedelta(days=days)
    return current


def _defer_days_for_schedule(
    event: LearningEvent, schedule_id: int
) -> int | None:
    payload = _decode_payload(event)
    if payload.get("schedule_id") != schedule_id:
        return None
    days = payload.get("defer_days")
    if (
        isinstance(days, bool)
        or not isinstance(days, int)
        or not 1 <= days <= MAX_DEFER_DAYS
    ):
        raise ReviewStateError("顺延事件 defer_days 非法")
    return days


async def derive_due_date(
    session: AsyncSession, schedule: ReviewSchedule
) -> date:
    """当前到期日 = 来源事件 due_on 叠加本排期的顺延事件（可整体重算）。"""

    source = await session.get(LearningEvent, schedule.source_event_id)
    if source is None:
        raise ReviewStateError("排期缺少来源事件")
    payload = _decode_payload(source)
    raw = payload.get("due_on")
    if not isinstance(raw, str):
        raise ReviewStateError("排期来源事件缺少 due_on")
    try:
        base_due = date.fromisoformat(raw)
    except ValueError:
        raise ReviewStateError("排期来源事件 due_on 非法") from None

    events = (
        await session.scalars(
            select(LearningEvent)
            .where(
                LearningEvent.type == REVIEW_DEFERRED,
                LearningEvent.mistake_id == schedule.mistake_id,
            )
            .order_by(LearningEvent.id)
        )
    ).all()
    days = [
        value
        for event in events
        if (value := _defer_days_for_schedule(event, schedule.id)) is not None
    ]
    return replay_due_date(base_due, days)


async def _record_schedule_deferral(
    session: AsyncSession,
    schedule: ReviewSchedule,
    target: date,
    days: int,
    actor: Literal["student", "parent"],
) -> bool:
    expected = target + timedelta(days=days)
    _, created = await record_event(
        session,
        REVIEW_DEFERRED,
        actor,
        idempotency_key=(
            f"review:defer:{schedule.id}:{target.isoformat()}:{days}"
        ),
        mistake_id=schedule.mistake_id,
        payload={
            "mistake_id": schedule.mistake_id,
            "schedule_id": schedule.id,
            "kind": "whole_day",
            "defer_from": target.isoformat(),
            "defer_days": days,
            "defer_to": expected.isoformat(),
        },
    )
    derived = await derive_due_date(session, schedule)
    if derived != expected:
        raise ReviewStateError("顺延事件与到期日推导不一致")
    schedule.due_date = derived
    await session.flush()
    return created


async def defer_day(
    session: AsyncSession,
    target: date,
    *,
    days: int = 1,
    actor: Literal["student", "parent"] = "student",
) -> DeferDayResult:
    """把指定日到期的未完成复习计划整体顺延 N 天（只写事件，投影可重算）。

    窄版边界（D22=C）：只按整天整体顺延，不做单条挪日期、不接受手工排期。
    幂等键含 (排期, 原到期日, 天数)：同批次重复请求不产生第二条事件。
    """

    if actor not in ("student", "parent"):
        raise ReviewConflict("只有 student/parent 可以顺延复习计划")
    if (
        isinstance(days, bool)
        or not isinstance(days, int)
        or not 1 <= days <= MAX_DEFER_DAYS
    ):
        raise ReviewConflict(f"顺延天数必须在 1–{MAX_DEFER_DAYS} 之间")

    rows = (
        await session.scalars(
            select(ReviewSchedule)
            .join(Mistake, Mistake.id == ReviewSchedule.mistake_id)
            .where(
                ReviewSchedule.completed_at.is_(None),
                ReviewSchedule.due_date == target,
                Mistake.status == MISTAKE_ACTIVE,
            )
            .order_by(ReviewSchedule.id)
        )
    ).all()

    deferred_ids: list[int] = []
    unchanged_ids: list[int] = []
    for schedule in rows:
        created = await _record_schedule_deferral(
            session, schedule, target, days, actor
        )
        if created:
            deferred_ids.append(schedule.id)
        else:
            unchanged_ids.append(schedule.id)

    return DeferDayResult(
        target=target,
        days=days,
        next_date=target + timedelta(days=days),
        deferred_ids=tuple(deferred_ids),
        unchanged_ids=tuple(unchanged_ids),
    )


def _state_from_payload(payload: dict[str, Any]) -> ReviewState:
    values: list[int] = []
    for key in ("rung_after", "times_wrong_after", "trailing_correct_after"):
        value = payload.get(key)
        if isinstance(value, bool) or not isinstance(value, int) or value < 0:
            raise ReviewStateError(f"完成事件缺少 {key}")
        values.append(value)
    return ReviewState(*values)


def _date_from_payload(value: Any) -> date | None:
    if value is None:
        return None
    if not isinstance(value, str):
        raise ReviewStateError("完成事件日期非法")
    try:
        return date.fromisoformat(value)
    except ValueError:
        raise ReviewStateError("完成事件日期非法") from None


def _mastery_from_payload(payload: dict[str, Any]) -> float:
    value = payload.get("mastery", 0.0)
    if isinstance(value, bool) or not isinstance(value, int | float):
        raise ReviewStateError("完成事件 mastery 非法")
    return float(value)


def _correct_from_payload(payload: dict[str, Any]) -> bool:
    value = payload.get("correct")
    if not isinstance(value, bool):
        raise ReviewStateError("完成事件缺少 correct")
    return value


def _quiz_fact(payload: dict[str, Any]) -> QuizFact | None:
    question_id = payload.get("quiz_question_id")
    if question_id is None:
        return None
    if not isinstance(question_id, str) or not question_id:
        raise ReviewStateError("考核事件 quiz_question_id 非法")
    mode = payload.get("quiz_mode")
    verdict = payload.get("quiz_verdict")
    if mode not in ("system", "self_eval") or verdict not in ("correct", "wrong"):
        raise ReviewStateError("考核事件 quiz_mode/quiz_verdict 非法")
    topic_id = payload.get("quiz_topic_id")
    if topic_id is not None and not isinstance(topic_id, str):
        raise ReviewStateError("考核事件 quiz_topic_id 非法")
    verify_status = payload.get("quiz_verify_status")
    if verify_status is not None and not isinstance(verify_status, str):
        raise ReviewStateError("考核事件 quiz_verify_status 非法")
    return QuizFact(
        question_id=question_id,
        topic_id=topic_id,
        mode=mode,
        verdict=verdict,
        verify_status=verify_status,
        formula_fallback=bool(payload.get("formula_fallback", False)),
    )


async def _completed_result(
    session: AsyncSession,
    *,
    schedule: ReviewSchedule,
    event: LearningEvent,
) -> CompleteResult:
    payload = _decode_payload(event)
    if payload.get("kind") != REVIEW_EVENT_KIND:
        raise ReviewStateError("排期完成事件类型不匹配")
    attempt = (
        await session.execute(
            select(Attempt).where(Attempt.learning_event_id == event.id)
        )
    ).scalar_one_or_none()
    if attempt is None:
        raise ReviewStateError("排期完成事件缺少 attempts 记录")
    next_schedule = await _schedule_for_event(session, event.id)
    graduated = payload.get("graduated")
    if not isinstance(graduated, bool):
        raise ReviewStateError("完成事件缺少 graduated")
    if graduated and next_schedule is not None:
        raise ReviewStateError("已毕业但存在下一次排期")
    if not graduated and next_schedule is None:
        raise ReviewStateError("未毕业但缺少下一次排期")
    interval = payload.get("interval_days")
    interval_days = (
        interval
        if isinstance(interval, int) and not isinstance(interval, bool)
        else None
    )
    return CompleteResult(
        mistake_id=schedule.mistake_id,
        schedule_id=schedule.id,
        attempt_id=attempt.id,
        graduated=graduated,
        state=_state_from_payload(payload),
        mastery=_mastery_from_payload(payload),
        interval_days=interval_days,
        due_on=_date_from_payload(payload.get("due_on")),
        next_schedule=next_schedule,
        correct=_correct_from_payload(payload),
        source=attempt.source,
        quiz=_quiz_fact(payload),
    )


async def complete_attempt(
    session: AsyncSession,
    mistake_id: int,
    *,
    schedule_id: int,
    correct: bool,
    completed_on: date,
    actor: Literal["student", "parent"] = "student",
    source: AttemptSource = "student_self",
    now: datetime | None = None,
    extra_payload: Mapping[str, Any] | None = None,
) -> CompleteResult:
    """完成一次复习：写 attempt 事件 + attempts 行 + 下一次排期（毕业则不写）。

    `source` 只打标签（student_self 原题重做自评 / system_quiz 系统判考核），
    MVP 两者在掌握度里各计 1 次，暂不加权。`extra_payload` 只允许追加考核溯源
    字段（题目 id/模式/判分结论），核心字段由本函数覆盖，客户端无法借此改写事实。
    """

    if actor not in ("student", "parent"):
        raise ReviewConflict("只有 student/parent 可以完成复习")
    if source not in ("student_self", "system_quiz"):
        raise ReviewConflict("source 只能是 student_self 或 system_quiz")
    mistake = await _get_mistake(session, mistake_id)
    if mistake.status != MISTAKE_ACTIVE:
        raise ReviewConflict("已作废错题不能完成复习")
    schedule = await _schedule_by_id(session, mistake_id, schedule_id)
    event_key = f"review:attempt:{schedule.id}"
    existing_event = (
        await session.execute(
            select(LearningEvent).where(
                LearningEvent.idempotency_key == event_key
            )
        )
    ).scalar_one_or_none()

    if schedule.completed_at is not None or existing_event is not None:
        if existing_event is None:
            raise ReviewStateError("排期已完成但缺少完成事件")
        if schedule.completed_at is None:
            raise ReviewStateError("完成事件已存在但排期未完成")
        return await _completed_result(
            session, schedule=schedule, event=existing_event
        )

    history = await _load_history(session, mistake_id)
    if history.state.rung != schedule.rung:
        raise ReviewStateError("排期档位与事件重放不一致")
    version = await _latest_version(session, mistake_id)
    concept_ids = _confirmed_concepts(version)
    mastery_value = await _mastery_for(session, concept_ids)
    try:
        decision = decide(
            history.state,
            correct=correct,
            completed_on=completed_on,
            mastery=mastery_value,
            ladder=history.ladder,
        )
    except ValueError as exc:
        raise ReviewStateError(str(exc)) from None

    moment = now or datetime.now(UTC)
    payload: dict[str, Any] = {
        **dict(extra_payload or {}),
        "mistake_id": mistake_id,
        "kind": REVIEW_EVENT_KIND,
        "schedule_id": schedule.id,
        "correct": correct,
        "completed_on": completed_on.isoformat(),
        "mastery": mastery_value,
        "source": source,
        "concept_ids": list(concept_ids),
        "rung_before": history.state.rung,
        "times_wrong_before": history.state.times_wrong,
        "trailing_correct_before": history.state.trailing_correct,
        "rung_after": decision.state.rung,
        "times_wrong_after": decision.state.times_wrong,
        "trailing_correct_after": decision.state.trailing_correct,
        "base_interval_days": decision.base_days,
        "interval_days": decision.interval_days,
        "due_on": (
            decision.due_on.isoformat()
            if decision.due_on is not None
            else None
        ),
        "graduated": decision.graduated,
    }
    event, created = await record_event(
        session,
        ATTEMPT_CORRECT if correct else ATTEMPT_WRONG,
        actor,
        idempotency_key=event_key,
        mistake_id=mistake_id,
        payload=payload,
    )
    if not created:
        await session.refresh(schedule)
        if schedule.completed_at is None:
            raise ReviewStateError("完成事件已存在但排期未完成")
        return await _completed_result(
            session, schedule=schedule, event=event
        )

    attempt = Attempt(
        mistake_id=mistake_id,
        learning_event_id=event.id,
        kind=REVIEW_ATTEMPT_KIND,
        source=source,
        answer_text=None,
        is_correct=correct,
        created_at=moment,
    )
    session.add(attempt)
    await session.flush()

    schedule.completed_attempt_id = attempt.id
    schedule.completed_at = moment
    await session.flush()

    next_schedule: ReviewSchedule | None = None
    if not decision.graduated:
        if decision.due_on is None:
            raise ReviewStateError("未毕业但缺少下一次到期日")
        next_schedule = ReviewSchedule(
            mistake_id=mistake_id,
            rung=decision.state.rung,
            base_interval_days=decision.base_days,
            due_date=decision.due_on,
            source_event_id=event.id,
            created_at=moment,
        )
        next_schedule = await _insert_schedule(session, next_schedule)

    return CompleteResult(
        mistake_id=mistake_id,
        schedule_id=schedule.id,
        attempt_id=attempt.id,
        graduated=decision.graduated,
        state=decision.state,
        mastery=mastery_value,
        interval_days=decision.interval_days,
        due_on=decision.due_on,
        next_schedule=next_schedule,
        correct=correct,
        source=source,
        quiz=_quiz_fact(payload),
    )


def quiz_seed(mistake_id: int, schedule_id: int) -> int:
    """到期任务选题种子：同一排期永远同题，跨进程/重启可 replay。"""

    return (mistake_id * 0x9E3779B1 + schedule_id) & 0xFFFFFFFF


def _payload_mapping(raw: Any) -> Mapping[str, Any]:
    if isinstance(raw, Mapping):
        return raw
    if isinstance(raw, str):
        try:
            data = json.loads(raw)
        except (TypeError, json.JSONDecodeError):
            return {}
        return data if isinstance(data, Mapping) else {}
    return {}


async def _today_completed(session: AsyncSession, today: date) -> int:
    """今日已完成复习数：从事件现算，不读任何易变列。"""

    rows = (
        await session.execute(
            select(LearningEvent.payload).where(
                LearningEvent.type.in_((ATTEMPT_CORRECT, ATTEMPT_WRONG))
            )
        )
    ).all()
    day = today.isoformat()
    return sum(
        1
        for (raw,) in rows
        if (payload := _payload_mapping(raw)).get("kind") == REVIEW_EVENT_KIND
        and payload.get("completed_on") == day
    )


async def _has_exam_today(session: AsyncSession, today: date) -> bool:
    """日历上今天是否有 kind='exam' 的硬事件（唯一影响队列上限的规则）。"""

    row = (
        await session.execute(
            select(CalendarEvent.id)
            .where(CalendarEvent.date == today, CalendarEvent.kind == "exam")
            .limit(1)
        )
    ).first()
    return row is not None


async def _upcoming_pin_subjects(
    session: AsyncSession,
    today: date,
    within_days: int,
    kinds: tuple[str, ...],
) -> frozenset[str]:
    """today..today+within_days（含两端）内指定硬事件 kind 的学科集合。

    P8-41 考试 / P9-2 作业截止共用同一窗口与置顶集合（union）；只读查询，
    subject 为空/空白的事件不驱动置顶（无法匹配，如实）。
    """

    window_end = today + timedelta(days=within_days)
    rows = (
        await session.scalars(
            select(CalendarEvent.subject).where(
                CalendarEvent.kind.in_(kinds),
                CalendarEvent.date >= today,
                CalendarEvent.date <= window_end,
                CalendarEvent.subject.is_not(None),
            )
        )
    ).all()
    return frozenset(
        text for raw in rows if isinstance(raw, str) and (text := raw.strip())
    )


def task_pick(mistake: Mistake, schedule: ReviewSchedule, bank: QuestionBank) -> BankPick:
    """到期任务/日历共用的选题输入：同一种子同一题池，判定输入唯一。

    kind 是按查询时的 `primary_topic_id` 现算（P1-18 后主考点可事后更正），
    不是快照；调用方不得把结果落库。
    """

    return find_same_type(
        mistake.primary_topic_id, quiz_seed(mistake.id, schedule.id), bank=bank
    )


def task_kind(pick: BankPick) -> DueTask:
    """quiz/self_eval/redo 判定唯一入口；due_queue 与复习日历共用，不得另建。"""

    if pick.question is None:
        return "redo"
    if pick.mode == "self_eval":
        return "self_eval"
    return "quiz"


async def due_queue(
    session: AsyncSession,
    today: date,
    limit: int | None = None,
    daily_limit: int | None = None,
    *,
    subject: str | None = None,
) -> DueQueue:
    """今日到期（含逾期）的复习任务；纯查询，不写库。

    排序确定性：先逾期（`due_date` 升序，含更早逾期）再今日，同组按
    `mistake_id`，最后用排期 id 兜底。每日上限默认取运行时配置
    `daily_review_limit`（热加载），超过上限的到期项不返回、只计入 `due_total`；
    `limit` 是调用方额外的硬上限，最终取两者较小值。

    P2-3 唯一的队列改动：日历上今天有 `kind='exam'` 事件时，上限按运行时
    配置 `exam_day_limit_factor` 放大（默认 1.5），仍受 200 收口，并标记
    `exam_today`；竞赛/请假/其它事件不放宽。排序、任务类型、thin/gap 不变。

    P8-41 考试临近置顶：`today..today+PIN_WITHIN_DAYS`（含端点）内有
    `kind='exam'` 事件时，该事件 subject 对应的到期项在返回队列中排到最前，
    同置顶组内仍按原到期升序（稳定排序）；subject 为空的考试不驱动置顶。
    P9-2 作业 deadline 复用同一窗口与置顶集合（exam ∪ deadline），排序稳定；
    只改展示顺序，不改 due_date / 排期 / 事件 / 上限。

    v2.5 考核优先/重做兜底：按 `primary_topic_id` 检索运行时题池（seed + 已入库家长题）——
    命中出"同类题考核"，未命中（无主考点或该知识点 0 题）退回原题重做并标
    `bank_gap`。`coverage=thin` 只是覆盖偏薄提示，仍正常出题、不得当 gap。
    """

    if limit is not None and limit < 1:
        raise ValueError("limit 必须 ≥1")
    cap = daily_review_limit() if daily_limit is None else daily_limit
    if cap < 1:
        raise ValueError("daily_limit 必须 ≥1")
    exam_today = await _has_exam_today(session, today)
    if exam_today:
        cap = min(
            round(cap * exam_day_limit_factor()), MAX_DAILY_REVIEW_LIMIT
        )
    effective = cap if limit is None else min(cap, limit)

    due_filter = (
        ReviewSchedule.completed_at.is_(None),
        ReviewSchedule.due_date <= today,
        Mistake.status == MISTAKE_ACTIVE,
    )
    today_completed = await _today_completed(session, today)

    rows = (
        await session.execute(
            select(ReviewSchedule, Mistake, MistakeVersion)
            .join(Mistake, Mistake.id == ReviewSchedule.mistake_id)
            .outerjoin(
                MistakeVersion,
                and_(
                    MistakeVersion.mistake_id == Mistake.id,
                    MistakeVersion.version == Mistake.current_version,
                ),
            )
            .where(*due_filter)
            .order_by(
                ReviewSchedule.due_date, Mistake.id, ReviewSchedule.id
            )
        )
    ).all()

    # 学科是派生值（Mistake 无 subject 列）：逐行按 _resolve_subject 派生后筛选，
    # due_total 按筛后 len 重算——不得 items 筛了而 due_total 仍全局。
    subject_filter = (subject or "").strip() or None
    items: list[DueReview] = []
    bank = await get_runtime_bank(session)
    for schedule, mistake, version in rows:
        seed = quiz_seed(mistake.id, schedule.id)
        pick = task_pick(mistake, schedule, bank)
        task = task_kind(pick)
        resolved_subject: str | None = None
        if version is not None:
            try:
                resolved_subject, _ = await _resolve_subject(
                    session, mistake, version
                )
            except ReviewSubjectMissing:
                resolved_subject = None
        if subject_filter is not None and resolved_subject != subject_filter:
            continue
        items.append(
            DueReview(
                schedule=schedule,
                mistake=mistake,
                problem_text=version.problem_text if version is not None else None,
                primary_topic_id=pick.topic_id,
                task=task,
                coverage=pick.coverage,
                bank_gap=pick.bank_gap,
                seed=seed,
                quiz=pick if pick.question is not None else None,
                coverage_hint=(
                    "覆盖偏薄"
                    if task == "quiz" and pick.coverage == "thin"
                    else None
                ),
                subject=resolved_subject,
            )
        )
    pinned_subjects = await _upcoming_pin_subjects(
        session, today, PIN_WITHIN_DAYS, ("exam", "deadline")
    )
    if pinned_subjects:
        # 稳定排序：仅把命中临近考试学科的项移到最前，同组内保持原到期升序。
        items.sort(key=lambda item: 0 if item.subject in pinned_subjects else 1)
    due_total = len(items)
    return DueQueue(
        items=tuple(items[:effective]),
        due_total=due_total,
        today_completed=today_completed,
        daily_limit=cap,
        exam_today=exam_today,
    )


async def _attempt_event(
    session: AsyncSession, schedule: ReviewSchedule
) -> LearningEvent | None:
    return (
        await session.execute(
            select(LearningEvent).where(
                LearningEvent.idempotency_key
                == f"review:attempt:{schedule.id}"
            )
        )
    ).scalar_one_or_none()


def _recorded_quiz_result(
    pick: BankPick, completion: CompleteResult, bank: QuestionBank
) -> ReviewQuizResult:
    if completion.quiz is None:
        raise ReviewQuizUnavailable("该排期已按原题重做完成，不能按考核回放")
    recorded = bank.question(completion.quiz.question_id)
    question = recorded or pick.question
    if question is None:
        raise ReviewQuizUnavailable("题库中已找不到该考核题")
    return ReviewQuizResult(
        completion=completion,
        question=question,
        mode=completion.quiz.mode,
        verdict=completion.quiz.verdict,
        seed=pick.seed,
        pool_size=pick.pool_size,
        formula_fallback=completion.quiz.formula_fallback,
    )


async def submit_review_quiz(
    session: AsyncSession,
    mistake_id: int,
    *,
    schedule_id: int,
    answer: str | None = None,
    correct: bool | None = None,
    question_id: str | None = None,
    completed_on: date,
    actor: Literal["student", "parent"] = "student",
    now: datetime | None = None,
) -> ReviewQuizResult:
    """到期考核提交：服务端按同一种子重算题目并 judgeAnswer 判分后再落库。

    - 可答题：客户端只传作答 `answer`，`correct` 一律由服务端判分得出
      （客户端传了也忽略），source=system_quiz；
    - 解答大题/依赖题图：客户端必须传自评 `correct`，source=student_self；
    - 同一排期幂等：已完成时按事件记录回放，绝不允许用新答案改写旧结果。
    """

    if actor not in ("student", "parent"):
        raise ReviewConflict("只有 student/parent 可以完成复习")
    mistake = await _get_mistake(session, mistake_id)
    if mistake.status != MISTAKE_ACTIVE:
        raise ReviewConflict("已作废错题不能完成复习")
    schedule = await _schedule_by_id(session, mistake_id, schedule_id)
    seed = quiz_seed(mistake.id, schedule.id)
    bank = await get_runtime_bank(session)
    pick = find_same_type(mistake.primary_topic_id, seed, bank=bank)

    existing_event = await _attempt_event(session, schedule)
    if schedule.completed_at is not None or existing_event is not None:
        if schedule.completed_at is None or existing_event is None:
            raise ReviewStateError("排期与完成事件状态不一致")
        completion = await _completed_result(
            session, schedule=schedule, event=existing_event
        )
        return _recorded_quiz_result(pick, completion, bank)

    if pick.question is None:
        raise ReviewQuizUnavailable(
            "该错题没有可用同类题，请改用原题重做（task=redo）"
        )
    if question_id is not None and question_id != pick.question.id:
        raise ReviewQuizStale("题目已更新，请刷新到期任务后重试")

    formula_fallback = False
    verdict: QuizVerdict
    source: AttemptSource
    if pick.mode == "system":
        text = (answer or "").strip()
        if not text:
            raise ReviewQuizInvalid("请先作答再提交")
        outcome = judge_answer(
            text,
            pick.question.answer,
            acceptable=pick.question.accept,
            unordered=pick.question.unordered,
        )
        if outcome.verdict == "uncertain":
            if outcome.reason == "formula_fallback":
                # 公式题系统不可判 → 降级卷面自评（source=student_self），绝不猜对错。
                if correct is None:
                    raise ReviewQuizFormulaFallback(FORMULA_FALLBACK_MESSAGE)
                judged_correct = correct
                verdict = "correct" if correct else "wrong"
                source = "student_self"
                formula_fallback = True
            else:
                raise ReviewQuizUncertain(
                    "无法自动判分（作答含不确定内容），请改用原题重做或自评"
                )
        else:
            judged_correct = outcome.verdict == "correct"
            verdict = "correct" if judged_correct else "wrong"
            source = "system_quiz"
    else:
        if correct is None:
            raise ReviewQuizInvalid(
                "解答大题需在纸上完成并自评：请传 correct"
            )
        judged_correct = correct
        verdict = "correct" if correct else "wrong"
        source = "student_self"

    quiz_payload = {
        "quiz_question_id": pick.question.id,
        "quiz_topic_id": pick.question.topic_id,
        "quiz_mode": pick.mode,
        "quiz_verdict": verdict,
        "quiz_verify_status": pick.question.verify_status,
        "quiz_seed": seed,
    }
    if formula_fallback:
        quiz_payload["formula_fallback"] = True
    completion = await complete_attempt(
        session,
        mistake_id,
        schedule_id=schedule.id,
        correct=judged_correct,
        completed_on=completed_on,
        actor=actor,
        source=source,
        now=now,
        extra_payload=quiz_payload,
    )

    # 并发重试可能命中已存在事件：以记录为准回放，不采用本次判分。
    if completion.quiz is not None and completion.quiz.question_id != pick.question.id:
        return _recorded_quiz_result(pick, completion, bank)
    question = pick.question
    if completion.quiz is not None:
        question = bank.question(completion.quiz.question_id) or question
    return ReviewQuizResult(
        completion=completion,
        question=question,
        mode=completion.quiz.mode if completion.quiz is not None else pick.mode,
        verdict=(
            completion.quiz.verdict
            if completion.quiz is not None
            else verdict
        ),
        seed=seed,
        pool_size=pick.pool_size,
        formula_fallback=(
            completion.quiz.formula_fallback
            if completion.quiz is not None
            else formula_fallback
        ),
    )


async def _latest_completed_schedule(
    session: AsyncSession, mistake_id: int
) -> ReviewSchedule | None:
    return (
        await session.execute(
            select(ReviewSchedule)
            .where(
                ReviewSchedule.mistake_id == mistake_id,
                ReviewSchedule.completed_at.is_not(None),
            )
            .order_by(ReviewSchedule.id.desc())
            .limit(1)
        )
    ).scalar_one_or_none()


async def _revive_seed(
    session: AsyncSession, mistake_id: int
) -> tuple[ReviewSchedule, LearningEvent, int] | None:
    """最近一次完成的排期及其完成事件与复活选题种子。

    毕业态的最近完成事件必然是毕业事件（按正常写入路径由同一 `decide` 产生）；
    种子绑定完成事件 id 而非新排期/可变字段，重试与重放都稳定。
    """

    schedule = await _latest_completed_schedule(session, mistake_id)
    if schedule is None:
        return None
    event = await _attempt_event(session, schedule)
    if event is None:
        raise ReviewStateError("最近完成排期缺少完成事件")
    return schedule, event, quiz_seed(mistake_id, event.id)


async def revive_info(
    session: AsyncSession, mistake_id: int
) -> ReviveInfo:
    """毕业态复活入口：只读判断能否复活，并给出确定性同类题（如有）。"""

    mistake = await _get_mistake(session, mistake_id)
    history = await _load_history(session, mistake_id)
    graduated = (
        mistake.status == MISTAKE_ACTIVE
        and mastery_state(history.state) == "graduated"
    )
    quiz: BankPick | None = None
    if graduated:
        seed_info = await _revive_seed(session, mistake_id)
        if seed_info is not None:
            _, _, seed = seed_info
            bank = await get_runtime_bank(session)
            candidate = find_same_type(
                mistake.primary_topic_id, seed, bank=bank
            )
            if candidate.question is not None and candidate.mode == "system":
                quiz = candidate
    return ReviveInfo(
        mistake_id=mistake_id,
        graduated=graduated,
        state=history.state,
        quiz=quiz,
    )


async def revive_mistake(
    session: AsyncSession,
    mistake_id: int,
    *,
    source: AttemptSource,
    completed_on: date,
    answer: str | None = None,
    question_id: str | None = None,
    correct: bool | None = None,
    actor: Literal["student", "parent"] = "student",
    now: datetime | None = None,
) -> ReviveResult:
    """毕业态写入一次答错并重开复习周期（P9-1）。

    只做写入面：状态转移完全复用 `decide` 的毕业窄例外（rung=0/times_wrong=1/
    尾对清零），不新建错题。`student_self` 只接受自评不会（correct=true 拒绝）；
    `system_quiz` 的作答由服务端 `judge_answer` 判分，答对同样拒绝。
    幂等键绑定"最近毕业完成事件 id"（不是新排期、不是可变字段）：同一毕业
    周期的重复提交回放同一结果，绝不重复落库。
    """

    if actor not in ("student", "parent"):
        raise ReviewConflict("只有 student/parent 可以复活复习")
    if source not in ("student_self", "system_quiz"):
        raise ReviewConflict("source 只能是 student_self 或 system_quiz")
    mistake = await _get_mistake(session, mistake_id)
    if mistake.status != MISTAKE_ACTIVE:
        raise ReviewConflict("已作废错题不能复活复习")

    seed_info = await _revive_seed(session, mistake_id)
    event_key: str | None = None
    completion_schedule: ReviewSchedule | None = None
    completion_event: LearningEvent | None = None
    if seed_info is not None:
        completion_schedule, completion_event, seed = seed_info
        event_key = f"review:revive:{mistake_id}:{completion_event.id}"
        existing_event = (
            await session.execute(
                select(LearningEvent).where(
                    LearningEvent.idempotency_key == event_key
                )
            )
        ).scalar_one_or_none()
        if existing_event is not None:
            return await _revive_result(session, existing_event)

    history = await _load_history(session, mistake_id)
    if mastery_state(history.state) != "graduated":
        raise ReviewConflict("该错题尚未毕业，请走到期复习完成")
    if (
        seed_info is None
        or event_key is None
        or completion_schedule is None
        or completion_event is None
    ):
        raise ReviewStateError("毕业状态缺少毕业完成事件")

    quiz_payload: dict[str, Any] = {}
    if source == "system_quiz":
        bank = await get_runtime_bank(session)
        pick = find_same_type(mistake.primary_topic_id, seed, bank=bank)
        if pick.question is None or pick.mode != "system":
            raise ReviewQuizUnavailable(
                "该错题没有系统可判的同类题，请改用自评不会"
            )
        if question_id is not None and question_id != pick.question.id:
            raise ReviewQuizStale("题目已更新，请刷新后重试")
        text = (answer or "").strip()
        if not text:
            raise ReviewQuizInvalid("请先作答再提交")
        outcome = judge_answer(
            text,
            pick.question.answer,
            acceptable=pick.question.accept,
            unordered=pick.question.unordered,
        )
        if outcome.verdict == "uncertain":
            if outcome.reason == "formula_fallback":
                raise ReviewQuizUncertain(FORMULA_FALLBACK_MESSAGE)
            raise ReviewQuizUncertain(
                "无法自动判分（作答含不确定内容），请改用自评不会"
            )
        if outcome.verdict == "correct":
            raise ReviewConflict("答对了：毕业状态保持不变，无需复活")
        quiz_payload = {
            "quiz_question_id": pick.question.id,
            "quiz_topic_id": pick.question.topic_id,
            "quiz_mode": pick.mode,
            "quiz_verdict": "wrong",
            "quiz_verify_status": pick.question.verify_status,
            "quiz_seed": seed,
        }
    elif correct is True:
        raise ReviewConflict("答对了：毕业状态保持不变，无需复活")

    version = await _latest_version(session, mistake_id)
    concept_ids = _confirmed_concepts(version)
    mastery_value = await _mastery_for(session, concept_ids)
    try:
        decision = decide(
            history.state,
            correct=False,
            completed_on=completed_on,
            mastery=mastery_value,
            ladder=history.ladder,
        )
    except ValueError as exc:
        raise ReviewStateError(str(exc)) from None
    if decision.graduated or decision.due_on is None:
        raise ReviewStateError("复活决策异常：未按毕业例外重开周期")
    if decision.interval_days is None:
        raise ReviewStateError("复活决策异常：缺少间隔")

    moment = now or datetime.now(UTC)
    payload: dict[str, Any] = {
        **quiz_payload,
        "mistake_id": mistake_id,
        "kind": REVIEW_EVENT_KIND,
        # 复活事件没有可绑定的新排期：该字段显式置空，来源排期单独记录。
        "schedule_id": None,
        "revive": True,
        "revived_from_schedule_id": completion_schedule.id,
        "revived_from_event_id": completion_event.id,
        "correct": False,
        "completed_on": completed_on.isoformat(),
        "mastery": mastery_value,
        "source": source,
        "concept_ids": list(concept_ids),
        "rung_before": history.state.rung,
        "times_wrong_before": history.state.times_wrong,
        "trailing_correct_before": history.state.trailing_correct,
        "rung_after": decision.state.rung,
        "times_wrong_after": decision.state.times_wrong,
        "trailing_correct_after": decision.state.trailing_correct,
        "base_interval_days": decision.base_days,
        "interval_days": decision.interval_days,
        "due_on": decision.due_on.isoformat(),
        "graduated": False,
    }
    event, created = await record_event(
        session,
        ATTEMPT_WRONG,
        actor,
        idempotency_key=event_key,
        mistake_id=mistake_id,
        payload=payload,
    )
    if not created:
        return await _revive_result(session, event)

    attempt = Attempt(
        mistake_id=mistake_id,
        learning_event_id=event.id,
        kind=REVIEW_ATTEMPT_KIND,
        source=source,
        answer_text=None,
        is_correct=False,
        created_at=moment,
    )
    session.add(attempt)
    await session.flush()

    schedule = ReviewSchedule(
        mistake_id=mistake_id,
        rung=decision.state.rung,
        base_interval_days=decision.base_days,
        due_date=decision.due_on,
        source_event_id=event.id,
        created_at=moment,
    )
    schedule = await _insert_schedule(session, schedule)
    return ReviveResult(
        mistake_id=mistake_id,
        revived_from_schedule_id=completion_schedule.id,
        attempt_id=attempt.id,
        schedule=schedule,
        state=decision.state,
        mastery=mastery_value,
        interval_days=decision.interval_days,
        due_on=decision.due_on,
        source=source,
        quiz=_quiz_fact(payload),
    )


async def _revive_result(
    session: AsyncSession, event: LearningEvent
) -> ReviveResult:
    payload = _decode_payload(event)
    if payload.get("kind") != REVIEW_EVENT_KIND or payload.get("revive") is not True:
        raise ReviewStateError("复活事件类型不匹配")
    mistake_id = event.mistake_id
    revived_from = payload.get("revived_from_schedule_id")
    if (
        mistake_id is None
        or isinstance(revived_from, bool)
        or not isinstance(revived_from, int)
    ):
        raise ReviewStateError("复活事件缺少来源排期")
    attempt = (
        await session.execute(
            select(Attempt).where(Attempt.learning_event_id == event.id)
        )
    ).scalar_one_or_none()
    if attempt is None:
        raise ReviewStateError("复活事件缺少 attempts 记录")
    schedule = await _schedule_for_event(session, event.id)
    if schedule is None:
        raise ReviewStateError("复活事件缺少新排期")
    due_on = _date_from_payload(payload.get("due_on"))
    interval = payload.get("interval_days")
    if due_on is None:
        raise ReviewStateError("复活事件缺少 due_on")
    interval_days = (
        interval
        if isinstance(interval, int) and not isinstance(interval, bool)
        else schedule.base_interval_days
    )
    return ReviveResult(
        mistake_id=mistake_id,
        revived_from_schedule_id=revived_from,
        attempt_id=attempt.id,
        schedule=schedule,
        state=_state_from_payload(payload),
        mastery=_mastery_from_payload(payload),
        interval_days=interval_days,
        due_on=due_on,
        source=attempt.source,
        quiz=_quiz_fact(payload),
    )
