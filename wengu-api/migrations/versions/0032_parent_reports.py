"""P9-3：新增 parent_reports 家长周报叙述表（业务表 24→25）

Revision ID: 0032_parent_reports
Revises: 0031_deadline_kind
Create Date: 2026-12-09

- 新表 `parent_reports`：id PK、week_start Date NOT NULL UNIQUE（一周一报）、
  narrative Text NOT NULL、source Text NOT NULL default 'ai'、created_at DateTime NOT NULL。
- **内核零模型**：叙述由外部 agent 产出、家长在家长区手动粘贴，wengu 不生成；
  表只服务家长区只读展示，不进判分/排期/掌握度/消息盒子。
- 新表使业务表数 24→25（`test_migrations` EXPECTED_TABLES/表数断言与文档当前态同步）。

备份/回退：升级前把 wengu-api/data/wengu.db 复制到仓库外（migrations/README.md）。
回退：cd wengu-api && venv/Scripts/alembic downgrade -1；只 drop `parent_reports`，
其余表与数据零变化（周报叙述随表删除、不可找回）。
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0032_parent_reports"
down_revision: str | None = "0031_deadline_kind"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    if "parent_reports" in sa.inspect(op.get_bind()).get_table_names():
        return
    op.create_table(
        "parent_reports",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("week_start", sa.Date(), nullable=False),
        sa.Column("narrative", sa.Text(), nullable=False),
        sa.Column(
            "source", sa.Text(), nullable=False, server_default=sa.text("'ai'")
        ),
        sa.Column("created_at", sa.DateTime(), nullable=False),
        sa.UniqueConstraint("week_start", name="uq_parent_reports_week_start"),
    )


def downgrade() -> None:
    if "parent_reports" not in sa.inspect(op.get_bind()).get_table_names():
        return
    op.drop_table("parent_reports")
