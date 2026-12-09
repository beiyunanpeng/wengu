"""P1-7a 复习排期集成测试：用户触发、事实重放、幂等、到期队列、学科闸门。

v2.5：错题经"外部转录 → 核对页确认"入本；系统内零模型调用（考核判分走 judgeAnswer），
聚焦纪律与状态机。
"""

from __future__ import annotations

import json
import socket
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import UTC, date, datetime, timedelta
from pathlib import Path
from uuid import uuid4

import pytest
from alembic import command
from alembic.config import Config
from app.core.database import create_sqlite_engine, get_session
from app.main import create_app
from app.models import (
    Attempt,
    CalendarEvent,
    Concept,
    GradingVersion,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    ReviewSchedule,
    TimetableSlot,
)
from app.seed.bank import load_bank
from app.services.bank import find_same_type
from app.services.review import _completed_result, derive_review_state, quiz_seed
from app.services.review_policy import review_interval
from httpx import ASGITransport, AsyncClient
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import async_sessionmaker

API_DIR = Path(__file__).resolve().parents[2]

CHANNEL = "agent_transcribe_v1"

FORBIDDEN_KEYS = {"answer", "accept", "explanation", "verify"}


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


def _migrated(tmp_path: Path) -> async_sessionmaker:
    db_path = tmp_path / "reviews.db"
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
        # 手动组卷属家长区：统一先设 PIN 或解锁（孩子区端点不受影响）
        status = await client.get("/api/session/status")
        if status.json()["pin_set"]:
            response = await client.post("/api/session/unlock", json={"pin": "2468"})
        else:
            response = await client.post("/api/session/pin/set", json={"pin": "2468"})
        assert response.status_code == 200, response.text
        yield client


async def _seed_topic(
    factory: async_sessionmaker,
    *,
    topic_id: str = "cnm_test_equation",
    name: str = "一元一次方程",
    subject: str = "数学",
) -> None:
    async with factory() as session, session.begin():
        session.add(
            KnowledgeSeed(
                id=topic_id,
                subject=subject,
                name=name,
                domain="数与代数",
                grade="七年级",
                semester="上册",
                chapter=name,
                type="topic",
                unaudited=True,
                blind_verified=False,
            )
        )


async def _seed_concept(
    factory: async_sessionmaker,
    *,
    name: str,
    category_id: str = "cnm_test_equation",
) -> int:
    now = datetime.now(UTC)
    async with factory() as session, session.begin():
        row = Concept(
            name=name,
            category_id=category_id,
            source="student",
            status="confirmed",
            merged_into_id=None,
            created_at=now,
        )
        session.add(row)
        await session.flush()
        return row.id


async def _import_draft(
    client: AsyncClient,
    *,
    subject: str = "数学",
    problem_text: str = "一元一次方程：解方程 2x=4，注意移项",
    student_answer: str = "x=3",
    standard_answer: str = "x=2",
    suggested_topic_id: str = "cnm_test_equation",
) -> int:
    response = await client.post(
        "/api/imports",
        json={
            "channel": CHANNEL,
            "items": [
                {
                    "subject": subject,
                    "problem_text": problem_text,
                    "student_answer": student_answer,
                    "standard_answer": standard_answer,
                    "error_cause_suggestion": "计算失误",
                    "suggested_topic_id": suggested_topic_id,
                    # 报文去重按原始内容 sha256：每题唯一 source_ref 以免复用旧批次
                    "source_ref": f"测试卷 第3题 {uuid4().hex}",
                    "captured_at": "2026-10-28",
                }
            ],
        },
    )
    assert response.status_code == 201, response.text
    batch_id = response.json()["batch_id"]
    drafts = await client.get(f"/api/imports/{batch_id}/drafts")
    assert drafts.status_code == 200, drafts.text
    (draft_id,) = (draft["id"] for draft in drafts.json()["drafts"])
    return draft_id


async def _confirm_wrong(
    client: AsyncClient,
    *,
    subject: str = "数学",
    problem_text: str = "一元一次方程：解方程 2x=4，注意移项",
    student_answer: str = "x=3",
    answer: str = "x=2",
    primary_topic_id: str | None = "cnm_test_equation",
    concept_ids: tuple[int, ...] = (),
    error_cause: str | None = None,
    suggested_topic_id: str = "cnm_test_equation",
) -> dict:
    draft_id = await _import_draft(
        client,
        subject=subject,
        problem_text=problem_text,
        student_answer=student_answer,
        standard_answer=answer,
        suggested_topic_id=suggested_topic_id,
    )
    payload: dict = {"actor": "student"}
    if primary_topic_id is not None:
        payload["primary_topic_id"] = primary_topic_id
    if concept_ids:
        payload["concept_ids"] = list(concept_ids)
    if error_cause is not None:
        payload["error_cause"] = error_cause
    confirmed = await client.post(
        f"/api/imports/drafts/{draft_id}/confirm", json=payload
    )
    assert confirmed.status_code == 200, confirmed.text
    body = confirmed.json()
    body["draft_id"] = draft_id
    return body


async def _schedules(
    factory: async_sessionmaker, mistake_id: int
) -> list[ReviewSchedule]:
    async with factory() as session:
        rows = (
            await session.scalars(
                select(ReviewSchedule)
                .where(ReviewSchedule.mistake_id == mistake_id)
                .order_by(ReviewSchedule.id)
            )
        ).all()
        return list(rows)


async def _count(factory: async_sessionmaker, model) -> int:
    async with factory() as session:
        return int(await session.scalar(select(func.count()).select_from(model)))


async def _set_primary_topic(
    factory: async_sessionmaker, mistake_id: int, topic_id: str | None
) -> None:
    async with factory() as session, session.begin():
        row = await session.get(Mistake, mistake_id)
        assert row is not None
        row.primary_topic_id = topic_id


async def _due_items(client: AsyncClient, day: date) -> list[dict]:
    response = await client.get(
        "/api/reviews/due", params={"today": day.isoformat()}
    )
    assert response.status_code == 200, response.text
    return response.json()["items"]


async def _graduate_mistake(
    client: AsyncClient, mistake_id: int, schedule: ReviewSchedule
) -> int:
    """按数学阶梯三连对毕业，返回毕业排期 id（P8-43 既有链路）。"""

    schedule_id = schedule.id
    due = schedule.due_date.isoformat()
    for _ in range(2):
        response = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": schedule_id,
                "correct": True,
                "completed_on": due,
            },
        )
        assert response.status_code == 200, response.text
        payload = response.json()
        schedule_id = payload["next_schedule"]["id"]
        due = payload["next_schedule"]["due_date"]
    response = await client.post(
        f"/api/reviews/{mistake_id}/complete",
        json={"schedule_id": schedule_id, "correct": True, "completed_on": due},
    )
    assert response.status_code == 200, response.text
    assert response.json()["graduated"] is True
    return schedule_id


async def _set_due(
    factory: async_sessionmaker, mistake_id: int, day: date
) -> None:
    async with factory() as session, session.begin():
        rows = (
            await session.scalars(
                select(ReviewSchedule).where(
                    ReviewSchedule.mistake_id == mistake_id,
                    ReviewSchedule.completed_at.is_(None),
                )
            )
        ).all()
        assert rows
        for row in rows:
            row.due_date = day


def _write_app_config(
    tmp_path: Path, limit: int, factor: float | None = None
) -> Path:
    payload: dict[str, object] = {"daily_review_limit": limit}
    if factor is not None:
        payload["exam_day_limit_factor"] = factor
    path = tmp_path / "app-config.json"
    path.write_text(json.dumps(payload), encoding="utf-8")
    return path


async def _add_event(
    factory: async_sessionmaker,
    day: date,
    *,
    kind: str = "exam",
    title: str = "月考",
    subject: str | None = None,
) -> int:
    async with factory() as session, session.begin():
        row = CalendarEvent(date=day, title=title, kind=kind, subject=subject)
        session.add(row)
        await session.flush()
        return row.id


