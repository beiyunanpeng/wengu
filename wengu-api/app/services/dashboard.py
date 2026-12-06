"""P2-5 家长看板：只读确定性统计（零模型、无写路径）。

所有数字都从 `learning_events / mistakes / review_schedules / grading_versions`
现算：事件统计与掌握度直接复用 `recompute`（同输入必同输出），掌握度曲线按
过去 N 天逐日回放，同一 `(today, curve_days, 数据库状态)` 必得同一结果。
本模块只有 SELECT，不新增任何写入路径，也不调用模型/网络。

口径（与设计文档 §16 / TICKETS P2-5 对齐）：
- 错题存量：按 `mistakes.status` 分 active / voided；
- 薄弱分布：活跃错题按 `primary_topic_id` 聚合（学科取 seed 的 subject，
  未挂考点单列），不做任何加权；
- 各科存量（P2-13）：同一套 topic→subject 映射（`services.subjects`）下，
  `active` = 在册且非 `is_graduated`、`graduated` = 在册且 `is_graduated`、
  `total` = 两者之和；**voided 三项都不计**。因此 `sum(total) == inventory.active`，
  而 `graduated_total` 沿用旧口径（事件里出现过的 mistake，不按 status 过滤），
  两者差额恰为"已作废但曾毕业"的题数；
- 掌握度：只统计当前版本里“已确认”的 concept（与复习排期 min mastery 同源），
  曲线末点 = 各 concept 掌握度的算术平均；样本 < 3 只是看板展示，不据此下结论；
- 到期：活跃错题且排期未完成，`due_date < today` 为逾期、`== today` 为今日；
- 本周完成 / 本周毕业：复习完成事件（`payload.kind="review"`）的 `completed_on`
  落在本周（周一起算）内；毕业总数用 `is_graduated` 从事实推导；
- 题库缺口：活跃错题且存在未完成排期，按主考点检索 seed 题库为空即命中；
- 申诉：`grading_versions.action="appealed"` 的追加版本数（append-only 事实）；
- 作废：当前 voided 错题数 + 作废/撤销事件数（历史留痕，不洗数据）；
- 打卡：`services.streak` 从同一批已加载事件现算（`completed_on` 优先），
  streak 只做习惯展示、不入库、不参与任何学习效果结论。
- 番茄：`services.pomodoro` 汇总 `pomodoro_completed` 事实（今日个数 +
  本周专注分钟），只展示专注时长；不计入掌握度 / streak / 错题本。
- 背诵：今日 `recitation_reviewed` 事件数（同日每条目最多一条）与运行时
  `daily_recitation_limit` 组成"今日背诵 x/N"；背诵不写 mistakes/attempts，
  因此不进入上面的错题存量、到期与掌握度统计。
"""

from __future__ import annotations

import json
from collections import Counter
from dataclasses import dataclass
from datetime import UTC, date, datetime, time, timedelta
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.runtime_config import daily_recitation_limit
from app.models import (
    Concept,
    GradingVersion,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    MistakeVersion,
    ReviewSchedule,
)
from app.models.mistakes import MISTAKE_ACTIVE, MISTAKE_VOIDED
from app.services.bank import get_runtime_bank
from app.services.mistakes import (
    MISTAKE_REACTIVATED_EVENT,
    MISTAKE_VOIDED_EVENT,
    effective_labels,
    error_cause_label,
)
from app.services.pomodoro import summarize_pomodoros
from app.services.recompute import (
    ATTEMPT_CORRECT,
    ATTEMPT_WRONG,
    RECITATION_REVIEWED,
    Event,
    is_graduated,
    mastery,
    stats,
)
from app.services.streak import StreakSummary, summarize_streak
from app.services.subjects import load_topics, subject_for_topic

DEFAULT_CURVE_DAYS = 30
MAX_CURVE_DAYS = 90
REVIEW_EVENT_KIND = "review"

# P2-11 错因聚合：未填错因单列 unlabeled，绝不塞进 other（"没标"≠"其他原因"）。
UNLABELED_CAUSE = "unlabeled"
UNLABELED_LABEL = "未标注"


@dataclass(frozen=True)
class TopicWeakness:
    topic_id: str
    name: str | None
    subject: str | None
    active_mistakes: int


@dataclass(frozen=True)
class SubjectWeakness:
    subject: str
    active_mistakes: int


@dataclass(frozen=True)
class SubjectInventory:
    """各科入口卡（P2-13）：active=在册未掌握、graduated=在册已毕业、total=在册总数。"""

    subject: str
    active: int
    graduated: int
    total: int


