"""P8-22：套卷持久实体 papers（只存引用，不存题面/不存完成计数）

Revision ID: 0027_papers
Revises: 0026_recitation_source
Create Date: 2026-12-06

- 新表 papers 七字段（+id）：name / subject / topic_id / seed / count / status / published_at。
- **不存题面**（D23①）：卷面按 topic_id + seed + count 确定性重放重建。
- **不存完成计数**（D23②）：完成事实写 learning_events(type='paper_completed')，
  完成状态由事件派生；表内只有生命周期 status('draft'/'published')。
- `topic_id` 引用 knowledge_seed(id) ON DELETE SET NULL：家长删除本地点不连坐套卷，
  卷面重放时再报知识点缺失；无其它表被创建或修改（dictation_sheets 一行不动，D33=A）。

备份/回退：升级前把 wengu-api/data/wengu.db 复制到仓库外（migrations/README.md）。
回退：cd wengu-api && venv/Scripts/alembic downgrade -1；只 drop `papers` 表，
既有 learning_events / attempts / dictation_sheets 等内容零变化（paper_completed
事件成为无表引用的历史事实，保留可审计）。
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0027_papers"
down_revision: str | None = "0026_recitation_source"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    if "papers" in sa.inspect(op.get_bind()).get_table_names():
        return
    op.create_table(
        "papers",
        sa.Column("id", sa.Integer(), primary_key=True),
        sa.Column("name", sa.Text(), nullable=False),
        sa.Column("subject", sa.Text(), nullable=False),
        sa.Column(
            "topic_id",
            sa.Text(),
            sa.ForeignKey("knowledge_seed.id", ondelete="SET NULL"),
            nullable=True,
        ),
        sa.Column("seed", sa.Integer(), nullable=False),
        sa.Column("count", sa.Integer(), nullable=False),
        sa.Column(
            "status", sa.Text(), nullable=False, server_default=sa.text("'published'")
        ),
        sa.Column("published_at", sa.DateTime(), nullable=True),
        sa.CheckConstraint(
            "status IN ('draft','published')", name="ck_papers_status"
        ),
        sa.CheckConstraint("seed >= 0", name="ck_papers_seed"),
        sa.CheckConstraint(
            "count >= 1 AND count <= 20", name="ck_papers_count"
        ),
    )


def downgrade() -> None:
    if "papers" not in sa.inspect(op.get_bind()).get_table_names():
        return
    op.drop_table("papers")