async def _due_dates(factory: async_sessionmaker) -> dict[int, date]:
    async with factory() as session:
        rows = (
            await session.scalars(
                select(ReviewSchedule).order_by(ReviewSchedule.id)
            )
        ).all()
        return {row.id: row.due_date for row in rows}


async def _row_counts(factory: async_sessionmaker) -> dict[str, int]:
    async with factory() as session:
        return {
            "events": int(
                await session.scalar(
                    select(func.count()).select_from(LearningEvent)
                )
                or 0
            ),
            "mistakes": int(
                await session.scalar(select(func.count()).select_from(Mistake))
                or 0
            ),
            "schedules": int(
                await session.scalar(
                    select(func.count()).select_from(ReviewSchedule)
                )
                or 0
            ),
            "attempts": int(
                await session.scalar(select(func.count()).select_from(Attempt))
                or 0
            ),
            "grading_versions": int(
                await session.scalar(
                    select(func.count()).select_from(GradingVersion)
                )
                or 0
            ),
            "timetable_slots": int(
                await session.scalar(
                    select(func.count()).select_from(TimetableSlot)
                )
                or 0
            ),
            "calendar_events": int(
                await session.scalar(
                    select(func.count()).select_from(CalendarEvent)
                )
                or 0
            ),
        }


def _boom(*_args, **_kwargs):
    raise AssertionError("到期队列只读端点不得发起任何网络调用")


@pytest.mark.integration
async def test_confirm_wrong_schedules_and_three_corrects_graduate(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        schedules = await _schedules(factory, mistake_id)
        assert len(schedules) == 1
        initial = schedules[0]
        assert initial.rung == 0
        assert initial.base_interval_days == 1
        assert initial.completed_at is None

        async with factory() as session:
            init_event = (
                await session.scalars(
                    select(LearningEvent).where(
                        LearningEvent.type == "review_scheduled",
                        LearningEvent.mistake_id == mistake_id,
                    )
                )
            ).one()
        payload = json.loads(init_event.payload)
        assert init_event.idempotency_key == f"review:schedule:{mistake_id}:init"
        assert payload["subject"] == "数学"
        assert payload["ladder"] == [1, 10, 30]
        assert payload["mastery"] == 0.0
        assert payload["rung"] == 0
        assert payload["times_wrong"] == 1
        assert payload["interval_days"] == 1
        assert payload["due_on"] == initial.due_date.isoformat()
        assert payload["trigger"] == "user_confirmed_wrong"
        assert "problem_text" not in payload

        before_due = await client.get(
            "/api/reviews/due",
            params={"today": (initial.due_date - timedelta(days=1)).isoformat()},
        )
        assert before_due.json()["due_total"] == 0

        due = await client.get(
            "/api/reviews/due", params={"today": initial.due_date.isoformat()}
        )
        assert due.status_code == 200
        assert due.json()["due_total"] == 1
        item = due.json()["items"][0]
        assert item["schedule_id"] == initial.id
        assert item["mistake_id"] == mistake_id
        assert item["problem_text"] == "一元一次方程：解方程 2x=4，注意移项"

        first = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": initial.id,
                "correct": True,
                "completed_on": initial.due_date.isoformat(),
            },
        )
        assert first.status_code == 200, first.text
        first_body = first.json()
        assert first_body["graduated"] is False
        assert first_body["state"] == {
            "rung": 1,
            "times_wrong": 0,
            "trailing_correct": 1,
        }
        assert first_body["interval_days"] == 10
        assert first_body["next_schedule"]["rung"] == 1
        assert first_body["due_on"] == first_body["next_schedule"]["due_date"]

        second = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": first_body["next_schedule"]["id"],
                "correct": True,
                "completed_on": first_body["due_on"],
            },
        )
        assert second.status_code == 200, second.text
        second_body = second.json()
        assert second_body["state"] == {
            "rung": 2,
            "times_wrong": 0,
            "trailing_correct": 2,
        }
        assert second_body["interval_days"] == 30
        assert second_body["graduated"] is False

        third = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": second_body["next_schedule"]["id"],
                "correct": True,
                "completed_on": second_body["due_on"],
            },
        )
        assert third.status_code == 200, third.text
        third_body = third.json()
        assert third_body["graduated"] is True
        assert third_body["state"] == {
            "rung": 2,
            "times_wrong": 0,
            "trailing_correct": 3,
        }
        assert third_body["interval_days"] is None
        assert third_body["due_on"] is None
        assert third_body["next_schedule"] is None

        remaining = await client.get(
            "/api/reviews/due", params={"today": second_body["due_on"]}
        )
        assert remaining.json()["due_total"] == 0

    schedules = await _schedules(factory, mistake_id)
    assert len(schedules) == 3
    assert all(row.completed_at is not None for row in schedules)
    assert await _count(factory, Mistake) == 1
    assert await _count(factory, LearningEvent) == 5  # 确认入本 + 排期 + 3 次复习

    async with factory() as session:
        state = await derive_review_state(session, mistake_id)
        attempts = (
            await session.scalars(
                select(LearningEvent).where(
                    LearningEvent.type.in_(("attempt_correct", "attempt_wrong")),
                    LearningEvent.mistake_id == mistake_id,
                )
            )
        ).all()
    assert state.rung == 2
    assert state.times_wrong == 0
    assert state.trailing_correct == 3
    # 复习完成不把作答原文写进 attempts 事件/明细（隐私最小化）
    assert all("answer" not in json.loads(event.payload) for event in attempts)


