"""P8-5 破坏性端点门禁守卫：三 DELETE 挂 require_parent + 删 /api/attempts 清空端点。

D04=A 口径：破坏性端点统一收家长区 + 删端点 + 守卫。本守卫三件事：
- R4a 静态普查：app/api/** 内所有 @router.delete 端点必须挂 require_parent（路由级或端点级），
  或在「孩子区 DELETE 白名单」逐个列名——新增未挂门禁的 DELETE → 红（防空集：白名单非空）。
- R4b 功能断言：未解锁调 /api/practice 与 /api/practice-records → 403（存在性：两端点都在）。
- R4c 功能断言：DELETE /api/attempts → 404（端点已退役，防"只删前端不删后端"）。
"""

from __future__ import annotations

import re
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
API_PKG = API_DIR / "app" / "api"

# 孩子区 DELETE 白名单（D04 未收编、盘上实取）：孩子移除自己上传的原题图。
CHILD_AREA_DELETE_WHITELIST = {
    "/api/mistakes/{mistake_id}/images/{index}",
}


def _ungated_delete_routes() -> set[str]:
    """枚举 app/api/** 内未挂 require_parent 的 DELETE 路由（静态普查）。"""

    ungated: set[str] = set()
    for path in sorted(API_PKG.glob("*.py")):
        text = path.read_text(encoding="utf-8")
        # 路由级门禁（如 local_seed.py 的 APIRouter(dependencies=[Depends(require_parent)])）
        router_gated = bool(re.search(r"APIRouter\([^)]*require_parent", text))
        for match in re.finditer(
            r"@router\.delete\(([\s\S]*?)\)\s*\n\s*async def", text
        ):
            block = match.group(0)
            if router_gated or "require_parent" in block:
                continue
            route_match = re.search(r'"(/api/[^"]+)"', block)
            if route_match:
                ungated.add(route_match.group(1))
    return ungated


@pytest.mark.unit
def test_all_delete_endpoints_parent_gated_or_whitelisted() -> None:
    """R4a：破坏性端点普查——未挂门禁的 DELETE 恰等于白名单（防空集：白名单非空）。"""

    assert CHILD_AREA_DELETE_WHITELIST, "白名单为空：孩子区 DELETE 存在性断言失效"
    assert _ungated_delete_routes() == CHILD_AREA_DELETE_WHITELIST


# ---------------------------------------------------------------------------
# 功能断言：403 / 404
# ---------------------------------------------------------------------------


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "destructive.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")
    engine = create_sqlite_engine(db_path)
    return async_sessionmaker(engine, expire_on_commit=False)


@asynccontextmanager
async def _client(factory: async_sessionmaker) -> AsyncIterator[AsyncClient]:
    """刻意不解锁家长区，专测门禁。"""

    app = create_app()

    async def override_session():
        async with factory() as session:
            yield session

    app.dependency_overrides[get_session] = override_session
    async with AsyncClient(
        transport=ASGITransport(app=app), base_url="http://test"
    ) as client:
        yield client


@pytest.mark.integration
async def test_gated_delete_endpoints_return_403_when_locked(tmp_path) -> None:
    """R4b：未解锁调 /api/practice 与 /api/practice-records → 403。"""

    factory = _migrated(tmp_path)
    async with _client(factory) as client:
        practice = await client.delete("/api/practice")
        practice_records = await client.delete("/api/practice-records")

    for response in (practice, practice_records):
        assert response.status_code == 403, response.text


@pytest.mark.integration
async def test_attempts_delete_endpoint_is_removed(tmp_path) -> None:
    """R4c：DELETE /api/attempts 不再路由（405，防只删前端不删后端）。

    注意：GET /api/attempts 仍存在，故删掉 DELETE 后 FastAPI 对该路径返回 405 Method Not
    Allowed（而非 404）——卡面写「404」是照「整条路径不存在」想的，盘上实为 405。
    """

    factory = _migrated(tmp_path)
    async with _client(factory) as client:
        response = await client.delete("/api/attempts")

    assert response.status_code == 405, response.text
