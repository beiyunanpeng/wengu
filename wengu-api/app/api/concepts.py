"""P1-6 细粒度 concept 受控生长 API：查询、创建/复用、人工归并。

没有模型调用；名称/别名在 category 内归一查重，归并只改 merged_into_id 与别名。
"""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Path, Query
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.session import require_parent
from app.core.database import get_session
from app.models import Concept
from app.services.concepts import (
    CategoryNotFound,
    ConceptConflict,
    ConceptNotFound,
    ConceptResult,
    create_or_reuse_concept,
    get_concept_with_aliases,
    list_concepts,
    merge_concepts,
    preview_merge,
)
from app.services.diagnosis import (
    DEFAULT_DEPTH,
    DEFAULT_LIMIT,
    MAX_DEPTH,
    MAX_LIMIT,
    DiagnosisInvalid,
    PrerequisiteDiagnosis,
    PrerequisiteNode,
    TopicNotFound,
    diagnose_prerequisites,
)

router = APIRouter(tags=["concepts"])


class ConceptInfo(BaseModel):
    id: int
    name: str
    category_id: str
    source: str
    status: str
    merged_into_id: int | None
    aliases: list[str]


class ConceptListResponse(BaseModel):
    items: list[ConceptInfo]


class ConceptCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    category_id: str = Field(min_length=1, max_length=64)
    aliases: list[str] = Field(default_factory=list, max_length=10)
    actor: Literal["student", "parent"] = "student"


class ConceptCreateResponse(ConceptInfo):
    reused: bool


class ConceptMergeRequest(BaseModel):
    source_id: int = Field(ge=1)
    target_id: int = Field(ge=1)
    actor: Literal["student", "parent"] = "student"


class ConceptMergeResponse(BaseModel):
    source: ConceptInfo
    target: ConceptInfo
    aliases_moved: int


class ConceptMergePreviewResponse(BaseModel):
    source: ConceptInfo
    target: ConceptInfo
    source_aliases: list[str]
    projected_aliases_moved: int
    affected_mistakes: int
    same_category: bool


def _info(concept: Concept, aliases: list[str]) -> ConceptInfo:
    return ConceptInfo(
        id=concept.id,
        name=concept.name,
        category_id=concept.category_id,
        source=concept.source,
        status=concept.status,
        merged_into_id=concept.merged_into_id,
        aliases=aliases,
    )


def _from_result(result: ConceptResult) -> ConceptCreateResponse:
    return ConceptCreateResponse(
        **_info(result.concept, list(result.aliases)).model_dump(),
        reused=result.reused,
    )


@router.get("/api/concepts", response_model=ConceptListResponse)
async def list_concepts_endpoint(
    category_id: str | None = Query(default=None, max_length=64),
    q: str | None = Query(default=None, max_length=60),
    limit: int = Query(default=20, ge=1, le=100),
    session: AsyncSession = Depends(get_session),
) -> ConceptListResponse:
    async with session.begin():
        rows = await list_concepts(
            session, category_id=category_id, q=q, limit=limit
        )
    return ConceptListResponse(
        items=[_info(concept, list(aliases)) for concept, aliases in rows]
    )


@router.post("/api/concepts", response_model=ConceptCreateResponse)
async def create_concept(
    payload: ConceptCreateRequest,
    session: AsyncSession = Depends(get_session),
) -> ConceptCreateResponse:
    async with session.begin():
        try:
            result = await create_or_reuse_concept(
                session,
                name=payload.name,
                category_id=payload.category_id,
                actor=payload.actor,
                aliases=payload.aliases,
            )
        except CategoryNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        except ConceptConflict as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
        return _from_result(result)


@router.get(
    "/api/concepts/merge-preview",
    response_model=ConceptMergePreviewResponse,
    dependencies=[Depends(require_parent)],
)
async def merge_preview_endpoint(
    source_id: int = Query(),
    target_id: int = Query(),
    session: AsyncSession = Depends(get_session),
) -> ConceptMergePreviewResponse:
    """归并前只读预览：确认框里的别名数与受影响错题数都由后端实扫。"""

    async with session.begin():
        try:
            preview = await preview_merge(
                session, source_id=source_id, target_id=target_id
            )
        except ConceptNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        response = ConceptMergePreviewResponse(
            source=_info(preview.source, list(preview.source_aliases)),
            target=_info(preview.target, list(preview.target_aliases)),
            source_aliases=list(preview.source_aliases),
            projected_aliases_moved=preview.projected_aliases_moved,
            affected_mistakes=preview.affected_mistakes,
            same_category=preview.same_category,
        )
    return response