@pytest.mark.integration
async def test_graduated_mistake_revives_after_new_wrong_and_reappears_in_due(
    tmp_path,
) -> None:
    """P8-43 U3：毕业态再错（两类来源）→ 复活 rung=0 新周期、重回到期队列、不新建错题。

    库内暂无「给已毕业错题追加错答」的写入入口，故复活完成事件按 `complete_attempt`
    的字段口径手工落库（事件 + attempts + 新周期排期），验证重放/队列/逐事件不变式。
    """

    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        schedule = (await _schedules(factory, mistake_id))[0]

        async def complete_correct(schedule_id: int, due: str) -> dict:
            response = await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": schedule_id,
                    "correct": True,
                    "completed_on": due,
                },
            )
            assert response.status_code == 200, response.text
            return response.json()

        schedule_id = schedule.id
        due = schedule.due_date.isoformat()
        for _ in range(2):
            payload = await complete_correct(schedule_id, due)
            schedule_id = payload["next_schedule"]["id"]
            due = payload["next_schedule"]["due_date"]
        graduation = await complete_correct(schedule_id, due)
        assert graduation["graduated"] is True
        assert graduation["next_schedule"] is None
        graduation_schedule_id = schedule_id

        mistakes_before = await _count(factory, Mistake)

        async def craft_revival(day: date, source: str) -> tuple[int, date]:
            interval = review_interval(1, mastery=0.0, times_wrong=1)
            due_on = day + timedelta(days=interval)
            moment = datetime.now(UTC)
            async with factory() as session, session.begin():
                event = LearningEvent(
                    type="attempt_wrong",
                    actor="student",
                    mistake_id=mistake_id,
                    payload=json.dumps(
                        {
                            "mistake_id": mistake_id,
                            "kind": "review",
                            "correct": False,
                            "completed_on": day.isoformat(),
                            "mastery": 0.0,
                            "source": source,
                            "rung_before": 2,
                            "times_wrong_before": 0,
                            "trailing_correct_before": 3,
                            "rung_after": 0,
                            "times_wrong_after": 1,
                            "trailing_correct_after": 0,
                            "base_interval_days": 1,
                            "interval_days": interval,
                            "due_on": due_on.isoformat(),
                            "graduated": False,
                        },
                        ensure_ascii=False,
                    ),
                    occurred_at=moment,
                    idempotency_key=f"p843-revive-{source}-{uuid4().hex}",
                )
                session.add(event)
                await session.flush()
                session.add(
                    Attempt(
                        mistake_id=mistake_id,
                        learning_event_id=event.id,
                        kind="review",
                        source=source,
                        answer_text=None,
                        is_correct=False,
                        created_at=moment,
                    )
                )
                await session.flush()
                session.add(
                    ReviewSchedule(
                        mistake_id=mistake_id,
                        rung=0,
                        base_interval_days=1,
                        due_date=due_on,
                        source_event_id=event.id,
                        completed_at=None,
                        created_at=moment,
                    )
                )
                return event.id, due_on

        first_event_id, first_due = await craft_revival(
            date(2026, 12, 20), "student_self"
        )
        async with factory() as session:
            revived = await derive_review_state(session, mistake_id)
            again = await derive_review_state(session, mistake_id)
        assert revived.rung == 0
        assert revived.times_wrong == 1
        assert revived.trailing_correct == 0
        assert again == revived  # 重放确定性

        items = await _due_items(client, first_due)
        assert [item["mistake_id"] for item in items] == [mistake_id]
        assert items[0]["rung"] == 0

        # D5：逐事件不变式在复活序列下仍成立（A=毕业事件、B=复活事件各自自洽）
        async with factory() as session:
            grad_schedule = await session.get(
                ReviewSchedule, graduation_schedule_id
            )
            grad_event = (
                await session.scalars(
                    select(LearningEvent)
                    .where(
                        LearningEvent.mistake_id == mistake_id,
                        LearningEvent.type == "attempt_correct",
                    )
                    .order_by(LearningEvent.id)
                )
            ).all()[-1]
            grad_result = await _completed_result(
                session, schedule=grad_schedule, event=grad_event
            )
            assert grad_result.graduated is True
            assert grad_result.next_schedule is None

            revive_schedule = (
                await session.scalars(
                    select(ReviewSchedule).where(
                        ReviewSchedule.source_event_id == first_event_id
                    )
                )
            ).one()
            revive_event = await session.get(LearningEvent, first_event_id)
            revive_result = await _completed_result(
                session, schedule=revive_schedule, event=revive_event
            )
            assert revive_result.graduated is False
            assert revive_result.next_schedule is not None
            assert revive_result.next_schedule.rung == 0

        # 第二圈：再毕业（复活周期同样按 3 连对毕业），再以 system_quiz 来源复活
        schedule_id = revive_result.next_schedule.id
        due = revive_result.next_schedule.due_date.isoformat()
        for _ in range(2):
            payload = await complete_correct(schedule_id, due)
            schedule_id = payload["next_schedule"]["id"]
            due = payload["next_schedule"]["due_date"]
        second_graduation = await complete_correct(schedule_id, due)
        assert second_graduation["graduated"] is True

        await craft_revival(date(2027, 1, 10), "system_quiz")
        async with factory() as session:
            revived_again = await derive_review_state(session, mistake_id)
        assert revived_again.rung == 0
        assert revived_again.times_wrong == 1
        assert revived_again.trailing_correct == 0

        # D4：复活不新建错题条目（仍同一 mistake_id）
        assert await _count(factory, Mistake) == mistakes_before


@pytest.mark.integration
async def test_revive_endpoint_self_eval_reopens_cycle_and_reappears_in_due(
    tmp_path,
) -> None:
    """P9-1 D1/D6/D7：毕业态自评不会 → rung=0 新周期、不新建错题、队列再现。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        schedule = (await _schedules(factory, mistake_id))[0]
        graduation_schedule_id = await _graduate_mistake(
            client, mistake_id, schedule
        )
        before = await _row_counts(factory)

        info = await client.get(f"/api/reviews/{mistake_id}/revive")
        assert info.status_code == 200, info.text
        info_body = info.json()
        assert info_body["graduated"] is True
        assert info_body["state"] == {
            "rung": 2,
            "times_wrong": 0,
            "trailing_correct": 3,
        }
        # 主考点没有题库题 → 不猜题，只给自评入口
        assert info_body["quiz"] is None

        revived = await client.post(
            f"/api/reviews/{mistake_id}/revive",
            json={"source": "student_self", "completed_on": "2026-12-20"},
        )
        assert revived.status_code == 200, revived.text
        revived_body = revived.json()
        assert revived_body["state"] == {
            "rung": 0,
            "times_wrong": 1,
            "trailing_correct": 0,
        }
        assert revived_body["revived_from_schedule_id"] == graduation_schedule_id
        assert revived_body["interval_days"] == 1
        assert revived_body["due_on"] == "2026-12-21"
        assert revived_body["schedule"]["rung"] == 0
        assert revived_body["schedule"]["due_date"] == "2026-12-21"
        assert revived_body["source"] == "student_self"
        assert revived_body["verdict"] == "wrong"

        after = await _row_counts(factory)
        assert after["mistakes"] == before["mistakes"]
        assert after["events"] == before["events"] + 1
        assert after["attempts"] == before["attempts"] + 1
        assert after["schedules"] == before["schedules"] + 1

        items = await _due_items(client, date(2026, 12, 21))
        assert [item["mistake_id"] for item in items] == [mistake_id]
        assert items[0]["schedule_id"] == revived_body["schedule"]["id"]
        assert items[0]["rung"] == 0

        async with factory() as session:
            first = await derive_review_state(session, mistake_id)
            second = await derive_review_state(session, mistake_id)
            attempt = (
                await session.scalars(
                    select(Attempt).where(Attempt.mistake_id == mistake_id)
                )
            ).all()[-1]
            event = await session.get(LearningEvent, attempt.learning_event_id)
        assert first == second  # 重放确定性（D6）
        assert (first.rung, first.times_wrong, first.trailing_correct) == (
            0,
            1,
            0,
        )
        assert attempt.source == "student_self"
        assert attempt.answer_text is None
        assert event is not None
        payload = json.loads(event.payload)
        assert payload["revive"] is True
        assert payload["correct"] is False
        assert payload["schedule_id"] is None
        assert payload["revived_from_schedule_id"] == graduation_schedule_id
        assert "answer" not in payload

        info_after = await client.get(f"/api/reviews/{mistake_id}/revive")
        assert info_after.status_code == 200
        assert info_after.json()["graduated"] is False


@pytest.mark.integration
async def test_revive_endpoint_system_quiz_judges_and_rejects_correct_answer(
    tmp_path,
) -> None:
    """P9-1 D2/D5：同类题判错复活；答对（含自评谎报）一律拒绝且零落库。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(factory, topic_id="cnm_001", name="有理数", subject="数学")

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        await _set_primary_topic(factory, mistake_id, "cnm_001")
        schedule = (await _schedules(factory, mistake_id))[0]
        await _graduate_mistake(client, mistake_id, schedule)

        info = await client.get(f"/api/reviews/{mistake_id}/revive")
        assert info.status_code == 200, info.text
        quiz = info.json()["quiz"]
        assert quiz is not None
        assert quiz["question_id"].startswith("cnm_001_q")
        assert quiz["mode"] == "system"
        _assert_no_answer_keys(quiz)
        replayed = find_same_type("cnm_001", quiz["seed"])
        assert replayed.question is not None
        assert replayed.question.id == quiz["question_id"]

        before = await _row_counts(factory)

        # 答对 → 409，保持毕业，零落库（客户端谎报 correct=false 无效）
        correct_answer = await client.post(
            f"/api/reviews/{mistake_id}/revive",
            json={
                "source": "system_quiz",
                "question_id": quiz["question_id"],
                "answer": replayed.question.answer,
                "correct": False,
                "completed_on": "2026-12-20",
            },
        )
        assert correct_answer.status_code == 409, correct_answer.text
        assert correct_answer.json()["detail"] == (
            "答对了：毕业状态保持不变，无需复活"
        )
        assert await _row_counts(factory) == before
        still = await client.get(f"/api/reviews/{mistake_id}/revive")
        assert still.json()["graduated"] is True

        # 自评入口不许用 correct=true 谎报"答对"
        self_lie = await client.post(
            f"/api/reviews/{mistake_id}/revive",
            json={
                "source": "student_self",
                "correct": True,
                "completed_on": "2026-12-20",
            },
        )
        assert self_lie.status_code == 409, self_lie.text
        assert await _row_counts(factory) == before

        # 判错 → 复活
        wrong = await client.post(
            f"/api/reviews/{mistake_id}/revive",
            json={
                "source": "system_quiz",
                "question_id": quiz["question_id"],
                "answer": "zzz-not-an-answer",
                "completed_on": "2026-12-20",
            },
        )
        assert wrong.status_code == 200, wrong.text
        wrong_body = wrong.json()
        assert wrong_body["source"] == "system_quiz"
        assert wrong_body["verdict"] == "wrong"
        assert wrong_body["state"] == {
            "rung": 0,
            "times_wrong": 1,
            "trailing_correct": 0,
        }
        assert wrong_body["due_on"] == "2026-12-21"
        _assert_no_answer_keys(wrong_body)

        items = await _due_items(client, date(2026, 12, 21))
        assert items[0]["task"] == "quiz"
        assert items[0]["quiz"] is not None
        assert items[0]["quiz"]["question_id"].startswith("cnm_001_q")

        async with factory() as session:
            attempt = (
                await session.scalars(
                    select(Attempt)
                    .where(Attempt.mistake_id == mistake_id)
                    .order_by(Attempt.id.desc())
                    .limit(1)
                )
            ).one()
            event = await session.get(LearningEvent, attempt.learning_event_id)
        assert attempt.source == "system_quiz"
        assert attempt.answer_text is None  # 作答不入库
        assert event is not None
        payload = json.loads(event.payload)
        assert payload["quiz_verdict"] == "wrong"
        assert payload["quiz_mode"] == "system"
        assert "answer" not in payload


