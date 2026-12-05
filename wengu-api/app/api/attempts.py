"""attempts 只读回看 + 考核明细整表清空（P1-6 / P1-11）。

attempts 是派生作答明细：写入由复习完成与考核闭环负责，本模块只查询/清理。
同类题考核（复习到期与家长手动组卷）记 `kind=quiz`、`source=system_quiz`
或 `student_self`、`mistake_id` 可空；清理只删未被复习排期引用的行，
learning_events 事实源保持 append-only（掌握度仍可由事实重算）。
"""

from __future__ import annotations

import json
from datetime import UTC, datetime
from typing import Literal

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.models import (
    Attempt,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    MistakeVersion,
    ProblemBankItem,
)
from app.services.bank import get_runtime_bank

router = APIRouter(tags=["attempts"])


class AttemptInfo(BaseModel):
    id: int
    mistake_id: int | None
    kind: str
    source: str
    problem_bank_id: int | None
    question_id: str | None
    topic_id: str | None
    answer_text: str | None
    is_correct: bool
    problem_text: str | None
    subject: str | None
    created_at: datetime


class AttemptListResponse(BaseModel):
    items: list[AttemptInfo]
    total: int
    limit: int
    offset: int


def _naive_utc(value: datetime) -> datetime:
    return value.astimezone(UTC).replace(tzinfo=None) if value.tzinfo else value


def _payload(event: LearningEvent | None) -> dict:
    if event is None or not event.payload:
        return {}
    try:
        data = json.loads(event.payload)
    except (TypeError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def _subject_expr():
    """学科三路派生（取先命中）：mistake_id→primary_topic→seed.subject 优先于
    problem_bank_id→ProblemBankItem.subject；全落空为 NULL（前端显「未分科」，不丢行）。"""

    seed_subject = (
        select(KnowledgeSeed.subject)
        .join(Mistake, Mistake.primary_topic_id == KnowledgeSeed.id)
        .where(Mistake.id == Attempt.mistake_id)
        .limit(1)
        .scalar_subquery()
    )
    bank_subject = (
        select(ProblemBankItem.subject)
        .where(ProblemBankItem.id == Attempt.problem_bank_id)
        .limit(1)
        .scalar_subquery()
    )
    return func.coalesce(seed_subject, bank_subject)


@router.get("/api/attempts", response_model=AttemptListResponse)
async def list_attempts(
    source: Literal["manual", "student_self", "system_quiz"] | None = None,
    mistake_id: int | None = Query(default=None, ge=1),
    subject: str | None = Query(default=None, max_length=80),
    q: str | None = Query(default=None, max_length=200),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
) -> AttemptListResponse:
    conditions = []
    if source is not None:
        conditions.append(Attempt.source == source)
    if mistake_id is not None:
        conditions.append(Attempt.mistake_id == mistake_id)
    subject_expr = _subject_expr()
    subject_value = (subject or "").strip() or None
    if subject_value is not None:
        conditions.append(subject_expr == subject_value)
    keyword = (q or "").strip()

    base = (
        select(Attempt, subject_expr.label("subject"))
        .where(*conditions)
        .order_by(Attempt.id.desc())
    )
    if keyword:
        # 题面是派生展示值（题库正文 / 事件 payload 的运行时 bank 题面 / 当前版本题干），
        # 按列表实际展示口径（_problem_text）在内存中对齐，total 按筛后重算。
        pairs = (await session.execute(base)).all()
        total = 0
    else:
        total = (
            await session.execute(
                select(func.count()).select_from(Attempt).where(*conditions)
            )
        ).scalar_one()
        pairs = (await session.execute(base.limit(limit).offset(offset))).all()
    rows = [row for row, _ in pairs]

    bank_ids = {row.problem_bank_id for row in rows if row.problem_bank_id}
    bank_texts = (
        dict(
            (
                await session.execute(
                    select(ProblemBankItem.id, ProblemBankItem.problem_text).where(
                        ProblemBankItem.id.in_(bank_ids)
                    )
                )
            ).all()
        )
        if bank_ids
        else {}
    )
    mistake_ids = {
        row.mistake_id
        for row in rows
        if row.problem_bank_id is None and row.mistake_id is not None
    }
    mistake_texts: dict[int, str | None] = {}
    if mistake_ids:
        for record in (
            await session.execute(
                select(
                    MistakeVersion.mistake_id,
                    MistakeVersion.problem_text,
                )
                .where(MistakeVersion.mistake_id.in_(mistake_ids))
                .order_by(MistakeVersion.mistake_id, MistakeVersion.version)
            )
        ).all():
            mistake_texts[record.mistake_id] = record.problem_text

    events = {
        event.id: event
        for event in (
            await session.scalars(
                select(LearningEvent).where(
                    LearningEvent.id.in_(
                        [row.learning_event_id for row in rows]
                    )
                )
            )
        ).all()
    }
    bank = await get_runtime_bank(session)
    question_ids: dict[int, str | None] = {}
    topic_ids: dict[int, str | None] = {}
    for row in rows:
        payload = _payload(events.get(row.learning_event_id))
        question_id = payload.get("quiz_question_id")
        topic_id = payload.get("quiz_topic_id")
        question_ids[row.id] = question_id if isinstance(question_id, str) else None
        topic_ids[row.id] = topic_id if isinstance(topic_id, str) else None

    def _problem_text(row: Attempt) -> str | None:
        if row.problem_bank_id is not None:
            return bank_texts.get(row.problem_bank_id)
        question_id = question_ids.get(row.id)
        if question_id:
            question = bank.question(question_id)
            if question is not None:
                return question.prompt
        if row.mistake_id is not None:
            return mistake_texts.get(row.mistake_id)
        return None

    items: list[AttemptInfo] = []
    for row, resolved_subject in pairs:
        text = _problem_text(row)
        if keyword and keyword.casefold() not in (text or "").casefold():
            continue
        items.append(
            AttemptInfo(
                id=row.id,
                mistake_id=row.mistake_id,
                kind=row.kind,
                source=row.source,
                problem_bank_id=row.problem_bank_id,
                question_id=question_ids.get(row.id),
                topic_id=topic_ids.get(row.id),
                answer_text=row.answer_text,
                is_correct=row.is_correct,
                problem_text=text,
                subject=resolved_subject,
                created_at=_naive_utc(row.created_at),
            )
        )
    if keyword:
        total = len(items)
        items = items[offset : offset + limit]
    return AttemptListResponse(
        items=items,
        total=total,
        limit=limit,
        offset=offset,
    )

