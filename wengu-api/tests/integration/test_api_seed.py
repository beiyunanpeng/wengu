"""GET /api/seed/summary 只读验证接口（unaudited/blind_verified 透传路径）。"""

from __future__ import annotations

import hashlib
import json
import socket
from datetime import UTC, datetime
from pathlib import Path
from types import SimpleNamespace

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import Attempt, KnowledgeSeed, LearningEvent, PracticeRecord
from app.seed.loader import load_seed
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]


async def _load(tmp_path) -> tuple[Path, Path]:
    """tmp db（迁移到 head）+ tmp seeds 目录（3 知识点 / 2 边 / 1 教材包）。"""

    seeds_dir = tmp_path / "seeds"
    (seeds_dir / "data").mkdir(parents=True)
    (seeds_dir / "data" / "topics.json").write_text(
        json.dumps(
            [
                {"id": "cnm_001", "subject": "数学", "name": "有理数", "unaudited": True,
                 "blind_verified": True, "grade": "7", "semester": "上",
                 "chapter": "第一章 有理数"},
                {"id": "cnm_002", "subject": "数学", "name": "整式", "unaudited": True,
                 "blind_verified": True, "grade": "7", "semester": "上",
                 "chapter": "第二章 整式"},
                {"id": "cne_j001", "subject": "英语", "name": "单词重音", "unaudited": True,
                 "blind_verified": False, "grade": "9", "semester": "下",
                 "chapter": "Unit 1"},
            ],
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (seeds_dir / "data" / "_source.json").write_text(
        json.dumps(
            {
                "upstream_url": "https://github.com/example/seed",
                "upstream_commit": "abc123def456",
                "upstream_commit_date": "2026-11-15T11:27:27Z",
                "imported_at": "2026-12-08",
                "upstream_license": "CC BY-NC 4.0",
                "commit_evidence": ["pin abc123def456", "blob hash 已验证"],
            },
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (seeds_dir / "data" / "dependencies.json").write_text(
        json.dumps(
            [{"topic_id": "cne_j001", "prerequisite_id": "cnm_001", "strength": "hard"}],
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (seeds_dir / "mappings").mkdir()
    (seeds_dir / "mappings" / "hujiao_math.json").write_text(
        json.dumps({"edition": "hujiao_math", "label": "沪教版数学", "status": "draft",
                    "entries": []}, ensure_ascii=False),
        encoding="utf-8",
    )

    db_path = tmp_path / "api.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")

    engine = create_sqlite_engine(db_path)
    async with async_sessionmaker(engine, expire_on_commit=False)() as session:
        await load_seed(session, seeds_dir)
    await engine.dispose()
    return db_path, seeds_dir


@pytest.mark.integration
async def test_seed_summary_reflects_loaded_flags(tmp_path, monkeypatch) -> None:
    db_path, seeds_dir = await _load(tmp_path)
    engine = create_sqlite_engine(db_path)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    application = create_app()

    async def override_session():
        async with session_factory() as session:
            yield session

    monkeypatch.setattr(
        "app.api.seed.get_settings", lambda: SimpleNamespace(seeds_dir=seeds_dir)
    )
    application.dependency_overrides[get_session] = override_session
    try:
        transport = ASGITransport(app=application)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/seed/summary")
    finally:
        await engine.dispose()
        application.dependency_overrides.clear()

    assert response.status_code == 200
    body = response.json()
    assert body["topics_total"] == 3
    assert body["edges_total"] == 1
    # 同科 >1 行：能抓住 Boolean sum 被结果处理器吞成 True/False 的回归
    assert body["subjects"]["数学"] == {"topics": 2, "unaudited": 2, "blind_verified": 2}
    assert body["subjects"]["英语"] == {"topics": 1, "unaudited": 1, "blind_verified": 0}
    assert body["mappings"] == [
        {"edition": "hujiao_math", "label": "沪教版数学", "status": "draft", "entry_count": 0}
    ]


@pytest.mark.integration
async def test_seed_summary_empty_seed(tmp_path, monkeypatch) -> None:
    """空 seed 起步：全零，不报错。"""

    seeds_dir = tmp_path / "empty-seeds"
    (seeds_dir / "data").mkdir(parents=True)
    (seeds_dir / "data" / "topics.json").write_text("[]", encoding="utf-8")
    (seeds_dir / "data" / "dependencies.json").write_text("[]", encoding="utf-8")

    db_path = tmp_path / "empty.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")

    engine = create_sqlite_engine(db_path)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    application = create_app()

    async def override_session():
        async with session_factory() as session:
            yield session

    monkeypatch.setattr(
        "app.api.seed.get_settings", lambda: SimpleNamespace(seeds_dir=seeds_dir)
    )
    application.dependency_overrides[get_session] = override_session
    try:
        transport = ASGITransport(app=application)
        async with AsyncClient(transport=transport, base_url="http://test") as client:
            response = await client.get("/api/seed/summary")
    finally:
        await engine.dispose()
        application.dependency_overrides.clear()

    assert response.status_code == 200
    assert response.json() == {
        "topics_total": 0,
        "edges_total": 0,
        "subjects": {},
        "mappings": [],
    }


def _boom(*_args, **_kwargs):
    raise AssertionError("覆盖浏览只读端点不得发起任何网络调用")


@pytest.mark.integration
async def test_seed_coverage_tree_matches_practice_stats_and_pinned_version(
    tmp_path, monkeypatch
) -> None:
    """P8-26：层级正确 + 分母/覆盖与 P8-21 同源 + I4 pinned 离线只读 + 未审核透传。

    变异靶点①：coverage 查询去掉 grade_scope_condition → 数学可见数变 3，
    与 /api/practice/stats 的 2 不一致 → 本测试红。
    变异靶点②：版本读取改成运行时联网（或删掉 pinned 字段）→ 离线/存在性断言红。
    """

    db_path, seeds_dir = await _load(tmp_path)
    engine = create_sqlite_engine(db_path)
    session_factory = async_sessionmaker(engine, expire_on_commit=False)
    now = datetime(2026, 12, 8, 10, 0, tzinfo=UTC)

    async with session_factory() as session, session.begin():
        # 越界点（grade 99 > 任何合理 ceiling）：分母必须排除。
        session.add(
            KnowledgeSeed(
                id="cnm_099",
                subject="数学",
                name="越界知识点",
                grade="99",
                semester="上",
                chapter="越界章",
                unaudited=True,
                blind_verified=False,
            )
        )
        # 覆盖信号：一次考核 attempt（quiz_topic_id）+ 一条已判练习记录。
        event = LearningEvent(
            type="attempt_correct",
            actor="student",
            payload=json.dumps(
                {"quiz_topic_id": "cnm_001"}, ensure_ascii=False
            ),
            occurred_at=now,
            idempotency_key="coverage:attempt:1",
        )
        session.add(event)
        await session.flush()
        session.add(
            Attempt(
                learning_event_id=event.id,
                kind="review",
                source="system_quiz",
                is_correct=True,
                created_at=now,
            )
        )
        session.add(
            PracticeRecord(
                kind="variant",
                problem_text="变式练习",
                topic_id="cnm_002",
                is_correct=True,
                created_at=now,
            )
        )

    source_path = seeds_dir / "data" / "_source.json"
    source_sha_before = hashlib.sha256(source_path.read_bytes()).hexdigest()

    application = create_app()

    async def override_session():
        async with session_factory() as session:
            yield session

    monkeypatch.setattr(
        "app.api.seed.get_settings",
        lambda: SimpleNamespace(seeds_dir=seeds_dir),
    )
    application.dependency_overrides[get_session] = override_session
    try:
        transport = ASGITransport(app=application)
        with monkeypatch.context() as guard:
            guard.setattr(socket, "create_connection", _boom)
            guard.setattr(socket.socket, "connect", _boom)
            async with AsyncClient(
                transport=transport, base_url="http://test"
            ) as client:
                coverage = await client.get("/api/seed/coverage")
                practice_stats = await client.get("/api/practice/stats")
                subjects_resp = await client.get("/api/subjects")
    finally:
        application.dependency_overrides.clear()
        await engine.dispose()

    assert coverage.status_code == 200, coverage.text
    assert practice_stats.status_code == 200, practice_stats.text
    assert subjects_resp.status_code == 200, subjects_resp.text

    body = coverage.json()
    assert body["visible_topics"] == 3  # 数学 2 + 英语 1；grade99 越界不计
    assert body["covered_topics"] == 2
    assert body["coverage"] == 2 / 3
    assert body["unaudited_topics"] == 3

    by_subject = {item["name"]: item for item in body["subjects"]}
    manifest_names = {item["name"] for item in subjects_resp.json()["subjects"]}
    assert set(by_subject) == manifest_names  # 学科真源同源，无第二份清单

    math = by_subject["数学"]
    assert math["visible_topics"] == 2
    assert math["covered_topics"] == 2
    assert [grade["name"] for grade in math["grades"]] == ["7"]
    assert [sem["name"] for sem in math["grades"][0]["semesters"]] == ["上"]
    chapters = math["grades"][0]["semesters"][0]["chapters"]
    assert [chapter["name"] for chapter in chapters] == [
        "第一章 有理数",
        "第二章 整式",
    ]
    topics = {
        topic["id"]: topic
        for chapter in chapters
        for topic in chapter["topics"]
    }
    assert set(topics) == {"cnm_001", "cnm_002"}
    assert topics["cnm_001"]["covered"] is True
    assert topics["cnm_002"]["covered"] is True
    assert topics["cnm_001"]["unaudited"] is True
    assert topics["cnm_001"]["blind_verified"] is True
    assert "cnm_099" not in topics

    english = by_subject["英语"]
    assert english["visible_topics"] == 1
    assert english["covered_topics"] == 0
    assert english["coverage"] == 0.0

    # 分母/覆盖与 P8-21 同一把尺（逐科对账）
    stats_by_subject = {
        item["subject"]: item for item in practice_stats.json()["subjects"]
    }
    for name, node in by_subject.items():
        # 分母逐科严格相等（变异去掉 grade_scope_condition → 数学 3≠2 即红）。
        assert (
            stats_by_subject[name]["visible_topics"]
            == node["visible_topics"]
        ), name
    # P8-21 对“无错题的手工考核”按 resolved_subject=null 归属，per-subject
    # covered 会低估；本页按知识点自身学科归属。因此覆盖口径按“已覆盖知识点集合”
    # 对账（同一 covered 规则），不强求复制其分科归属缺陷。
    visible_ids = {
        topic["id"]
        for subject in body["subjects"]
        for grade in subject["grades"]
        for semester in grade["semesters"]
        for chapter in semester["chapters"]
        for topic in chapter["topics"]
    }
    stats_covered_ids = {
        item["topic_id"]
        for item in practice_stats.json()["topics"]
        if item["topic_id"] and item["answered"] > 0
    }
    coverage_covered_ids = {
        topic["id"]
        for subject in body["subjects"]
        for grade in subject["grades"]
        for semester in grade["semesters"]
        for chapter in semester["chapters"]
        for topic in chapter["topics"]
        if topic["covered"]
    }
    assert coverage_covered_ids == (stats_covered_ids & visible_ids)
    # 与 P8-30 manifest 的 in_scope_count 同源
    manifest_by_name = {
        item["name"]: item for item in subjects_resp.json()["subjects"]
    }
    for name, node in by_subject.items():
        assert manifest_by_name[name]["in_scope_count"] == node["visible_topics"]

    # I4：pinned 版本只读透传，且响应后文件字节不变
    source = json.loads(source_path.read_text(encoding="utf-8"))
    version = body["version"]
    assert version["available"] is True
    assert version["upstream_commit"] == source["upstream_commit"]
    assert version["upstream_commit_date"] == source["upstream_commit_date"]
    assert version["imported_at"] == source["imported_at"]
    assert version["upstream_license"] == source["upstream_license"]
    assert version["commit_evidence"] == source["commit_evidence"]
    assert (
        hashlib.sha256(source_path.read_bytes()).hexdigest()
        == source_sha_before
    )


@pytest.mark.unit
def test_coverage_reuses_scope_and_subject_source() -> None:
    """P8-26 守卫：分母只用 grade_scope_condition，学科只用 manifest，禁第二份清单。"""

    src = (API_DIR / "app" / "services" / "coverage.py").read_text(
        encoding="utf-8"
    )
    assert "grade_scope_condition()" in src
    assert "derive_subject_manifest" in src
    for literal in ("数学", "语文", "英语"):
        assert literal not in src, f"coverage.py 出现硬编码学科 {literal}"
