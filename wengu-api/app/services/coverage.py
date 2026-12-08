"""P8-26 知识点覆盖浏览：层级聚合 + I4 pinned 版本（只读、零模型、零迁移）。

分母唯一：`grade_scope_condition()`（与 P8-21 `/api/practice/stats` 同一把尺）。
覆盖口径复用 P8-21：某可见知识点只要有过一次计入的 attempt（quiz_topic_id /
错题主考点）或一条已判练习记录，即算「已覆盖」；不另造掌握度公式。
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.subjects import derive_subject_manifest, grade_scope_condition
from app.models import (
    Attempt,
    KnowledgeSeed,
    LearningEvent,
    Mistake,
    PracticeRecord,
)

COVERED_ATTEMPT_SOURCES = frozenset({"system_quiz", "manual", "student_self"})


@dataclass(frozen=True)
class CoverageTopic:
    id: str
    name: str
    unaudited: bool
    blind_verified: bool
    covered: bool


@dataclass(frozen=True)
class CoverageChapter:
    name: str | None
    visible_topics: int
    covered_topics: int
    topics: tuple[CoverageTopic, ...]


@dataclass(frozen=True)
class CoverageSemester:
    name: str | None
    visible_topics: int
    covered_topics: int
    chapters: tuple[CoverageChapter, ...]


@dataclass(frozen=True)
class CoverageGrade:
    name: str | None
    visible_topics: int
    covered_topics: int
    semesters: tuple[CoverageSemester, ...]


@dataclass(frozen=True)
class CoverageSubject:
    name: str
    visible_topics: int
    covered_topics: int
    grades: tuple[CoverageGrade, ...]


@dataclass(frozen=True)
class SeedVersion:
    available: bool
    upstream_url: str | None
    upstream_commit: str | None
    upstream_commit_date: str | None
    imported_at: str | None
    upstream_license: str | None
    commit_evidence: tuple[str, ...]


@dataclass(frozen=True)
class CoverageTree:
    subjects: tuple[CoverageSubject, ...]
    version: SeedVersion
    visible_topics: int
    covered_topics: int
    unaudited_topics: int


def _attempt_topic_key(
    payload_text: str | None, mistake_topic: str | None
) -> str | None:
    """与 P8-21 `_attempt_topic_key` 同语义：考核题主题优先，回退错题主考点。"""

    if payload_text:
        try:
            data = json.loads(payload_text)
        except json.JSONDecodeError:
            data = None
        if isinstance(data, dict):
            key = data.get("quiz_topic_id")
            if isinstance(key, str) and key:
                return key
    return mistake_topic


async def covered_topic_ids(session: AsyncSession) -> set[str]:
    """已覆盖知识点 id：attempt（按 P8-21 来源过滤）+ 已判练习记录。"""

    covered: set[str] = set()
    attempt_rows = (
        await session.execute(
            select(
                Attempt.source,
                LearningEvent.payload,
                Mistake.primary_topic_id,
            )
            .outerjoin(Mistake, Mistake.id == Attempt.mistake_id)
            .outerjoin(
                LearningEvent,
                LearningEvent.id == Attempt.learning_event_id,
            )
        )
    ).all()
    for source, payload, mistake_topic in attempt_rows:
        if source not in COVERED_ATTEMPT_SOURCES:
            continue
        key = _attempt_topic_key(payload, mistake_topic)
        if key:
            covered.add(key)

    practice_topics = (
        await session.scalars(
            select(PracticeRecord.topic_id).where(
                PracticeRecord.is_correct.is_not(None)
            )
        )
    ).all()
    covered.update(topic for topic in practice_topics if topic)
    return covered


def _text(value: object) -> str | None:
    return value if isinstance(value, str) and value else None


def load_seed_version(seeds_dir: Path) -> SeedVersion:
    """只读 pinned `_source.json`；缺失/损坏返回不可用，绝不联网补版本。"""

    path = Path(seeds_dir) / "data" / "_source.json"
    try:
        data = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError):
        data = None
    if not isinstance(data, dict):
        return SeedVersion(False, None, None, None, None, None, ())

    raw_evidence = data.get("commit_evidence")
    evidence = (
        tuple(
            item
            for item in raw_evidence
            if isinstance(item, str) and item
        )
        if isinstance(raw_evidence, list)
        else ()
    )
    return SeedVersion(
        available=True,
        upstream_url=_text(data.get("upstream_url")),
        upstream_commit=_text(data.get("upstream_commit")),
        upstream_commit_date=_text(data.get("upstream_commit_date")),
        imported_at=_text(data.get("imported_at")),
        upstream_license=_text(data.get("upstream_license")),
        commit_evidence=evidence,
    )


def _grade_key(value: str | None) -> str:
    if value is None:
        return "2"
    if value.isdigit():
        return f"0{int(value):04d}"
    return f"1{value}"


def _text_key(value: str | None) -> tuple[bool, str]:
    return (value is None, value or "")


async def build_coverage_tree(
    session: AsyncSession, seeds_dir: Path
) -> CoverageTree:
    """按 学科→年级→册→章 聚合可见 seed 点与已覆盖计数。"""

    manifest = await derive_subject_manifest(session)
    covered_ids = await covered_topic_ids(session)
    rows = (
        await session.execute(
            select(
                KnowledgeSeed.id,
                KnowledgeSeed.name,
                KnowledgeSeed.subject,
                KnowledgeSeed.grade,
                KnowledgeSeed.semester,
                KnowledgeSeed.chapter,
                KnowledgeSeed.unaudited,
                KnowledgeSeed.blind_verified,
            )
            .where(grade_scope_condition())
            .order_by(KnowledgeSeed.id)
        )
    ).all()

    grouped: dict[
        str,
        dict[str | None, dict[str | None, dict[str | None, list[CoverageTopic]]]],
    ] = {}
    unaudited_topics = 0
    for (
        topic_id,
        name,
        subject,
        grade,
        semester,
        chapter,
        unaudited,
        blind_verified,
    ) in rows:
        if unaudited:
            unaudited_topics += 1
        grouped.setdefault(subject, {}).setdefault(grade, {}).setdefault(
            semester, {}
        ).setdefault(chapter, []).append(
            CoverageTopic(
                id=topic_id,
                name=name,
                unaudited=bool(unaudited),
                blind_verified=bool(blind_verified),
                covered=topic_id in covered_ids,
            )
        )

    subjects: list[CoverageSubject] = []
    for subject_name in sorted(manifest):
        grades: list[CoverageGrade] = []
        for grade_name in sorted(
            grouped.get(subject_name, {}), key=_grade_key
        ):
            semesters: list[CoverageSemester] = []
            for semester_name in sorted(
                grouped[subject_name][grade_name], key=_text_key
            ):
                chapters: list[CoverageChapter] = []
                for chapter_name in sorted(
                    grouped[subject_name][grade_name][semester_name],
                    key=_text_key,
                ):
                    topics = tuple(
                        sorted(
                            grouped[subject_name][grade_name][semester_name][
                                chapter_name
                            ],
                            key=lambda item: item.id,
                        )
                    )
                    covered = sum(1 for item in topics if item.covered)
                    chapters.append(
                        CoverageChapter(
                            name=chapter_name,
                            visible_topics=len(topics),
                            covered_topics=covered,
                            topics=topics,
                        )
                    )
                visible = sum(item.visible_topics for item in chapters)
                covered = sum(item.covered_topics for item in chapters)
                semesters.append(
                    CoverageSemester(
                        name=semester_name,
                        visible_topics=visible,
                        covered_topics=covered,
                        chapters=tuple(chapters),
                    )
                )
            visible = sum(item.visible_topics for item in semesters)
            covered = sum(item.covered_topics for item in semesters)
            grades.append(
                CoverageGrade(
                    name=grade_name,
                    visible_topics=visible,
                    covered_topics=covered,
                    semesters=tuple(semesters),
                )
            )
        visible = sum(item.visible_topics for item in grades)
        covered = sum(item.covered_topics for item in grades)
        subjects.append(
            CoverageSubject(
                name=subject_name,
                visible_topics=visible,
                covered_topics=covered,
                grades=tuple(grades),
            )
        )

    return CoverageTree(
        subjects=tuple(subjects),
        version=load_seed_version(seeds_dir),
        visible_topics=sum(item.visible_topics for item in subjects),
        covered_topics=sum(item.covered_topics for item in subjects),
        unaudited_topics=unaudited_topics,
    )