@pytest.mark.integration
async def test_revive_endpoint_is_idempotent_for_same_graduation(tmp_path) -> None:
    """P9-1 D3：同一毕业周期的重复提交回放同一结果，只落一次。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        schedule = (await _schedules(factory, mistake_id))[0]
        await _graduate_mistake(client, mistake_id, schedule)
        before = await _row_counts(factory)

        payload = {"source": "student_self", "completed_on": "2026-12-20"}
        first = await client.post(
            f"/api/reviews/{mistake_id}/revive", json=payload
        )
        assert first.status_code == 200, first.text
        second = await client.post(
            f"/api/reviews/{mistake_id}/revive", json=payload
        )
        assert second.status_code == 200, second.text
        assert second.json() == first.json()

        after = await _row_counts(factory)
        assert after["events"] == before["events"] + 1
        assert after["attempts"] == before["attempts"] + 1
        assert after["schedules"] == before["schedules"] + 1
        assert after["mistakes"] == before["mistakes"]


@pytest.mark.integration
async def test_revive_endpoint_rejects_not_graduated(tmp_path) -> None:
    """P9-1 D4：未毕业错题（已有完成记录、仍在周期中）走 revive → 409，零落库。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        schedule = (await _schedules(factory, mistake_id))[0]
        first = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": schedule.id,
                "correct": True,
                "completed_on": schedule.due_date.isoformat(),
            },
        )
        assert first.status_code == 200, first.text
        assert first.json()["graduated"] is False
        before = await _row_counts(factory)

        info = await client.get(f"/api/reviews/{mistake_id}/revive")
        assert info.status_code == 200
        assert info.json()["graduated"] is False
        assert info.json()["quiz"] is None

        response = await client.post(
            f"/api/reviews/{mistake_id}/revive",
            json={
                "source": "student_self",
                "completed_on": schedule.due_date.isoformat(),
            },
        )
        assert response.status_code == 409, response.text
        assert response.json()["detail"] == "该错题尚未毕业，请走到期复习完成"
        assert await _row_counts(factory) == before


@pytest.mark.integration
async def test_wrong_resets_streak_and_halves_interval(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        initial = (await _schedules(factory, mistake_id))[0]

        first = (
            await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": initial.id,
                    "correct": True,
                    "completed_on": initial.due_date.isoformat(),
                },
            )
        ).json()
        schedule_id = first["next_schedule"]["id"]
        due_on = first["due_on"]

        wrong_once = (
            await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": schedule_id,
                    "correct": False,
                    "completed_on": due_on,
                },
            )
        ).json()
        assert wrong_once["state"] == {
            "rung": 1,
            "times_wrong": 1,
            "trailing_correct": 0,
        }
        assert wrong_once["interval_days"] == 10
        assert wrong_once["graduated"] is False

        wrong_twice = (
            await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": wrong_once["next_schedule"]["id"],
                    "correct": False,
                    "completed_on": wrong_once["due_on"],
                },
            )
        ).json()
        assert wrong_twice["state"] == {
            "rung": 1,
            "times_wrong": 2,
            "trailing_correct": 0,
        }
        assert wrong_twice["interval_days"] == 5  # 10 天折半

        recovered = (
            await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": wrong_twice["next_schedule"]["id"],
                    "correct": True,
                    "completed_on": wrong_twice["due_on"],
                },
            )
        ).json()
        assert recovered["state"] == {
            "rung": 2,
            "times_wrong": 1,
            "trailing_correct": 1,
        }
        assert recovered["graduated"] is False


