"""P9-3 家长周报叙述：家长区只读展示 + 手动粘贴录入（全挂 require_parent）。

内核零模型：叙述由外部 agent 产出、家长经家长区手动粘贴；本模块不生成文本、
不触发任何模型/网络调用，叙述也不进判分/排期/掌握度/消息盒子聚合。
一周一报（week_start 唯一），来源固定 `ai`、不可由客户端改写。
"""

from __future__ import annotations

from datetime import UTC, date, datetime

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.session import require_parent
from app.core.database import get_session
from app.models import ParentReport

router = APIRouter(tags=["parent-reports"])

NARRATIVE_MAX = 10000


class ParentReportView(BaseModel):
    id: int
    week_start: date
    narrative: str
    source: str
    created_at: datetime


class ParentReportsResponse(BaseModel):
    items: list[ParentReportView]


class ParentReportCreate(BaseModel):
    """只收 week_start + 叙述正文；来源由服务端固定 'ai'，客户端不可传。"""

    week_start: date
    narrative: str = Field(min_length=1, max_length=NARRATIVE_MAX)


def _view(row: ParentReport) -> ParentReportView:
    return ParentReportView(
        id=row.id,
        week_start=row.week_start,
        narrative=row.narrative,
        source=row.source,
        created_at=row.created_at,
    )


@router.get(
    "/api/parent/reports",
    response_model=ParentReportsResponse,
    dependencies=[Depends(require_parent)],
)
async def list_parent_reports(
    session: AsyncSession = Depends(get_session),
) -> ParentReportsResponse:
    async with session.begin():
        rows = (
            await session.scalars(
                select(ParentReport).order_by(
                    ParentReport.week_start.desc(), ParentReport.id.desc()
                )
            )
        ).all()
    return ParentReportsResponse(items=[_view(row) for row in rows])


@router.post(
    "/api/parent/reports",
    response_model=ParentReportView,
    status_code=201,
    dependencies=[Depends(require_parent)],
)
async def create_parent_report(
    payload: ParentReportCreate,
    session: AsyncSession = Depends(get_session),
) -> ParentReportView:
    narrative = payload.narrative.strip()
    if not narrative:
        raise HTTPException(status_code=422, detail="周报正文不能为空")
    try:
        async with session.begin():
            existing = (
                await session.execute(
                    select(ParentReport.id).where(
                        ParentReport.week_start == payload.week_start
                    )
                )
            ).scalar_one_or_none()
            if existing is not None:
                raise HTTPException(
                    status_code=409, detail="该周已有周报：一周一报"
                )
            row = ParentReport(
                week_start=payload.week_start,
                narrative=narrative,
                source="ai",
                created_at=datetime.now(UTC),
            )
            session.add(row)
            await session.flush()
            view = _view(row)
    except IntegrityError:
        raise HTTPException(
            status_code=409, detail="该周已有周报：一周一报"
        ) from None
    return view