@dataclass(frozen=True)
class ErrorCauseCount:
    """错因聚合卡（P2-11）：cause=7 键之一或 unlabeled，label=中文展示名，count=在册未掌握数。"""

    cause: str
    label: str
    count: int


@dataclass(frozen=True)
class ConceptMastery:
    concept_id: int
    name: str
    category_id: str
    category_name: str | None
    # P8-25：按学科分组展示（category→knowledge_seed.subject；解析不到为 None）
    subject: str | None
    mastery: float


@dataclass(frozen=True)
class CurvePoint:
    date: date
    mastery: float


@dataclass(frozen=True)
class BankGapTopic:
    topic_id: str
    name: str | None
    subject: str | None
    active_mistakes: int
    open_schedules: int


@dataclass(frozen=True)
class DashboardSnapshot:
    today: date
    week_start: date
    curve_days: int
    active_mistakes: int
    voided_mistakes: int
    weak_topics: tuple[TopicWeakness, ...]
    weak_subjects: tuple[SubjectWeakness, ...]
    subjects: tuple[SubjectInventory, ...]
    error_cause_distribution: tuple[ErrorCauseCount, ...]
    unassigned_active: int
    overall_mastery: float
    concept_mastery: tuple[ConceptMastery, ...]
    mastery_curve: tuple[CurvePoint, ...]
    due_today: int
    due_overdue: int
    due_total: int
    reviews_completed_this_week: int
    graduated_total: int
    graduated_this_week: int
    bank_gap_topics: tuple[BankGapTopic, ...]
    bank_gap_unassigned_open: int
    appeal_count: int
    appealed_gradings: int
    void_events: int
    reactivate_events: int
    event_stats: dict[str, Any]
    streak: StreakSummary
    pomodoros_today: int
    focus_minutes_this_week: int
    pomodoros_abandoned_today: int
    pomodoro_interrupt_rate: float
    recitations_today: int
    recitation_limit: int


def _payload(event: Event) -> dict[str, Any]:
    raw = event.payload
    if raw is None:
        return {}
    if isinstance(raw, str):
        try:
            data = json.loads(raw)
        except (TypeError, json.JSONDecodeError):
            return {}
    else:
        data = raw
    return data if isinstance(data, dict) else {}


def _naive(value: datetime) -> datetime:
    return value.astimezone(UTC).replace(tzinfo=None) if value.tzinfo else value


def _review_completed_on(event: Event) -> date | None:
    if event.type not in (ATTEMPT_CORRECT, ATTEMPT_WRONG):
        return None
    payload = _payload(event)
    if payload.get("kind") != REVIEW_EVENT_KIND:
        return None
    raw = payload.get("completed_on")
    if not isinstance(raw, str):
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError:
        return None


def _recitation_completed_on(event: Event) -> date | None:
    if event.type != RECITATION_REVIEWED:
        return None
    raw = _payload(event).get("completed_on")
    if not isinstance(raw, str):
        return None
    try:
        return date.fromisoformat(raw)
    except ValueError:
        return None


def _parse_concept_ids(raw: str | None) -> tuple[int, ...]:
    if not raw:
        return ()
    try:
        values = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        return ()
    if not isinstance(values, list):
        return ()
    return tuple(sorted({value for value in values if isinstance(value, int) and not isinstance(value, bool)}))


async def _load_events(session: AsyncSession) -> list[Event]:
    rows = (await session.scalars(select(LearningEvent).order_by(LearningEvent.id))).all()
    return [
        Event(
            type=row.type,
            actor=row.actor,
            mistake_id=row.mistake_id,
            payload=row.payload,
            occurred_at=row.occurred_at,
        )
        for row in rows
    ]


async def _mistake_rows(
    session: AsyncSession,
) -> list[tuple[int, str, str | None, str | None]]:
    """根表三列 + 当前版本有效错因（P2-11 扩到版本列）。

    错因取值唯一入口是 `effective_labels`（确认值否则建议值），**不照抄**
    `_confirmed_concept_ids` 的 `confirmed_by IS NOT NULL` 过滤——那会把
    "只被外部 agent 建议、孩子还没确认"的题整类漏掉。版本行缺失时错因为
    None（下游单列 unlabeled）。与学科卡共用这一份输入。
    """

    rows = (await session.execute(select(Mistake.id, Mistake.status, Mistake.primary_topic_id))).all()
    versions = {
        version.mistake_id: version
        for version in (
            await session.scalars(
                select(MistakeVersion)
                .join(Mistake, Mistake.id == MistakeVersion.mistake_id)
                .where(MistakeVersion.version == Mistake.current_version)
            )
        ).all()
    }
    result: list[tuple[int, str, str | None, str | None]] = []
    for mistake_id, status, topic_id in rows:
        version = versions.get(mistake_id)
        cause = effective_labels(version).error_cause if version is not None else None
        result.append((mistake_id, status, topic_id, cause))
    return result


