"""P8-19：课表按学期日期区间制（timetable_slots 加区间 + period 16 + UNIQUE 调整）

Revision ID: 0028_timetable_term_range
Revises: 0027_papers
Create Date: 2026-12-06

- 加 `date_start` / `date_end`（Date NOT NULL，学期生效区间，含两端）。
- period CHECK 1–12 → 1–16（D17）。
- UNIQUE (weekday, period) → (weekday, period, date_start)：同学期同节唯一、跨学期可并存。
- 新增 CHECK `date_end >= date_start`。
- **不新增表**（业务表数仍 24）；SQLite 改列/约束必须 batch_alter_table(recreate="always")
  反射重建，保留既有 weekday 1–7 CHECK 与全部数据（0026 范式）。
- 既有行（生产库当前 0 行）升级时 date_start/date_end 取哨兵 `1970-01-01`：不会被任何
  日期的生效过滤命中，需家长在 UI 重新录入学期区间；迁移完成即移除 server_default，
  与模型 DDL 保持一致。

备份/回退：升级前把 wengu-api/data/wengu.db 复制到仓库外（migrations/README.md）。
回退：cd wengu-api && venv/Scripts/alembic downgrade -1；重建回 1–12 / UNIQUE(weekday,period)，
删两列与 date_range CHECK；既有行 weekday/period/subject/note 内容零变化，但区间信息丢失
且跨学期同节若已并存，回退会因旧 UNIQUE 冲突而失败（需先删重复行）。
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "0028_timetable_term_range"
down_revision: str | None = "0027_papers"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

OLD_PERIOD = "ck_timetable_slots_period"
OLD_UNIQUE = "uq_timetable_slots_weekday_period"
NEW_UNIQUE = "uq_timetable_slots_weekday_period_start"
DATE_RANGE = "ck_timetable_slots_date_range"
SENTINEL = "1970-01-01"


def _columns(table: str) -> set[str]:
    return {column["name"] for column in sa.inspect(op.get_bind()).get_columns(table)}


def _uniques(table: str) -> set[str]:
    return {
        constraint["name"]
        for constraint in sa.inspect(op.get_bind()).get_unique_constraints(table)
    }


def _checks(table: str) -> set[str]:
    return {
        constraint["name"]
        for constraint in sa.inspect(op.get_bind()).get_check_constraints(table)
    }


def upgrade() -> None:
    tables = sa.inspect(op.get_bind()).get_table_names()
    if "timetable_slots" not in tables:
        return
    cols = _columns("timetable_slots")
    uniques = _uniques("timetable_slots")
    checks = _checks("timetable_slots")
    if (
        {"date_start", "date_end"} <= cols
        and NEW_UNIQUE in uniques
        and DATE_RANGE in checks
        and OLD_UNIQUE not in uniques
    ):
        return

    with op.batch_alter_table("timetable_slots", recreate="always") as batch:
        if OLD_UNIQUE in uniques:
            batch.drop_constraint(OLD_UNIQUE, type_="unique")
        if OLD_PERIOD in checks:
            batch.drop_constraint(OLD_PERIOD, type_="check")
        if "date_start" not in cols:
            batch.add_column(
                sa.Column(
                    "date_start",
                    sa.Date(),
                    nullable=False,
                    server_default=sa.text(f"'{SENTINEL}'"),
                )
            )
        if "date_end" not in cols:
            batch.add_column(
                sa.Column(
                    "date_end",
                    sa.Date(),
                    nullable=False,
                    server_default=sa.text(f"'{SENTINEL}'"),
                )
            )
        batch.create_check_constraint(
            OLD_PERIOD, "period BETWEEN 1 AND 16"
        )
        if DATE_RANGE not in checks:
            batch.create_check_constraint(DATE_RANGE, "date_end >= date_start")
        batch.create_unique_constraint(
            NEW_UNIQUE, ["weekday", "period", "date_start"]
        )

    # 第二趟 recreate：去掉临时 server_default，使 DDL 与模型一致。
    # 分两趟是 SQLite batch 的限制：同一趟里"加带默认列 + 去默认"会让数据复制
    # SELECT 遗漏新列并以无默认的临时表接收，NOT NULL 直接失败。
    with op.batch_alter_table("timetable_slots", recreate="always") as batch:
        batch.alter_column("date_start", server_default=None)
        batch.alter_column("date_end", server_default=None)


def downgrade() -> None:
    tables = sa.inspect(op.get_bind()).get_table_names()
    if "timetable_slots" not in tables:
        return
    cols = _columns("timetable_slots")
    uniques = _uniques("timetable_slots")
    checks = _checks("timetable_slots")
    if "date_start" not in cols and NEW_UNIQUE not in uniques:
        return

    with op.batch_alter_table("timetable_slots", recreate="always") as batch:
        if NEW_UNIQUE in uniques:
            batch.drop_constraint(NEW_UNIQUE, type_="unique")
        if DATE_RANGE in checks:
            batch.drop_constraint(DATE_RANGE, type_="check")
        if OLD_PERIOD in checks:
            batch.drop_constraint(OLD_PERIOD, type_="check")
        batch.create_check_constraint(
            OLD_PERIOD, "period BETWEEN 1 AND 12"
        )
        batch.create_unique_constraint(OLD_UNIQUE, ["weekday", "period"])
        if "date_end" in cols:
            batch.drop_column("date_end")
        if "date_start" in cols:
            batch.drop_column("date_start")
