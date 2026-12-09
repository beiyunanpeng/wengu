"""P9-3 家长周报叙述：家长粘贴录入（写挂 require_parent）+ 孩子只读可见。

P9-3 退回改口径（2026-12-09 决策人裁定）：一周一报改为**同周覆盖更新**（不再 409，
已有 week_start 直接 UPDATE narrative/created_at，source 仍固定 ai、UNIQUE 保留）；
GET 去掉 require_parent（本机任何会话可读，孩子可见），POST 仍家长专属。
内核零模型：叙述由外部 agent 产出、家长经家长区手动粘贴；本模块不生成文本、
不触发任何模型/网络调用，叙述也不进判分/排期/掌握度/消息盒子聚合。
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


def _apply_update(
    row: ParentReport, narrative: str, moment: datetime
) -> None:
    """同周覆盖：只改正文与时间戳，来源保持不变（服务端固定 ai）。"""

    row.narrative = narrative
    row.created_at = moment
    row.source = "ai"


@router.get(
    "/api/parent/reports",
    response_model=ParentReportsResponse,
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
    moment = datetime.now(UTC)
    async with session.begin():
        existing = (
            await session.execute(
                select(ParentReport).where(
                    ParentReport.week_start == payload.week_start
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            _apply_update(existing, narrative, moment)
            await session.flush()
            return _view(existing)

        row = ParentReport(
            week_start=payload.week_start,
            narrative=narrative,
            source="ai",
            created_at=moment,
        )
        try:
            async with session.begin_nested():
                session.add(row)
                await session.flush()
        except IntegrityError:
            # 并发下 INSERT 撞 UNIQUE：转 UPDATE，不留 409 死分支。
            existing = (
                await session.execute(
                    select(ParentReport).where(
                        ParentReport.week_start == payload.week_start
                    )
                )
            ).scalar_one()
            _apply_update(existing, narrative, moment)
            await session.flush()
            return _view(existing)
    return _view(row)
