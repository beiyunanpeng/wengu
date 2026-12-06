"""P1-6 practice_records 派生表 API：变式/加练作答的独立回看。

严格隔离：不写 learning_events/attempts，不改 mistakes，不进复习排期，
不影响掌握度；整表可清空。题目文本可引用 problem_bank，也可自由记录。
"""

from __future__ import annotations

import json
from datetime import UTC, datetime, timedelta
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field
from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.attempts import _subject_expr as _attempt_subject_expr
from app.api.session import require_parent
from app.api.subjects import grade_scope_condition
from app.core.database import get_session
from app.models import (
    Attempt,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    PracticeRecord,
    ProblemBankItem,
)
from app.schemas.quiz import QuizQuestionView, quiz_view
from app.services.practice import (
    MAX_PRACTICE_COUNT,
    MAX_SEED,
    PracticeAnswer,
    PracticeInvalid,
    PracticeMistakeNotFound,
    start_practice,
    submit_practice,
)

router = APIRouter(tags=["practice"])


class PracticeCreateRequest(BaseModel):
    kind: Literal["variant", "extra"]
    source_mistake_id: int | None = Field(default=None, ge=1)
    problem_bank_id: int | None = Field(default=None, ge=1)
    problem_text: str | None = Field(default=None, max_length=5000)
    student_answer: str | None = Field(default=None, max_length=5000)
    is_correct: bool | None = None


class PracticeRecordInfo(BaseModel):
    id: int
    source_mistake_id: int | None
    problem_bank_id: int | None
    kind: str
    problem_text: str
    student_answer: str | None
    is_correct: bool | None
    topic_id: str | None
    seed: int | None
    subject: str | None
    created_at: datetime


class PracticeListResponse(BaseModel):
    items: list[PracticeRecordInfo]
    total: int
    limit: int
    offset: int


class PracticeClearResponse(BaseModel):
    deleted: int


class PracticeStartRequest(BaseModel):
    mistake_id: int | None = Field(default=None, ge=1)
    topic_id: str | None = Field(default=None, min_length=1, max_length=64)
    count: int = Field(default=3, ge=1, le=MAX_PRACTICE_COUNT)
    seed: int | None = Field(default=None, ge=0, le=MAX_SEED)


class PracticeStartResponse(BaseModel):
    topic_id: str | None
    seed: int
    count: int
    coverage: Literal["ok", "thin", "gap"]
    answerable_total: int
    pool_total: int
    bank_gap: bool
    message: str | None
    items: list[QuizQuestionView]


class PracticeSubmitItem(BaseModel):
    question_id: str = Field(min_length=1, max_length=80)
    answer: str | None = Field(default=None, max_length=2000)
    correct: bool | None = None


class PracticeSubmitRequest(BaseModel):
    topic_id: str = Field(min_length=1, max_length=64)
    seed: int = Field(ge=0, le=MAX_SEED)
    count: int = Field(default=3, ge=1, le=MAX_PRACTICE_COUNT)
    mistake_id: int | None = Field(default=None, ge=1)
    items: list[PracticeSubmitItem] = Field(
        min_length=1, max_length=MAX_PRACTICE_COUNT
    )


class PracticeAnswerInfo(BaseModel):
    question_id: str
    mode: Literal["system", "self_eval"]
    status: Literal["correct", "wrong", "uncertain", "skipped"]
    practice_record_id: int | None
    reused: bool = False
    formula_fallback: bool = False


class PracticeSubmitResponse(BaseModel):
    topic_id: str
    seed: int
    count: int
    items: list[PracticeAnswerInfo]
    correct: int
    wrong: int


def _naive_utc(value: datetime) -> datetime:
    return value.astimezone(UTC).replace(tzinfo=None) if value.tzinfo else value


def _subject_expr():
    """学科三路派生（取先命中）：topic_id→seed.subject 优先于
    problem_bank_id→ProblemBankItem.subject；全落空为 NULL（前端显「未分科」，不丢行）。"""

    seed_subject = (
        select(KnowledgeSeed.subject)
        .where(KnowledgeSeed.id == PracticeRecord.topic_id)
        .limit(1)
        .scalar_subquery()
    )
    bank_subject = (
        select(ProblemBankItem.subject)
        .where(ProblemBankItem.id == PracticeRecord.problem_bank_id)
        .limit(1)
        .scalar_subquery()
    )
    return func.coalesce(seed_subject, bank_subject)


