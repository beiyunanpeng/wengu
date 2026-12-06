"""P8-21 练习效果聚合端点测试（新建：盘上原无 *_stats_api 测试）。

口径：D19=A 正确率仅反映已作答（未判行不入分母）；D20=B 覆盖率分母 =
seed_grade_ceiling 作用域内可见知识点集；D27=A 客观（system_quiz/manual）与
自评（student_self，含 formula_fallback 降级行）分两列不混算。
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
    KnowledgeSeed,
    LearningEvent,
    PracticeRecord,
    ProblemBankItem,
)
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "practice_stats.db"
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
    subject: str,
    grade: str,
) -> None:
    async with factory() as session, session.begin():
        session.add(
            KnowledgeSeed(
                id=topic_id,
                subject=subject,
                name=topic_id,
                grade=grade,
                unaudited=True,
                blind_verified=False,
            )
        )


async def _add_bank_item(factory: async_sessionmaker, *, external_id: str) -> int:
    async with factory() as session, session.begin():
        item = ProblemBankItem(
            external_id=external_id,
            subject="数学",
            problem_text="聚合测试题面",
            answer="1",
            verify="1",
            created_at=datetime.now(UTC),
        )
        session.add(item)
        await session.flush()
        return item.id


async def _add_attempt(
    factory: async_sessionmaker,
    *,
    source: str,
    is_correct: bool,
    payload: dict | None,
    problem_bank_id: int | None = None,
) -> None:
    now = datetime.now(UTC)
    async with factory() as session, session.begin():
        event = LearningEvent(
            type="quiz_submitted",
            actor="student",
            mistake_id=None,
            payload=json.dumps(payload) if payload is not None else None,
            occurred_at=now,
            idempotency_key=f"stats-test-{uuid4().hex}",
        )
        session.add(event)
        await session.flush()
        session.add(
            Attempt(
                mistake_id=None,
                learning_event_id=event.id,
                problem_bank_id=problem_bank_id,
                kind="quiz",
                source=source,
                answer_text=None,
                is_correct=is_correct,
                created_at=now,
            )
        )


async def _add_practice(
    factory: async_sessionmaker,
    *,
    topic_id: str | None,
    is_correct: bool | None,
) -> None:
    async with factory() as session, session.begin():
        session.add(
            PracticeRecord(
                topic_id=topic_id,
                problem_bank_id=None,
                kind="variant",
                problem_text="聚合测试题面",
                is_correct=is_correct,
                created_at=datetime.now(UTC),
            )
        )


async def _count(factory: async_sessionmaker, model) -> int:
    async with factory() as session:
        return int(await session.scalar(select(func.count()).select_from(model)))


@pytest.mark.integration
async def test_practice_stats_two_dimensions_and_boundaries(tmp_path) -> None:
    factory = _migrated(tmp_path)
    # 作用域内：t_m7 / t_e7（grade 7）；作用域外：t_m17（grade 17）
    await _seed_topic(factory, topic_id="t_m7", subject="数学", grade="7")
    await _seed_topic(factory, topic_id="t_m17", subject="数学", grade="17")
    await _seed_topic(factory, topic_id="t_e7", subject="英语", grade="7")

    # attempts 学科经 mistake/bank 派生：挂题库行（数学）以测三路派生
    bank_id = await _add_bank_item(factory, external_id="stats-bank-1")
    # 客观两行（1 对 1 错）+ 自评一行（formula_fallback 降级、答对）
    await _add_attempt(
        factory,
        source="system_quiz",
        is_correct=True,
        payload={"quiz_topic_id": "t_m7"},
        problem_bank_id=bank_id,
    )
    await _add_attempt(
        factory,
        source="system_quiz",
        is_correct=False,
        payload={"quiz_topic_id": "t_m7"},
        problem_bank_id=bank_id,
    )
    await _add_attempt(
        factory,
        source="student_self",
        is_correct=True,
        payload={"quiz_topic_id": "t_m7", "formula_fallback": True},
        problem_bank_id=bank_id,
    )
    # 练习：作用域内一行已判、作用域外一行已判、一行未判（None 不入分母）
    await _add_practice(factory, topic_id="t_m7", is_correct=True)
    await _add_practice(factory, topic_id="t_m17", is_correct=True)
    await _add_practice(factory, topic_id="t_m7", is_correct=None)

    attempts_before = await _count(factory, Attempt)
    practice_before = await _count(factory, PracticeRecord)
    events_before = await _count(factory, LearningEvent)

    async with _client(factory) as client:
        response = await client.get("/api/practice/stats")
        assert response.status_code == 200, response.text
        body = response.json()

        subject_rows = {row["subject"]: row for row in body["subjects"]}
        math = subject_rows["数学"]
        # D20=B：可见集仅 t_m7（grade 17 出作用域）；covered 仅作用域内点
        assert math["visible_topics"] == 1
        assert math["covered_topics"] == 1
        assert math["coverage"] == 1.0
        english = subject_rows["英语"]
        assert english["visible_topics"] == 1
        assert english["covered_topics"] == 0
        assert english["coverage"] == 0.0
        # D27=A：客观 1/2、自评 1/1 分列不混算（合并则 2/3）
        assert math["objective"] == {"answered": 2, "correct": 1}
        assert math["self_eval"] == {"answered": 1, "correct": 1}
        # 练习计数含作用域外的已判行；未判 None 行不入分母（D19=A）
        assert math["practice"] == {"answered": 2, "correct": 2}
        assert math["answered"] == 5
        assert math["fallback"] == 1

        topic_rows = {row["topic_id"]: row for row in body["topics"]}
        assert set(topic_rows) == {"t_m7", "t_m17"}
        t_m7 = topic_rows["t_m7"]
        assert t_m7["objective"] == {"answered": 2, "correct": 1}
        assert t_m7["self_eval"] == {"answered": 1, "correct": 1}
        assert t_m7["practice"] == {"answered": 1, "correct": 1}
        assert t_m7["fallback"] == 1
        assert topic_rows["t_m17"]["practice"] == {"answered": 1, "correct": 1}

        filtered = await client.get(
            "/api/practice/stats", params={"subject": "数学"}
        )
        assert [row["subject"] for row in filtered.json()["subjects"]] == ["数学"]

    # 聚合只读：不写库、不改数据
    assert await _count(factory, Attempt) == attempts_before
    assert await _count(factory, PracticeRecord) == practice_before
    assert await _count(factory, LearningEvent) == events_before
