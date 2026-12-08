"""P2-3 课表/日历 API：录入（家长）→ 展示（孩子同见）→ 考试日放宽复习上限。

硬边界：课表/日历是**约束层**，不是任务源主体。这里只有 CRUD 与窗口查询，
不生成任务、不做时间块、不做冲突检测、不建"考试科目↔知识点"映射。
写操作（增删）挂 `require_parent`；读操作属于孩子区，免 PIN。

校验：weekday 1–7、period 1–16、学期区间 date_start ≤ date_end、kind 枚举、
日期合法一律 422；同一学期同一节次重复录入由
`UNIQUE(weekday, period, date_start)` 兜底返回 409（编辑 = 删了重加）。
`GET /api/timetable?date=` 只返回该日生效（落在学期区间内）的课表；
`POST /api/timetable/copy` 支持整学期复制与周课表复制到目标周。
"""

from __future__ import annotations

from datetime import date, timedelta
from typing import Annotated, Literal

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel, Field, StringConstraints
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.session import require_parent
from app.api.subjects import SUBJECT_NOT_IN_SOURCE, valid_subject_names
from app.core.database import get_session
from app.models import CalendarEvent, TimetableSlot

router = APIRouter(tags=["schedule"])

CalendarKind = Literal["exam", "competition", "leave", "deadline", "other"]
SubjectText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=40)
]
TitleText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)
]
NoteText = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200)
]

DEFAULT_EVENT_WINDOW_DAYS = 30


class TimetableSlotView(BaseModel):
    id: int
    weekday: int
    period: int
    subject: str
    note: str | None
    date_start: date
    date_end: date


class TimetableSlotCreate(BaseModel):
    weekday: int = Field(ge=1, le=7)
    period: int = Field(ge=1, le=16)
    subject: SubjectText
    note: NoteText | None = None
    date_start: date
    date_end: date


class TimetableResponse(BaseModel):
    items: list[TimetableSlotView]
    date: date | None


class TimetableCopyRequest(BaseModel):
    mode: Literal["term", "week"]
    source_date: date
    target_date_start: date | None = None
    target_date_end: date | None = None
    target_date: date | None = None


class TimetableCopyResponse(BaseModel):
    copied: int
    skipped: int
    date_start: date
    date_end: date


class CalendarEventView(BaseModel):
    id: int
    date: date
    title: str
    kind: CalendarKind
    subject: str | None
    note: str | None


class CalendarEventCreate(BaseModel):
    date: date
    title: TitleText
    kind: CalendarKind
    subject: SubjectText | None = None
    note: NoteText | None = None


class CalendarEventsResponse(BaseModel):
    items: list[CalendarEventView]


async def _require_subject(session: AsyncSession, subject: str | None) -> None:
    """P8-1 R2：subject 写入时必须 ∈ 学科真源集合，否则 422 稳定错误码。"""

    if subject is None or subject in await valid_subject_names(session):
        return
    raise HTTPException(
        status_code=422,
        detail={"message": "学科不在学科清单中", "code": SUBJECT_NOT_IN_SOURCE},
    )


def _slot_view(row: TimetableSlot) -> TimetableSlotView:
    return TimetableSlotView(
        id=row.id,
        weekday=row.weekday,
        period=row.period,
        subject=row.subject,
        note=row.note,
        date_start=row.date_start,
        date_end=row.date_end,
    )


def _monday(value: date) -> date:
    return value - timedelta(days=value.weekday())


def _event_view(row: CalendarEvent) -> CalendarEventView:
    return CalendarEventView(
        id=row.id,
        date=row.date,
        title=row.title,
        kind=row.kind,
        subject=row.subject,
        note=row.note,
    )


@router.get("/api/timetable", response_model=TimetableResponse)
async def list_timetable(
    date_value: date | None = Query(default=None, alias="date"),
    session: AsyncSession = Depends(get_session),
) -> TimetableResponse:
    """周固定节次；传 date 时只返回该日落在 [date_start, date_end] 的课表。"""

    stmt = select(TimetableSlot)
    if date_value is not None:
        stmt = stmt.where(
            TimetableSlot.date_start <= date_value,
            TimetableSlot.date_end >= date_value,
        )
    async with session.begin():
        rows = (
            await session.scalars(
                stmt.order_by(
                    TimetableSlot.weekday,
                    TimetableSlot.period,
                    TimetableSlot.date_start,
                )
            )
        ).all()
    return TimetableResponse(
        items=[_slot_view(row) for row in rows], date=date_value
    )


@router.post(
    "/api/timetable/slots",
    response_model=TimetableSlotView,
    status_code=201,
    dependencies=[Depends(require_parent)],
)
async def create_timetable_slot(
    payload: TimetableSlotCreate,
    session: AsyncSession = Depends(get_session),
) -> TimetableSlotView:
    try:
        if payload.date_end < payload.date_start:
            raise HTTPException(status_code=422, detail="date_end 不能早于 date_start")
        async with session.begin():
            await _require_subject(session, payload.subject)
            row = TimetableSlot(
                weekday=payload.weekday,
                period=payload.period,
                subject=payload.subject,
                note=payload.note or None,
                date_start=payload.date_start,
                date_end=payload.date_end,
            )
            session.add(row)
            await session.flush()
            view = _slot_view(row)
    except IntegrityError:
        raise HTTPException(
            status_code=409,
            detail="该节次已有课程；请先删除原课程再重新添加",
        ) from None
    return view