@pytest.mark.integration
async def test_due_queue_filters_completed_and_future(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        first = await _confirm_wrong(client)
        second = await _confirm_wrong(client)
        first_schedule = (await _schedules(factory, first["mistake_id"]))[0]
        second_schedule = (await _schedules(factory, second["mistake_id"]))[0]
        due_day = first_schedule.due_date.isoformat()

        future = await client.get(
            "/api/reviews/due",
            params={
                "today": (
                    date.fromisoformat(due_day) - timedelta(days=1)
                ).isoformat()
            },
        )
        assert future.json()["due_total"] == 0

        both = await client.get("/api/reviews/due", params={"today": due_day})
        assert both.json()["due_total"] == 2
        assert [item["schedule_id"] for item in both.json()["items"]] == [
            first_schedule.id,
            second_schedule.id,
        ]
        # 未确认主考点 → 不出同类题，退回原题重做并标 bank_gap
        assert all(
            item["task"] == "redo" and item["bank_gap"] is True
            for item in both.json()["items"]
        )

        await client.post(
            f"/api/reviews/{first['mistake_id']}/complete",
            json={
                "schedule_id": first_schedule.id,
                "correct": True,
                "completed_on": due_day,
            },
        )
        only_second = await client.get(
            "/api/reviews/due", params={"today": due_day}
        )
        assert only_second.json()["due_total"] == 1
        assert only_second.json()["items"][0]["schedule_id"] == second_schedule.id


@pytest.mark.integration
async def test_due_queue_daily_limit_defers_overflow_and_orders_overdue_first(
    tmp_path, monkeypatch
) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    monkeypatch.setenv(
        "WENGU_APP_CONFIG", str(_write_app_config(tmp_path, 10))
    )
    today = date(2026, 10, 31)

    async with _client(factory) as client:
        mistake_ids = [
            (await _confirm_wrong(client))["mistake_id"] for _ in range(12)
        ]
        # 前 3 条逾期（due_date 升序），其余 9 条今日到期
        overdue_days = [
            today - timedelta(days=3),
            today - timedelta(days=2),
            today - timedelta(days=1),
        ]
        for mistake_id, day in zip(mistake_ids[:3], overdue_days, strict=True):
            await _set_due(factory, mistake_id, day)
        for mistake_id in mistake_ids[3:]:
            await _set_due(factory, mistake_id, today)

        before = await _row_counts(factory)
        with monkeypatch.context() as guard:
            guard.setattr(socket, "create_connection", _boom)
            guard.setattr(socket.socket, "connect", _boom)
            response = await client.get(
                "/api/reviews/due", params={"today": today.isoformat()}
            )
        after = await _row_counts(factory)
        assert response.status_code == 200, response.text
        payload = response.json()
        replay = await client.get(
            "/api/reviews/due", params={"today": today.isoformat()}
        )

    assert before == after  # 纯查询：各表行数不变
    assert payload == replay.json()  # 同输入排序稳定
    assert payload["due_total"] == 12
    assert payload["returned"] == 10
    assert payload["daily_limit"] == 10
    assert payload["today_completed"] == 0
    assert len(payload["items"]) == 10
    # 超限 2 项顺延（due_total - returned），不是失败
    assert payload["due_total"] - payload["returned"] == 2

    due_dates = [item["due_date"] for item in payload["items"]]
    assert due_dates[:3] == [day.isoformat() for day in overdue_days]
    assert due_dates[3:] == [today.isoformat()] * 7
    assert [item["mistake_id"] for item in payload["items"]] == mistake_ids[:10]


@pytest.mark.integration
async def test_due_queue_hot_config_and_today_completed_from_events(
    tmp_path, monkeypatch
) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    monkeypatch.setenv(
        "WENGU_APP_CONFIG", str(_write_app_config(tmp_path, 10))
    )
    today = date(2026, 10, 31)
    url = "/api/reviews/due"

    async with _client(factory) as client:
        bodies = [await _confirm_wrong(client) for _ in range(3)]
        schedule_ids: list[int] = []
        for body in bodies:
            (schedule,) = await _schedules(factory, body["mistake_id"])
            await _set_due(factory, body["mistake_id"], today)
            schedule_ids.append(schedule.id)

        first = (await client.get(url, params={"today": today.isoformat()})).json()
        assert first["due_total"] == 3
        assert first["returned"] == 3
        assert first["daily_limit"] == 10
        # 确认入本产生的 attempt_wrong 不是复习完成（payload.kind 缺省）
        assert first["today_completed"] == 0

        _write_app_config(tmp_path, 1)  # 改 json 不重启
        capped = (await client.get(url, params={"today": today.isoformat()})).json()
        assert capped["daily_limit"] == 1
        assert capped["returned"] == 1
        assert capped["due_total"] == 3

        _write_app_config(tmp_path, 10)
        restored = (
            await client.get(url, params={"today": today.isoformat()})
        ).json()
        assert restored["daily_limit"] == 10
        assert restored["returned"] == 3

        for body, schedule_id in zip(bodies[:2], schedule_ids[:2], strict=True):
            completed = await client.post(
                f"/api/reviews/{body['mistake_id']}/complete",
                json={
                    "schedule_id": schedule_id,
                    "correct": True,
                    "completed_on": today.isoformat(),
                },
            )
            assert completed.status_code == 200, completed.text

        after = (await client.get(url, params={"today": today.isoformat()})).json()

    assert after["today_completed"] == 2
    assert after["due_total"] == 1
    assert after["returned"] == 1


@pytest.mark.integration
async def test_due_queue_exam_day_relaxes_limit_and_hot_factor(
    tmp_path, monkeypatch
) -> None:
    """P2-3 唯一队列改动：当天有 exam 事件才放大上限，其余事件不放宽。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    config_path = _write_app_config(tmp_path, 10)
    monkeypatch.setenv("WENGU_APP_CONFIG", str(config_path))
    today = date(2026, 10, 31)
    tomorrow = today + timedelta(days=1)
    url = "/api/reviews/due"

    async with _client(factory) as client:
        bodies = [await _confirm_wrong(client) for _ in range(3)]
        for body in bodies:
            await _set_due(factory, body["mistake_id"], today)

        plain = (
            await client.get(url, params={"today": today.isoformat()})
        ).json()
        assert plain["daily_limit"] == 10
        assert plain["exam_today"] is False
        assert plain["returned"] == 3

        # 竞赛 / 请假 / 其它 / 作业截止、以及明天的考试都不放宽
        for kind in ("competition", "leave", "other", "deadline"):
            event_id = await _add_event(factory, today, kind=kind, title=kind)
            payload = (
                await client.get(url, params={"today": today.isoformat()})
            ).json()
            assert payload["daily_limit"] == 10, kind
            assert payload["exam_today"] is False, kind
            async with factory() as session, session.begin():
                row = await session.get(CalendarEvent, event_id)
                assert row is not None
                await session.delete(row)
        future_exam = await _add_event(factory, tomorrow, kind="exam")
        future_payload = (
            await client.get(url, params={"today": today.isoformat()})
        ).json()
        assert future_payload["daily_limit"] == 10
        assert future_payload["exam_today"] is False
        async with factory() as session, session.begin():
            row = await session.get(CalendarEvent, future_exam)
            assert row is not None
            await session.delete(row)

        # 考试日：默认 10 × 1.5 = 15；纯只读（行数不变、无网络）
        exam_id = await _add_event(factory, today, kind="exam")
        before = await _row_counts(factory)
        with monkeypatch.context() as guard:
            guard.setattr(socket, "create_connection", _boom)
            guard.setattr(socket.socket, "connect", _boom)
            relaxed = await client.get(
                url, params={"today": today.isoformat()}
            )
        after = await _row_counts(factory)
        assert relaxed.status_code == 200, relaxed.text
        assert before == after
        payload = relaxed.json()
        assert payload["daily_limit"] == 15
        assert payload["exam_today"] is True
        assert payload["returned"] == 3
        replay = await client.get(url, params={"today": today.isoformat()})
        assert payload == replay.json()

        # factor 热改 1.5 → 2.0，不重启即时生效
        _write_app_config(tmp_path, 10, factor=2.0)
        boosted = (
            await client.get(url, params={"today": today.isoformat()})
        ).json()
        assert boosted["daily_limit"] == 20
        assert boosted["exam_today"] is True

        # 配置缺文件：daily/factor 都回退默认（10 × 1.5 = 15）
        config_path.unlink()
        fallback = (
            await client.get(url, params={"today": today.isoformat()})
        ).json()
        assert fallback["daily_limit"] == 15

        # 删除考试事件：恢复 10，exam_today 归 false
        removed = await client.delete(f"/api/calendar/events/{exam_id}")
        assert removed.status_code == 200, removed.text
        restored = (
            await client.get(url, params={"today": today.isoformat()})
        ).json()
        assert restored["daily_limit"] == 10
        assert restored["exam_today"] is False


@pytest.mark.integration
async def test_due_queue_pins_upcoming_exam_subject_to_front(tmp_path) -> None:
    """P8-41：临近考试学科到期项置顶；只改排序，due_date 与事件事实零变。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(
        factory, topic_id="cnm_test_yuwen", name="古诗词默写", subject="语文"
    )
    today = date(2026, 12, 8)

    async with _client(factory) as client:
        chinese = await _confirm_wrong(
            client,
            subject="语文",
            problem_text="默写：床前明月光，疑是地上霜",
            primary_topic_id="cnm_test_yuwen",
            suggested_topic_id="cnm_test_yuwen",
        )
        math = await _confirm_wrong(client)
        await _set_due(factory, chinese["mistake_id"], today)
        await _set_due(factory, math["mistake_id"], today)

        base = await _due_items(client, today)
        assert [item["subject"] for item in base] == ["语文", "数学"]

        await _add_event(factory, today + timedelta(days=1), subject="数学")
        due_before = await _due_dates(factory)
        counts_before = await _row_counts(factory)

        items = await _due_items(client, today)
        assert [item["subject"] for item in items] == ["数学", "语文"]
        assert items[0]["primary_topic_id"] == "cnm_test_equation"
        # 只改展示顺序：due_date 与事件事实零变（可重算不受影响）
        assert await _due_dates(factory) == due_before
        assert await _row_counts(factory) == counts_before


@pytest.mark.integration
async def test_due_queue_does_not_pin_outside_window_or_unmatched_subject(
    tmp_path,
) -> None:
    """P8-41：窗口外 / 不相学科 / 无 subject 考试不驱动置顶；边界 today+3 命中。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(
        factory, topic_id="cnm_test_yuwen", name="古诗词默写", subject="语文"
    )
    today = date(2026, 12, 8)

    async with _client(factory) as client:
        chinese = await _confirm_wrong(
            client,
            subject="语文",
            problem_text="默写：锄禾日当午，汗滴禾下土",
            primary_topic_id="cnm_test_yuwen",
            suggested_topic_id="cnm_test_yuwen",
        )
        math = await _confirm_wrong(client)
        await _set_due(factory, chinese["mistake_id"], today)
        await _set_due(factory, math["mistake_id"], today)
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "语文",
            "数学",
        ]

        # 窗口外（第 4 天 > N=3）：不置顶
        await _add_event(factory, today + timedelta(days=4), subject="数学")
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "语文",
            "数学",
        ]

        # 窗口内但不相学科：不置顶
        await _add_event(factory, today + timedelta(days=1), subject="英语")
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "语文",
            "数学",
        ]

        # 窗口内但 subject 为空：不驱动置顶（如实）
        await _add_event(factory, today + timedelta(days=1), subject=None)
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "语文",
            "数学",
        ]

        # 边界 today+3（含端点）：命中并置顶
        await _add_event(factory, today + timedelta(days=3), subject="数学")
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "数学",
            "语文",
        ]


@pytest.mark.integration
async def test_due_queue_pins_upcoming_deadline_subject_to_front(tmp_path) -> None:
    """P9-2 D1/D3：临近作业截止学科置顶；不放宽上限、不改 due_date/事件事实。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(
        factory, topic_id="cnm_test_yuwen", name="古诗词默写", subject="语文"
    )
    today = date(2026, 12, 8)

    async with _client(factory) as client:
        chinese = await _confirm_wrong(
            client,
            subject="语文",
            problem_text="默写：日照香炉生紫烟",
            primary_topic_id="cnm_test_yuwen",
            suggested_topic_id="cnm_test_yuwen",
        )
        math = await _confirm_wrong(client)
        await _set_due(factory, chinese["mistake_id"], today)
        await _set_due(factory, math["mistake_id"], today)

        base = await _due_items(client, today)
        assert [item["subject"] for item in base] == ["语文", "数学"]

        await _add_event(
            factory,
            today + timedelta(days=2),
            kind="deadline",
            title="数学练习册截止",
            subject="数学",
        )
        due_before = await _due_dates(factory)
        counts_before = await _row_counts(factory)

        payload = (
            await client.get(
                "/api/reviews/due", params={"today": today.isoformat()}
            )
        ).json()
        assert payload["daily_limit"] == 10
        assert payload["exam_today"] is False
        assert [item["subject"] for item in payload["items"]] == ["数学", "语文"]
        # 只改展示顺序：due_date 与事件事实零变
        assert await _due_dates(factory) == due_before
        assert await _row_counts(factory) == counts_before

        # D3：deadline 当天也不进入 exam 上限放宽
        await _add_event(
            factory,
            today,
            kind="deadline",
            title="今日截止",
            subject="数学",
        )
        same_day = (
            await client.get(
                "/api/reviews/due", params={"today": today.isoformat()}
            )
        ).json()
        assert same_day["daily_limit"] == 10
        assert same_day["exam_today"] is False


@pytest.mark.integration
async def test_due_queue_pin_union_deadline_and_exam_window(tmp_path) -> None:
    """P9-2 D2：exam ∪ deadline 同一置顶集合；窗口外/学科不匹配/空 subject 不驱动。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(
        factory, topic_id="cnm_test_yuwen", name="古诗词默写", subject="语文"
    )
    await _seed_topic(
        factory, topic_id="cnm_test_english", name="单词记忆", subject="英语"
    )
    today = date(2026, 12, 8)

    async with _client(factory) as client:
        chinese = await _confirm_wrong(
            client,
            subject="语文",
            problem_text="默写：两个黄鹂鸣翠柳",
            primary_topic_id="cnm_test_yuwen",
            suggested_topic_id="cnm_test_yuwen",
        )
        math = await _confirm_wrong(client)
        english = await _confirm_wrong(
            client,
            subject="英语",
            problem_text="翻译：apple",
            primary_topic_id="cnm_test_english",
            suggested_topic_id="cnm_test_english",
        )
        await _set_due(factory, english["mistake_id"], today - timedelta(days=1))
        await _set_due(factory, math["mistake_id"], today)
        await _set_due(factory, chinese["mistake_id"], today)
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "英语",
            "语文",
            "数学",
        ]

        # 窗口外（today+4）：不置顶
        await _add_event(
            factory,
            today + timedelta(days=4),
            kind="deadline",
            title="窗口外截止",
            subject="数学",
        )
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "英语",
            "语文",
            "数学",
        ]

        # 窗口内但该学科不在到期项：不置顶
        await _add_event(
            factory,
            today + timedelta(days=1),
            kind="deadline",
            title="物理截止",
            subject="物理",
        )
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "英语",
            "语文",
            "数学",
        ]

        # 窗口内但 subject 为空：不驱动
        await _add_event(
            factory,
            today + timedelta(days=1),
            kind="deadline",
            title="无学科截止",
            subject=None,
        )
        assert [item["subject"] for item in await _due_items(client, today)] == [
            "英语",
            "语文",
            "数学",
        ]

        # exam(语文) ∪ deadline(数学) 同窗：两学科同置顶，组内保持原到期升序
        await _add_event(
            factory,
            today + timedelta(days=1),
            kind="deadline",
            title="数学练习册截止",
            subject="数学",
        )
        await _add_event(
            factory,
            today + timedelta(days=1),
            kind="exam",
            title="语文小测",
            subject="语文",
        )
        items = await _due_items(client, today)
        assert [item["subject"] for item in items] == ["语文", "数学", "英语"]


@pytest.mark.integration
async def test_initial_and_completion_are_idempotent(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        again = await client.post(
            f"/api/imports/drafts/{body['draft_id']}/confirm",
            json={"actor": "student"},
        )
        assert again.status_code == 200, again.text
        assert again.json()["already_promoted"] is True
        assert again.json()["mistake_id"] == mistake_id
        assert await _count(factory, ReviewSchedule) == 1
        async with factory() as session:
            init_count = int(
                await session.scalar(
                    select(func.count())
                    .select_from(LearningEvent)
                    .where(LearningEvent.type == "review_scheduled")
                )
            )
        assert init_count == 1

        initial = (await _schedules(factory, mistake_id))[0]
        req = {
            "schedule_id": initial.id,
            "correct": True,
            "completed_on": initial.due_date.isoformat(),
        }
        first = await client.post(
            f"/api/reviews/{mistake_id}/complete", json=req
        )
        assert first.status_code == 200, first.text
        counts = (
            await _count(factory, LearningEvent),
            await _count(factory, ReviewSchedule),
        )
        repeated = await client.post(
            f"/api/reviews/{mistake_id}/complete", json=req
        )
        assert repeated.status_code == 200, repeated.text
        assert repeated.json() == first.json()
        assert counts == (
            await _count(factory, LearningEvent),
            await _count(factory, ReviewSchedule),
        )

        missing_schedule = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": 999,
                "correct": True,
                "completed_on": initial.due_date.isoformat(),
            },
        )
        assert missing_schedule.status_code == 404
        missing_mistake = await client.post(
            "/api/reviews/999/complete",
            json={
                "schedule_id": initial.id,
                "correct": True,
                "completed_on": initial.due_date.isoformat(),
            },
        )
        assert missing_mistake.status_code == 404


@pytest.mark.integration
async def test_stale_schedule_rung_is_rejected_without_new_events(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        initial = (await _schedules(factory, mistake_id))[0]

        async with factory() as session, session.begin():
            row = await session.get(ReviewSchedule, initial.id)
            assert row is not None
            row.rung = 1
        before = await _count(factory, LearningEvent)

        stale = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": initial.id,
                "correct": True,
                "completed_on": initial.due_date.isoformat(),
            },
        )
        assert stale.status_code == 409
        assert await _count(factory, LearningEvent) == before
        assert (await _schedules(factory, mistake_id))[0].completed_at is None


@pytest.mark.integration
async def test_mastery_is_min_of_confirmed_concepts(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    concept_a = await _seed_concept(factory, name="移项")
    concept_b = await _seed_concept(factory, name="合并同类项")

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        initial = (await _schedules(factory, mistake_id))[0]

        labeled = await client.post(
            f"/api/mistakes/{mistake_id}/labels",
            json={
                "base_version": 1,
                "category_id": "cnm_test_equation",
                "concept_ids": [concept_a, concept_b],
            },
        )
        assert labeled.status_code == 200, labeled.text
        assert [item["id"] for item in labeled.json()["labels"]["concepts"]] == [
            concept_a,
            concept_b,
        ]

        now = datetime.now(UTC)
        async with factory() as session, session.begin():
            for concept_id, kinds in (
                (concept_a, ("correct", "correct", "correct", "wrong")),
                (concept_b, ("correct", "wrong")),
            ):
                for index, kind in enumerate(kinds):
                    session.add(
                        LearningEvent(
                            type=f"attempt_{kind}",
                            actor="student",
                            mistake_id=None,
                            payload=json.dumps({"concept_id": concept_id}),
                            occurred_at=now,
                            idempotency_key=f"mastery-{concept_id}-{index}-{uuid4().hex}",
                        )
                    )

        completed = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": initial.id,
                "correct": True,
                "completed_on": initial.due_date.isoformat(),
            },
        )
        assert completed.status_code == 200, completed.text
        result = completed.json()
        assert result["mastery"] == 0.5  # min(3/4, 1/2)
        assert result["interval_days"] == 30  # ceil(10 × (1 + 0.5×4))


@pytest.mark.integration
async def test_memory_subject_uses_memory_ladder(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(
        factory,
        topic_id="cnm_test_present_simple",
        name="一般现在时",
        subject="英语",
    )

    async with _client(factory) as client:
        body = await _confirm_wrong(
            client,
            subject="英语",
            problem_text="英语：一般现在时专项练习",
            student_answer="go",
            answer="goes",
            primary_topic_id="cnm_test_present_simple",
        )
        mistake_id = body["mistake_id"]
        initial = (await _schedules(factory, mistake_id))[0]
        assert initial.base_interval_days == 1

        async with factory() as session:
            payload = json.loads(
                (
                    await session.scalars(
                        select(LearningEvent).where(
                            LearningEvent.type == "review_scheduled"
                        )
                    )
                ).one().payload
            )
        assert payload["subject"] == "英语"
        assert payload["ladder"] == [1, 3, 7, 14, 30]

        first = (
            await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": initial.id,
                    "correct": True,
                    "completed_on": initial.due_date.isoformat(),
                },
            )
        ).json()
        assert first["interval_days"] == 3
        second = (
            await client.post(
                f"/api/reviews/{mistake_id}/complete",
                json={
                    "schedule_id": first["next_schedule"]["id"],
                    "correct": True,
                    "completed_on": first["due_on"],
                },
            )
        ).json()
        assert second["interval_days"] == 7


@pytest.mark.integration
async def test_intake_without_known_subject_keeps_mistake_without_schedule(
    tmp_path,
) -> None:
    """老数据无主考点/无学科：错题照常入本但不排期（P8-39 起仅历史行可达）。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)

    async with _client(factory) as client:
        body = await _confirm_wrong(
            client,
            subject="信息技术",
            problem_text="信息技术基础：二进制转换",
            student_answer="101",
            answer="100",
            suggested_topic_id="",
        )
        async with factory() as session, session.begin():
            root = await session.get(Mistake, body["mistake_id"])
            root.primary_topic_id = None
            for schedule in (
                await session.scalars(select(ReviewSchedule))
            ).all():
                await session.delete(schedule)
        due = await client.get("/api/reviews/due")

    assert due.json()["due_total"] == 0
    assert await _count(factory, Mistake) == 1
    assert await _count(factory, ReviewSchedule) == 0
    async with factory() as session:
        events = (await session.scalars(select(LearningEvent))).all()
        root = await session.get(Mistake, body["mistake_id"])
    assert root is not None and root.primary_topic_id is None
    assert "attempt_wrong" in [event.type for event in events]


