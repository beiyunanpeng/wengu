"""P8-40 U1 前置回溯诊断端点测试（新建：盘上原无诊断服务/端点/测试）。

口径：默认只回直接前置（depth=1）；visited + 深度上限 + 节点上限防环防爆炸；
掌握度复用 review._mastery_for（P8-21 同源）；diagnostic_question 空则不给、不猜题、答案不外泄；
全程只读（不写任何表）。
"""

from __future__ import annotations

import json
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
    Concept,
    GradingResult,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    MistakeVersion,
    PracticeRecord,
    PrerequisiteEdge,
    ReviewSchedule,
)
from app.services.recompute import Event as RecomputeEvent
from app.services.recompute import mastery
from app.services.review import _mastery_for
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "prerequisites.db"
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
        yield client


async def _seed_topic(
    factory: async_sessionmaker,
    *,
    topic_id: str,
    name: str | None = None,
    subject: str = "数学",
    diagnostic_question: str | None = None,
) -> None:
    async with factory() as session, session.begin():
        session.add(
            KnowledgeSeed(
                id=topic_id,
                subject=subject,
                name=name or topic_id,
                diagnostic_question=diagnostic_question,
                unaudited=True,
                blind_verified=False,
            )
        )


async def _seed_edge(
    factory: async_sessionmaker,
    *,
    topic_id: str,
    prerequisite_id: str,
    edge_type: str = "hard",
) -> None:
    """与 loader 同语义：parent_id = 前置，child_id = 主题。"""

    async with factory() as session, session.begin():
        session.add(
            PrerequisiteEdge(
                parent_id=prerequisite_id,
                child_id=topic_id,
                edge_type=edge_type,
                source="test",
            )
        )


async def _seed_concept(
    factory: async_sessionmaker, *, name: str, category_id: str
) -> int:
    async with factory() as session, session.begin():
        row = Concept(
            name=name,
            category_id=category_id,
            source="student",
            status="confirmed",
            merged_into_id=None,
            created_at=datetime.now(UTC),
        )
        session.add(row)
        await session.flush()
        return row.id


async def _seed_confirmed_mistake(
    factory: async_sessionmaker, *, topic_id: str, concept_ids: list[int]
) -> int:
    """当前版本已确认（confirmed_by 非空）的错题，挂指定 concept。"""

    now = datetime.now(UTC)
    async with factory() as session, session.begin():
        grading = GradingResult(
            source_kind="problem_extraction",
            source_id=uuid4().int % 2_000_000_000,
            question_type="objective",
            problem_text="前置诊断测试题",
            student_answer="错答",
            standard_answer="正答",
            acceptable_answers_json="[]",
            unordered=False,
            status="confirmed",
            current_version=1,
            created_at=now,
            updated_at=now,
        )
        session.add(grading)
        await session.flush()
        mistake = Mistake(
            source_grading_id=grading.id,
            status="active",
            current_version=1,
            primary_topic_id=topic_id,
            created_at=now,
            updated_at=now,
        )
        session.add(mistake)
        await session.flush()
        session.add(
            MistakeVersion(
                mistake_id=mistake.id,
                version=1,
                problem_text="前置诊断测试题",
                standard_answer="正答",
                student_answer="错答",
                is_correct=False,
                status="confirmed",
                suggested_concept_ids_json="[]",
                confirmed_category_id=topic_id,
                confirmed_concept_ids_json=json.dumps(concept_ids),
                confirmed_by="parent",
                created_at=now,
            )
        )
        return mistake.id


async def _add_attempt_event(
    factory: async_sessionmaker,
    *,
    concept_id: int,
    correct: bool,
    source: str = "system_quiz",
) -> None:
    now = datetime.now(UTC)
    async with factory() as session, session.begin():
        session.add(
            LearningEvent(
                type="attempt_correct" if correct else "attempt_wrong",
                actor="student",
                mistake_id=None,
                payload=json.dumps(
                    {"concept_id": concept_id, "source": source},
                    ensure_ascii=False,
                ),
                occurred_at=now,
                idempotency_key=f"prereq-test-{uuid4().hex}",
            )
        )


