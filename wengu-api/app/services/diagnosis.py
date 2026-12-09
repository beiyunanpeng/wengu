"""U1 前置回溯诊断（P8-40）：沿 prerequisite_edges 回溯前置链 + 诊断小题。

硬纪律：
- **只读**：只有 SELECT，不写任何表，不碰判分 / 排期 / 事件 / 掌握度公式。
- **默认浅层**：`depth` 默认 1（只回直接前置），`depth`/`limit` 逐步展开；
  **绝不在服务端一次递归整条链**（大 seed 会炸）。
- **防环防爆炸**：visited 集 + 深度上限 + 节点上限三层；遍历是迭代 BFS，不递归。
- **掌握度同源**：复用 `review._mastery_for`（已确认 concept 的 min mastery，P8-21 同源），
  绝不新造掌握度公式；知识点下无已确认 concept 时按 `recompute` 口径给 0.0（无信号 = 0）。
- **不猜题**：`diagnostic_question` 先取 seed 题干（JSON `question` 或纯文本），为空/异常时
  P9-4 从 `problem_bank` 按 topic 检索 **active** 现成题（id asc 确定性取 1 条）；
  双空仍 None、绝不生成/编造。答案四字段（answer/acceptable/verify/verify_vars）一律不外泄。
"""

from __future__ import annotations

import json
from collections.abc import Sequence
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import (
    Concept,
    KnowledgeSeed,
    Mistake,
    MistakeVersion,
    PrerequisiteEdge,
    ProblemBankItem,
)
from app.services.review import _confirmed_concepts, _mastery_for

# 主考点掌握度低于该值即提示「根可能在前置」；常量，不做运行时可配（阈值口径见交付报告）。
LOW_MASTERY_THRESHOLD = 0.5
DEFAULT_DEPTH = 1
MAX_DEPTH = 5
DEFAULT_LIMIT = 20
MAX_LIMIT = 50


class DiagnosisInvalid(ValueError):
    """depth / limit 越界（端点映射 422）。"""


class TopicNotFound(LookupError):
    """知识点不存在（端点映射 404）。"""


@dataclass(frozen=True)
class PrerequisiteNode:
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


@dataclass(frozen=True)
class _BankDiagnostic:
    text: str
    item_id: int
    unaudited: bool | None
    blind_verified: bool | None


@dataclass(frozen=True)
class PrerequisiteDiagnosis:
    topic_id: str
    name: str
    subject: str
    mastery: float
    depth: int
    items: tuple[PrerequisiteNode, ...]
    truncated: bool
    low_mastery: bool
    weakest_topic_id: str | None


def _validate(depth: int, limit: int) -> None:
    if isinstance(depth, bool) or not isinstance(depth, int) or not 1 <= depth <= MAX_DEPTH:
        raise DiagnosisInvalid(f"depth 必须是 1..{MAX_DEPTH} 的整数")
    if isinstance(limit, bool) or not isinstance(limit, int) or not 1 <= limit <= MAX_LIMIT:
        raise DiagnosisInvalid(f"limit 必须是 1..{MAX_LIMIT} 的整数")


def _diagnostic_text(raw: str | None) -> str | None:
    """seed 里的 diagnostic_question 是 JSON 文本；只取题干，取不到就 None（不猜题）。"""

    if not raw:
        return None
    try:
        value = json.loads(raw)
    except (TypeError, json.JSONDecodeError):
        return None
    if isinstance(value, str):
        return value.strip() or None
    if isinstance(value, dict):
        question = value.get("question")
        if isinstance(question, str) and question.strip():
            return question.strip()
    return None


async def _bank_diagnostics(
    session: AsyncSession, topic_ids: Sequence[str]
) -> dict[str, _BankDiagnostic]:
    """按 topic_id 取 active 题库的确定性第一条（id asc）；答案字段一律不选。"""

    if not topic_ids:
        return {}
    rows = (
        await session.execute(
            select(
                ProblemBankItem.topic_id,
                ProblemBankItem.id,
                ProblemBankItem.problem_text,
                ProblemBankItem.unaudited,
                ProblemBankItem.blind_verified,
            )
            .where(
                ProblemBankItem.topic_id.in_(topic_ids),
                ProblemBankItem.status == "active",
            )
            .order_by(ProblemBankItem.topic_id, ProblemBankItem.id)
        )
    ).all()
    result: dict[str, _BankDiagnostic] = {}
    for topic_id, item_id, text, unaudited, blind in rows:
        if topic_id is None or topic_id in result:
            continue
        if not isinstance(text, str) or not text.strip():
            continue
        result[topic_id] = _BankDiagnostic(
            text=text.strip(),
            item_id=item_id,
            unaudited=bool(unaudited) if unaudited is not None else None,
            blind_verified=bool(blind) if blind is not None else None,
        )
    return result


async def _walk(
    session: AsyncSession, topic_id: str, depth: int, limit: int
) -> tuple[list[tuple[str, int, str]], bool]:
    """迭代 BFS 逐层回溯；返回 (节点, 是否被节点上限截断)。"""

    visited = {topic_id}
    found: list[tuple[str, int, str]] = []
    frontier = [topic_id]
    for level in range(1, depth + 1):
        if not frontier:
            break
        rows = (
            await session.execute(
                select(
                    PrerequisiteEdge.child_id,
                    PrerequisiteEdge.parent_id,
                    PrerequisiteEdge.edge_type,
                ).where(PrerequisiteEdge.child_id.in_(frontier))
            )
        ).all()
        by_child: dict[str, list[tuple[str, str]]] = {}
        for child_id, parent_id, edge_type in rows:
            by_child.setdefault(child_id, []).append((parent_id, edge_type))

        next_frontier: list[str] = []
        overflow = False
        for child_id in sorted(frontier):
            for parent_id, edge_type in sorted(by_child.get(child_id, [])):
                if parent_id in visited:
                    continue
                visited.add(parent_id)
                found.append((parent_id, level, edge_type))
                next_frontier.append(parent_id)
                if len(found) > limit:
                    overflow = True
                    break
            if overflow:
                break
        if overflow:
            return found, True
        frontier = next_frontier
    return found, False


