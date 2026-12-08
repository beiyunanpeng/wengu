"""P8-7 日历硬事件投影 + 计划行学科/题干 守卫（只读投影、零迁移、零模型）。

覆盖 DoD：
- 硬事件投影：exam 事件出现在 /api/reviews/calendar 该日 `events`，且 note 绝不进响应任何字段；
- 无主考点错题 → planned.subject=None（D18=A「未分科」，禁止静默丢弃）；
- 题干服务端截断：60 字原样、61 字 → 前 59 字 + 截断标记（仍 60 字）；
- 学科映射来源唯一：calendar.py 复用 services.subjects，禁止另建学科字面映射。
"""

from __future__ import annotations

import json
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import CalendarEvent, KnowledgeSeed, Mistake, ReviewSchedule
from app.services.calendar import (
    CALENDAR_EVENT_TYPES,
    TRUNCATION_MARKER,
    truncate_problem_text,
)
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]

CHANNEL = "agent_transcribe_v1"

# seed 学科 id 前缀（cnm_/cne_/…）：calendar.py 若另建前缀→学科映射 dict 必出现 → 红。
_SEED_PREFIX_RE = re.compile(r'"cn[a-z]_')


# ---------------------------------------------------------------------------
# 纯单测：题干截断（两侧字面 60/61，不写 CONST±1）
# ---------------------------------------------------------------------------


@pytest.mark.unit
def test_truncate_problem_text_boundary() -> None:
    assert truncate_problem_text("题" * 59) == "题" * 59
    assert truncate_problem_text("题" * 60) == "题" * 60  # 60 字原样
    assert truncate_problem_text("题" * 61) == "题" * 59 + TRUNCATION_MARKER  # 61 字 → 59 + 标记
    assert len(truncate_problem_text("题" * 61)) == 60  # 恰 60 字


@pytest.mark.unit
def test_calendar_reuses_unique_subject_mapping() -> None:
    """学科映射来源唯一：calendar.py 只准复用 services.subjects，禁止另建字面映射。"""

    src = (API_DIR / "app" / "services" / "calendar.py").read_text(encoding="utf-8")
    assert "from app.services.subjects import" in src
    assert "subject_for_topic" in src
    assert "load_topics" in src
    assert _SEED_PREFIX_RE.search(src) is None, "calendar.py 出现了前缀→学科映射字面"


# ---------------------------------------------------------------------------
# 集成：硬事件投影 + note 隐私 + 未分科 + 题干截断
# ---------------------------------------------------------------------------


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "calendar.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")
    engine = create_sqlite_engine(db_path)
    return async_sessionmaker(engine, expire_on_commit=False)


@asynccontextmanager
async def _client(factory: async_sessionmaker) -> AsyncIterator[AsyncClient]:
    app = create_app()

    async def override_session():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        status = await client.get("/api/session/status")
        if status.json()["pin_set"]:
            response = await client.post("/api/session/unlock", json={"pin": "2468"})
        else:
            response = await client.post("/api/session/pin/set", json={"pin": "2468"})
        assert response.status_code == 200, response.text
        yield client


async def _seed_topic(
    factory: async_sessionmaker,
    *,
    topic_id: str = "cnm_test_equation",
    subject: str = "数学",
) -> None:
    async with factory() as session, session.begin():
        session.add(
            KnowledgeSeed(
                id=topic_id,
                subject=subject,
                name="一元一次方程",
                domain="数与代数",
                grade="七年级",
                semester="上册",
                chapter="一元一次方程",
                type="topic",
                unaudited=True,
                blind_verified=False,
            )
        )


async def _confirm_wrong(
    client: AsyncClient,
    *,
    problem_text: str = "一元一次方程：解方程 2x=4，注意移项",
    suggested_topic_id: str | None = "cnm_test_equation",
) -> int:
    response = await client.post(
        "/api/imports",
        json={
            "channel": CHANNEL,
            "items": [
                {
                    "subject": "数学",
                    "problem_text": problem_text,
                    "student_answer": "x=3",
                    "standard_answer": "x=2",
                    "error_cause_suggestion": "计算失误",
                    "suggested_topic_id": suggested_topic_id,
                    "source_ref": f"测试卷 第3题 {uuid4().hex}",
                    "captured_at": "2026-10-28",
                }
            ],
        },
    )
    assert response.status_code == 201, response.text
    batch_id = response.json()["batch_id"]
    drafts = await client.get(f"/api/imports/{batch_id}/drafts")
    assert drafts.status_code == 200, drafts.text
    (draft_id,) = (draft["id"] for draft in drafts.json()["drafts"])
    payload: dict = {"actor": "student"}
    if suggested_topic_id:
        payload["primary_topic_id"] = suggested_topic_id
    confirmed = await client.post(
        f"/api/imports/drafts/{draft_id}/confirm", json=payload
    )
    assert confirmed.status_code == 200, confirmed.text
    return confirmed.json()["mistake_id"]


