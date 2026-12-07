"""P6-6 课标词表只读预览：家长门、热档位与写入隔离。"""

from __future__ import annotations

import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path
from typing import Literal

import pytest
from alembic import command
from alembic.config import Config
from app.core.config import get_settings
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import (
    LearningEvent,
    Mistake,
    RecitationItem,
    RecitationReview,
    ReviewSchedule,
)
from app.services.session import COOKIE_NAME, issue_token
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
PIN = "2468"
PREVIEW_PATH = "/api/recitations/seed-vocab/preview"
ITEM_KEYS = {
    "id",
    "subject",
    "prompt",
    "answer",
    "unit",
    "kind",
    "context",
    "status",
    "created_by",
    "created_at",
}

pytestmark = pytest.mark.integration


def _write_json(path: Path, value: object) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps(value, ensure_ascii=False, indent=1) + "\n")


def _write_fixture(seeds_dir: Path) -> None:
    vocab_dir = seeds_dir / "vocab"
    vocab_dir.mkdir(parents=True)
    levels = []
    details = []
    for word, stage, translation in (
        ("alpha", "primary", "阿尔法"),
        ("beta", "primary", "贝塔"),
        ("rootless", "primary", None),
        ("junior-only", "junior", "初中词"),
        ("China", "senior", "中国"),
    ):
        levels.append(
            {
                "word": word,
                "forms": [],
                "stages": [stage],
                "unaudited": True,
            }
        )
        details.append(
            {
                "word": word,
                "translation": translation,
                "exam_badges": {"tags": []},
            }
        )
    _write_json(vocab_dir / "levels.json", {"words": levels})
    _write_json(vocab_dir / "words.json", {"words": details})


@pytest.fixture
def seed_env(tmp_path: Path, monkeypatch: pytest.MonkeyPatch):
    seeds_dir = tmp_path / "seeds"
    _write_fixture(seeds_dir)
    config_path = tmp_path / "app-config.json"
    _write_json(config_path, {"seed_grade_ceiling": 16})
    monkeypatch.setenv("WENGU_SEEDS_DIR", str(seeds_dir))
    monkeypatch.setenv("WENGU_APP_CONFIG", str(config_path))
    monkeypatch.setenv("WENGU_SESSION_SECRET", "p6-6-test-secret")
    get_settings.cache_clear()
    yield seeds_dir, config_path
    get_settings.cache_clear()


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "seed-preview.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")
    engine = create_sqlite_engine(db_path)
    return async_sessionmaker(engine, expire_on_commit=False)


@asynccontextmanager
async def _client(
    factory: async_sessionmaker,
    *,
    auth: Literal["pin", "token", "none"] = "pin",
) -> AsyncIterator[AsyncClient]:
    app = create_app()

    async def override_session():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        if auth == "pin":
            response = await client.post(
                "/api/session/pin/set", json={"pin": PIN}
            )
            assert response.status_code == 200, response.text
        elif auth == "token":
            client.cookies.set(COOKIE_NAME, issue_token())
        yield client


async def _seed_rows(factory: async_sessionmaker) -> None:
    rows = [
        ("英语", "manual-word", "parent", "manual"),
        ("英语", "alpha", "seed", "seed"),
        ("英语", "beta", "seed", "seed"),
        ("英语", "rootless", "seed", "seed"),
        ("数学", "math-seed", "seed", "seed"),
    ]
    async with factory() as session, session.begin():
        session.add_all(
                [
                    RecitationItem(
                        subject=subject,
                        prompt=prompt,
                        answer=None,
                        created_by=created_by,
                        source=source,
                        created_at=datetime(2026, 1, 1, tzinfo=UTC),
                    )
                    for subject, prompt, created_by, source in rows
                ]
            )


async def _count(factory: async_sessionmaker, model) -> int:
    async with factory() as session:
        return int(await session.scalar(select(func.count()).select_from(model)) or 0)