def _info(
    row: PracticeRecord, subject: str | None = None
) -> PracticeRecordInfo:
    return PracticeRecordInfo(
        id=row.id,
        source_mistake_id=row.source_mistake_id,
        problem_bank_id=row.problem_bank_id,
        kind=row.kind,
        problem_text=row.problem_text,
        student_answer=row.student_answer,
        is_correct=row.is_correct,
        topic_id=row.topic_id,
        seed=row.seed,
        subject=subject,
        created_at=_naive_utc(row.created_at),
    )


@router.post("/api/practice-records", response_model=PracticeRecordInfo)
async def create_practice_record(
    payload: PracticeCreateRequest,
    session: AsyncSession = Depends(get_session),
) -> PracticeRecordInfo:
    async with session.begin():
        if (
            payload.source_mistake_id is not None
            and await session.get(Mistake, payload.source_mistake_id) is None
        ):
            raise HTTPException(status_code=404, detail="错题不存在")

        problem_text = (payload.problem_text or "").strip()
        if payload.problem_bank_id is not None:
            bank_item = await session.get(
                ProblemBankItem, payload.problem_bank_id
            )
            if bank_item is None:
                raise HTTPException(status_code=404, detail="题库条目不存在")
            problem_text = bank_item.problem_text

        if not problem_text:
            raise HTTPException(
                status_code=422, detail="problem_text 与 problem_bank_id 至少提供一个"
            )

        row = PracticeRecord(
            source_mistake_id=payload.source_mistake_id,
            problem_bank_id=payload.problem_bank_id,
            kind=payload.kind,
            problem_text=problem_text,
            student_answer=payload.student_answer,
            is_correct=payload.is_correct,
            created_at=datetime.now(UTC),
        )
        session.add(row)
        await session.flush()
        return _info(row)


class RateStat(BaseModel):
    answered: int
    correct: int


class TopicPracticeStat(BaseModel):
    topic_id: str | None
    subject: str | None
    answered: int
    objective: RateStat
    self_eval: RateStat
    practice: RateStat
    fallback: int


class SubjectPracticeStat(BaseModel):
    subject: str | None
    answered: int
    objective: RateStat
    self_eval: RateStat
    practice: RateStat
    fallback: int
    visible_topics: int
    covered_topics: int
    coverage: float | None


class PracticeStatsScope(BaseModel):
    subject: str | None
    topic_id: str | None
    days: int | None


class PracticeStatsResponse(BaseModel):
    scope: PracticeStatsScope
    subjects: list[SubjectPracticeStat]
    topics: list[TopicPracticeStat]


def _attempt_topic_key(
    payload_text: str | None, mistake_topic: str | None
) -> str | None:
    if payload_text:
        try:
            data = json.loads(payload_text)
        except json.JSONDecodeError:
            data = None
        if isinstance(data, dict):
            key = data.get("quiz_topic_id")
            if isinstance(key, str) and key:
                return key
    return mistake_topic


def _has_fallback(payload_text: str | None) -> bool:
    if not payload_text:
        return False
    try:
        data = json.loads(payload_text)
    except json.JSONDecodeError:
        return False
    return isinstance(data, dict) and bool(data.get("formula_fallback"))