async def _confirmed_concept_ids(
    session: AsyncSession,
) -> tuple[int, ...]:
    """当前版本里已确认的 concept 集合（复核与排期 min mastery 同源）。"""

    rows = (
        (
            await session.execute(
                select(MistakeVersion.confirmed_concept_ids_json)
                .join(Mistake, Mistake.id == MistakeVersion.mistake_id)
                .where(
                    MistakeVersion.version == Mistake.current_version,
                    MistakeVersion.confirmed_by.is_not(None),
                )
            )
        )
        .scalars()
        .all()
    )
    ids: set[int] = set()
    for raw in rows:
        ids.update(_parse_concept_ids(raw))
    return tuple(sorted(ids))


async def _concept_mastery(
    session: AsyncSession,
    events: list[Event],
    concept_ids: tuple[int, ...],
) -> tuple[float, tuple[ConceptMastery, ...]]:
    if not concept_ids:
        return 0.0, ()

    concepts = {
        row.id: row for row in (await session.scalars(select(Concept).where(Concept.id.in_(concept_ids)))).all()
    }
    category_ids = {row.category_id for row in concepts.values()}
    categories = (
        {
            row.id: row
            for row in (await session.scalars(select(KnowledgeSeed).where(KnowledgeSeed.id.in_(category_ids)))).all()
        }
        if category_ids
        else {}
    )

    values: list[ConceptMastery] = []
    for concept_id in concept_ids:
        concept = concepts.get(concept_id)
        if concept is None:
            continue
        values.append(
            ConceptMastery(
                concept_id=concept.id,
                name=concept.name,
                category_id=concept.category_id,
                category_name=(categories[concept.category_id].name if concept.category_id in categories else None),
                subject=(categories[concept.category_id].subject if concept.category_id in categories else None),
                mastery=mastery(events, concept_id),
            )
        )
    if not values:
        return 0.0, ()
    values.sort(key=lambda item: (item.mastery, item.concept_id))
    overall = sum(item.mastery for item in values) / len(values)
    return overall, tuple(values)


def _mastery_curve(
    events: list[Event],
    concept_ids: tuple[int, ...],
    today: date,
    curve_days: int,
) -> tuple[CurvePoint, ...]:
    """按当前已确认知识点集合逐日回放；无知识点时返回空曲线而不是假 0 线。"""

    if not concept_ids:
        return ()
    timeline = sorted(
        ((_naive(event.occurred_at), event) for event in events),
        key=lambda item: item[0],
    )
    start = today - timedelta(days=curve_days - 1)
    points: list[CurvePoint] = []
    for offset in range(curve_days):
        day = start + timedelta(days=offset)
        cutoff = datetime.combine(day, time.max)
        prefix = [event for moment, event in timeline if moment <= cutoff]
        value = sum(mastery(prefix, concept_id) for concept_id in concept_ids)
        points.append(CurvePoint(date=day, mastery=value / len(concept_ids)))
    return tuple(points)


def _weak_distribution(
    active_topic_counts: Counter[str | None],
    topics: dict[str, KnowledgeSeed],
) -> tuple[
    tuple[TopicWeakness, ...],
    tuple[SubjectWeakness, ...],
    int,
]:
    weak_topics = tuple(
        TopicWeakness(
            topic_id=topic_id,
            name=topics[topic_id].name if topic_id in topics else None,
            subject=topics[topic_id].subject if topic_id in topics else None,
            active_mistakes=count,
        )
        for topic_id, count in sorted(
            ((topic_id, count) for topic_id, count in active_topic_counts.items() if topic_id),
            key=lambda item: (-item[1], item[0]),
        )
    )
    unassigned_active = active_topic_counts.get(None, 0)

    subject_counts: Counter[str] = Counter()
    for topic_id, count in active_topic_counts.items():
        subject_counts[subject_for_topic(topic_id, topics)] += count
    weak_subjects = tuple(
        SubjectWeakness(subject=subject, active_mistakes=count)
        for subject, count in sorted(subject_counts.items(), key=lambda item: (-item[1], item[0]))
    )
    return weak_topics, weak_subjects, unassigned_active


