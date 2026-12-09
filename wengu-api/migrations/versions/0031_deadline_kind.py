"""P9-2：calendar_events.kind 放开 'deadline'（作业截止）

Revision ID: 0031_deadline_kind
Revises: 0030_recitation_kind_context
Create Date: 2026-12-09

- `ck_calendar_events_kind` CHECK 四值 → 五值（新增 'deadline'）。
- SQLite 改 CHECK 必须重建表：batch_alter_table(recreate="always") 反射重建，
  `ix_calendar_events_date` 索引与全部既有行原样保留（迁移测试逐列核对）。
- **不新增表**（业务表数仍 24）；deadline 只参与"临近置顶"，**不放宽每日上限**
  （`exam_day_limit_factor` 仍 exam 专属，语义零改）。

备份/回退：升级前把 wengu-api/data/wengu.db 复制到仓库外（migrations/README.md）。
回退：cd wengu-api && venv/Scripts/alembic downgrade -1；CHECK 收回四值，既有
exam/competition/leave/other 行内容零变化。若库里已存在 kind='deadline' 行，回退会因
CHECK 拒绝而失败——需先删除或改回旧 kind（与 0028 回退冲突同类，如实记录）。
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0031_deadline_kind"
down_revision: str | None = "0030_recitation_kind_context"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

CHECK_NAME = "ck_calendar_events_kind"
OLD_SQL = "kind IN ('exam', 'competition', 'leave', 'other')"
NEW_SQL = "kind IN ('exam', 'competition', 'leave', 'deadline', 'other')"


def _check_sql(table: str) -> dict[str, str]:
    return {
        constraint["name"]: constraint.get("sqltext") or ""
        for constraint in sa.inspect(op.get_bind()).get_check_constraints(table)
    }


def _has_deadline_ddl(table: str) -> bool:
    checks = _check_sql(table)
    return "deadline" in checks.get(CHECK_NAME, "")


def upgrade() -> None:
    if "calendar_events" not in sa.inspect(op.get_bind()).get_table_names():
        return
    if _has_deadline_ddl("calendar_events"):
        return

    checks = _check_sql("calendar_events")
    with op.batch_alter_table("calendar_events", recreate="always") as batch:
        if CHECK_NAME in checks:
            batch.drop_constraint(CHECK_NAME, type_="check")
        batch.create_check_constraint(CHECK_NAME, NEW_SQL)


def downgrade() -> None:
    if "calendar_events" not in sa.inspect(op.get_bind()).get_table_names():
        return
    if not _has_deadline_ddl("calendar_events"):
        return

    with op.batch_alter_table("calendar_events", recreate="always") as batch:
        batch.drop_constraint(CHECK_NAME, type_="check")
        batch.create_check_constraint(CHECK_NAME, OLD_SQL)