@router.post(
    "/api/timetable/copy",
    response_model=TimetableCopyResponse,
    dependencies=[Depends(require_parent)],
)
async def copy_timetable(
    payload: TimetableCopyRequest,
    session: AsyncSession = Depends(get_session),
) -> TimetableCopyResponse:
    """复制课表：整学期（term）或周课表到目标周（week）。

    冲突策略：目标学期/目标周已存在同 (weekday, period) 行则跳过并计数，
    绝不覆盖既有课表。
    """

    async with session.begin():
        if payload.mode == "term":
            if payload.target_date_start is None or payload.target_date_end is None:
                raise HTTPException(
                    status_code=422,
                    detail="整学期复制需要 target_date_start 与 target_date_end",
                )
            if payload.target_date_end < payload.target_date_start:
                raise HTTPException(
                    status_code=422,
                    detail="target_date_end 不能早于 target_date_start",
                )
            target_start = payload.target_date_start
            target_end = payload.target_date_end
        else:
            if payload.target_date is None:
                raise HTTPException(
                    status_code=422, detail="周复制需要 target_date"
                )
            target_start = _monday(payload.target_date)
            target_end = target_start + timedelta(days=6)
        source_rows = (
            await session.scalars(
                select(TimetableSlot).where(
                    TimetableSlot.date_start <= payload.source_date,
                    TimetableSlot.date_end >= payload.source_date,
                )
            )
        ).all()
        if not source_rows:
            raise HTTPException(
                status_code=422, detail="源日期没有生效中的课表可复制"
            )

        existing = {
            (row.weekday, row.period)
            for row in (
                await session.scalars(
                    select(TimetableSlot).where(
                        TimetableSlot.date_start == target_start,
                        TimetableSlot.date_end == target_end,
                    )
                )
            ).all()
        }
        copied = 0
        skipped = 0
        for row in source_rows:
            key = (row.weekday, row.period)
            if key in existing:
                skipped += 1
                continue
            session.add(
                TimetableSlot(
                    weekday=row.weekday,
                    period=row.period,
                    subject=row.subject,
                    note=row.note,
                    date_start=target_start,
                    date_end=target_end,
                )
            )
            existing.add(key)
            copied += 1
        await session.flush()
    return TimetableCopyResponse(
        copied=copied,
        skipped=skipped,
        date_start=target_start,
        date_end=target_end,
    )


@router.delete(
    "/api/timetable/slots/{slot_id}",
    dependencies=[Depends(require_parent)],
)
async def delete_timetable_slot(
    slot_id: int,
    session: AsyncSession = Depends(get_session),
) -> dict[str, int]:
    async with session.begin():
        row = await session.get(TimetableSlot, slot_id)
        if row is None:
            raise HTTPException(status_code=404, detail="节次不存在")
        await session.delete(row)
    return {"deleted": slot_id}


@router.get("/api/calendar/events", response_model=CalendarEventsResponse)
async def list_calendar_events(
    from_date: date | None = Query(default=None, alias="from"),
    to_date: date | None = Query(default=None, alias="to"),
    session: AsyncSession = Depends(get_session),
) -> CalendarEventsResponse:
    """按日期升序返回窗口内事件；缺省为未来 30 天（含今天）。"""

    start = from_date or date.today()
    end = to_date or start + timedelta(days=DEFAULT_EVENT_WINDOW_DAYS)
    if end < start:
        raise HTTPException(status_code=422, detail="to 不能早于 from")
    async with session.begin():
        rows = (
            await session.scalars(
                select(CalendarEvent)
                .where(CalendarEvent.date >= start, CalendarEvent.date <= end)
                .order_by(CalendarEvent.date, CalendarEvent.id)
            )
        ).all()
    return CalendarEventsResponse(items=[_event_view(row) for row in rows])


@router.post(
    "/api/calendar/events",
    response_model=CalendarEventView,
    status_code=201,
    dependencies=[Depends(require_parent)],
)
async def create_calendar_event(
    payload: CalendarEventCreate,
    session: AsyncSession = Depends(get_session),
) -> CalendarEventView:
    async with session.begin():
        await _require_subject(session, payload.subject)
        row = CalendarEvent(
            date=payload.date,
            title=payload.title,
            kind=payload.kind,
            subject=payload.subject or None,
            note=payload.note or None,
        )
        session.add(row)
        await session.flush()
        view = _event_view(row)
    return view


@router.delete(
    "/api/calendar/events/{event_id}",
    dependencies=[Depends(require_parent)],
)
async def delete_calendar_event(
    event_id: int,
    session: AsyncSession = Depends(get_session),
) -> dict[str, int]:
    async with session.begin():
        row = await session.get(CalendarEvent, event_id)
        if row is None:
            raise HTTPException(status_code=404, detail="事件不存在")
        await session.delete(row)
    return {"deleted": event_id}
