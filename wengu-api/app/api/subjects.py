"""P8-1 学科清单单一真源：动态派生 + GET /api/subjects + 受控校验集合。

真源 = `knowledge_seed` 实际学科 ∪ `seeds_local`（source='local'）∪ 词表覆盖（英语）。
只读派生、不写库、不落缓存列；R2 校验集合与读接口同一函数派生（禁止第二份清单）。
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import Integer, case, func, or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_session
from app.core.runtime_config import seed_grade_ceiling
from app.models import KnowledgeSeed
from app.seed.loader import LOCAL_SOURCE

router = APIRouter(tags=["subjects"])

VOCAB_SUBJECT = "英语"
SOURCE_SEED = "seed"
SOURCE_LOCAL = "local"
SOURCE_VOCAB = "vocab"
SOURCE_ORDER = (SOURCE_SEED, SOURCE_LOCAL, SOURCE_VOCAB)
SUBJECT_NOT_IN_SOURCE = "subject_not_in_source"


def grade_scope_condition():
    """学段作用域同一把尺（P5-9）：grade 是 Text 列，必须显式 cast 成 Integer；
    NULL（家长自建点）一律保留。只收窄主动选择面，先修边/复习队列不受影响。"""

    return or_(
        KnowledgeSeed.grade.is_(None),
        func.cast(KnowledgeSeed.grade, Integer) <= seed_grade_ceiling(),
    )


@dataclass(frozen=True)
class SubjectEntry:
    name: str
    topic_count: int
    in_scope_count: int
    sources: tuple[str, ...]


async def derive_subject_manifest(
    session: AsyncSession,
) -> dict[str, SubjectEntry]:
    """按 `knowledge_seed` 逐学科聚合计数与来源，再并入词表覆盖（英语恒在）。"""

    rows = (
        await session.execute(
            select(
                KnowledgeSeed.subject,
                func.count(),
                func.sum(case((grade_scope_condition(), 1), else_=0)),
                func.sum(
                    case((KnowledgeSeed.source == LOCAL_SOURCE, 1), else_=0)
                ),
                func.sum(
                    case(
                        (
                            or_(
                                KnowledgeSeed.source.is_(None),
                                KnowledgeSeed.source != LOCAL_SOURCE,
                            ),
                            1,
                        ),
                        else_=0,
                    )
                ),
            ).group_by(KnowledgeSeed.subject)
        )
    ).all()

    manifest: dict[str, SubjectEntry] = {}
    for subject, total, in_scope, local_count, seed_count in rows:
        sources = [
            name
            for name, count in (
                (SOURCE_SEED, seed_count),
                (SOURCE_LOCAL, local_count),
            )
            if count
        ]
        manifest[subject] = SubjectEntry(
            name=subject,
            topic_count=total,
            in_scope_count=in_scope or 0,
            sources=tuple(sources),
        )

    vocab_entry = manifest.get(VOCAB_SUBJECT)
    if vocab_entry is None:
        manifest[VOCAB_SUBJECT] = SubjectEntry(
            name=VOCAB_SUBJECT,
            topic_count=0,
            in_scope_count=0,
            sources=(SOURCE_VOCAB,),
        )
    else:
        merged = set(vocab_entry.sources) | {SOURCE_VOCAB}
        manifest[VOCAB_SUBJECT] = SubjectEntry(
            name=VOCAB_SUBJECT,
            topic_count=vocab_entry.topic_count,
            in_scope_count=vocab_entry.in_scope_count,
            sources=tuple(s for s in SOURCE_ORDER if s in merged),
        )
    return manifest


async def valid_subject_names(session: AsyncSession) -> frozenset[str]:
    """R2 校验集合（与 R1 同一函数派生）。"""

    return frozenset(await derive_subject_manifest(session))


class SubjectItem(BaseModel):
    name: str
    topic_count: int
    in_scope_count: int
    sources: list[str]


class SubjectsResponse(BaseModel):
    subjects: list[SubjectItem]
    derived_at: str


@router.get("/api/subjects", response_model=SubjectsResponse)
async def list_subjects(
    session: AsyncSession = Depends(get_session),
) -> SubjectsResponse:
    manifest = await derive_subject_manifest(session)
    return SubjectsResponse(
        subjects=[
            SubjectItem(
                name=entry.name,
                topic_count=entry.topic_count,
                in_scope_count=entry.in_scope_count,
                sources=list(entry.sources),
            )
            for entry in sorted(manifest.values(), key=lambda item: item.name)
        ],
        derived_at=datetime.now(UTC).isoformat(),
    )
