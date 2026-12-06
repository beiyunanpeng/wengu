"""P8-22 套卷 API：家长组卷 / 孩子按学科选套 / 完成写事件。

边界：卷面按 (topic_id, seed, count) 确定性重放，接口不下发答案；完成复用
`submit_paper` 判分后追加一条 `paper_completed` 事实。默认孩子区可读可交卷，
创建挂 `require_parent`。与默写卷（dictation_sheets）互不混入。
"""

from __future__ import annotations

from datetime import date

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, StrictInt
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.session import require_parent
from app.core.database import get_session
from app.models.paper import PAPER_PUBLISHED
from app.schemas.quiz import QuizQuestionView, quiz_view
from app.services.paper import (
    MAX_PAPER_COUNT,
    MAX_SEED,
    PaperCompletionState,
    PaperInvalid,
    PaperNotFound,
    complete_paper,
    create_paper,
    get_paper,
    list_papers,
)
from app.services.quiz import (
    PaperAnswer,
    QuizDuplicateQuestion,
    QuizInvalid,
    QuizQuestionNotInPaper,
    QuizTopicNotFound,
    build_paper,
)

router = APIRouter(tags=["papers"])


class PaperCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=80)
    subject: str = Field(min_length=1, max_length=80)
    topic_id: str = Field(min_length=1, max_length=64)
    seed: StrictInt = Field(ge=0, le=MAX_SEED)
    count: StrictInt = Field(default=3, ge=1, le=MAX_PAPER_COUNT)


class PaperItem(BaseModel):
    id: int
    name: str
    subject: str
    topic_id: str | None
    seed: int
    count: int
    status: str
    published_at: str | None
    completed: bool
    correct: int
    wrong: int
    skipped: int
    completed_on: date | None


class PaperListResponse(BaseModel):
    items: list[PaperItem]
    total: int


class PaperDetailResponse(PaperItem):
    items: list[QuizQuestionView]


class PaperAnswerItem(BaseModel):
    question_id: str = Field(min_length=1, max_length=80)
    answer: str | None = Field(default=None, max_length=2000)
    correct: bool | None = None


class PaperCompleteRequest(BaseModel):
    completed_on: date | None = None
    items: list[PaperAnswerItem] = Field(min_length=1, max_length=MAX_PAPER_COUNT)


class PaperCompleteResponse(BaseModel):
    paper_id: int
    event_id: int
    created: bool
    correct: int
    wrong: int
    skipped: int
    completed_on: date | None


def _iso(value) -> str | None:
    return None if value is None else value.isoformat()


def _item(row, state: PaperCompletionState) -> PaperItem:
    return PaperItem(
        id=row.id,
        name=row.name,
        subject=row.subject,
        topic_id=row.topic_id,
        seed=row.seed,
        count=row.count,
        status=row.status,
        published_at=_iso(row.published_at),
        completed=state.completed,
        correct=state.correct,
        wrong=state.wrong,
        skipped=state.skipped,
        completed_on=state.completed_on,
    )


@router.post(
    "/api/papers",
    response_model=PaperItem,
    status_code=201,
    dependencies=[Depends(require_parent)],
)
async def create_paper_endpoint(
    payload: PaperCreateRequest,
    session: AsyncSession = Depends(get_session),
) -> PaperItem:
    async with session.begin():
        try:
            row = await create_paper(
                session,
                name=payload.name,
                subject=payload.subject,
                topic_id=payload.topic_id,
                seed=payload.seed,
                count=payload.count,
            )
        except PaperInvalid as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
    return _item(row, PaperCompletionState(False, 0, 0, 0, None))


@router.get("/api/papers", response_model=PaperListResponse)
async def list_papers_endpoint(
    subject: str | None = Query(default=None, max_length=80),
    session: AsyncSession = Depends(get_session),
) -> PaperListResponse:
    async with session.begin():
        rows = await list_papers(session, subject=subject)
    items = [_item(row, state) for row, state in rows]
    return PaperListResponse(items=items, total=len(items))


@router.get("/api/papers/{paper_id}", response_model=PaperDetailResponse)
async def get_paper_endpoint(
    paper_id: int,
    session: AsyncSession = Depends(get_session),
) -> PaperDetailResponse:
    """按 seed 重放卷面；同 seed+count 结果确定，题面不落库。"""

    async with session.begin():
        try:
            row = await get_paper(session, paper_id)
        except PaperNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        if row.status != PAPER_PUBLISHED:
            raise HTTPException(status_code=409, detail="套卷尚未发布")
        if row.topic_id is None:
            raise HTTPException(status_code=409, detail="套卷引用的知识点已被删除")
        try:
            paper = await build_paper(session, row.topic_id, row.seed, row.count)
        except QuizTopicNotFound as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from None
        from app.services.paper import paper_completion

        state = await paper_completion(session, paper_id)
    base = _item(row, state)
    return PaperDetailResponse(
        **base.model_dump(),
        items=[
            quiz_view(
                item.question,
                mode=item.mode,
                seed=paper.seed,
                pool_size=paper.pool_total,
            )
            for item in paper.items
        ],
    )


@router.post(
    "/api/papers/{paper_id}/complete",
    response_model=PaperCompleteResponse,
)
async def complete_paper_endpoint(
    paper_id: int,
    payload: PaperCompleteRequest,
    session: AsyncSession = Depends(get_session),
) -> PaperCompleteResponse:
    async with session.begin():
        try:
            outcome = await complete_paper(
                session,
                paper_id,
                answers=[
                    PaperAnswer(
                        question_id=entry.question_id,
                        answer=entry.answer,
                        correct=entry.correct,
                    )
                    for entry in payload.items
                ],
                completed_on=payload.completed_on or date.today(),
            )
        except PaperNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        except PaperInvalid as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from None
        except (QuizDuplicateQuestion, QuizQuestionNotInPaper, QuizInvalid) as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
    return PaperCompleteResponse(
        paper_id=outcome.paper.id,
        event_id=outcome.event.id,
        created=outcome.created,
        correct=outcome.state.correct,
        wrong=outcome.state.wrong,
        skipped=outcome.state.skipped,
        completed_on=outcome.state.completed_on,
    )