def _subject_inventory(
    mistakes: list[tuple[int, str, str | None, str | None]],
    graduated_ids: set[int],
    topics: dict[str, KnowledgeSeed],
) -> tuple[SubjectInventory, ...]:
    """在册错题按学科分毕业/未毕业两堆；voided 一律跳过（三项都不计）。"""

    active: Counter[str] = Counter()
    graduated: Counter[str] = Counter()
    for mistake_id, status, topic_id, _cause in mistakes:
        if status != MISTAKE_ACTIVE:
            continue
        subject = subject_for_topic(topic_id, topics)
        if mistake_id in graduated_ids:
            graduated[subject] += 1
        else:
            active[subject] += 1
    subjects = set(active) | set(graduated)
    return tuple(
        SubjectInventory(
            subject=subject,
            active=active[subject],
            graduated=graduated[subject],
            total=active[subject] + graduated[subject],
        )
        for subject in sorted(
            subjects, key=lambda item: (-(active[item] + graduated[item]), item)
        )
    )


def _error_cause_distribution(
    mistakes: list[tuple[int, str, str | None, str | None]],
    graduated_ids: set[int],
) -> tuple[ErrorCauseCount, ...]:
    """在册未掌握（active 且非 graduated，与学科卡同一把尺）按有效错因计数。

    与 `_subject_inventory` 共用同一份 `mistakes` 输入与同一个 `graduated_ids`，
    故 `sum(各项 count) == sum(subjects[].active)`（每题恰落一个桶）。未填错因
    单列 unlabeled、不塞进 other；只输出 count>0 的桶，按 count 降序、cause 升序。
    """

    counts: Counter[str] = Counter()
    for mistake_id, status, _topic_id, cause in mistakes:
        if status != MISTAKE_ACTIVE or mistake_id in graduated_ids:
            continue
        counts[cause if cause is not None else UNLABELED_CAUSE] += 1
    return tuple(
        ErrorCauseCount(
            cause=cause,
            label=(
                UNLABELED_LABEL
                if cause == UNLABELED_CAUSE
                else (error_cause_label(cause) or cause)
            ),
            count=count,
        )
        for cause, count in sorted(counts.items(), key=lambda item: (-item[1], item[0]))
    )


async def _due_counts(session: AsyncSession, today: date) -> tuple[int, int, int]:
    due_dates = (
        await session.scalars(
            select(ReviewSchedule.due_date)
            .join(Mistake, Mistake.id == ReviewSchedule.mistake_id)
            .where(
                ReviewSchedule.completed_at.is_(None),
                ReviewSchedule.due_date <= today,
                Mistake.status == MISTAKE_ACTIVE,
            )
        )
    ).all()
    overdue = sum(1 for due in due_dates if due < today)
    due_today = sum(1 for due in due_dates if due == today)
    return due_today, overdue, len(due_dates)


async def _bank_gap(
    session: AsyncSession,
    active_topic_counts: Counter[str | None],
    topics: dict[str, KnowledgeSeed],
) -> tuple[tuple[BankGapTopic, ...], int]:
    """活跃且未完成排期的主考点中，运行时题池零题的清单（due_queue 会退 redo）。"""

    open_topics = (
        (
            await session.execute(
                select(Mistake.primary_topic_id)
                .join(ReviewSchedule, ReviewSchedule.mistake_id == Mistake.id)
                .where(
                    ReviewSchedule.completed_at.is_(None),
                    Mistake.status == MISTAKE_ACTIVE,
                )
            )
        )
        .scalars()
        .all()
    )
    open_counts: Counter[str] = Counter(topic_id for topic_id in open_topics if topic_id)
    unassigned_open = sum(1 for topic_id in open_topics if not topic_id)

    bank = await get_runtime_bank(session)
    gaps: list[BankGapTopic] = []
    for topic_id, open_schedules in open_counts.items():
        if bank.questions_for(topic_id):
            continue
        gaps.append(
            BankGapTopic(
                topic_id=topic_id,
                name=topics[topic_id].name if topic_id in topics else None,
                subject=topics[topic_id].subject if topic_id in topics else None,
                active_mistakes=active_topic_counts.get(topic_id, 0),
                open_schedules=open_schedules,
            )
        )
    gaps.sort(key=lambda item: (-item.open_schedules, -item.active_mistakes, item.topic_id))
    return tuple(gaps), unassigned_open


