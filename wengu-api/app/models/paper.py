"""P8-22 套卷持久实体：只存引用（topic/seed/count），不存题面、不存完成计数。

完成状态由 `learning_events` 的 `paper_completed` 事实派生（D23②）；
表结构七字段（+id）：name / subject / topic_id / seed / count / status / published_at。
"""

from __future__ import annotations

from datetime import datetime

from sqlalchemy import CheckConstraint, DateTime, ForeignKey, Integer, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base

PAPER_DRAFT = "draft"
PAPER_PUBLISHED = "published"
PAPER_STATUSES = (PAPER_DRAFT, PAPER_PUBLISHED)


class Paper(Base):
    __tablename__ = "papers"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(Text, nullable=False)
    subject: Mapped[str] = mapped_column(Text, nullable=False)
    topic_id: Mapped[str | None] = mapped_column(
        ForeignKey("knowledge_seed.id", ondelete="SET NULL"), nullable=True
    )
    seed: Mapped[int] = mapped_column(Integer, nullable=False)
    count: Mapped[int] = mapped_column(Integer, nullable=False)
    status: Mapped[str] = mapped_column(Text, nullable=False, default=PAPER_PUBLISHED)
    published_at: Mapped[datetime | None] = mapped_column(DateTime, nullable=True)

    __table_args__ = (
        CheckConstraint(
            "status IN ('draft','published')", name="ck_papers_status"
        ),
        CheckConstraint("seed >= 0", name="ck_papers_seed"),
        CheckConstraint("count >= 1 AND count <= 20", name="ck_papers_count"),
    )
