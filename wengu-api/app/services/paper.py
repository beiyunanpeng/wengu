"""P8-22 套卷：持久实体只存引用，完成事实走 learning_events。

纪律（D23=B / D33=A）：
- papers 表只存 name/subject/topic_id/seed/count/status/published_at，**不存题面**
  （卷面按 topic_id+seed+count 确定性重放）也**不存完成计数**（事件派生）。
- 完成 = 逐题判分复用 `submit_paper`（system_quiz/自评同一套），再追加一条
  `paper_completed` 事实（payload 对齐 system_quiz 形态：套卷标识 + 结果计数）。
- 与 dictation_sheets（默写卷）完全解耦：本模块不读写该表，列表也绝不混入默写卷。
"""

from __future__ import annotations

import json
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from datetime import UTC, date, datetime
from typing import Any, Literal

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.subjects import valid_subject_names
from app.models import LearningEvent, Paper
from app.models.paper import PAPER_PUBLISHED
from app.services.events import record_event
from app.services.quiz import (
    PaperAnswer,
    PaperSubmitResult,
    QuizError,
    submit_paper,
)

PAPER_COMPLETED = "paper_completed"
MAX_PAPER_COUNT = 20
MAX_SEED = 0xFFFFFFFF
MAX_NAME = 80


class PaperNotFound(LookupError):
    """套卷不存在（API 映射 404）。"""


class PaperInvalid(ValueError):
    """套卷输入非法或不可重放（API 映射 422/409）。"""


@dataclass(frozen=True)
class PaperCompletionState:
    completed: bool
    correct: int
    wrong: int
    skipped: int
    completed_on: date | None


EMPTY_COMPLETION = PaperCompletionState(
    completed=False, correct=0, wrong=0, skipped=0, completed_on=None
)


def _payload(event: LearningEvent) -> Mapping[str, Any]:
    if not event.payload:
        return {}
    try:
        data = json.loads(event.payload)
    except (TypeError, json.JSONDecodeError):
        return {}
    return data if isinstance(data, dict) else {}


def _completion_from_payload(payload: Mapping[str, Any]) -> PaperCompletionState:
    def _int(key: str) -> int:
        value = payload.get(key)
        if isinstance(value, bool) or not isinstance(value, int) or value < 0:
            return 0
        return value

    raw_day = payload.get("completed_on")
    day = None
    if isinstance(raw_day, str):
        try:
            day = date.fromisoformat(raw_day)
        except ValueError:
            day = None
    return PaperCompletionState(
        completed=True,
        correct=_int("correct"),
        wrong=_int("wrong"),
        skipped=_int("skipped"),
        completed_on=day,
    )


async def _completion_map(
    session: AsyncSession, paper_ids: Sequence[int]
) -> dict[int, PaperCompletionState]:
    if not paper_ids:
        return {}
    rows = (
        await session.scalars(
            select(LearningEvent)
            .where(LearningEvent.type == PAPER_COMPLETED)
            .order_by(LearningEvent.id)
        )
    ).all()
    wanted = set(paper_ids)
    result: dict[int, PaperCompletionState] = {}
    for row in rows:
        payload = _payload(row)
        paper_id = payload.get("paper_id")
        if isinstance(paper_id, bool) or not isinstance(paper_id, int):
            continue
        if paper_id in wanted:
            result[paper_id] = _completion_from_payload(payload)
    return result


