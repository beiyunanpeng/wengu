"""P8-22 套卷持久实体集成测试：不存题面/不存完成计数/迁移与两禁令。

口径：papers 七字段只存引用；卷面按 (topic_id, seed, count) 重放；完成写
`paper_completed` 事件（事件派生状态）；与 dictation_sheets 互不混入（D33=A）。
"""

from __future__ import annotations

import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import date
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import KnowledgeSeed, LearningEvent, Paper
from app.models.recitation import DictationSheet
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
PIN = "2468"
FORBIDDEN_KEYS = {"answer", "accept", "explanation", "verify", "problem_text"}
PAPER_COLUMNS = {
    "id",
    "name",
    "subject",
    "topic_id",
    "seed",
    "count",
    "status",
    "published_at",
}


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "papers.db"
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
            response = await client.post(
                "/api/session/pin/set", json={"pin": PIN}
            )
            assert response.status_code == 200, response.text
        yield client


async def _seed_topic(factory: async_sessionmaker) -> None:
    async with factory() as session, session.begin():
        session.add(
            KnowledgeSeed(
                id="cnm_001",
                subject="数学",
                name="有理数",
                domain="数与代数",
                grade="七年级",
                semester="上册",
                chapter="有理数",
                type="topic",
                unaudited=True,
                blind_verified=False,
            )
        )


async def _create_paper(
    client: AsyncClient,
    *,
    name: str = "第一次月考",
    seed: int = 7,
    count: int = 2,
) -> dict:
    response = await client.post(
        "/api/papers",
        json={
            "name": name,
            "subject": "数学",
            "topic_id": "cnm_001",
            "seed": seed,
            "count": count,
        },
    )
    assert response.status_code == 201, response.text
    return response.json()


def _assert_no_answer_keys(payload: object) -> None:
    stack = [payload]
    while stack:
        node = stack.pop()
        if isinstance(node, dict):
            for key, value in node.items():
                assert key not in FORBIDDEN_KEYS, (key, node)
                stack.append(value)
        elif isinstance(node, list):
            stack.extend(node)


async def _count(factory: async_sessionmaker, model: object) -> int:
    async with factory() as session:
        return int(
            await session.scalar(select(func.count()).select_from(model)) or 0
        )


@pytest.mark.integration
async def test_paper_table_has_exactly_seven_fields_and_no_problem_text() -> None:
    """R1/D23①：七字段 + id；不存题面、不加完成计数列。"""

    assert set(Paper.__table__.columns.keys()) == PAPER_COLUMNS
    assert "problem_text" not in PAPER_COLUMNS
    for forbidden in ("correct", "wrong", "completed", "score"):
        assert forbidden not in PAPER_COLUMNS


