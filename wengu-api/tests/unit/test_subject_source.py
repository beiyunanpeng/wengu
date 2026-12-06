"""P8-1 学科清单单一真源守卫（读接口 + 受控校验 + 前端普查）。

钉死的口径（D01=A）：
- 真源 = `knowledge_seed` 实际学科 ∪ `seeds_local`（source='local'）∪ 词表覆盖（英语），
  **只读派生、不动历史行**；R1 读接口与 R2 校验集合**同一函数派生**（禁止第二份清单）。
- 三源各至少贡献 1 科（存在性断言，防空集恒真）；并集非交集。
- 往夹具 `knowledge_seed` 插第 11 科 → 端点与校验集合立即包含（证明无硬编码）。
- 作用域计数复用 `cast(grade, Integer) <= seed_grade_ceiling()` 同一把尺，边界用字面 9/16。
- 前端 `wengu-web/src` 学科字面数组普查：初版逐处登记，P8-2 合并后翻转为零命中。
"""

from __future__ import annotations

import json
import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from app.core.config import Settings
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import KnowledgeSeed, RecitationItem
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
ROOT = Path(__file__).resolve().parents[3]
SRC = ROOT / "wengu-web" / "src"

# ---------------------------------------------------------------------------
# 夹具：三源各一科（seed=数学 / local=化学 / vocab=英语）+ 第 11 科（信息技术）
# ---------------------------------------------------------------------------

THREE_SOURCE_ROWS = [
    # (id, subject, name, grade, source)
    ("cnm_001", "数学", "有理数", "9", None),
    ("loc_001", "化学", "自建化学", None, "local"),
]

ELEVENTH_SUBJECT = "信息技术"


def _settings(tmp_path: Path) -> Settings:
    data_dir = tmp_path / "data"
    return Settings(
        data_dir=data_dir,
        db_path=data_dir / "wengu.db",
        seeds_dir=tmp_path / "seeds",
    )


def _migrated(settings: Settings) -> async_sessionmaker:
    data_dir = Path(settings.data_dir)
    data_dir.mkdir(parents=True, exist_ok=True)
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option(
        "sqlalchemy.url", f"sqlite:///{Path(settings.db_path).as_posix()}"
    )
    command.upgrade(config, "head")
    engine = create_sqlite_engine(Path(settings.db_path))
    return async_sessionmaker(engine, expire_on_commit=False)


async def _insert_rows(
    factory: async_sessionmaker, rows: list[tuple[str, str, str, str | None, str | None]]
) -> None:
    async with factory() as session, session.begin():
        for topic_id, subject, name, grade, source in rows:
            session.add(
                KnowledgeSeed(
                    id=topic_id,
                    subject=subject,
                    name=name,
                    grade=grade,
                    source=source,
                    unaudited=True,
                    blind_verified=False,
                )
            )


def _use_ceiling(tmp_path: Path, monkeypatch, value: int | None) -> None:
    """控制 `seed_grade_ceiling`（读取 `WENGU_APP_CONFIG`，隔离本地 data 配置污染）。"""

    path = tmp_path / "app-config.json"
    if value is not None:
        path.write_text(json.dumps({"seed_grade_ceiling": value}), encoding="utf-8")
    monkeypatch.setenv("WENGU_APP_CONFIG", str(path))