class PrerequisiteNodeView(BaseModel):
    topic_id: str
    name: str
    subject: str
    depth: int
    edge_type: str
    mastery: float
    diagnostic_question: str | None
    diagnostic_source: str | None
    diagnostic_bank_item_id: int | None
    diagnostic_unaudited: bool | None
    diagnostic_blind_verified: bool | None
    has_prerequisites: bool


class PrerequisiteDiagnosisResponse(BaseModel):
    topic_id: str
    name: str
    subject: str
    mastery: float
    depth: int
    items: list[PrerequisiteNodeView]
    truncated: bool
    low_mastery: bool
    weakest_topic_id: str | None


def _prerequisite_node(node: PrerequisiteNode) -> PrerequisiteNodeView:
    return PrerequisiteNodeView(
        topic_id=node.topic_id,
        name=node.name,
        subject=node.subject,
        depth=node.depth,
        edge_type=node.edge_type,
        mastery=node.mastery,
        diagnostic_question=node.diagnostic_question,
        diagnostic_source=node.diagnostic_source,
        diagnostic_bank_item_id=node.diagnostic_bank_item_id,
        diagnostic_unaudited=node.diagnostic_unaudited,
        diagnostic_blind_verified=node.diagnostic_blind_verified,
        has_prerequisites=node.has_prerequisites,
    )


def _prerequisite_response(
    diagnosis: PrerequisiteDiagnosis,
) -> PrerequisiteDiagnosisResponse:
    return PrerequisiteDiagnosisResponse(
        topic_id=diagnosis.topic_id,
        name=diagnosis.name,
        subject=diagnosis.subject,
        mastery=diagnosis.mastery,
        depth=diagnosis.depth,
        items=[_prerequisite_node(node) for node in diagnosis.items],
        truncated=diagnosis.truncated,
        low_mastery=diagnosis.low_mastery,
        weakest_topic_id=diagnosis.weakest_topic_id,
    )


@router.get(
    "/api/knowledge/{topic_id}/prerequisites",
    response_model=PrerequisiteDiagnosisResponse,
)
async def prerequisites_endpoint(
    topic_id: str = Path(max_length=64),
    depth: int = Query(default=DEFAULT_DEPTH, ge=1, le=MAX_DEPTH),
    limit: int = Query(default=DEFAULT_LIMIT, ge=1, le=MAX_LIMIT),
    session: AsyncSession = Depends(get_session),
) -> PrerequisiteDiagnosisResponse:
    """U1 前置回溯诊断：默认只回直接前置，depth/limit 逐步展开；全程只读。"""

    async with session.begin():
        try:
            diagnosis = await diagnose_prerequisites(
                session, topic_id, depth=depth, limit=limit
            )
        except TopicNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        except DiagnosisInvalid as exc:
            raise HTTPException(status_code=422, detail=str(exc)) from None
        return _prerequisite_response(diagnosis)


@router.post(
    "/api/concepts/merge",
    response_model=ConceptMergeResponse,
    dependencies=[Depends(require_parent)],
)
async def merge_concepts_endpoint(
    payload: ConceptMergeRequest,
    session: AsyncSession = Depends(get_session),
) -> ConceptMergeResponse:
    async with session.begin():
        try:
            source, target, moved = await merge_concepts(
                session,
                source_id=payload.source_id,
                target_id=payload.target_id,
                actor=payload.actor,
            )
            _, source_aliases = await get_concept_with_aliases(session, source.id)
            _, target_aliases = await get_concept_with_aliases(session, target.id)
        except ConceptNotFound as exc:
            raise HTTPException(status_code=404, detail=str(exc)) from None
        except ConceptConflict as exc:
            raise HTTPException(status_code=409, detail=str(exc)) from None
        return ConceptMergeResponse(
            source=_info(source, list(source_aliases)),
            target=_info(target, list(target_aliases)),
            aliases_moved=moved,
        )
