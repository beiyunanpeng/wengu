"""P8-20 attempts 列表学科三路派生 + 题面搜索集成测试（新建：盘上原无该文件）。

学科派生：mistake_id→Mistake.primary_topic_id→KnowledgeSeed.subject 优先于
problem_bank_id→ProblemBankItem.subject；三路全空 subject=None（前端显「未分科」，不丢行）。
q 搜索按列表实际展示口径（题库正文 → 事件 payload 运行时题面 → 当前版本题干）在内存对齐。
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import (
    Attempt,
    KnowledgeSeed,
    LearningEvent,
    ProblemBankItem,
)
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
CHANNEL = "agent_transcribe_v1"


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "attempts.db"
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
            response = await client.post(
                "/api/session/unlock", json={"pin": "2468"}
            )
        else:
            response = await client.post(
                "/api/session/pin/set", json={"pin": "2468"}
            )
        assert response.status_code == 200, response.text
        yield client


async def _seed_topic(
    factory: async_sessionmaker,
    *,
    topic_id: str,
    subject: str,
    name: str,
) -> None:
    async with factory() as session, session.begin():
        session.add(
            KnowledgeSeed(
                id=topic_id,
                subject=subject,
                name=name,
                unaudited=True,
                blind_verified=False,
            )
        )


async def _create_mistake(client: AsyncClient) -> int:
    response = await client.post(
        "/api/imports",
        json={
            "channel": CHANNEL,
            "items": [
                {
                    "subject": "英语",
                    "problem_text": "解方程演示（attempts 测试）",
                    "student_answer": "x=3",
                    "standard_answer": "x=2",
                    "error_cause_suggestion": "计算失误",
                    "suggested_topic_id": "cnm_en",
                    "source_ref": f"attempts 测试卷 {uuid4().hex}",
                    "captured_at": "2026-12-01",
                }
            ],
        },
    )
    assert response.status_code == 201, response.text
    batch_id = response.json()["batch_id"]
    drafts = await client.get(f"/api/imports/{batch_id}/drafts")
    (draft_id,) = (d["id"] for d in drafts.json()["drafts"])
    confirmed = await client.post(
        f"/api/imports/drafts/{draft_id}/confirm",
        json={"primary_topic_id": "cnm_en", "actor": "parent"},
    )
    assert confirmed.status_code == 200, confirmed.text
    return int(confirmed.json()["mistake_id"])


async def _create_bank_item(
    client: AsyncClient, topic_id: str, prompt: str
) -> int:
    response = await client.post(
        "/api/bank/items",
        json={
            "topic_id": topic_id,
            "type": "numeric",
            "prompt": prompt,
            "answer": "1",
            "verify": "1",
        },
    )
    assert response.status_code == 201, response.text
    return int(response.json()["problem_bank_id"])


async def _add_attempt(
    factory: async_sessionmaker,
    *,
    mistake_id: int | None,
    problem_bank_id: int | None,
    kind: str = "quiz",
) -> int:
    now = datetime.now(UTC)
    async with factory() as session, session.begin():
        event = LearningEvent(
            type="quiz_submitted",
            actor="student",
            mistake_id=mistake_id,
            payload=None,
            occurred_at=now,
            idempotency_key=f"attempts-test-{uuid4().hex}",
        )
        session.add(event)
        await session.flush()
        row = Attempt(
            mistake_id=mistake_id,
            learning_event_id=event.id,
            problem_bank_id=problem_bank_id,
            kind=kind,
            source="system_quiz",
            answer_text=None,
            is_correct=True,
            created_at=now,
        )
        session.add(row)
        await session.flush()
        return row.id


@pytest.mark.integration
async def test_attempts_subject_derivation_filter_and_search(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory, topic_id="cnm_en", subject="英语", name="词汇")
    await _seed_topic(factory, topic_id="cnm_math", subject="数学", name="有理数")

    async with _client(factory) as client:
        mistake_id = await _create_mistake(client)
        mismatch_bank = await _create_bank_item(
            client, "cnm_en", "椭圆焦点演示（题面搜索靶）"
        )
        math_bank = await _create_bank_item(client, "cnm_math", "计算 1+1")
        # 让优先路 banker 的学科与 mistake 路冲突：题1 的题库学科改为数学
        async with factory() as session, session.begin():
            item = await session.get(ProblemBankItem, mismatch_bank)
            assert item is not None
            item.subject = "数学"

        a1 = await _add_attempt(
            factory, mistake_id=mistake_id, problem_bank_id=None, kind="redo"
        )
        a2 = await _add_attempt(
            factory,
            mistake_id=mistake_id,
            problem_bank_id=mismatch_bank,
            kind="quiz",
        )
        a3 = await _add_attempt(
            factory, mistake_id=None, problem_bank_id=math_bank
        )
        a4 = await _add_attempt(factory, mistake_id=None, problem_bank_id=None)

        all_body = (await client.get("/api/attempts")).json()
        assert all_body["total"] == 4
        by_id = {item["id"]: item for item in all_body["items"]}
        # 三路派生取先命中：mistake→seed 优先于 problem_bank
        assert by_id[a1]["subject"] == "英语"
        assert by_id[a2]["subject"] == "英语"
        assert by_id[a3]["subject"] == "数学"
        # 三路全空 → None（未分科），且不丢行
        assert by_id[a4]["subject"] is None

        english = (await client.get("/api/attempts", params={"subject": "英语"})).json()
        assert english["total"] == 2
        assert {item["id"] for item in english["items"]} == {a1, a2}
        math = (await client.get("/api/attempts", params={"subject": "数学"})).json()
        assert math["total"] == 1
        assert [item["id"] for item in math["items"]] == [a3]
        miss = (
            await client.get("/api/attempts", params={"subject": "不存在的学科"})
        ).json()
        assert miss["total"] == 0
        assert miss["items"] == []

        # q 按展示口径：挂题库的走题库正文；重做走当前版本题干
        hit_bank = (await client.get("/api/attempts", params={"q": "椭圆"})).json()
        assert [item["id"] for item in hit_bank["items"]] == [a2]
        hit_version = (
            await client.get("/api/attempts", params={"q": "解方程"})
        ).json()
        assert [item["id"] for item in hit_version["items"]] == [a1]
        # 通配符按字面：% 不匹配任何题面
        wildcard = (await client.get("/api/attempts", params={"q": "%"})).json()
        assert wildcard["total"] == 0
        # 组合：subject + q 并存
        combo = (
            await client.get(
                "/api/attempts", params={"subject": "英语", "q": "椭圆"}
            )
        ).json()
        assert [item["id"] for item in combo["items"]] == [a2]
