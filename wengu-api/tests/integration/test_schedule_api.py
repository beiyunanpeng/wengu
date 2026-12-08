"""P2-3 课表/日历集成测试：孩子只读同见、家长写、校验 422、窗口查询。

口径（TICKETS P2-3 / P8-19）：
- 课表/日历是约束层，不生成任务；写操作只挂 require_parent，孩子区读不受影响；
- weekday 1–7、period 1–16、学期区间、kind 枚举、日期合法 → 422；
  同一学期一节一科 → 409（跨学期可并存）；
- GET /api/timetable?date= 只返回该日生效课表；copy 两模式落库；无 feature flag；
- 事件按日期升序，缺省未来 30 天（含今天）。
"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import date, timedelta
from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import KnowledgeSeed
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]
PIN = "2468"
TERM_A = {"date_start": "2026-09-01", "date_end": "2027-01-31"}
TERM_B = {"date_start": "2027-02-01", "date_end": "2027-06-30"}
SCHEDULE_SRC = Path(__file__).resolve().parents[2] / "app" / "api" / "schedule.py"


def _slot(
    weekday: int,
    period: int,
    subject: str,
    *,
    note: str | None = None,
    term: dict[str, str] | None = None,
) -> dict[str, object]:
    body: dict[str, object] = {
        "weekday": weekday,
        "period": period,
        "subject": subject,
        "note": note,
    }
    body.update(TERM_A if term is None else term)
    return body


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "schedule.db"
    config = Config(str(API_DIR / "alembic.ini"))
    config.set_main_option("script_location", str(API_DIR / "migrations"))
    config.set_main_option("sqlalchemy.url", f"sqlite:///{db_path.as_posix()}")
    command.upgrade(config, "head")
    engine = create_sqlite_engine(db_path)
    return async_sessionmaker(engine, expire_on_commit=False)


async def _seed_subjects(factory: async_sessionmaker, subjects: list[str]) -> None:
    """P8-1：受控校验要求 subject ∈ 学科真源；本票前这些测试在空库里直接写自由文本。"""

    async with factory() as session, session.begin():
        for index, subject in enumerate(subjects):
            session.add(
                KnowledgeSeed(
                    id=f"p8s_{index}",
                    subject=subject,
                    name=subject,
                    unaudited=True,
                    blind_verified=False,
                )
            )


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


async def _unlock(client: AsyncClient) -> None:
    status = await client.get("/api/session/status")
    if status.json()["pin_set"]:
        response = await client.post("/api/session/unlock", json={"pin": PIN})
    else:
        response = await client.post("/api/session/pin/set", json={"pin": PIN})
    assert response.status_code == 200, response.text


@pytest.mark.integration
async def test_child_reads_are_open_and_writes_need_parent(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_subjects(factory, ["数学", "英语", "语文", "物理"])
    async with _client(factory) as client:
        for path in ("/api/timetable", "/api/calendar/events"):
            response = await client.get(path)
            assert response.status_code == 200, (path, response.text)
            assert response.json()["items"] == []

        locked = [
            await client.post(
                "/api/timetable/slots", json=_slot(1, 1, "数学")
            ),
            await client.post(
                "/api/timetable/copy",
                json={"mode": "week", "source_date": "2026-09-07"},
            ),
            await client.delete("/api/timetable/slots/1"),
            await client.post(
                "/api/calendar/events",
                json={"date": "2026-11-10", "title": "月考", "kind": "exam"},
            ),
            await client.delete("/api/calendar/events/1"),
        ]
        assert [response.status_code for response in locked] == [403] * 5

        await _unlock(client)
        created = await client.post(
            "/api/timetable/slots", json=_slot(1, 1, "数学")
        )
        assert created.status_code == 201, created.text
        # 孩子区读仍不需要 PIN，且能看到家长刚录入的课表
        assert (await client.get("/api/timetable")).json()["items"][0][
            "subject"
        ] == "数学"


@pytest.mark.integration
async def test_timetable_slot_crud_validation_and_ordering(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_subjects(factory, ["数学", "英语", "语文", "物理"])
    async with _client(factory) as client:
        await _unlock(client)

        invalid_payloads = [
            _slot(0, 1, "数学"),
            _slot(8, 1, "数学"),
            _slot(1, 0, "数学"),
            _slot(1, 17, "数学"),
            _slot(1, 1, ""),
            _slot(1, 1, "   "),
            _slot(1, 1, "数学" * 30),
            {**_slot(1, 1, "数学"), "date_end": "2026-08-31"},
            {"weekday": 1, "period": 1, "subject": "数学"},
        ]
        for payload in invalid_payloads:
            response = await client.post("/api/timetable/slots", json=payload)
            assert response.status_code == 422, (payload, response.text)

        created = []
        for weekday, period, subject, note in (
            (3, 2, "英语", None),
            (1, 2, "数学", "讲评"),
            (1, 1, "语文", None),
        ):
            response = await client.post(
                "/api/timetable/slots",
                json=_slot(weekday, period, subject, note=note),
            )
            assert response.status_code == 201, response.text
            created.append(response.json())

        listing = (await client.get("/api/timetable")).json()["items"]
        assert [(row["weekday"], row["period"]) for row in listing] == [
            (1, 1),
            (1, 2),
            (3, 2),
        ]
        assert listing[1]["note"] == "讲评"
        assert listing[0]["note"] is None

        duplicate = await client.post(
            "/api/timetable/slots", json=_slot(1, 1, "物理")
        )
        assert duplicate.status_code == 409, duplicate.text

        deleted = await client.delete(f"/api/timetable/slots/{created[0]['id']}")
        assert deleted.status_code == 200
        assert deleted.json() == {"deleted": created[0]["id"]}
        remaining = (await client.get("/api/timetable")).json()["items"]
        assert (1, 2, "数学") in [
            (row["weekday"], row["period"], row["subject"])
            for row in remaining
        ]
        assert created[0]["id"] not in [row["id"] for row in remaining]

        missing = await client.delete(f"/api/timetable/slots/{created[0]['id']}")
        assert missing.status_code == 404


@pytest.mark.integration
async def test_calendar_event_crud_window_and_ordering(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_subjects(factory, ["数学"])
    today = date.today()
    async with _client(factory) as client:
        await _unlock(client)

        invalid_payloads = [
            {"date": "2026-11-10", "title": "月考", "kind": "holiday"},
            {"date": "2026-02-30", "title": "月考", "kind": "exam"},
            {"date": "2026-11-10", "title": "   ", "kind": "exam"},
            {"date": "2026-11-10", "title": "月考", "kind": "exam", "subject": " "},
        ]
        for payload in invalid_payloads:
            response = await client.post("/api/calendar/events", json=payload)
            assert response.status_code == 422, (payload, response.text)

        entries = [
            (today + timedelta(days=10), "月考", "exam", "数学"),
            (today + timedelta(days=3), "数学竞赛", "competition", None),
            (today + timedelta(days=40), "期末", "exam", None),
            (today - timedelta(days=2), "请假", "leave", None),
        ]
        created: list[dict] = []
        for day, title, kind, subject in entries:
            response = await client.post(
                "/api/calendar/events",
                json={
                    "date": day.isoformat(),
                    "title": title,
                    "kind": kind,
                    "subject": subject,
                },
            )
            assert response.status_code == 201, response.text
            created.append(response.json())

        window = await client.get(
            "/api/calendar/events",
            params={
                "from": today.isoformat(),
                "to": (today + timedelta(days=30)).isoformat(),
            },
        )
        assert window.status_code == 200, window.text
        items = window.json()["items"]
        assert [item["date"] for item in items] == [
            (today + timedelta(days=3)).isoformat(),
            (today + timedelta(days=10)).isoformat(),
        ]
        assert [item["kind"] for item in items] == ["competition", "exam"]
        assert items[1]["subject"] == "数学"

        # 缺省窗口 = 今天起未来 30 天，与显式传参一致
        default_window = (await client.get("/api/calendar/events")).json()
        assert default_window == window.json()

        past = await client.get(
            "/api/calendar/events",
            params={
                "from": (today - timedelta(days=5)).isoformat(),
                "to": today.isoformat(),
            },
        )
        assert [item["kind"] for item in past.json()["items"]] == ["leave"]

        reversed_window = await client.get(
            "/api/calendar/events",
            params={
                "from": today.isoformat(),
                "to": (today - timedelta(days=1)).isoformat(),
            },
        )
        assert reversed_window.status_code == 422

        removed = await client.delete(
            f"/api/calendar/events/{created[0]['id']}"
        )
        assert removed.status_code == 200
        assert removed.json() == {"deleted": created[0]["id"]}
        after = (await client.get("/api/calendar/events")).json()["items"]
        assert created[0]["id"] not in [item["id"] for item in after]

        missing = await client.delete(f"/api/calendar/events/{created[0]['id']}")
        assert missing.status_code == 404


@pytest.mark.integration
async def test_term_date_filter_period_16_and_cross_term_uniqueness(
    tmp_path,
) -> None:
    factory = _migrated(tmp_path)
    await _seed_subjects(factory, ["数学", "英语"])
    async with _client(factory) as client:
        await _unlock(client)

        # period 16 接受（D17），17 已在 CRUD 用例拒绝
        p16 = await client.post(
            "/api/timetable/slots", json=_slot(1, 16, "数学")
        )
        assert p16.status_code == 201, p16.text
        assert p16.json()["period"] == 16
        assert p16.json()["date_start"] == "2026-09-01"
        assert p16.json()["date_end"] == "2027-01-31"

        # 跨学期同 weekday/period 可并存（UNIQUE 含 date_start）
        other = await client.post(
            "/api/timetable/slots", json=_slot(1, 16, "英语", term=TERM_B)
        )
        assert other.status_code == 201, other.text
        # 同学期重复仍 409
        repeat = await client.post(
            "/api/timetable/slots", json=_slot(1, 16, "英语")
        )
        assert repeat.status_code == 409, repeat.text

        in_a = (
            await client.get(
                "/api/timetable", params={"date": "2026-10-15"}
            )
        ).json()
        assert in_a["date"] == "2026-10-15"
        assert [row["subject"] for row in in_a["items"]] == ["数学"]
        in_b = (
            await client.get(
                "/api/timetable", params={"date": "2027-03-01"}
            )
        ).json()
        assert [row["subject"] for row in in_b["items"]] == ["英语"]
        gap = (
            await client.get(
                "/api/timetable", params={"date": "2027-01-31"}
            )
        ).json()
        assert [row["subject"] for row in gap["items"]] == ["数学"]
        outside = (
            await client.get(
                "/api/timetable", params={"date": "2027-01-31T23:59:59"}
            )
        )
        assert outside.status_code == 422
        no_date = (await client.get("/api/timetable")).json()
        assert len(no_date["items"]) == 2
        assert no_date["date"] is None


@pytest.mark.integration
async def test_copy_term_and_week_modes(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_subjects(factory, ["数学", "英语"])
    async with _client(factory) as client:
        await _unlock(client)
        for weekday, period, subject in ((1, 1, "数学"), (3, 2, "英语")):
            response = await client.post(
                "/api/timetable/slots", json=_slot(weekday, period, subject)
            )
            assert response.status_code == 201, response.text

        # 整学期复制：源日期定位区间 → 目标区间
        term_copy = await client.post(
            "/api/timetable/copy",
            json={
                "mode": "term",
                "source_date": "2026-10-01",
                "target_date_start": "2027-02-01",
                "target_date_end": "2027-06-30",
            },
        )
        assert term_copy.status_code == 200, term_copy.text
        assert term_copy.json() == {
            "copied": 2,
            "skipped": 0,
            "date_start": "2027-02-01",
            "date_end": "2027-06-30",
        }
        copied_rows = (
            await client.get(
                "/api/timetable", params={"date": "2027-03-01"}
            )
        ).json()["items"]
        assert [(r["weekday"], r["period"], r["subject"]) for r in copied_rows] == [
            (1, 1, "数学"),
            (3, 2, "英语"),
        ]

        # 再复制到同一目标：全部跳过、不覆盖
        again = await client.post(
            "/api/timetable/copy",
            json={
                "mode": "term",
                "source_date": "2026-10-01",
                "target_date_start": "2027-02-01",
                "target_date_end": "2027-06-30",
            },
        )
        assert again.json()["copied"] == 0
        assert again.json()["skipped"] == 2

        # 周复制：源周 → 目标周（周一为界，单周区间）
        week_copy = await client.post(
            "/api/timetable/copy",
            json={
                "mode": "week",
                "source_date": "2026-09-09",  # 周三
                "target_date": "2026-09-16",  # 下周三
            },
        )
        assert week_copy.status_code == 200, week_copy.text
        assert week_copy.json() == {
            "copied": 2,
            "skipped": 0,
            "date_start": "2026-09-14",
            "date_end": "2026-09-20",
        }
        week_rows = (
            await client.get(
                "/api/timetable", params={"date": "2026-09-16"}
            )
        ).json()["items"]
        # 该日期同时落在源学期与目标周：源 2 行 + 周复制 2 行
        target_week = [
            (r["weekday"], r["period"])
            for r in week_rows
            if r["date_start"] == "2026-09-14"
        ]
        assert target_week == [(1, 1), (3, 2)]
        assert len(week_rows) == 4
        # 源学期仍在（复制不搬移）
        assert len(
            (
                await client.get(
                    "/api/timetable", params={"date": "2026-09-09"}
                )
            ).json()["items"]
        ) == 2

        missing_target = await client.post(
            "/api/timetable/copy",
            json={"mode": "week", "source_date": "2026-09-09"},
        )
        assert missing_target.status_code == 422, missing_target.text
        empty_source = await client.post(
            "/api/timetable/copy",
            json={
                "mode": "term",
                "source_date": "2030-01-01",
                "target_date_start": "2030-02-01",
                "target_date_end": "2030-06-30",
            },
        )
        assert empty_source.status_code == 422, empty_source.text


def test_no_feature_flag_for_term_range() -> None:
    """D16=B：学期区间制直接生效，源码里不得出现 feature flag / 旧模式开关。"""

    sources = [
        SCHEDULE_SRC.read_text(encoding="utf-8"),
        (API_DIR / "app" / "models" / "schedule.py").read_text(encoding="utf-8"),
        (
            API_DIR.parent / "wengu-web" / "src" / "pages" / "SchedulePage.tsx"
        ).read_text(encoding="utf-8"),
    ]
    forbidden = ("feature_flag", "FEATURE_FLAG", "TIMETABLE_V2", "use_legacy")
    for src in sources:
        for token in forbidden:
            assert token not in src, token


@pytest.mark.integration
async def test_calendar_event_accepts_deadline_kind(tmp_path) -> None:
    """P9-2：kind 新增 deadline 可录入/透传；非法 kind 仍 422；复习日历视图兼容。"""

    factory = _migrated(tmp_path)
    await _seed_subjects(factory, ["数学"])
    async with _client(factory) as client:
        await _unlock(client)

        created = await client.post(
            "/api/calendar/events",
            json={
                "date": "2026-12-12",
                "title": "数学练习册截止",
                "kind": "deadline",
                "subject": "数学",
                "note": "P20-25",
            },
        )
        assert created.status_code == 201, created.text
        body = created.json()
        assert body["kind"] == "deadline"
        assert body["subject"] == "数学"
        assert body["note"] == "P20-25"

        bad = await client.post(
            "/api/calendar/events",
            json={
                "date": "2026-12-12",
                "title": "旅游",
                "kind": "holiday",
            },
        )
        assert bad.status_code == 422

        listing = await client.get(
            "/api/calendar/events",
            params={"from": "2026-12-12", "to": "2026-12-12"},
        )
        assert listing.status_code == 200, listing.text
        assert [item["kind"] for item in listing.json()["items"]] == ["deadline"]

        projection = await client.get(
            "/api/reviews/calendar",
            params={"today": "2026-12-12"},
        )
        assert projection.status_code == 200, projection.text
        events = [
            event
            for day in projection.json()["days"]
            for event in day["events"]
        ]
        assert [event["kind"] for event in events] == ["deadline"]
