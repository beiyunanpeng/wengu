"""导出**外部转录模板用的知识点目录** TSV（仓库 seed + 家长本地自建 seed 合并）。

用途：`docs/templates/doubao_transcribe_v1.md` 让豆包/千问办公为每题选 `suggested_topic_id`
时，需要一份紧凑的"知识点 id + 名称"清单。本脚本**只做只读投影**——
但学段过滤（grade 7–9）由本脚本**自行**完成（P5-10）：import_seed 已改参数驱动全量收录，
若继承其收录范围 TSV 会静默涨到全学段（约 1822 行）；故这里显式过滤，输出维持初中-scoped。
本地自建语文/化学无学段带概念，不受此过滤（仍是转录候选）——**判据按 `source='local'`，
不按 id 前缀**（P5-15：上游语文 `cnc_` 与本地点曾共用前缀空间，按前缀判会把上游点当本地点
绕过 grade 过滤，转录目录静默膨胀）。

本地自建 seed（语文/化学，统一 `loc_` 前缀）按装载器同一顺序合并：
    seeds/local/*.json（开发机）→ <data_dir>/seeds_local/*.json（家长运行时）
坏文件跳过、id 冲突跳过并告警；legacy `cnl_`/`cnc_` id 拒绝并给改名指引；
`seeds/data/topics.json` 只读不改。

开发者本地运行（不进容器、不进运行时）：
    python wengu-api/scripts/export_topics_junior.py
    # 可选：--src <seeds/data/topics.json>  --out <docs/templates/topics_junior.tsv>
    #       --local <额外本地目录，可重复>  --data-dir <运行时 data 目录>

产出：docs/templates/topics_junior.tsv（UTF-8 无 BOM，制表符分隔，含表头）
列： topic_id | subject | grade | semester | name | domain | chapter
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
API_DIR = Path(__file__).resolve().parents[1]
DEFAULT_SRC = PROJECT_ROOT / "seeds" / "data" / "topics.json"
DEFAULT_LOCAL_DIR = PROJECT_ROOT / "seeds" / "local"
DEFAULT_DATA_DIR = Path(os.environ.get("WENGU_DATA_DIR", API_DIR / "data"))
DEFAULT_OUT = PROJECT_ROOT / "docs" / "templates" / "topics_junior.tsv"

# 与 app/seed/loader.py 同一约定（P5-15）；本脚本保持纯标准库、不 import app，
# 两侧常量一致性由 tests/integration/test_local_namespace.py 守卫钉死。
LOCAL_PREFIX = "loc_"
LEGACY_LOCAL_PREFIXES = ("cnl_", "cnc_")
# 转录目录维持初中-scoped（P5-10 定案二）：不继承 import_seed 的收录范围。
JUNIOR_GRADES = range(7, 10)

COLUMNS = ["topic_id", "subject", "grade", "semester", "name", "domain", "chapter"]


def _in_junior_catalog(topic: dict) -> bool:
    """seed 点按 grade 7–9 收窄；本地自建点（source='local'）无学段带概念，恒保留。

    判据只认装载路径打的 source 标记（seeds/data/topics.json 无 source 键），
    绝不按 id 前缀——上游语文 cnc_ 点必须照常被 grade 过滤（P5-15）。
    """

    if topic.get("source") == "local":
        return True
    return topic.get("grade") in JUNIOR_GRADES


def _cell(value: object) -> str:
    """TSV 单元格清洗：None→空串，去制表符/换行，首尾去空白。"""
    if value is None:
        return ""
    return str(value).replace("\t", " ").replace("\r", " ").replace("\n", " ").strip()


def build_rows(topics: list[dict]) -> list[list[str]]:
    # 排序：学科 → 年级 → id，方便人工与模型按教材顺序浏览
    ordered = sorted(
        topics,
        key=lambda t: (str(t.get("subject", "")), t.get("grade", 0), str(t.get("id", ""))),
    )
    rows: list[list[str]] = []
    for t in ordered:
        rows.append(
            [
                _cell(t.get("id")),
                _cell(t.get("subject")),
                _cell(t.get("grade")),
                _cell(t.get("semester")),
                _cell(t.get("name")),
                _cell(t.get("domain")),
                _cell(t.get("chapter")),
            ]
        )
    return rows


def _local_files(directories: list[Path]) -> list[Path]:
    files: list[Path] = []
    seen: set[Path] = set()
    for directory in directories:
        if not Path(directory).is_dir():
            continue
        for path in sorted(Path(directory).glob("*.json")):
            if path.name.startswith("_"):  # `_id_counters.json` 等簿记文件不是 topics
                continue
            resolved = path.resolve()
            if resolved in seen:
                continue
            seen.add(resolved)
            files.append(path)
    return files


def load_local_topics(
    directories: list[Path], taken_ids: set[str], allowed_subjects: set[str]
) -> tuple[list[dict], list[str]]:
    """读取本地 seed；坏文件/坏条目/冲突 id 跳过并返回告警（与运行时装载器同语义）。

    P8-30：学科集合由上游 topics 派生（与 /api/subjects local_seed_eligible 同口径）。
    """

    topics: list[dict] = []
    warnings: list[str] = []
    for path in _local_files(directories):
        try:
            raw = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, ValueError) as exc:
            warnings.append(f"跳过本地 seed 文件 {path}：{exc}")
            continue
        if not isinstance(raw, list):
            warnings.append(f"跳过本地 seed 文件 {path}：根节点必须是数组")
            continue
        for item in raw:
            if not isinstance(item, dict) or not isinstance(item.get("id"), str):
                warnings.append(f"跳过本地条目（{path.name}）：缺少字符串 id")
                continue
            subject = item.get("subject")
            if (
                not isinstance(subject, str)
                or subject not in allowed_subjects
                or not isinstance(item.get("name"), str)
            ):
                warnings.append(f"跳过本地条目 {item['id']}（{path.name}）：学科/名称非法")
                continue
            legacy = next(
                (p for p in LEGACY_LOCAL_PREFIXES if item["id"].startswith(p)), None
            )
            if legacy is not None:
                renamed = LOCAL_PREFIX + item["id"][len(legacy) :]
                warnings.append(
                    f"拒绝 legacy 本地条目 {item['id']}（{path.name}）："
                    f"本地知识点 id 需以 {LOCAL_PREFIX} 开头，请将 {item['id']} 改为 {renamed}"
                )
                continue
            if not item["id"].startswith(LOCAL_PREFIX):
                warnings.append(
                    f"跳过本地条目 {item['id']}（{path.name}）：id 必须以 {LOCAL_PREFIX} 开头"
                )
                continue
            if item["id"] in taken_ids:
                warnings.append(f"本地 seed id 冲突，已跳过：{item['id']}（{path.name}）")
                continue
            taken_ids.add(item["id"])
            # topics.json 无 source 键：本地装载路径必须自己打标记，判据才与前缀解绑。
            item["source"] = "local"
            topics.append(item)
    return topics, warnings


def load_topics(src: Path, local_dirs: list[Path] | None = None) -> tuple[list[dict], list[str]]:
    topics = json.loads(src.read_text(encoding="utf-8"))
    if not isinstance(topics, list) or not topics:
        raise ValueError(f"{src} 应是非空 JSON 数组（先运行 import_seed.py 生成 seed）")

    taken = {str(t.get("id")) for t in topics if isinstance(t, dict)}
    allowed = {
        t.get("subject")
        for t in topics
        if isinstance(t, dict) and isinstance(t.get("subject"), str)
    }
    local_topics, warnings = load_local_topics(local_dirs or [], taken, allowed)
    return [*topics, *local_topics], warnings


def export(src: Path, out: Path, local_dirs: list[Path] | None = None) -> dict[str, int]:
    topics, warnings = load_topics(src, local_dirs)
    for message in warnings:
        print(f"警告：{message}", file=sys.stderr)

    topics = [t for t in topics if _in_junior_catalog(t)]
    rows = build_rows(topics)
    out.parent.mkdir(parents=True, exist_ok=True)
    lines = ["\t".join(COLUMNS)] + ["\t".join(r) for r in rows]
    # 无 BOM；CRLF 写死：仓库 TSV 与 Windows 产物都是 CRLF，Linux CI 不得退化成 LF
    with out.open("w", encoding="utf-8", newline="\r\n") as fh:
        fh.write("\n".join(lines) + "\n")

    by_subject: dict[str, int] = {}
    for r in rows:
        by_subject[r[1]] = by_subject.get(r[1], 0) + 1
    return by_subject


def _local_directories(args: argparse.Namespace) -> list[Path]:
    directories = [DEFAULT_LOCAL_DIR, Path(args.data_dir) / "seeds_local"]
    directories.extend(args.local or [])
    return directories


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--src", type=Path, default=DEFAULT_SRC, help="初中 topics.json")
    parser.add_argument("--out", type=Path, default=DEFAULT_OUT, help="输出 TSV 路径")
    parser.add_argument(
        "--local", type=Path, action="append", default=None, help="额外本地 seed 目录（可重复）"
    )
    parser.add_argument(
        "--data-dir", type=Path, default=DEFAULT_DATA_DIR, help="运行时 data 目录（读 seeds_local/）"
    )
    args = parser.parse_args(argv)

    if not args.src.exists():
        print(f"错误：找不到 {args.src}\n（请先运行 wengu-api/scripts/import_seed.py 生成 seed）", file=sys.stderr)
        return 1

    by_subject = export(args.src, args.out, _local_directories(args))
    total = sum(by_subject.values())
    print(json.dumps({"total": total, "by_subject": by_subject}, ensure_ascii=False))
    print(f"已写入 {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