@router.get("/api/practice/stats", response_model=PracticeStatsResponse)
async def practice_stats(
    subject: str | None = Query(default=None, max_length=80),
    topic_id: str | None = Query(default=None, max_length=64),
    days: int | None = Query(default=None, ge=1, le=3650),
    session: AsyncSession = Depends(get_session),
) -> PracticeStatsResponse:
    """练习效果聚合（每知识点 + 每学科两维；只读派生，不写库）。

    口径：D19=A 正确率只反映已作答（空白作答不建 attempt/记录）；D20=B 覆盖率
    分母 = seed_grade_ceiling 作用域内可见知识点集；D27=A 客观
    （source=system_quiz/manual）与自评（source=student_self，含 formula_fallback
    降级行）分列不混算；practice_records 计入「已答/练习」计数与覆盖率，不混入
    两列正确率（无 source 列，无法可靠分客观/自评）。
    """

    async with session.begin():
        subject_value = (subject or "").strip() or None
        topic_value = (topic_id or "").strip() or None
        cutoff = (
            datetime.now(UTC) - timedelta(days=days) if days is not None else None
        )

        visible_rows = (
            await session.execute(
                select(KnowledgeSeed.id, KnowledgeSeed.subject).where(
                    grade_scope_condition()
                )
            )
        ).all()
        visible_by_subject: dict[str, set[str]] = {}
        for seed_id, seed_subject in visible_rows:
            visible_by_subject.setdefault(seed_subject, set()).add(seed_id)

        attempts_query = (
            select(
                Attempt.source,
                Attempt.is_correct,
                Attempt.mistake_id,
                LearningEvent.payload,
                _attempt_subject_expr().label("subject"),
                Mistake.primary_topic_id,
            )
            .outerjoin(Mistake, Mistake.id == Attempt.mistake_id)
            .outerjoin(
                LearningEvent, LearningEvent.id == Attempt.learning_event_id
            )
        )
        if cutoff is not None:
            attempts_query = attempts_query.where(
                Attempt.created_at >= cutoff.replace(tzinfo=None)
            )
        if subject_value is not None:
            attempts_query = attempts_query.where(
                _attempt_subject_expr() == subject_value
            )
        attempt_rows = (await session.execute(attempts_query)).all()

        practice_query = select(
            PracticeRecord.topic_id,
            PracticeRecord.is_correct,
            _subject_expr().label("subject"),
        )
        if cutoff is not None:
            practice_query = practice_query.where(
                PracticeRecord.created_at >= cutoff.replace(tzinfo=None)
            )
        if subject_value is not None:
            practice_query = practice_query.where(
                _subject_expr() == subject_value
            )
        practice_rows = (await session.execute(practice_query)).all()

        topics: dict[tuple[str | None, str | None], dict[str, int]] = {}

        def _bucket(key):
            if key not in topics:
                topics[key] = {
                    "answered": 0,
                    "obj_a": 0,
                    "obj_c": 0,
                    "self_a": 0,
                    "self_c": 0,
                    "prac_a": 0,
                    "prac_c": 0,
                    "fallback": 0,
                }
            return topics[key]

        for (
            source,
            is_correct,
            _mistake_id,
            payload,
            resolved_subject,
            mistake_topic,
        ) in attempt_rows:
            key = _attempt_topic_key(payload, mistake_topic)
            if topic_value is not None and key != topic_value:
                continue
            bucket = _bucket((resolved_subject, key))
            if source in ("system_quiz", "manual"):
                bucket["obj_a"] += 1
                bucket["obj_c"] += 1 if is_correct else 0
                bucket["answered"] += 1
            elif source == "student_self":
                bucket["self_a"] += 1
                bucket["self_c"] += 1 if is_correct else 0
                bucket["answered"] += 1
                if _has_fallback(payload):
                    bucket["fallback"] += 1

        for prac_topic, is_correct, resolved_subject in practice_rows:
            if topic_value is not None and prac_topic != topic_value:
                continue
            if is_correct is None:
                # 未判行（公式题待自评）不入已答分母，避免正确率虚低（D19=A）。
                continue
            bucket = _bucket((resolved_subject, prac_topic))
            bucket["prac_a"] += 1
            bucket["prac_c"] += 1 if is_correct else 0
            bucket["answered"] += 1

        topic_stats = [
            TopicPracticeStat(
                topic_id=key,
                subject=bucket_subject,
                answered=bucket["answered"],
                objective=RateStat(
                    answered=bucket["obj_a"], correct=bucket["obj_c"]
                ),
                self_eval=RateStat(
                    answered=bucket["self_a"], correct=bucket["self_c"]
                ),
                practice=RateStat(
                    answered=bucket["prac_a"], correct=bucket["prac_c"]
                ),
                fallback=bucket["fallback"],
            )
            for (bucket_subject, key), bucket in sorted(
                topics.items(), key=lambda item: (item[0][0] or "", item[0][1] or "")
            )
        ]

        subject_names: set[str | None] = set(visible_by_subject)
        for bucket_subject, _key in topics:
            subject_names.add(bucket_subject)
        subject_stats: list[SubjectPracticeStat] = []
        for name in sorted(subject_names, key=lambda value: value or ""):
            if subject_value is not None and name != subject_value:
                continue
            buckets = [
                bucket
                for (bucket_subject, _key), bucket in topics.items()
                if bucket_subject == name
            ]
            seen_topics = {
                key
                for (bucket_subject, key) in topics
                if bucket_subject == name and key is not None
            }
            visible_ids = visible_by_subject.get(name, set()) if name else set()
            covered = len(seen_topics & visible_ids)
            visible_count = len(visible_ids)
            subject_stats.append(
                SubjectPracticeStat(
                    subject=name,
                    answered=sum(b["answered"] for b in buckets),
                    objective=RateStat(
                        answered=sum(b["obj_a"] for b in buckets),
                        correct=sum(b["obj_c"] for b in buckets),
                    ),
                    self_eval=RateStat(
                        answered=sum(b["self_a"] for b in buckets),
                        correct=sum(b["self_c"] for b in buckets),
                    ),
                    practice=RateStat(
                        answered=sum(b["prac_a"] for b in buckets),
                        correct=sum(b["prac_c"] for b in buckets),
                    ),
                    fallback=sum(b["fallback"] for b in buckets),
                    visible_topics=visible_count,
                    covered_topics=covered,
                    coverage=(covered / visible_count if visible_count else None),
                )
            )

    return PracticeStatsResponse(
        scope=PracticeStatsScope(
            subject=subject_value, topic_id=topic_value, days=days
        ),
        subjects=subject_stats,
        topics=topic_stats,
    )