@asynccontextmanager
async def _client(
    factory: async_sessionmaker,
    settings: Settings,
    monkeypatch,
    *,
    unlock: bool = False,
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
            response = await client.post("/api/session/pin/set", json={"pin": "2468"})
            assert response.status_code == 200, response.text
        yield client


async def _subject_names(client: AsyncClient) -> dict[str, dict]:
    body = (await client.get("/api/subjects")).json()
    assert "derived_at" in body
    return {item["name"]: item for item in body["subjects"]}


# ---------------------------------------------------------------------------
# R3a：并集 + 三源存在性（防空集恒真）
# ---------------------------------------------------------------------------


@pytest.mark.integration
async def test_subject_source_is_three_way_union(tmp_path, monkeypatch) -> None:
    settings = _settings(tmp_path)
    factory = _migrated(settings)
    await _insert_rows(factory, THREE_SOURCE_ROWS)
    _use_ceiling(tmp_path, monkeypatch, None)

    async with _client(factory, settings, monkeypatch) as client:
        by_name = await _subject_names(client)

    # 三源各至少贡献 1 科（删任一源 → 红）
    assert "数学" in by_name  # seed
    assert "化学" in by_name  # local
    assert "英语" in by_name  # vocab
    # 并集非交集：三源合一且无多余（改交集 → 红）
    assert set(by_name) == {"数学", "化学", "英语"}
    assert set(by_name["数学"]["sources"]) == {"seed"}
    assert set(by_name["化学"]["sources"]) == {"local"}
    assert set(by_name["英语"]["sources"]) == {"vocab"}
    # P8-30：eligible 由 manifest 派生（local = 有 SOURCE_SEED；vocab = sources 非空）
    assert by_name["数学"]["local_seed_eligible"] is True
    assert by_name["数学"]["vocab_import_eligible"] is True
    assert by_name["化学"]["local_seed_eligible"] is False
    assert by_name["化学"]["vocab_import_eligible"] is True
    assert by_name["英语"]["local_seed_eligible"] is False
    assert by_name["英语"]["vocab_import_eligible"] is True


# ---------------------------------------------------------------------------
# R3b + DoD2/3：第 11 科立即出现（无硬编码），写入第 11 科 → 201
# ---------------------------------------------------------------------------


@pytest.mark.integration
async def test_eleventh_subject_appears_and_is_writable(tmp_path, monkeypatch) -> None:
    settings = _settings(tmp_path)
    factory = _migrated(settings)
    await _insert_rows(factory, THREE_SOURCE_ROWS)
    _use_ceiling(tmp_path, monkeypatch, None)

    async with _client(factory, settings, monkeypatch, unlock=True) as client:
        before = await _subject_names(client)
        assert ELEVENTH_SUBJECT not in before

        async with factory() as session, session.begin():
            session.add(
                KnowledgeSeed(
                    id="cnx_info",
                    subject=ELEVENTH_SUBJECT,
                    name="编程",
                    grade="9",
                    unaudited=True,
                    blind_verified=False,
                )
            )

        after = await _subject_names(client)
        assert ELEVENTH_SUBJECT in after
        assert set(after[ELEVENTH_SUBJECT]["sources"]) == {"seed"}
        assert after[ELEVENTH_SUBJECT]["local_seed_eligible"] is True

        # 校验集合立即包含：三条写入路径都成功（背诵 200、课表/事件 201，照盘上现状）
        recitation = await client.post(
            "/api/recitations", json={"subject": ELEVENTH_SUBJECT, "prompt": "变量"}
        )
        assert recitation.status_code == 200, recitation.text
        slot = await client.post(
            "/api/timetable/slots",
            json={
                "weekday": 1,
                "period": 1,
                "subject": ELEVENTH_SUBJECT,
                "date_start": "2026-09-01",
                "date_end": "2027-01-31",
            },
        )
        assert slot.status_code == 201, slot.text
        event = await client.post(
            "/api/calendar/events",
            json={
                "date": "2026-11-10",
                "title": "月考",
                "kind": "exam",
                "subject": ELEVENTH_SUBJECT,
            },
        )
        assert event.status_code == 201, event.text


# ---------------------------------------------------------------------------
# DoD3：写入"英文"（不在真源）→ 422 subject_not_in_source（三条路径）
# ---------------------------------------------------------------------------


@pytest.mark.integration
async def test_writes_reject_subject_not_in_source(tmp_path, monkeypatch) -> None:
    settings = _settings(tmp_path)
    factory = _migrated(settings)
    await _insert_rows(factory, THREE_SOURCE_ROWS)
    _use_ceiling(tmp_path, monkeypatch, None)

    async with _client(factory, settings, monkeypatch, unlock=True) as client:
        cases = [
            await client.post(
                "/api/recitations", json={"subject": "英文", "prompt": "abandon"}
            ),
            await client.post(
                "/api/timetable/slots",
                json={
                    "weekday": 1,
                    "period": 1,
                    "subject": "英文",
                    "date_start": "2026-09-01",
                    "date_end": "2027-01-31",
                },
            ),
            await client.post(
                "/api/calendar/events",
                json={
                    "date": "2026-11-10",
                    "title": "月考",
                    "kind": "exam",
                    "subject": "英文",
                },
            ),
        ]

    for response in cases:
        assert response.status_code == 422, response.text
        assert response.json()["detail"]["code"] == "subject_not_in_source"


# ---------------------------------------------------------------------------
# DoD4：历史自由文本行不被改动（顺手归一 → 红）
# ---------------------------------------------------------------------------


@pytest.mark.integration
async def test_history_free_text_rows_not_rewritten(tmp_path, monkeypatch) -> None:
    settings = _settings(tmp_path)
    factory = _migrated(settings)
    await _insert_rows(factory, THREE_SOURCE_ROWS)
    _use_ceiling(tmp_path, monkeypatch, None)

    async with factory() as session, session.begin():
        session.add(
            RecitationItem(
                subject="英文",
                prompt="legacy-word",
                created_by="parent",
                created_at=datetime(2026, 1, 1, tzinfo=UTC),
                source="manual",
                status="active",
            )
        )

    async with _client(factory, settings, monkeypatch, unlock=True) as client:
        rejected = await client.post(
            "/api/recitations", json={"subject": "英文", "prompt": "another"}
        )
        assert rejected.status_code == 422
        await client.get("/api/subjects")

    async with factory() as session:
        legacy = (
            await session.scalars(
                select(RecitationItem).where(RecitationItem.subject == "英文")
            )
        ).all()
    assert len(legacy) == 1
    assert legacy[0].subject == "英文"
    assert legacy[0].prompt == "legacy-word"


# ---------------------------------------------------------------------------
# R3d：作用域计数边界用字面 9/16（不写 CONST±1）
# ---------------------------------------------------------------------------


@pytest.mark.integration
async def test_scope_count_uses_literal_ceiling_boundaries(tmp_path, monkeypatch) -> None:
    settings = _settings(tmp_path)
    factory = _migrated(settings)
    await _insert_rows(
        factory,
        [
            ("cnm_9", "数学", "初中点", "9", None),
            ("cnm_16", "数学", "高中点", "16", None),
        ],
    )

    async with _client(factory, settings, monkeypatch) as client:
        _use_ceiling(tmp_path, monkeypatch, 9)
        math = (await _subject_names(client))["数学"]
        assert math["topic_count"] == 2
        assert math["in_scope_count"] == 1  # 字面：grade 9 在、grade 16 不在

        _use_ceiling(tmp_path, monkeypatch, 16)
        math = (await _subject_names(client))["数学"]
        assert math["topic_count"] == 2
        assert math["in_scope_count"] == 2  # 字面：grade 9 与 16 都在


# ---------------------------------------------------------------------------
# R3c：前端学科字面数组普查守卫（P8-30 起两处白名单镜像已收编 → 全站零命中）
# ---------------------------------------------------------------------------

_SUBJECT_ARRAY_PATTERN = re.compile(r"\bconst\b[^\n]*SUBJECTS?\b[^\n]*=\s*\[")

# P8-30：LocalSeedPage 改吃 /api/subjects 的 local_seed_eligible、
# ParentPage 改吃 vocab_import_eligible；硬编码学科数组白名单翻转为空集。
BACKEND_WHITELIST_ARRAYS: dict[str, list[int]] = {}


@pytest.mark.unit
def test_frontend_subject_literal_arrays_are_registered() -> None:
    found: dict[str, list[int]] = {}
    for path in sorted(SRC.rglob("*.ts")) + sorted(SRC.rglob("*.tsx")):
        rel = path.relative_to(SRC).as_posix()
        for lineno, line in enumerate(
            path.read_text(encoding="utf-8").splitlines(), start=1
        ):
            if _SUBJECT_ARRAY_PATTERN.search(line):
                found.setdefault(rel, []).append(lineno)

    # 通用学科字面数组必须零命中：只允许上面 2 处后端白名单镜像。
    # 留一处通用数组（如 ImportPage 的 const SUBJECTS=[...]）→ found 多一项 → 红。
    assert found == BACKEND_WHITELIST_ARRAYS
