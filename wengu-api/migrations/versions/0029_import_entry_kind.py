"""P8-34：import_batches 加 entry_kind（'agent'|'manual'，来源途径）

Revision ID: 0029_import_entry_kind
Revises: 0028_timetable_term_range
Create Date: 2026-12-07

- 给 `import_batches` 加 `entry_kind TEXT NULL`：'manual' = 家长手填，
  'agent' = 监听目录 / 粘贴 JSON / 文件上传；**NULL 为历史行，按 'agent' 解释**
  （查询层用 `entry_kind = 'agent' OR entry_kind IS NULL`）。
- 取值校验放应用层（写入参数 Literal + 服务层白名单），**不加 DB CHECK**：本票是纯加列，
  不需要 recreate；表数仍 24。
- 不新增表、不加 feature flag、不动 SUPPORTED_CHANNELS 通道契约。

备份/回退：升级前把 `wengu-api/data/wengu.db` 复制到仓库外（migrations/README.md）。
回退：cd wengu-api && venv/Scripts/alembic downgrade -1；只删 entry_kind 列，
既有 batch / 草稿 / 错题等业务数据零变化，但途径标记丢失——需要保留时先备份。
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0029_import_entry_kind"
down_revision: str | None = "0028_timetable_term_range"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def _columns() -> set[str]:
    if "import_batches" not in sa.inspect(op.get_bind()).get_table_names():
        return set()
    return {
        column["name"]
        for column in sa.inspect(op.get_bind()).get_columns("import_batches")
    }


def upgrade() -> None:
    if "import_batches" not in sa.inspect(op.get_bind()).get_table_names():
        return
    if "entry_kind" in _columns():
        return
    with op.batch_alter_table("import_batches") as batch:
        batch.add_column(sa.Column("entry_kind", sa.Text(), nullable=True))


def downgrade() -> None:
    if "import_batches" not in sa.inspect(op.get_bind()).get_table_names():
        return
    if "entry_kind" not in _columns():
        return
    with op.batch_alter_table("import_batches") as batch:
        batch.drop_column("entry_kind")