async def _item_snapshot(factory: async_sessionmaker) -> list[tuple]:
    async with factory() as session:
        rows = (
            await session.scalars(select(RecitationItem).order_by(RecitationItem.id))
        ).all()
        return [
            (
                row.subject,
                row.prompt,
                row.answer,
                row.unit,
                row.status,
                row.created_by,
                row.created_at,
                row.source,
            )
            for row in rows
        ]


async def _assert_fact_tables_unchanged(
    factory: async_sessionmaker,
    before: dict[str, int],
) -> None:
    for model in (LearningEvent, Mistake, RecitationReview, ReviewSchedule):
        assert await _count(factory, model) == before[model.__name__] == 0


async def test_parent_auth_required(seed_env, tmp_path: Path) -> None:
    factory = _migrated(tmp_path)
    async with _client(factory, auth="none") as client:
        response = await client.get(PREVIEW_PATH)

    assert response.status_code == 403
    assert await _count(factory, RecitationItem) == 0


async def test_preview_counts_english_seed_rows_and_is_read_only(
    seed_env, tmp_path: Path
) -> None:
    factory = _migrated(tmp_path)
    await _seed_rows(factory)
    before = await _item_snapshot(factory)
    async with _client(factory, auth="token") as client:
        response = await client.get(PREVIEW_PATH)

    assert response.status_code == 200, response.text
    assert response.json() == {
        "band": 16,
        "visible_total": 5,
        "seeded_total": 3,
        "not_installed": False,
    }
    assert await _item_snapshot(factory) == before
    await _assert_fact_tables_unchanged(
        factory,
        {"LearningEvent": 0, "Mistake": 0, "RecitationReview": 0, "ReviewSchedule": 0},
    )


async def test_band_and_visible_total_follow_hot_config(
    seed_env, tmp_path: Path
) -> None:
    factory = _migrated(tmp_path)
    async with _client(factory) as client:
        first = await client.get(PREVIEW_PATH)
        assert first.status_code == 200, first.text
        changed = await client.put(
            "/api/config", json={"seed_grade_ceiling": 9}
        )
        assert changed.status_code == 200, changed.text
        second = await client.get(PREVIEW_PATH)

    assert first.json() == {
        "band": 16,
        "visible_total": 5,
        "seeded_total": 0,
        "not_installed": False,
    }
    assert second.json() == {
        "band": 9,
        "visible_total": 4,
        "seeded_total": 0,
        "not_installed": False,
    }
    assert first.json()["band"] != second.json()["band"]
    assert first.json()["visible_total"] != second.json()["visible_total"]


async def test_missing_vocab_returns_not_installed_without_409(
    seed_env, tmp_path: Path
) -> None:
    seeds_dir, _ = seed_env
    (seeds_dir / "vocab" / "levels.json").unlink()
    (seeds_dir / "vocab" / "words.json").unlink()
    factory = _migrated(tmp_path)
    await _seed_rows(factory)
    async with _client(factory) as client:
        response = await client.get(PREVIEW_PATH)

    assert response.status_code == 200, response.text
    assert response.json() == {
        "band": 16,
        "visible_total": 0,
        "seeded_total": 3,
        "not_installed": True,
    }


async def test_invalid_vocab_returns_not_installed_without_409(
    seed_env, tmp_path: Path
) -> None:
    seeds_dir, _ = seed_env
    _write_json(seeds_dir / "vocab" / "words.json", [])
    factory = _migrated(tmp_path)
    await _seed_rows(factory)
    async with _client(factory) as client:
        response = await client.get(PREVIEW_PATH)

    assert response.status_code == 200, response.text
    assert response.json() == {
        "band": 16,
        "visible_total": 0,
        "seeded_total": 3,
        "not_installed": True,
    }


async def test_item_list_keeps_original_keys_without_source(
    seed_env, tmp_path: Path
) -> None:
    factory = _migrated(tmp_path)
    await _seed_rows(factory)
    async with _client(factory) as client:
        response = await client.get("/api/recitations")

    assert response.status_code == 200, response.text
    item = response.json()["items"][0]
    assert set(item) >= ITEM_KEYS
    assert set(item) == ITEM_KEYS
    assert "source" not in item
