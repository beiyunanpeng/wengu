"""P8-36：recitation_items 加 kind / context（分科形态 + 可选例句）

Revision ID: 0030_recitation_kind_context
Revises: 0029_import_entry_kind
Create Date: 2026-12-07

- `kind TEXT NULL`：word/phrase/passage/formula/concept（应用层白名单校验；
  NULL = 未分类，旧行不回填）。
- `context TEXT NULL`：可选例句/上下文，纯展示，不进判分/排期。
- **加列不新增表**（表数仍 24）；不加 DB CHECK、不加 feature flag；
  up/down/up 可重入。

备份/回退：升级前把 `wengu-api/data/wengu.db` 复制到仓库外（migrations/README.md）。
回退：cd wengu-api && venv/Scripts/alembic downgrade -1；只删两列，条目其余字段与
复习事实零变化，但形态/例句标记随列丢失——需要保留时先备份。
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0030_recitation_kind_context"
down_revision: str | None = "0029_import_entry_kind"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _columns() -> set[str]:
    if "recitation_items" not in sa.inspect(op.get_bind()).get_table_names():
        return set()
    return {
        column["name"]
        for column in sa.inspect(op.get_bind()).get_columns("recitation_items")
    }


def upgrade() -> None:
    if "recitation_items" not in sa.inspect(op.get_bind()).get_table_names():
        return
    columns = _columns()
    with op.batch_alter_table("recitation_items") as batch:
        if "kind" not in columns:
            batch.add_column(sa.Column("kind", sa.Text(), nullable=True))
        if "context" not in columns:
            batch.add_column(sa.Column("context", sa.Text(), nullable=True))


def downgrade() -> None:
    if "recitation_items" not in sa.inspect(op.get_bind()).get_table_names():
        return
    columns = _columns()
    if "kind" not in columns and "context" not in columns:
        return
    with op.batch_alter_table("recitation_items") as batch:
        if "context" in columns:
            batch.drop_column("context")
        if "kind" in columns:
            batch.drop_column("kind")