async def _appeal_counts(session: AsyncSession) -> tuple[int, int]:
    appeal_count = int(
        await session.scalar(
            select(func.count()).select_from(GradingVersion).where(GradingVersion.action == "appealed")
        )
        or 0
    )
    appealed_gradings = int(
        await session.scalar(
            select(func.count(func.distinct(GradingVersion.grading_id))).where(GradingVersion.action == "appealed")
        )
        or 0
    )
    return appeal_count, appealed_gradings


async def build_dashboard(
    session: AsyncSession,
    today: date,
    *,
    curve_days: int = DEFAULT_CURVE_DAYS,
) -> DashboardSnapshot:
    """组装看板快照；纯查询，不写库、不调模型。"""

    if curve_days < 1 or curve_days > MAX_CURVE_DAYS:
        raise ValueError(f"curve_days 必须在 1..{MAX_CURVE_DAYS} 之间")

    week_start = today - timedelta(days=today.weekday())
    events = await _load_events(session)
    mistakes = await _mistake_rows(session)
    active_topic_counts: Counter[str | None] = Counter(
        primary_topic_id for _, status, primary_topic_id, _cause in mistakes if status == MISTAKE_ACTIVE
    )
    active_mistakes = sum(active_topic_counts.values())
    voided_mistakes = sum(1 for _, status, _, _cause in mistakes if status == MISTAKE_VOIDED)

    topics = await load_topics(session, active_topic_counts)
    weak_topics, weak_subjects, unassigned_active = _weak_distribution(active_topic_counts, topics)

    concept_ids = await _confirmed_concept_ids(session)
    overall_mastery, concept_mastery = await _concept_mastery(session, events, concept_ids)
    curve = _mastery_curve(events, concept_ids, today, curve_days)

    due_today, due_overdue, due_total = await _due_counts(session, today)

    week_reviews = [
        event
        for event in events
        if (completed_on := _review_completed_on(event)) is not None and week_start <= completed_on <= today
    ]
    graduated_this_week = sum(1 for event in week_reviews if _payload(event).get("graduated") is True)

    mistake_ids = {event.mistake_id for event in events if event.mistake_id is not None}
    graduated_ids = {mistake_id for mistake_id in mistake_ids if is_graduated(events, mistake_id)}
    subjects = _subject_inventory(mistakes, graduated_ids, topics)
    error_cause_distribution = _error_cause_distribution(mistakes, graduated_ids)

    bank_gap_topics, bank_gap_unassigned_open = await _bank_gap(session, active_topic_counts, topics)
    appeal_count, appealed_gradings = await _appeal_counts(session)
    void_events = sum(1 for event in events if event.type == MISTAKE_VOIDED_EVENT)
    reactivate_events = sum(1 for event in events if event.type == MISTAKE_REACTIVATED_EVENT)
    pomodoro = summarize_pomodoros(events, today, week_start)
    recitations_today = sum(
        1
        for event in events
        if event.type == RECITATION_REVIEWED
        and _recitation_completed_on(event) == today
    )

    return DashboardSnapshot(
        today=today,
        week_start=week_start,
        curve_days=curve_days,
        active_mistakes=active_mistakes,
        voided_mistakes=voided_mistakes,
        weak_topics=weak_topics,
        weak_subjects=weak_subjects,
        subjects=subjects,
        error_cause_distribution=error_cause_distribution,
        unassigned_active=unassigned_active,
        overall_mastery=overall_mastery,
        concept_mastery=concept_mastery,
        mastery_curve=curve,
        due_today=due_today,
        due_overdue=due_overdue,
        due_total=due_total,
        reviews_completed_this_week=len(week_reviews),
        graduated_total=len(graduated_ids),
        graduated_this_week=graduated_this_week,
        bank_gap_topics=bank_gap_topics,
        bank_gap_unassigned_open=bank_gap_unassigned_open,
        appeal_count=appeal_count,
        appealed_gradings=appealed_gradings,
        void_events=void_events,
        reactivate_events=reactivate_events,
        event_stats=stats(events),
        streak=summarize_streak(events, today),
        pomodoros_today=pomodoro.pomodoros_today,
        focus_minutes_this_week=pomodoro.focus_minutes_this_week,
        pomodoros_abandoned_today=pomodoro.pomodoros_abandoned_today,
        pomodoro_interrupt_rate=pomodoro.interrupt_rate,
        recitations_today=recitations_today,
        recitation_limit=daily_recitation_limit(),
    )
