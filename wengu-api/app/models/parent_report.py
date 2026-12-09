"""P9-3：家长周报叙述（外部 agent 产出、家长手动粘贴，来源固定 ai）。

内核零模型：叙述不在 wengu 生成，也不进判分/排期/掌握度/消息盒子；本表只是
家长区只读展示的存储面。一周一报（week_start 唯一）。
"""

from __future__ import annotations

from datetime import date, datetime

from sqlalchemy import Date, DateTime, Integer, Text, UniqueConstraint, text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class ParentReport(Base):
    __tablename__ = "parent_reports"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    week_start: Mapped[date] = mapped_column(Date, nullable=False)
    narrative: Mapped[str] = mapped_column(Text, nullable=False)
    source: Mapped[str] = mapped_column(
        Text, nullable=False, server_default=text("'ai'")
    )
    created_at: Mapped[datetime] = mapped_column(DateTime, nullable=False)

    __table_args__ = (
        UniqueConstraint("week_start", name="uq_parent_reports_week_start"),
    )
