"""P6-7 孩子侧词卡详情：精确匹配、批量边界、恒定契约与缺失降级。"""

from __future__ import annotations

import json
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import pytest
from app.core.config import get_settings
from app.main import create_app
from httpx import ASGITransport, AsyncClient

pytestmark = pytest.mark.integration

DETAIL_PATH = "/api/recitations/vocab-detail"
DETAIL_KEYS = {
    "prompt",
    "found",
    "reason",
    "phonetic",
    "definition",
    "exchange",
    "collins",
    "oxford",
    "exam_tags",
    "word_roots",
    "unaudited",
    "senior_tier",
}
EMPTY_DETAILS = {
    "phonetic": None,
    "definition": None,
    "exchange": None,
    "collins": None,
    "oxford": None,
    "exam_tags": [],
    "word_roots": [],
    "unaudited": None,
    "senior_tier": None,
}


def _write_json(path: Path, value: object) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as fh:
        fh.write(json.dumps(value, ensure_ascii=False, indent=1) + "\n")


@pytest.fixture(autouse=True)
def clear_settings_cache():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def seeds_dir(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    root = tmp_path / "seeds"
    vocab = root / "vocab"
    vocab.mkdir(parents=True)
    levels = [
        {"word": "miss", "forms": [], "stages": ["junior"], "unaudited": False},
        {"word": "Miss", "forms": [], "stages": ["junior"], "unaudited": False},
        {
            "word": "apple",
            "forms": ["apple", "apples"],
            "stages": ["primary"],
            "unaudited": True,
            "senior_tier": "必修一",
        },
        {"word": "cat", "forms": [], "stages": ["primary"], "unaudited": False},
        {"word": "blank", "forms": [], "stages": ["primary"], "unaudited": False},
    ]
    details = [
        {
            "word": "miss",
            "phonetic": "/mɪs/",
            "definition": "to fail to catch",
            "translation": "漏掉",
            "exam_badges": {"tags": []},
        },
        {
            "word": "Miss",
            "translation": "小姐",
            "exam_badges": {"tags": []},
        },
        {
            "word": "apple",
            "phonetic": "/ˈæp.əl/",
            "definition": "a round fruit",
            "exchange": "plural: apples",
            "exam_badges": {
                "collins": "★★★★★",
                "oxford": "Oxford 3000",
                "tags": ["中考", "课标"],
            },
        },
        {
            "word": "cat",
            "translation": "猫",
            "exam_badges": {"tags": []},
        },
        {
            "word": "blank",
            "exam_badges": {"collins": None, "oxford": None, "tags": []},
        },
    ]
    roots = [
        {
            "root": "app",
            "tags": [],
            "source_file": "fixture",
            "source_sha256": "fixture",
            "words": [
                {"word": "apple", "root": "app", "path": ["app", "apple"]},
            ],
        }
    ]
    _write_json(vocab / "levels.json", {"words": levels})
    _write_json(vocab / "words.json", {"words": details})
    _write_json(vocab / "roots.json", {"families": roots})
    monkeypatch.setenv("WENGU_SEEDS_DIR", str(root))
    get_settings.cache_clear()
    return root


@asynccontextmanager
async def _client() -> AsyncIterator[AsyncClient]:
    application = create_app()
    async with AsyncClient(transport=ASGITransport(app=application), base_url="http://test") as client:
        yield client


async def test_exact_match_keeps_miss_and_miss_distinct(seeds_dir: Path) -> None:
    async with _client() as client:
        response = await client.get(DETAIL_PATH, params={"prompts": "miss"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["requested"] == 1
    assert payload["found_count"] == 1
    assert payload["items"][0]["definition"] == "to fail to catch"
    assert [item["prompt"] for item in payload["items"]] == ["miss"]


async def test_batch_limits_and_empty_batch(seeds_dir: Path) -> None:
    async with _client() as client:
        twenty = await client.get(DETAIL_PATH, params={"prompts": ",".join(["apple"] * 20)})
        twenty_one = await client.get(DETAIL_PATH, params={"prompts": ",".join(["apple"] * 21)})
        empty = await client.get(DETAIL_PATH, params={"prompts": ""})
    assert twenty.status_code == 200
    assert twenty.json()["requested"] == 20
    assert twenty_one.status_code == 422
    assert empty.status_code == 200
    assert empty.json() == {
        "requested": 0,
        "found_count": 0,
        "vocab_available": True,
        "items": [],
    }


async def test_empty_item_does_not_reject_good_items(seeds_dir: Path) -> None:
    async with _client() as client:
        response = await client.get(DETAIL_PATH, params={"prompts": ",apple,cat"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["requested"] == 3
    assert payload["found_count"] == 2
    assert payload["items"][0]["found"] is False
    assert payload["items"][0]["reason"] == "empty"
    assert [item["prompt"] for item in payload["items"][1:]] == ["apple", "cat"]
    assert all(item["found"] for item in payload["items"][1:])


async def test_duplicate_items_are_preserved(seeds_dir: Path) -> None:
    async with _client() as client:
        response = await client.get(DETAIL_PATH, params={"prompts": "cat,cat"})
    payload = response.json()
    assert payload["requested"] == 2
    assert payload["found_count"] == 2
    assert len(payload["items"]) == 2


async def test_contract_and_fixture_values_are_exact(seeds_dir: Path) -> None:
    async with _client() as client:
        response = await client.get(DETAIL_PATH, params={"prompts": "apple,missing"})
    assert response.status_code == 200
    payload = response.json()
    assert set(payload) == {"requested", "found_count", "vocab_available", "items"}
    hit, miss = payload["items"]
    assert hit["phonetic"] == "/ˈæp.əl/"
    assert set(hit) == DETAIL_KEYS
    assert set(miss) == DETAIL_KEYS
    assert "pos" not in hit and "root_meaning" not in hit
    assert hit["found"] is True and hit["reason"] is None
    assert hit["definition"] == "a round fruit"
    assert hit["exchange"] == "plural: apples"
    assert hit["collins"] == "★★★★★"
    assert hit["oxford"] == "Oxford 3000"
    assert hit["exam_tags"] == ["中考", "课标"]
    assert hit["word_roots"] == [{"root": "app", "path": ["app", "apple"]}]
    assert hit["unaudited"] is True
    assert hit["senior_tier"] == "必修一"
    assert miss["found"] is False
    assert miss["reason"] == "not_found"
    for key, value in EMPTY_DETAILS.items():
        assert miss[key] == value


async def test_all_empty_word_has_found_true_and_no_detail_values(
    seeds_dir: Path,
) -> None:
    async with _client() as client:
        response = await client.get(DETAIL_PATH, params={"prompts": "blank"})
    item = response.json()["items"][0]
    assert item["found"] is True
    assert item["reason"] is None
    assert item["unaudited"] is False
    for key, value in EMPTY_DETAILS.items():
        if key != "unaudited":
            assert item[key] == value


@pytest.mark.parametrize("malformed", [False, True])
async def test_missing_or_malformed_vocab_degrades_for_child(seeds_dir: Path, malformed: bool) -> None:
    if malformed:
        _write_json(seeds_dir / "vocab" / "words.json", [])
    else:
        for path in (seeds_dir / "vocab").iterdir():
            path.unlink()
        (seeds_dir / "vocab").rmdir()
    async with _client() as client:
        response = await client.get(DETAIL_PATH, params={"prompts": "apple,cat"})
    assert response.status_code == 200
    payload = response.json()
    assert payload["vocab_available"] is False
    assert payload["found_count"] == 0
    assert all(item["found"] is False for item in payload["items"])
    assert all(item["reason"] for item in payload["items"])