async def create_paper(
    session: AsyncSession,
    *,
    name: str,
    subject: str,
    topic_id: str,
    seed: int,
    count: int,
    now: datetime | None = None,
) -> Paper:
    """家长组卷：写入引用 + 立即可用（status=published）。"""

    clean_name = name.strip()
    clean_subject = subject.strip()
    if not clean_name or len(clean_name) > MAX_NAME:
        raise PaperInvalid(f"套卷名称需为 1–{MAX_NAME} 个字符")
    if clean_subject not in await valid_subject_names(session):
        raise PaperInvalid("subject 必须是 /api/subjects 真源中的学科")
    if not 1 <= count <= MAX_PAPER_COUNT:
        raise PaperInvalid(f"题数需为 1–{MAX_PAPER_COUNT}")
    if seed < 0 or seed > MAX_SEED:
        raise PaperInvalid("seed 超出范围")
    try:
        # 只做存在性/可抽题校验，不落任何题面（重放时才重建）。
        from app.services.quiz import build_paper

        await build_paper(session, topic_id, seed, count)
    except QuizError as exc:
        raise PaperInvalid(str(exc)) from None

    moment = now or datetime.now(UTC)
    row = Paper(
        name=clean_name,
        subject=clean_subject,
        topic_id=topic_id,
        seed=seed,
        count=count,
        status=PAPER_PUBLISHED,
        published_at=moment,
    )
    session.add(row)
    await session.flush()
    return row


async def list_papers(
    session: AsyncSession, *, subject: str | None = None
) -> list[tuple[Paper, PaperCompletionState]]:
    """孩子/家长列表：仅 published；只查 papers 表（绝不读 dictation_sheets）。"""

    stmt = select(Paper).where(Paper.status == PAPER_PUBLISHED)
    if subject is not None and subject.strip():
        stmt = stmt.where(Paper.subject == subject.strip())
    rows = (
        await session.scalars(
            stmt.order_by(Paper.published_at.desc(), Paper.id.desc())
        )
    ).all()
    completions = await _completion_map(session, [row.id for row in rows])
    return [
        (row, completions.get(row.id, EMPTY_COMPLETION)) for row in rows
    ]


async def get_paper(session: AsyncSession, paper_id: int) -> Paper:
    row = await session.get(Paper, paper_id)
    if row is None:
        raise PaperNotFound("套卷不存在")
    return row


async def paper_completion(
    session: AsyncSession, paper_id: int
) -> PaperCompletionState:
    await get_paper(session, paper_id)
    return (await _completion_map(session, [paper_id])).get(
        paper_id, EMPTY_COMPLETION
    )


@dataclass(frozen=True)
class PaperCompletionResult:
    paper: Paper
    result: PaperSubmitResult
    event: LearningEvent
    created: bool
    state: PaperCompletionState


async def complete_paper(
    session: AsyncSession,
    paper_id: int,
    *,
    answers: Sequence[PaperAnswer],
    completed_on: date,
    actor: Literal["student", "parent"] = "student",
    now: datetime | None = None,
) -> PaperCompletionResult:
    """完成一套：逐题判分（复用 submit_paper）+ 写一条 paper_completed 事实。"""

    paper = await get_paper(session, paper_id)
    if paper.topic_id is None:
        raise PaperInvalid("套卷引用的知识点已被删除，无法完成")
    result = await submit_paper(
        session,
        topic_id=paper.topic_id,
        seed=paper.seed,
        count=paper.count,
        answers=answers,
        completed_on=completed_on,
        actor=actor,
        now=now,
    )
    correct = result.correct
    wrong = result.wrong
    skipped = sum(1 for item in result.items if item.status == "skipped")
    payload = {
        "kind": PAPER_COMPLETED,
        "paper_id": paper.id,
        "name": paper.name,
        "subject": paper.subject,
        "topic_id": paper.topic_id,
        "seed": paper.seed,
        "count": paper.count,
        "correct": correct,
        "wrong": wrong,
        "skipped": skipped,
        "completed_on": completed_on.isoformat(),
    }
    event, created = await record_event(
        session,
        PAPER_COMPLETED,
        actor,
        idempotency_key=f"paper_completed:{paper.id}",
        payload=payload,
    )
    state = _completion_from_payload(_payload(event))
    return PaperCompletionResult(
        paper=paper,
        result=result,
        event=event,
        created=created,
        state=state,
    )