async def _topic_concept_ids(
    session: AsyncSession, topic_ids: Sequence[str]
) -> dict[str, tuple[int, ...]]:
    """知识点 → 其下已确认 concept（当前版本 confirmed_by 非空），与看板/排期同源。"""

    if not topic_ids:
        return {}
    versions = (
        await session.scalars(
            select(MistakeVersion)
            .join(Mistake, Mistake.id == MistakeVersion.mistake_id)
            .where(MistakeVersion.version == Mistake.current_version)
        )
    ).all()
    confirmed: set[int] = set()
    for version in versions:
        confirmed.update(_confirmed_concepts(version))
    if not confirmed:
        return {}

    rows = (
        await session.execute(
            select(Concept.id, Concept.category_id).where(Concept.id.in_(confirmed))
        )
    ).all()
    wanted = set(topic_ids)
    grouped: dict[str, set[int]] = {}
    for concept_id, category_id in rows:
        if category_id in wanted:
            grouped.setdefault(category_id, set()).add(concept_id)
    return {topic: tuple(sorted(ids)) for topic, ids in grouped.items()}


async def _topic_mastery(
    session: AsyncSession, topic_id: str, concept_ids: dict[str, tuple[int, ...]]
) -> float:
    ids = concept_ids.get(topic_id, ())
    if not ids:
        return 0.0
    return await _mastery_for(session, ids)


async def diagnose_prerequisites(
    session: AsyncSession,
    topic_id: str,
    *,
    depth: int = DEFAULT_DEPTH,
    limit: int = DEFAULT_LIMIT,
) -> PrerequisiteDiagnosis:
    """给定知识点回溯前置链（默认只回直接前置），逐节点带掌握度与诊断小题。"""

    _validate(depth, limit)
    root = await session.get(KnowledgeSeed, topic_id)
    if root is None:
        raise TopicNotFound("知识点不存在")

    found, truncated = await _walk(session, topic_id, depth, limit)
    if truncated:
        # _walk 多探一个节点只为判定"还有没有"，返回给调用方的仍受 limit 约束。
        found = found[:limit]
    node_ids = [item[0] for item in found]
    topics = {
        row.id: row
        for row in (
            await session.scalars(
                select(KnowledgeSeed).where(KnowledgeSeed.id.in_(node_ids))
            )
        ).all()
    } if node_ids else {}

    expandable = (
        set(
            (
                await session.scalars(
                    select(PrerequisiteEdge.child_id).where(
                        PrerequisiteEdge.child_id.in_(node_ids)
                    )
                )
            ).all()
        )
        if node_ids
        else set()
    )

    concept_ids = await _topic_concept_ids(
        session, [topic_id, *node_ids]
    )
    root_mastery = await _topic_mastery(session, topic_id, concept_ids)

    seed_diagnostics = {
        parent_id: _diagnostic_text(topics[parent_id].diagnostic_question)
        for parent_id in node_ids
        if parent_id in topics
    }
    bank_needed = [
        parent_id
        for parent_id, text in seed_diagnostics.items()
        if text is None
    ]
    bank_diagnostics = await _bank_diagnostics(session, bank_needed)

    items: list[PrerequisiteNode] = []
    for parent_id, level, edge_type in found:
        topic = topics.get(parent_id)
        if topic is None:
            continue
        diagnostic_question = seed_diagnostics.get(parent_id)
        diagnostic_source: str | None = None
        bank_item_id: int | None = None
        diagnostic_unaudited: bool | None = None
        diagnostic_blind_verified: bool | None = None
        if diagnostic_question is not None:
            diagnostic_source = "seed"
        else:
            bank = bank_diagnostics.get(parent_id)
            if bank is not None:
                diagnostic_question = bank.text
                diagnostic_source = "bank"
                bank_item_id = bank.item_id
                diagnostic_unaudited = bank.unaudited
                diagnostic_blind_verified = bank.blind_verified
        items.append(
            PrerequisiteNode(
                topic_id=parent_id,
                name=topic.name,
                subject=topic.subject,
                depth=level,
                edge_type=edge_type,
                mastery=await _topic_mastery(session, parent_id, concept_ids),
                diagnostic_question=diagnostic_question,
                diagnostic_source=diagnostic_source,
                diagnostic_bank_item_id=bank_item_id,
                diagnostic_unaudited=diagnostic_unaudited,
                diagnostic_blind_verified=diagnostic_blind_verified,
                has_prerequisites=parent_id in expandable,
            )
        )

    weakest = min(items, key=lambda item: (item.mastery, item.topic_id)) if items else None
    return PrerequisiteDiagnosis(
        topic_id=root.id,
        name=root.name,
        subject=root.subject,
        mastery=root_mastery,
        depth=depth,
        items=tuple(items),
        truncated=truncated,
        low_mastery=root_mastery < LOW_MASTERY_THRESHOLD,
        weakest_topic_id=weakest.topic_id if weakest is not None else None,
    )
