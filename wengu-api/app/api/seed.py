"""seed 只读查询：装载概览 + 粗粒度 category 选择器（纯查询，零模型调用）。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from pydantic import BaseModel
from sqlalchemy import Integer, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.subjects import grade_scope_condition
from app.core.config import get_settings
from app.core.database import get_session
from app.models import KnowledgeSeed, PrerequisiteEdge
from app.seed.loader import load_mappings
from app.services.coverage import build_coverage_tree

router = APIRouter(tags=["seed"])


class SubjectSummary(BaseModel):
    topics: int
    unaudited: int
    blind_verified: int


class MappingInfo(BaseModel):
    edition: str
    label: str
    status: str
    entry_count: int


class SeedSummary(BaseModel):
    topics_total: int
    edges_total: int
    subjects: dict[str, SubjectSummary]
    mappings: list[MappingInfo]


class TopicInfo(BaseModel):
    id: str
    name: str
    subject: str
    domain: str | None
    grade: str | None
    semester: str | None
    chapter: str | None
    unaudited: bool
    blind_verified: bool


class TopicListResponse(BaseModel):
    items: list[TopicInfo]
    total: int
    limit: int
    offset: int


class CoverageTopicInfo(BaseModel):
    id: str
    name: str
    unaudited: bool
    blind_verified: bool
    covered: bool


class CoverageChapterInfo(BaseModel):
    name: str | None
    visible_topics: int
    covered_topics: int
    coverage: float | None
    topics: list[CoverageTopicInfo]


class CoverageSemesterInfo(BaseModel):
    name: str | None
    visible_topics: int
    covered_topics: int
    coverage: float | None
    chapters: list[CoverageChapterInfo]


class CoverageGradeInfo(BaseModel):
    name: str | None
    visible_topics: int
    covered_topics: int
    coverage: float | None
    semesters: list[CoverageSemesterInfo]


class CoverageSubjectInfo(BaseModel):
    name: str
    visible_topics: int
    covered_topics: int
    coverage: float | None
    grades: list[CoverageGradeInfo]


class SeedVersionInfo(BaseModel):
    available: bool
    upstream_url: str | None
    upstream_commit: str | None
    upstream_commit_date: str | None
    imported_at: str | None
    upstream_license: str | None
    commit_evidence: list[str]


class CoverageResponse(BaseModel):
    subjects: list[CoverageSubjectInfo]
    version: SeedVersionInfo
    visible_topics: int
    covered_topics: int
    coverage: float | None
    unaudited_topics: int


def _coverage(covered: int, visible: int) -> float | None:
    return covered / visible if visible else None


@router.get("/api/seed/summary", response_model=SeedSummary)
async def seed_summary(session: AsyncSession = Depends(get_session)) -> SeedSummary:
    rows = (
        await session.execute(
            select(
                KnowledgeSeed.subject,
                func.count(),
                # Boolean 列直接 sum 会被 SQLAlchemy 结果处理器转成 True/False，必须显式转 Integer
                func.sum(func.cast(KnowledgeSeed.unaudited, Integer)),
                func.sum(func.cast(KnowledgeSeed.blind_verified, Integer)),
            )
            .where(grade_scope_condition())
            .group_by(KnowledgeSeed.subject)
        )
    ).all()
    subjects = {
        subject: SubjectSummary(
            topics=count, unaudited=unaudited or 0, blind_verified=verified or 0
        )
        for subject, count, unaudited, verified in rows
    }
    edges_total = (
        await session.execute(select(func.count()).select_from(PrerequisiteEdge))
    ).scalar_one()
    mappings = [
        MappingInfo(**m) for m in load_mappings(get_settings().seeds_dir / "mappings")
    ]
    return SeedSummary(
        topics_total=sum(s.topics for s in subjects.values()),
        edges_total=edges_total,
        subjects=subjects,
        mappings=mappings,
    )


@router.get("/api/seed/topics", response_model=TopicListResponse)
async def seed_topics(
    subject: str | None = Query(default=None, max_length=32),
    q: str | None = Query(default=None, max_length=60),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    session: AsyncSession = Depends(get_session),
) -> TopicListResponse:
    conditions = [grade_scope_condition()]
    if subject:
        conditions.append(KnowledgeSeed.subject == subject)
    if q:
        conditions.append(KnowledgeSeed.name.contains(q, autoescape=True))

    total = (
        await session.execute(
            select(func.count())
            .select_from(KnowledgeSeed)
            .where(*conditions)
        )
    ).scalar_one()
    rows = (
        await session.execute(
            select(KnowledgeSeed)
            .where(*conditions)
            .order_by(KnowledgeSeed.subject, KnowledgeSeed.id)
            .limit(limit)
            .offset(offset)
        )
    ).scalars().all()
    return TopicListResponse(
        items=[
            TopicInfo(
                id=row.id,
                name=row.name,
                subject=row.subject,
                domain=row.domain,
                grade=row.grade,
                semester=row.semester,
                chapter=row.chapter,
                unaudited=row.unaudited,
                blind_verified=row.blind_verified,
            )
            for row in rows
        ],
        total=total,
        limit=limit,
        offset=offset,
    )


@router.get("/api/seed/coverage", response_model=CoverageResponse)
async def seed_coverage(
    session: AsyncSession = Depends(get_session),
) -> CoverageResponse:
    """知识点覆盖浏览：层级聚合 + pinned 数据版本（只读、离线、零迁移）。"""

    async with session.begin():
        tree = await build_coverage_tree(session, get_settings().seeds_dir)
    return CoverageResponse(
        subjects=[
            CoverageSubjectInfo(
                name=subject.name,
                visible_topics=subject.visible_topics,
                covered_topics=subject.covered_topics,
                coverage=_coverage(
                    subject.covered_topics, subject.visible_topics
                ),
                grades=[
                    CoverageGradeInfo(
                        name=grade.name,
                        visible_topics=grade.visible_topics,
                        covered_topics=grade.covered_topics,
                        coverage=_coverage(
                            grade.covered_topics, grade.visible_topics
                        ),
                        semesters=[
                            CoverageSemesterInfo(
                                name=semester.name,
                                visible_topics=semester.visible_topics,
                                covered_topics=semester.covered_topics,
                                coverage=_coverage(
                                    semester.covered_topics,
                                    semester.visible_topics,
                                ),
                                chapters=[
                                    CoverageChapterInfo(
                                        name=chapter.name,
                                        visible_topics=chapter.visible_topics,
                                        covered_topics=chapter.covered_topics,
                                        coverage=_coverage(
                                            chapter.covered_topics,
                                            chapter.visible_topics,
                                        ),
                                        topics=[
                                            CoverageTopicInfo(
                                                id=topic.id,
                                                name=topic.name,
                                                unaudited=topic.unaudited,
                                                blind_verified=(
                                                    topic.blind_verified
                                                ),
                                                covered=topic.covered,
                                            )
                                            for topic in chapter.topics
                                        ],
                                    )
                                    for chapter in semester.chapters
                                ],
                            )
                            for semester in grade.semesters
                        ],
                    )
                    for grade in subject.grades
                ],
            )
            for subject in tree.subjects
        ],
        version=SeedVersionInfo(
            available=tree.version.available,
            upstream_url=tree.version.upstream_url,
            upstream_commit=tree.version.upstream_commit,
            upstream_commit_date=tree.version.upstream_commit_date,
            imported_at=tree.version.imported_at,
            upstream_license=tree.version.upstream_license,
            commit_evidence=list(tree.version.commit_evidence),
        ),
        visible_topics=tree.visible_topics,
        covered_topics=tree.covered_topics,
        coverage=_coverage(tree.covered_topics, tree.visible_topics),
        unaudited_topics=tree.unaudited_topics,
    )
