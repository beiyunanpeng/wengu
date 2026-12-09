"""P9-3 家长周报 API 测试：家长可读写、孩子只读可见（GET 200 / POST 403）、同周覆盖更新。

红线：叙述只存家长手动粘贴的外部 agent 产物（来源服务端固定 ai），wengu 不生成；
写挂 require_parent、读不挂（决策人 2026-12-09 退回裁定）；同周重复提交走 UPDATE
不留 409 死分支；这里只覆盖存储/门禁/唯一性，不涉及判分/排期。
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import ParentReport
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
PIN = "2468"


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "parent-reports.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")
    engine = create_sqlite_engine(db_path)
    return async_sessionmaker(engine, expire_on_commit=False)


@asynccontextmanager
async def _client(
    factory: async_sessionmaker, *, unlock: bool = True
) -> AsyncIterator[AsyncClient]:
    app = create_app()

    async def override_session():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        if unlock:
            status = await client.get("/api/session/status")
            if status.json()["pin_set"]:
                response = await client.post(
                    "/api/session/unlock", json={"pin": PIN}
                )
            else:
                response = await client.post(
                    "/api/session/pin/set", json={"pin": PIN}
                )
            assert response.status_code == 200, response.text
        yield client


async def _count(factory: async_sessionmaker) -> int:
    async with factory() as session:
        return int(
            await session.scalar(select(func.count()).select_from(ParentReport))
            or 0
        )


@pytest.mark.integration
async def test_parent_reports_roundtrip_and_weekly_uniqueness(tmp_path) -> None:
    factory = _migrated(tmp_path)

    async with _client(factory) as client:
        first = await client.post(
            "/api/parent/reports",
            json={
                "week_start": "2026-12-07",
                "narrative": "本周完成 3 次复习，掌握度稳中有升。",
            },
        )
        assert first.status_code == 201, first.text
        body = first.json()
        assert body["week_start"] == "2026-12-07"
        assert body["source"] == "ai"
        assert body["narrative"].startswith("本周完成")
        assert body["id"] >= 1

        duplicate = await client.post(
            "/api/parent/reports",
            json={"week_start": "2026-12-07", "narrative": "覆盖后的新正文"},
        )
        assert duplicate.status_code == 201, duplicate.text
        assert duplicate.json()["id"] == body["id"]
        assert duplicate.json()["narrative"] == "覆盖后的新正文"
        assert duplicate.json()["source"] == "ai"
        assert await _count(factory) == 1  # 同周覆盖：仍只有一行

        # 客户端若试图改来源也无效：服务端固定 ai。
        spoof = await client.post(
            "/api/parent/reports",
            json={
                "week_start": "2026-11-30",
                "narrative": "上一周",
                "source": "student",
            },
        )
        assert spoof.status_code == 201, spoof.text
        assert spoof.json()["source"] == "ai"

        listing = await client.get("/api/parent/reports")
        assert listing.status_code == 200, listing.text
        items = listing.json()["items"]
        assert [item["week_start"] for item in items] == [
            "2026-12-07",
            "2026-11-30",
        ]

        # 叙述按纯文本原样存取（前端用 Text 渲染，不做 HTML 注入）。
        script = await client.post(
            "/api/parent/reports",
            json={
                "week_start": "2026-12-14",
                "narrative": "<script>alert('x')</script> 纯文本",
            },
        )
        assert script.status_code == 201, script.text
        assert script.json()["narrative"] == "<script>alert('x')</script> 纯文本"
        assert await _count(factory) == 3


@pytest.mark.integration
async def test_parent_reports_child_reads_but_write_requires_parent(tmp_path) -> None:
    """P9-3 D4'（退回新口径）：孩子 GET 200 只读可见；孩子 POST 403。"""

    factory = _migrated(tmp_path)

    async with _client(factory) as client:
        created = await client.post(
            "/api/parent/reports",
            json={"week_start": "2026-12-07", "narrative": "家长写入"},
        )
        assert created.status_code == 201, created.text

    async with _client(factory, unlock=False) as child:
        read = await child.get("/api/parent/reports")
        assert read.status_code == 200, read.text
        assert [item["narrative"] for item in read.json()["items"]] == [
            "家长写入"
        ]
        write = await child.post(
            "/api/parent/reports",
            json={"week_start": "2026-12-14", "narrative": "孩子尝试写入"},
        )
        assert write.status_code == 403, write.text

    assert await _count(factory) == 1


@pytest.mark.integration
async def test_parent_reports_validation(tmp_path) -> None:
    factory = _migrated(tmp_path)

    async with _client(factory) as client:
        for payload in (
            {"week_start": "2026-12-07", "narrative": "   "},
            {"week_start": "2026-12-07", "narrative": ""},
            {"week_start": "2026-12-07", "narrative": "x" * 10001},
            {"week_start": "2026-02-30", "narrative": "非法日期"},
            {"narrative": "缺周起始日"},
        ):
            response = await client.post("/api/parent/reports", json=payload)
            assert response.status_code == 422, (payload, response.text)
        assert await _count(factory) == 0