async def _fetch_records(
    session: AsyncSession,
    *,
    source_mistake_id: int | None,
    problem_bank_id: int | None,
    kind: str | None,
    topic_id: str | None,
    seed: int | None,
    subject: str | None = None,
    q: str | None = None,
    limit: int,
    offset: int,
) -> PracticeListResponse:
    conditions = []
    subject_value = (subject or "").strip() or None
    if subject_value is not None:
        conditions.append(_subject_expr() == subject_value)
    keyword = (q or "").strip()
    if keyword:
        escaped = (
            keyword.replace("\\", "\\\\")
            .replace("%", "\\%")
            .replace("_", "\\_")
        )
        conditions.append(
            PracticeRecord.problem_text.ilike(f"%{escaped}%", escape="\\")
        )
    if source_mistake_id is not None:
        conditions.append(PracticeRecord.source_mistake_id == source_mistake_id)
    if problem_bank_id is not None:
        conditions.append(PracticeRecord.problem_bank_id == problem_bank_id)
    if kind is not None:
        conditions.append(PracticeRecord.kind == kind)
    if topic_id is not None:
        conditions.append(PracticeRecord.topic_id == topic_id)
    if seed is not None:
        conditions.append(PracticeRecord.seed == seed)

    total = (
        await session.execute(
            select(func.count())
            .select_from(PracticeRecord)
            .where(*conditions)
        )
    ).scalar_one()
    pairs = (
        await session.execute(
            select(PracticeRecord, _subject_expr().label("subject"))
            .where(*conditions)
            .order_by(PracticeRecord.id.desc())
            .limit(limit)
            .offset(offset)
        )
    ).all()
    return PracticeListResponse(
        items=[_info(row, resolved) for row, resolved in pairs],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/api/practice-records", response_model=PracticeListResponse)
async def list_practice_records(
    source_mistake_id: int | None = Query(default=None, ge=1),
    problem_bank_id: int | None = Query(default=None, ge=1),
    kind: Literal["variant", "extra"] | None = None,
    subject: str | None = Query(default=None, max_length=80),
    q: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
) -> PracticeListResponse:
    return await _fetch_records(
        session,
        source_mistake_id=source_mistake_id,
        problem_bank_id=problem_bank_id,
        kind=kind,
        topic_id=None,
        seed=None,
        subject=subject,
        q=q,
        limit=limit,
        offset=offset,
    )


@router.delete(
    "/api/practice-records",
    response_model=PracticeClearResponse,
    dependencies=[Depends(require_parent)],
)
async def clear_practice_records(
    session: AsyncSession = Depends(get_session),
) -> PracticeClearResponse:
    async with session.begin():
        result = await session.execute(delete(PracticeRecord))
        return PracticeClearResponse(deleted=result.rowcount or 0)


@router.post("/api/practice/start", response_model=PracticeStartResponse)
async def start_practice_endpoint(
    payload: PracticeStartRequest,
    session: AsyncSession = Depends(get_session),
) -> PracticeStartResponse:
    """抽同类题加练卷；孩子区可用，无主考点/题库缺口时返回空卷与提示。"""

    try:
        result = await start_practice(
            session,
            mistake_id=payload.mistake_id,
            topic_id=payload.topic_id,
            count=payload.count,
            seed=payload.seed,
        )
    except PracticeMistakeNotFound as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from None
    except PracticeInvalid as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None

    paper = result.paper
    pool_size = paper.pool_total if paper is not None else 0
    return PracticeStartResponse(
        topic_id=result.topic_id,
        seed=result.seed,
        count=result.count,
        coverage=paper.coverage if paper is not None else "gap",
        answerable_total=paper.answerable_total if paper is not None else 0,
        pool_total=pool_size,
        bank_gap=result.empty,
        message=result.message,
        items=[
            quiz_view(
                item.question,
                mode=item.mode,
                seed=result.seed,
                pool_size=pool_size,
            )
            for item in result.items
        ],
    )


@router.post("/api/practice/submit", response_model=PracticeSubmitResponse)
async def submit_practice_endpoint(
    payload: PracticeSubmitRequest,
    session: AsyncSession = Depends(get_session),
) -> PracticeSubmitResponse:
    """服务端判客观题、收自评题结论；只写 practice_records，不回答案钥匙。"""

    async with session.begin():
        try:
            result = await submit_practice(
                session,
                topic_id=payload.topic_id,
                seed=payload.seed,
                count=payload.count,
                answers=[
                    PracticeAnswer(
                        question_id=entry.question_id,
                        answer=entry.answer,
                        correct=entry.correct,
                    )
                    for entry in payload.items
                ],
                mistake_id=payload.mistake_id,
            )
        except PracticeMistakeNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        except PracticeInvalid as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None

    return PracticeSubmitResponse(
        topic_id=result.topic_id,
        seed=result.seed,
        count=result.count,
        items=[
            PracticeAnswerInfo(
                question_id=item.question_id,
                mode=item.mode,
                status=item.status,
                practice_record_id=item.practice_record_id,
                reused=item.reused,
                formula_fallback=item.formula_fallback,
            )
            for item in result.items
        ],
        correct=result.correct,
        wrong=result.wrong,
    )


@router.get("/api/practice", response_model=PracticeListResponse)
async def list_practice(
    mistake_id: int | None = Query(default=None, ge=1),
    kind: Literal["variant", "extra"] | None = None,
    topic_id: str | None = Query(default=None, min_length=1, max_length=64),
    seed: int | None = Query(default=None, ge=0, le=MAX_SEED),
    subject: str | None = Query(default=None, max_length=80),
    q: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
) -> PracticeListResponse:
    """回看加练记录；可按 `(topic_id, seed)` 过滤出"这一组"。只读派生表。"""

    return await _fetch_records(
        session,
        source_mistake_id=mistake_id,
        problem_bank_id=None,
        kind=kind,
        topic_id=topic_id,
        seed=seed,
        subject=subject,
        q=q,
        limit=limit,
        offset=offset,
    )


@router.delete(
    "/api/practice",
    response_model=PracticeClearResponse,
    dependencies=[Depends(require_parent)],
)
async def clear_practice(
    session: AsyncSession = Depends(get_session),
) -> PracticeClearResponse:
    """整表清空加练记录；不触碰错题、事件、掌握度与复习排期（家长区）。"""

    async with session.begin():
        result = await session.execute(delete(PracticeRecord))
        return PracticeClearResponse(deleted=result.rowcount or 0)