async def _events(factory: async_sessionmaker) -> list[RecomputeEvent]:
    async with factory() as session:
        rows = (await session.scalars(select(LearningEvent))).all()
    return [
        RecomputeEvent(
            type=row.type,
            actor=row.actor,
            mistake_id=row.mistake_id,
            payload=row.payload,
            occurred_at=row.occurred_at,
        )
        for row in rows
    ]


async def _count(factory: async_sessionmaker, model) -> int:
    async with factory() as session:
        return int(await session.scalar(select(func.count()).select_from(model)))


async def _seed_chain(factory: async_sessionmaker) -> None:
    """root ← a ← b ← c（a 是 root 的直接前置，逐级向下）。"""

    for topic_id in ("cnm_root", "cnm_a", "cnm_b", "cnm_c"):
        await _seed_topic(factory, topic_id=topic_id, name=f"名_{topic_id}")
    await _seed_edge(factory, topic_id="cnm_root", prerequisite_id="cnm_a")
    await _seed_edge(factory, topic_id="cnm_a", prerequisite_id="cnm_b")
    await _seed_edge(factory, topic_id="cnm_b", prerequisite_id="cnm_c")


@pytest.mark.integration
async def test_prerequisites_default_shallow_then_depth_expands(tmp_path) -> None:
    """D1/D3：默认只回直接前置（深度=1），depth 参数才逐层展开。"""

    factory = _migrated(tmp_path)
    await _seed_chain(factory)

    async with _client(factory) as client:
        shallow = await client.get("/api/knowledge/cnm_root/prerequisites")
        assert shallow.status_code == 200, shallow.text
        body = shallow.json()
        assert body["topic_id"] == "cnm_root"
        assert body["name"] == "名_cnm_root"
        assert body["subject"] == "数学"
        assert body["depth"] == 1
        assert body["truncated"] is False
        assert [item["topic_id"] for item in body["items"]] == ["cnm_a"]
        assert body["items"][0]["depth"] == 1
        assert body["items"][0]["edge_type"] == "hard"
        assert body["items"][0]["has_prerequisites"] is True

        two = await client.get(
            "/api/knowledge/cnm_root/prerequisites", params={"depth": 2}
        )
        assert two.status_code == 200, two.text
        assert two.json()["depth"] == 2
        assert [item["topic_id"] for item in two.json()["items"]] == [
            "cnm_a",
            "cnm_b",
        ]
        assert [item["depth"] for item in two.json()["items"]] == [1, 2]

        three = await client.get(
            "/api/knowledge/cnm_root/prerequisites", params={"depth": 3}
        )
        assert three.status_code == 200, three.text
        assert [item["topic_id"] for item in three.json()["items"]] == [
            "cnm_a",
            "cnm_b",
            "cnm_c",
        ]
        # 叶子节点没有更早前置：不可再展开
        assert three.json()["items"][-1]["has_prerequisites"] is False


@pytest.mark.integration
async def test_prerequisites_cycle_is_bounded(tmp_path) -> None:
    """D2：edges 成环（含根）时不重复、不回根、不死循环。"""

    factory = _migrated(tmp_path)
    for topic_id in ("cnm_root", "cnm_a", "cnm_b"):
        await _seed_topic(factory, topic_id=topic_id)
    await _seed_edge(factory, topic_id="cnm_root", prerequisite_id="cnm_a")
    await _seed_edge(factory, topic_id="cnm_a", prerequisite_id="cnm_b")
    await _seed_edge(factory, topic_id="cnm_b", prerequisite_id="cnm_a")
    await _seed_edge(factory, topic_id="cnm_a", prerequisite_id="cnm_root")

    async with _client(factory) as client:
        response = await client.get(
            "/api/knowledge/cnm_root/prerequisites",
            params={"depth": 5, "limit": 50},
        )
        assert response.status_code == 200, response.text
        ids = [item["topic_id"] for item in response.json()["items"]]
        assert ids == ["cnm_a", "cnm_b"]
        assert len(set(ids)) == len(ids)
        assert "cnm_root" not in ids