async def _set_due(factory: async_sessionmaker, mistake_id: int, day: date) -> None:
    async with factory() as session, session.begin():
        rows = (
            await session.scalars(
                select(ReviewSchedule).where(
                    ReviewSchedule.mistake_id == mistake_id,
                    ReviewSchedule.completed_at.is_(None),
                )
            )
        ).all()
        assert rows
        for row in rows:
            row.due_date = day


async def _clear_primary_topic(factory: async_sessionmaker, mistake_id: int) -> None:
    async with factory() as session, session.begin():
        row = await session.get(Mistake, mistake_id)
        assert row is not None
        row.primary_topic_id = None


async def _add_hard_event(
    factory: async_sessionmaker,
    day: date,
    *,
    kind: str = "exam",
    title: str = "月考",
    subject: str | None = "数学",
    note: str | None = "携带计算器，8:00 到校",
) -> None:
    async with factory() as session, session.begin():
        session.add(
            CalendarEvent(date=day, title=title, kind=kind, subject=subject, note=note)
        )


async def _get_calendar(
    client: AsyncClient, *, today: date, from_: date, to: date
) -> dict:
    response = await client.get(
        "/api/reviews/calendar",
        params={"today": today.isoformat(), "from": from_.isoformat(), "to": to.isoformat()},
    )
    assert response.status_code == 200, response.text
    return response.json()


@pytest.mark.integration
async def test_calendar_events_projection_without_note(tmp_path) -> None:
    """exam 事件投影进该日 events；note 内容不得出现在响应任何字段。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    today = date(2026, 11, 15)
    secret = "携带计算器，8:00 到校"
    async with _client(factory) as client:
        m = await _confirm_wrong(client)
        await _set_due(factory, m, today)
        await _add_hard_event(
            factory, today, kind="exam", title="期中数学", subject="数学", note=secret
        )
        payload = await _get_calendar(
            client, today=today, from_=today - timedelta(days=7), to=today + timedelta(days=30)
        )

    day = next(d for d in payload["days"] if d["date"] == today.isoformat())
    assert [e["title"] for e in day["events"]] == ["期中数学"]
    assert day["events"][0]["kind"] == "exam"
    assert day["events"][0]["subject"] == "数学"
    assert "note" not in day["events"][0]
    assert secret not in json.dumps(payload, ensure_ascii=False)
    # R5：无事件的日期 events 字段必须存在且为空数组（不得缺失）
    empty_day = next(d for d in payload["days"] if d["date"] != today.isoformat())
    assert empty_day["events"] == []


@pytest.mark.integration
async def test_calendar_unassigned_subject_is_none(tmp_path) -> None:
    """无主考点错题 → planned.subject=None（前端显示「未分科」，禁止丢行）。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    today = date(2026, 11, 15)
    async with _client(factory) as client:
        m = await _confirm_wrong(client)
        await _clear_primary_topic(factory, m)
        await _set_due(factory, m, today)
        payload = await _get_calendar(
            client, today=today, from_=today - timedelta(days=7), to=today + timedelta(days=30)
        )

    day = next(d for d in payload["days"] if d["date"] == today.isoformat())
    assert [p["mistake_id"] for p in day["planned"]] == [m]
    assert day["planned"][0]["subject"] is None


@pytest.mark.integration
async def test_calendar_problem_text_truncation(tmp_path) -> None:
    """61 字题干 → 下发恰 60 字 + 截断标记；60 字题干原样。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    today = date(2026, 11, 15)
    exact = "题" * 60
    over = "题" * 61
    async with _client(factory) as client:
        m_exact = await _confirm_wrong(client, problem_text=exact)
        m_over = await _confirm_wrong(client, problem_text=over)
        await _set_due(factory, m_exact, today)
        await _set_due(factory, m_over, today)
        payload = await _get_calendar(
            client, today=today, from_=today - timedelta(days=7), to=today + timedelta(days=30)
        )

    day = next(d for d in payload["days"] if d["date"] == today.isoformat())
    by_id = {p["mistake_id"]: p for p in day["planned"]}
    assert by_id[m_exact]["problem_text"] == exact
    assert by_id[m_over]["problem_text"] == "题" * 59 + TRUNCATION_MARKER
    assert len(by_id[m_over]["problem_text"]) == 60


@pytest.mark.unit
def test_defer_endpoint_is_whole_day_only() -> None:
    """P8-23/D22=C：只允许整天顺延端点；请求体不得出现单条排期字段。"""

    src = (API_DIR / "app" / "api" / "reviews.py").read_text(encoding="utf-8")
    assert '"/api/reviews/defer-day"' in src
    assert re.search(r'"/api/reviews/\{mistake_id\}/defer', src) is None
    assert re.search(r'"/api/schedules?/[^"]*defer', src) is None

    block = src[src.index("class DeferDayRequest"):src.index("class DeferDayResponse")]
    assert "schedule_id" not in block
    assert "defer_to" not in block
    assert "review_deferred" not in CALENDAR_EVENT_TYPES