@pytest.mark.integration
async def test_due_queue_prefers_same_type_quiz_and_tags_system_quiz(tmp_path) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(factory, topic_id="cnm_001", name="有理数", subject="数学")

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        await _set_primary_topic(factory, mistake_id, "cnm_001")
        schedule = (await _schedules(factory, mistake_id))[0]

        first_items = await _due_items(client, schedule.due_date)
        assert len(first_items) == 1
        item = first_items[0]
        assert item["task"] == "quiz"
        assert item["coverage"] == "ok"
        assert item["bank_gap"] is False
        assert item["coverage_hint"] is None
        assert item["primary_topic_id"] == "cnm_001"

        quiz = item["quiz"]
        replayed = find_same_type(item["primary_topic_id"], quiz["seed"])
        assert quiz["question_id"] == replayed.question_id
        assert quiz["question_id"].startswith("cnm_001_q")
        assert quiz["topic_id"] == "cnm_001"
        assert quiz["pool_size"] == replayed.pool_size >= 4
        assert quiz["seed"] == quiz_seed(mistake_id, schedule.id)
        assert quiz["prompt"].strip()
        assert quiz["mode"] == "system"
        assert quiz["quality"] == {
            "unaudited": replayed.question.unaudited,
            "blind_verified": replayed.question.blind_verified,
            "verify_status": replayed.question.verify_status,
            "verify_reason": replayed.question.verify_reason,
        }
        assert quiz["quality"]["verify_status"] in ("verified", "unverifiable")
        _assert_no_answer_keys(quiz)

        again = (await _due_items(client, schedule.due_date))[0]["quiz"]
        assert again["question_id"] == quiz["question_id"]

        # 客户端谎报 correct 无效：服务端按 bank answer 判分
        submit = {
            "schedule_id": schedule.id,
            "question_id": quiz["question_id"],
            "answer": replayed.question.answer,
            "correct": False,
            "completed_on": schedule.due_date.isoformat(),
        }
        completed = await client.post(
            f"/api/reviews/{mistake_id}/quiz", json=submit
        )
        assert completed.status_code == 200, completed.text
        body = completed.json()
        assert body["mode"] == "system"
        assert body["verdict"] == "correct"
        assert body["completion"]["source"] == "system_quiz"
        assert body["completion"]["correct"] is True
        assert body["question"]["question_id"] == quiz["question_id"]
        _assert_no_answer_keys(body)

        repeated = await client.post(
            f"/api/reviews/{mistake_id}/quiz", json=submit
        )
        assert repeated.status_code == 200, repeated.text
        assert repeated.json() == body

        # 原题重做自评端点绝不接受客户端直接塞 system_quiz 结果
        rejected = await client.post(
            f"/api/reviews/{mistake_id}/complete",
            json={
                "schedule_id": schedule.id,
                "correct": True,
                "source": "system_quiz",
            },
        )
        assert rejected.status_code == 422

        records = await client.get(
            "/api/attempts", params={"source": "system_quiz"}
        )
        assert records.status_code == 200
        assert records.json()["total"] == 1
        record = records.json()["items"][0]
        assert record["source"] == "system_quiz"
        assert record["kind"] == "review"
        assert record["mistake_id"] == mistake_id
        assert record["question_id"] == quiz["question_id"]
        assert record["topic_id"] == "cnm_001"
        assert record["problem_text"] == replayed.question.prompt
        assert record["answer_text"] is None

    async with factory() as session:
        attempt = (
            await session.scalars(
                select(Attempt).where(Attempt.mistake_id == mistake_id)
            )
        ).one()
    assert attempt.source == "system_quiz"
    async with factory() as session:
        event = await session.get(LearningEvent, attempt.learning_event_id)
        assert event is not None
        payload = json.loads(event.payload)
    assert payload["source"] == "system_quiz"
    assert payload["kind"] == "review"
    assert payload["concept_ids"] == []
    assert payload["quiz_question_id"] == quiz["question_id"]
    assert payload["quiz_mode"] == "system"
    assert payload["quiz_verdict"] == "correct"