@pytest.mark.integration
async def test_prerequisites_bounds_and_unknown_topic(tmp_path) -> None:
    """depth/limit 越界 422（字面边界两侧），未知知识点 404。"""

    factory = _migrated(tmp_path)
    await _seed_chain(factory)

    async with _client(factory) as client:
        assert (
            await client.get(
                "/api/knowledge/cnm_root/prerequisites", params={"depth": 0}
            )
        ).status_code == 422
        assert (
            await client.get(
                "/api/knowledge/cnm_root/prerequisites", params={"depth": 6}
            )
        ).status_code == 422
        assert (
            await client.get(
                "/api/knowledge/cnm_root/prerequisites", params={"limit": 0}
            )
        ).status_code == 422
        assert (
            await client.get(
                "/api/knowledge/cnm_root/prerequisites", params={"limit": 51}
            )
        ).status_code == 422
        assert (
            await client.get(
                "/api/knowledge/cnm_root/prerequisites",
                params={"depth": 5, "limit": 50},
            )
        ).status_code == 200
        assert (
            await client.get("/api/knowledge/cnm_missing/prerequisites")
        ).status_code == 404


@pytest.mark.integration
async def test_prerequisites_mastery_is_same_source_as_review(tmp_path) -> None:
    """D4：节点掌握度 = review._mastery_for（min over 已确认 concept），无信号 = 0.0。"""

    factory = _migrated(tmp_path)
    for topic_id in ("cnm_root", "cnm_a", "cnm_b"):
        await _seed_topic(factory, topic_id=topic_id)
    await _seed_edge(factory, topic_id="cnm_root", prerequisite_id="cnm_a")
    await _seed_edge(factory, topic_id="cnm_root", prerequisite_id="cnm_b")

    concept_a = await _seed_concept(factory, name="概念A", category_id="cnm_a")
    await _seed_confirmed_mistake(
        factory, topic_id="cnm_a", concept_ids=[concept_a]
    )
    await _add_attempt_event(factory, concept_id=concept_a, correct=True)
    await _add_attempt_event(factory, concept_id=concept_a, correct=False)
    # manual 来源不计入掌握度（P8-21 同源口径）
    await _add_attempt_event(
        factory, concept_id=concept_a, correct=True, source="manual"
    )

    events = await _events(factory)
    expected_a = mastery(events, concept_a)
    assert expected_a == 0.5
    async with factory() as session:
        assert await _mastery_for(session, [concept_a]) == expected_a

    async with _client(factory) as client:
        response = await client.get("/api/knowledge/cnm_root/prerequisites")
        assert response.status_code == 200, response.text
        by_id = {item["topic_id"]: item for item in response.json()["items"]}
        assert by_id["cnm_a"]["mastery"] == expected_a
        # 无已确认 concept 的知识点：无信号 = 0.0，不虚假精确
        assert by_id["cnm_b"]["mastery"] == 0.0
        assert response.json()["mastery"] == 0.0


