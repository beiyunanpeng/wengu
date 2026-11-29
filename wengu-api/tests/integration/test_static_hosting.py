"""原生单进程部署的静态托管、SPA 回退与 API/数据边界。"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path
from unittest.mock import AsyncMock

import pytest
from app.core.config import API_DIR, PROJECT_ROOT, Settings, get_settings
from app.core.database import get_session
from app.main import create_app
from httpx import ASGITransport, AsyncClient

INDEX_MARKER = "<html><body>p4-2-static-fixture</body></html>\n"
ASSET_MARKER = "console.log('p4-2-asset-fixture');\n"

pytestmark = pytest.mark.integration


@pytest.fixture(autouse=True)
def clear_settings_cache():
    get_settings.cache_clear()
    yield
    get_settings.cache_clear()


@pytest.fixture
def static_dist(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    dist = tmp_path / "dist"
    assets = dist / "assets"
    assets.mkdir(parents=True)
    (dist / "index.html").write_text(INDEX_MARKER, encoding="utf-8", newline="\n")
    (assets / "app.js").write_text(ASSET_MARKER, encoding="utf-8", newline="\n")
    monkeypatch.setenv("WENGU_WEB_DIST_DIR", str(dist))
    get_settings.cache_clear()
    return dist


@asynccontextmanager
async def _client() -> AsyncIterator[AsyncClient]:
    application = create_app()
    session = AsyncMock()
    session.execute.return_value = None

    async def override_session():
        yield session

    application.dependency_overrides[get_session] = override_session
    async with AsyncClient(transport=ASGITransport(app=application), base_url="http://test") as client:
        yield client


def test_web_dist_dir_defaults_to_checkout(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("WENGU_WEB_DIST_DIR", raising=False)
    settings = Settings(_env_file=None)
    assert settings.web_dist_dir == PROJECT_ROOT / "wengu-web" / "dist"


def test_web_dist_dir_relative_override_resolves_from_api_dir(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    monkeypatch.setenv("WENGU_WEB_DIST_DIR", "../wengu-web/dist")
    settings = Settings(_env_file=None)
    assert settings.web_dist_dir == (API_DIR / "../wengu-web/dist").resolve()


async def test_static_hosting_serves_spa_assets_and_protects_local_data(
    static_dist: Path,
) -> None:
    index_path = static_dist / "index.html"
    asset_path = static_dist / "assets" / "app.js"
    assert index_path.is_file()
    assert asset_path.is_file()

    async with _client() as client:
        root = await client.get("/")
        deep_link = await client.get("/recitations")
        asset = await client.get("/assets/app.js")
        database = await client.get("/data/wengu.db")

    assert root.status_code == 200
    assert root.headers["content-type"].startswith("text/html")
    assert root.text == INDEX_MARKER
    assert deep_link.status_code == 200
    assert deep_link.headers["content-type"].startswith("text/html")
    assert deep_link.text == root.text
    assert asset.status_code == 200
    assert asset.text == ASSET_MARKER
    assert database.status_code == 404
    assert database.headers["content-type"].startswith("application/json")
    assert database.json() == {"detail": "Not Found"}


async def test_static_hosting_preserves_api_routing_and_json_404s(
    static_dist: Path,
) -> None:
    async with _client() as client:
        health = await client.get("/health")
        unknown_get = await client.get("/api/nonexistent")
        unknown_post = await client.post("/api/nonexistent")
        page_post = await client.post("/recitations")

    assert health.status_code == 200
    assert health.headers["content-type"].startswith("application/json")
    assert health.json() == {
        "status": "ok",
        "service": "wengu-api",
        "database": "ok",
        "version": health.json()["version"],
    }
    for response in (unknown_get, unknown_post):
        assert response.status_code == 404
        assert response.headers["content-type"].startswith("application/json")
        assert response.json() == {"detail": "Not Found"}
    assert page_post.status_code == 405
    assert page_post.headers["content-type"].startswith("application/json")
    assert page_post.json() == {"detail": "Method Not Allowed"}


async def test_missing_dist_keeps_default_json_404(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WENGU_WEB_DIST_DIR", str(tmp_path / "missing"))
    get_settings.cache_clear()

    async with _client() as client:
        response = await client.get("/")

    assert response.status_code == 404
    assert response.headers["content-type"].startswith("application/json")
    assert response.json() == {"detail": "Not Found"}


async def test_dist_without_index_is_not_mounted(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    dist = tmp_path / "dist"
    (dist / "assets").mkdir(parents=True)
    (dist / "assets" / "app.js").write_text(ASSET_MARKER, encoding="utf-8")
    monkeypatch.setenv("WENGU_WEB_DIST_DIR", str(dist))
    get_settings.cache_clear()

    async with _client() as client:
        root = await client.get("/")
        asset = await client.get("/assets/app.js")

    for response in (root, asset):
        assert response.status_code == 404
        assert response.headers["content-type"].startswith("application/json")
        assert response.json() == {"detail": "Not Found"}