@pytest.mark.integration
async def test_due_queue_falls_back_to_redo_when_topic_has_no_questions(
    tmp_path,
) -> None:
    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(factory, topic_id="cnm_999999", name="题库空缺", subject="数学")

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        await _set_primary_topic(factory, mistake_id, "cnm_999999")
        schedule = (await _schedules(factory, mistake_id))[0]

        item = (await _due_items(client, schedule.due_date))[0]

    assert item["task"] == "redo"
    assert item["coverage"] == "gap"
    assert item["bank_gap"] is True
    assert item["coverage_hint"] is None
    assert item["quiz"] is None
    assert item["primary_topic_id"] == "cnm_999999"


@pytest.mark.integration
async def test_due_queue_thin_coverage_still_serves_quiz(tmp_path, monkeypatch) -> None:
    """P5-10 全量收录后真实库各学科均超 thin 阈值（物理 368→1076），
    改用受控合成池（物理仅 2 题）钉住 thin 语义：thin 不是 gap，仍正常出题。"""

    seeds = tmp_path / "seeds"
    (seeds / "data").mkdir(parents=True)
    (seeds / "data" / "topics.json").write_text(
        json.dumps(
            [{"id": "cnp_001", "subject": "物理", "name": "速度", "grade": 8}],
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    (seeds / "data" / "questions.json").write_text(
        json.dumps(
            [
                {"id": f"cnp_001_q{i}", "topic_id": "cnp_001", "type": "numeric",
                 "difficulty": "basic", "prompt": "1+1=?", "answer": "2", "explanation": ""}
                for i in (1, 2)
            ],
            ensure_ascii=False,
        ),
        encoding="utf-8",
    )
    bank = load_bank(seeds)

    async def fake_runtime_bank(session):
        return bank

    monkeypatch.setattr("app.services.review.get_runtime_bank", fake_runtime_bank)

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(factory, topic_id="cnp_001", name="速度", subject="物理")

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        await _set_primary_topic(factory, mistake_id, "cnp_001")
        schedule = (await _schedules(factory, mistake_id))[0]

        item = (await _due_items(client, schedule.due_date))[0]

    assert item["task"] == "quiz"  # thin 不是 gap，仍正常出题
    assert item["coverage"] == "thin"
    assert item["bank_gap"] is False
    assert item["coverage_hint"] == "覆盖偏薄"
    assert item["quiz"]["question_id"].startswith("cnp_001_q")


@pytest.mark.integration
async def test_due_queue_self_eval_downgrade_for_figure_topic(tmp_path) -> None:
    """解答大题/依赖题图不参与系统判分，降级为纸上做 + 自评（student_self）。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(factory, topic_id="cnm_258", name="相似三角形", subject="数学")

    async with _client(factory) as client:
        body = await _confirm_wrong(client)
        mistake_id = body["mistake_id"]
        await _set_primary_topic(factory, mistake_id, "cnm_258")
        schedule = (await _schedules(factory, mistake_id))[0]

        item = (await _due_items(client, schedule.due_date))[0]
        assert item["task"] == "self_eval"
        assert item["bank_gap"] is False
        assert item["quiz"]["mode"] == "self_eval"
        assert item["quiz"]["figure"]
        _assert_no_answer_keys(item["quiz"])

        missing_verdict = await client.post(
            f"/api/reviews/{mistake_id}/quiz",
            json={
                "schedule_id": schedule.id,
                "question_id": item["quiz"]["question_id"],
            },
        )
        assert missing_verdict.status_code == 422

        stale = await client.post(
            f"/api/reviews/{mistake_id}/quiz",
            json={
                "schedule_id": schedule.id,
                "question_id": "cnm_001_q1",
                "correct": True,
            },
        )
        assert stale.status_code == 409

        submitted = await client.post(
            f"/api/reviews/{mistake_id}/quiz",
            json={
                "schedule_id": schedule.id,
                "question_id": item["quiz"]["question_id"],
                "correct": True,
                "completed_on": schedule.due_date.isoformat(),
            },
        )
        assert submitted.status_code == 200, submitted.text
        result = submitted.json()
        assert result["mode"] == "self_eval"
        assert result["verdict"] == "correct"
        assert result["completion"]["source"] == "student_self"


@pytest.mark.integration
async def test_due_subject_filter_derived_and_due_total(tmp_path) -> None:
    """P8-33：复习队列 subject 纯筛选——派生同源、due_total 与筛后一致、无 quiz 也命中。"""

    factory = _migrated(tmp_path)
    await _seed_topic(factory)
    await _seed_topic(
        factory, topic_id="cnm_test_english", name="词汇", subject="英语"
    )
    today = date.today()
    async with _client(factory) as client:
        math = await _confirm_wrong(
            client, primary_topic_id="cnm_test_equation"
        )
        english = await _confirm_wrong(
            client,
            subject="英语",
            problem_text="Fill in: She ___ a book.",
            student_answer="read",
            answer="reads",
            primary_topic_id="cnm_test_english",
            suggested_topic_id="cnm_test_english",
        )
        await _set_due(factory, math["mistake_id"], today)
        await _set_due(factory, english["mistake_id"], today)

        all_due = (
            await client.get(
                "/api/reviews/due", params={"today": today.isoformat()}
            )
        ).json()
        assert all_due["due_total"] == 2
        assert sorted(item["subject"] for item in all_due["items"]) == [
            "数学",
            "英语",
        ]
        before = {
            item["mistake_id"]: (item["rung"], item["due_date"])
            for item in all_due["items"]
        }

        english_due = (
            await client.get(
                "/api/reviews/due",
                params={"today": today.isoformat(), "subject": "英语"},
            )
        ).json()
        assert english_due["due_total"] == 1
        assert len(english_due["items"]) == 1
        english_item = english_due["items"][0]
        assert english_item["subject"] == "英语"
        # 该知识点无题池 → 无 quiz 的 self_eval/redo 任务也必须靠派生 subject 命中
        assert english_item["quiz"] is None
        assert english_item["task"] in ("self_eval", "redo")

        math_due = (
            await client.get(
                "/api/reviews/due",
                params={"today": today.isoformat(), "subject": "数学"},
            )
        ).json()
        assert math_due["due_total"] == 1
        assert len(math_due["items"]) == 1
        assert math_due["items"][0]["subject"] == "数学"
        # 纯筛选不改排期：筛前后 rung/due_date 不变
        assert (
            math_due["items"][0]["rung"],
            math_due["items"][0]["due_date"],
        ) == before[math["mistake_id"]]
        assert (
            english_item["rung"],
            english_item["due_date"],
        ) == before[english["mistake_id"]]

        miss = (
            await client.get(
                "/api/reviews/due",
                params={"today": today.isoformat(), "subject": "不存在的学科"},
            )
        ).json()
        assert miss["due_total"] == 0
        assert miss["items"] == []