@pytest.mark.integration
async def test_prerequisites_diagnostic_question_only_when_present(tmp_path) -> None:
    """D4：诊断小题非空才给；结构异常不给；答案绝不外泄。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory, topic_id="cnm_root")
    await _seed_topic(
        factory,
        topic_id="cnm_with",
        diagnostic_question=json.dumps(
            {"question": "诊断题干甲", "answer": "机密答案甲"}, ensure_ascii=False
        ),
    )
    await _seed_topic(factory, topic_id="cnm_empty", diagnostic_question=None)
    await _seed_topic(
        factory, topic_id="cnm_broken", diagnostic_question="不是 JSON"
    )
    await _seed_topic(
        factory,
        topic_id="cnm_text",
        diagnostic_question=json.dumps("纯文本题干", ensure_ascii=False),
    )
    for prerequisite in ("cnm_with", "cnm_empty", "cnm_broken", "cnm_text"):
        await _seed_edge(factory, topic_id="cnm_root", prerequisite_id=prerequisite)

    async with _client(factory) as client:
        response = await client.get("/api/knowledge/cnm_root/prerequisites")
        assert response.status_code == 200, response.text
        by_id = {item["topic_id"]: item for item in response.json()["items"]}
        assert by_id["cnm_with"]["diagnostic_question"] == "诊断题干甲"
        assert by_id["cnm_empty"]["diagnostic_question"] is None
        assert by_id["cnm_broken"]["diagnostic_question"] is None
        assert by_id["cnm_text"]["diagnostic_question"] == "纯文本题干"
        assert "机密答案甲" not in response.text


@pytest.mark.integration
async def test_prerequisites_low_mastery_hint_points_at_weakest(tmp_path) -> None:
    """D5（自动提示）：主考点掌握度低于阈值 → 指向掌握度最低的前置；不低则不提示。"""

    factory = _migrated(tmp_path)
    for topic_id in ("cnm_root", "cnm_a", "cnm_b"):
        await _seed_topic(factory, topic_id=topic_id)
    await _seed_edge(factory, topic_id="cnm_root", prerequisite_id="cnm_a")
    await _seed_edge(factory, topic_id="cnm_root", prerequisite_id="cnm_b")

    concept_root = await _seed_concept(factory, name="根概念", category_id="cnm_root")
    concept_a = await _seed_concept(factory, name="概念A", category_id="cnm_a")
    concept_b = await _seed_concept(factory, name="概念B", category_id="cnm_b")
    await _seed_confirmed_mistake(
        factory, topic_id="cnm_root", concept_ids=[concept_root]
    )
    await _seed_confirmed_mistake(factory, topic_id="cnm_a", concept_ids=[concept_a])
    await _seed_confirmed_mistake(factory, topic_id="cnm_b", concept_ids=[concept_b])
    await _add_attempt_event(factory, concept_id=concept_root, correct=False)
    await _add_attempt_event(factory, concept_id=concept_a, correct=False)
    await _add_attempt_event(factory, concept_id=concept_b, correct=True)

    async with _client(factory) as client:
        low = await client.get("/api/knowledge/cnm_root/prerequisites")
        assert low.status_code == 200, low.text
        body = low.json()
        assert body["mastery"] == 0.0
        assert body["low_mastery"] is True
        assert body["weakest_topic_id"] == "cnm_a"

        await _add_attempt_event(factory, concept_id=concept_root, correct=True)
        await _add_attempt_event(factory, concept_id=concept_root, correct=True)
        high = await client.get("/api/knowledge/cnm_root/prerequisites")
        assert high.status_code == 200, high.text
        assert high.json()["mastery"] == pytest.approx(2 / 3)
        assert high.json()["low_mastery"] is False


@pytest.mark.integration
async def test_prerequisites_limit_truncates(tmp_path) -> None:
    """D3：节点上限截断且如实标记 truncated。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory, topic_id="cnm_root")
    for index in range(3):
        topic_id = f"cnm_p{index}"
        await _seed_topic(factory, topic_id=topic_id)
        await _seed_edge(factory, topic_id="cnm_root", prerequisite_id=topic_id)

    async with _client(factory) as client:
        cut = await client.get(
            "/api/knowledge/cnm_root/prerequisites", params={"limit": 2}
        )
        assert cut.status_code == 200, cut.text
        assert len(cut.json()["items"]) == 2
        assert cut.json()["truncated"] is True

        full = await client.get(
            "/api/knowledge/cnm_root/prerequisites", params={"limit": 3}
        )
        assert full.status_code == 200, full.text
        assert len(full.json()["items"]) == 3
        assert full.json()["truncated"] is False


@pytest.mark.integration
async def test_prerequisites_endpoint_is_read_only(tmp_path) -> None:
    """D6：诊断全程只读，任何表行数都不变。"""

    factory = _migrated(tmp_path)
    await _seed_chain(factory)
    concept_a = await _seed_concept(factory, name="概念A", category_id="cnm_a")
    await _seed_confirmed_mistake(factory, topic_id="cnm_a", concept_ids=[concept_a])
    await _add_attempt_event(factory, concept_id=concept_a, correct=True)

    models = [
        Mistake,
        MistakeVersion,
        LearningEvent,
        Attempt,
        ReviewSchedule,
        PracticeRecord,
        PrerequisiteEdge,
        GradingResult,
    ]
    before = [await _count(factory, model) for model in models]

    async with _client(factory) as client:
        for params in ({}, {"depth": 3}, {"depth": 5, "limit": 50}):
            response = await client.get(
                "/api/knowledge/cnm_root/prerequisites", params=params
            )
            assert response.status_code == 200, response.text

    after = [await _count(factory, model) for model in models]
    assert before == after