@pytest.mark.integration
async def test_paper_replay_is_deterministic_and_answer_free(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        created = await _create_paper(client, seed=7, count=2)
        detail = await client.get(f"/api/papers/{created['id']}")
        assert detail.status_code == 200, detail.text
        body = detail.json()
        assert body["name"] == "第一次月考"
        assert body["subject"] == "数学"
        assert body["seed"] == 7
        assert body["count"] == 2
        again = (
            await client.get(f"/api/papers/{created['id']}")
        ).json()
        assert [item["question_id"] for item in body["items"]] == [
            item["question_id"] for item in again["items"]
        ]
        _assert_no_answer_keys(body)

        # 同 seed 重放：与既有 /api/quizzes/paper 同卷同序
        quiz = await client.get(
            "/api/quizzes/paper",
            params={"topic_id": "cnm_001", "seed": 7, "count": 2},
        )
        assert quiz.status_code == 200, quiz.text
        assert [item["question_id"] for item in body["items"]] == [
            item["question_id"] for item in quiz.json()["items"]
        ]


@pytest.mark.integration
async def test_paper_completion_writes_event_and_list_derives_state(
    tmp_path,
) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        created = await _create_paper(client, count=2)
        detail = (await client.get(f"/api/papers/{created['id']}")).json()
        blank = [{"question_id": item["question_id"]} for item in detail["items"]]

        completed = await client.post(
            f"/api/papers/{created['id']}/complete",
            json={"completed_on": "2026-12-06", "items": blank},
        )
        assert completed.status_code == 200, completed.text
        first = completed.json()
        assert first["created"] is True
        assert (first["correct"], first["wrong"], first["skipped"]) == (0, 0, 2)
        assert first["completed_on"] == "2026-12-06"

        replay = await client.post(
            f"/api/papers/{created['id']}/complete",
            json={"completed_on": "2026-12-06", "items": blank},
        )
        assert replay.status_code == 200, replay.text
        assert replay.json()["created"] is False
        assert replay.json()["event_id"] == first["event_id"]

        listed = await client.get("/api/papers")
        assert listed.status_code == 200, listed.text
        row = listed.json()["items"][0]
        assert row["completed"] is True
        assert (row["correct"], row["wrong"], row["skipped"]) == (0, 0, 2)
        assert row["completed_on"] == "2026-12-06"

    async with factory() as session:
        events = (
            await session.scalars(
                select(LearningEvent).where(
                    LearningEvent.type == "paper_completed"
                )
            )
        ).all()
    assert len(events) == 1
    payload = json.loads(events[0].payload)
    assert payload["paper_id"] == created["id"]
    assert payload["count"] == 2
    assert payload["completed_on"] == "2026-12-06"
    assert events[0].idempotency_key == f"paper_completed:{created['id']}"


@pytest.mark.integration
async def test_paper_subject_filter_and_validation(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        await _create_paper(client, name="数学卷")
        math = (
            await client.get("/api/papers", params={"subject": "数学"})
        ).json()
        assert math["total"] == 1
        english = (
            await client.get("/api/papers", params={"subject": "英语"})
        ).json()
        assert english == {"items": [], "total": 0}

        bad_topic = await client.post(
            "/api/papers",
            json={
                "name": "坏卷",
                "subject": "数学",
                "topic_id": "cnm_missing",
                "seed": 1,
                "count": 2,
            },
        )
        assert bad_topic.status_code == 422, bad_topic.text

        bad_subject = await client.post(
            "/api/papers",
            json={
                "name": "坏卷",
                "subject": "信息技术",
                "topic_id": "cnm_001",
                "seed": 1,
                "count": 2,
            },
        )
        assert bad_subject.status_code == 422, bad_subject.text

        for count in (0, 21):
            response = await client.post(
                "/api/papers",
                json={
                    "name": "越界",
                    "subject": "数学",
                    "topic_id": "cnm_001",
                    "seed": 1,
                    "count": count,
                },
            )
            assert response.status_code == 422, (count, response.text)

    async with _client(factory, unlock=False) as locked:
        forbidden = await locked.post(
            "/api/papers",
            json={
                "name": "无 PIN",
                "subject": "数学",
                "topic_id": "cnm_001",
                "seed": 1,
                "count": 2,
            },
        )
        assert forbidden.status_code == 403, forbidden.text


@pytest.mark.integration
async def test_dictation_sheets_never_mix_with_papers(tmp_path) -> None:
    """D33=A 两禁令：默写卷不进套卷列表、套卷不进默写卷列表。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    async with factory() as session, session.begin():
        session.add(
            DictationSheet(
                created_on=date(2026, 11, 1),
                created_by="parent",
                subject="英语",
                unit="Unit 1",
                item_ids="[]",
            )
        )

    async with _client(factory) as client:
        # 1) 只有默写卷时：套卷列表为空（不混入默写卷）
        empty = (await client.get("/api/papers")).json()
        assert empty == {"items": [], "total": 0}

        created = await _create_paper(client, name="套卷-X")
        # 2) 套卷不进默写卷列表
        sheets = (await client.get("/api/recitations/sheets")).json()
        assert "套卷-X" not in json.dumps(sheets, ensure_ascii=False)
        assert len(sheets.get("items", [])) == 1  # 只有那条默写卷

        papers = (await client.get("/api/papers")).json()
        assert papers["total"] == 1
        assert papers["items"][0]["id"] == created["id"]

    assert await _count(factory, Paper) == 1
    assert await _count(factory, DictationSheet) == 1
