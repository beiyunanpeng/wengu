"""P5-20 文档当前态守卫：head / 业务表数自述必须等于盘上派生值（纯文本 + ORM 元数据，不建库、不联网、不调子进程）。

守五件事：
A. 当前态锚点（目录结构.md / wengu-api/README.md 的 migrations/ 行、STATUS 头部快照行 + §4.8 / §5.2 锚点句）
   里出现的 revision 全名一律 == 盘上唯一 head，业务表数一律 == len(Base.metadata.tables)；
   §5.2 只取首行、且只扫首个「（」前的当前态声明（括注为历史来历，写旧 revision 全名属合法），
   表数的存在性与数值判定都作用在前缀上（数字挪进括注即炸）；
B. 派生值自证：head 有同名迁移文件、表数与 test_migrations.EXPECTED_TABLES 互等（两个独立真源相互制约）；
C. §5.2 锚点句必须留 dictation_sheets / audio_ref / source 三条来历字面（防只改数字不留来历）；
D. 历史留痕反向钉住：CHANGELOG 旧 head 串计数与 deploy 升级表行不得被"顺手翻正"；
E. §5.2 括注里的 revision 全名必须 ∈ 盘上 revision 集合（历史写法合法，凭空伪造的迁移名即炸）。
"""

from __future__ import annotations

import importlib.util
import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
VERSIONS_DIR = REPO_ROOT / "wengu-api" / "migrations" / "versions"

_REVISION_RE = re.compile(r"^revision(?::\s*str)?\s*=\s*[\"']([^\"']+)[\"']", re.M)
_DOWN_REVISION_RE = re.compile(r"^down_revision(?::[^=]+)?\s*=\s*(?:[\"']([^\"']+)[\"']|None)", re.M)
# A/E 两组同口径：四位数字全名，续行或括注里的伪造迁移名（如 9999_bogus_probe）都抓得到
_HEAD_TOKEN_RE = re.compile(r"\d{4}_[a-z0-9_]+")
_HISTORY_TOKEN_RE = re.compile(r"\d{4}_[a-z0-9_]+")

MANAGED_DEPLOY_DOCS = ("docs/deploy/from-zero.md", "docs/deploy/docker.md")
# 历史文本只加时间性括注、不被当前指引守卫判红；STATUS/TICKETS 仅历史 bullet/行豁免
HISTORY_EXEMPT_PATHS = frozenset(
    {
        "CHANGELOG.md",
        "docs/deploy/upgrade-v0.5.0.md",
        "docs/STATUS.md",
        "TICKETS.md",
    }
)
_DOCKER_INSTALL_COMMAND = "winget install --id Docker.DockerDesktop -e --source winget"
_VERSION_RE = re.compile(r"v\d+\.\d+\.\d+")
_TAG_SELF_CHECK = "git describe --tags"
_FUTURE_LOCK_RE = re.compile(r"等 `v[0-9.]+` 打出来")
_OLD_TAG_GUIDANCE_RE = re.compile(r"现在请跟 `v0\.[1-7]")
_RELEASE_ANCHOR_RE = re.compile(r"v0\.7\.0 已发布\*{0,2}（2026-11-17，tag→`9bbcb6b`）")


def _parse_revisions() -> dict[str, str | None]:
    """扫 migrations/versions/*.py，返回 revision -> down_revision（None = 无父）。"""

    revisions: dict[str, str | None] = {}
    for path in sorted(VERSIONS_DIR.glob("*.py")):
        text = path.read_text(encoding="utf-8")
        revision_match = _REVISION_RE.search(text)
        assert revision_match, f"迁移文件缺 revision 字面：{path.name}"
        down_match = _DOWN_REVISION_RE.search(text)
        revisions[revision_match.group(1)] = down_match.group(1) if down_match else None
    return revisions


def all_revisions() -> set[str]:
    return set(_parse_revisions())


def alembic_head() -> str:
    revisions = _parse_revisions()
    referenced = {down for down in revisions.values() if down}
    heads = sorted(set(revisions) - referenced)
    assert len(heads) == 1, f"alembic head 必须唯一（分叉/多 head 即炸）：{heads}"
    return heads[0]


def business_table_count() -> int:
    import app.models  # noqa: F401  触发全部 ORM 表注册进 Base.metadata
    from app.core.database import Base

    return len(Base.metadata.tables)


def _expected_tables() -> set[str]:
    path = REPO_ROOT / "wengu-api" / "tests" / "integration" / "test_migrations.py"
    spec = importlib.util.spec_from_file_location("_p5_20_test_migrations", path)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module.EXPECTED_TABLES


def _read(relative: str) -> str:
    return (REPO_ROOT / relative).read_text(encoding="utf-8")


def _migrations_line(relative: str) -> str:
    lines = [line for line in _read(relative).splitlines() if "migrations/" in line and "head" in line]
    assert len(lines) == 1, f"{relative} 的 migrations/ head 行必须唯一：{lines}"
    return lines[0]


def _status_line(prefix: str) -> str:
    lines = [line for line in _read("docs/STATUS.md").splitlines() if line.startswith(prefix)]
    assert len(lines) == 1, f"docs/STATUS.md 以 {prefix!r} 开头的行必须唯一：{lines}"
    return lines[0]


def _status_52_sentence() -> str:
    lines = _read("docs/STATUS.md").splitlines()
    starts = [i for i, line in enumerate(lines) if line.startswith("- Alembic head `")]
    assert len(starts) == 1, f"docs/STATUS.md §5.2 锚点行必须唯一：{starts}"
    start = starts[0]
    sentence_lines = [lines[start]]
    for line in lines[start + 1 :]:
        if not line.startswith("  "):
            break
        sentence_lines.append(line)
    line = "\n".join(sentence_lines)
    assert "张业务表" in line.split("（", 1)[0], "§5.2 锚点句漂移：前缀未找到业务表数"
    return line


def test_current_state_anchors_match_disk() -> None:
    head = alembic_head()
    count = business_table_count()
    anchors = {
        "目录结构.md migrations/ 行": _migrations_line("目录结构.md"),
        "wengu-api/README.md migrations/ 行": _migrations_line("wengu-api/README.md"),
        "docs/STATUS.md 头部快照行": _status_line("> Alembic head："),
        "docs/STATUS.md §4.8": _status_line("- SQLite WAL + Alembic（head"),
        # §5.2 只扫首个「（」前的当前态声明；括注是历史来历，允许写旧 revision 全名（P5-20 折入）
        "docs/STATUS.md §5.2": _status_52_sentence().split("（", 1)[0],
    }
    for label, text in anchors.items():
        tokens = _HEAD_TOKEN_RE.findall(text)
        assert tokens, f"{label} 未写 head 全名（裸数字不算）：{text}"
        for token in tokens:
            assert token == head, f"{label} 自述 head `{token}` != 盘上 head `{head}`"
    for label, text in anchors.items():
        for pattern in (r"(\d+) 张业务表", r"业务表 \*\*(\d+) 张\*\*"):
            for value in re.findall(pattern, text):
                assert int(value) == count, f"{label} 自述业务表 {value} 张 != 盘上 {count} 张"
    # §5.2 表数必须在前缀里抓得到数字：只留「张业务表」字样、数字挪进括注也要炸（P5-20 折入Ⅱ 洞一）
    s52_prefix = anchors["docs/STATUS.md §5.2"]
    s52_values = re.findall(r"(\d+) 张业务表", s52_prefix) + re.findall(r"业务表 \*\*(\d+) 张\*\*", s52_prefix)
    assert s52_values, "docs/STATUS.md §5.2 前缀未抓到业务表数字（表数挪进括注即炸）"


def test_section_52_history_tokens_exist() -> None:
    """§5.2 括注（首个「（」之后）里的 revision 全名必须是盘上真实存在的迁移（P5-20 折入Ⅱ 洞二）。

    括注是历史来历，不要求等于 head；但凭空伪造的迁移名（如 9999_bogus_probe）必须报警。
    """

    parts = _status_52_sentence().split("（", 1)
    assert len(parts) == 2, "docs/STATUS.md §5.2 锚点句缺历史括注（不得静默放行）"
    known = all_revisions()
    for token in _HISTORY_TOKEN_RE.findall(parts[1]):
        assert token in known, f"docs/STATUS.md §5.2 括注出现盘上不存在的迁移名 `{token}`"


def test_derived_values_self_check() -> None:
    head = alembic_head()
    assert (VERSIONS_DIR / f"{head}.py").is_file(), f"head `{head}` 找不到同名迁移文件"
    assert business_table_count() == len(_expected_tables()), "Base.metadata.tables 与 EXPECTED_TABLES 表数互等失败"


def test_section_52_provenance_literals() -> None:
    sentence = _status_52_sentence()
    for literal in ("dictation_sheets", "audio_ref", "source"):
        assert literal in sentence, f"§5.2 锚点句缺来历字面 `{literal}`"


def test_history_literals_not_rewritten() -> None:
    changelog = _read("CHANGELOG.md")
    assert changelog.count("head 仍 `0020_recitation`") == 4
    assert changelog.count("head 保持 `0021_pomodoro_sessions`") == 1
    assert changelog.count("head 推进到 `0022_correction_notes`") == 1
    assert changelog.count("head 推进到 `0023_learning_events_occurred_at`") == 1
    upgrade = _read("docs/deploy/upgrade-v0.5.0.md")
    assert "| alembic head | `0018_practice_dedup` | **`0020_recitation`** |" in upgrade


def _section(text: str, start: str, end: str | None) -> str:
    assert start in text, f"缺少章节锚点：{start}"
    body = text.split(start, 1)[1]
    return body.split(end, 1)[0] if end else body


def test_managed_deploy_guidance_has_tag_self_check() -> None:
    assert not set(MANAGED_DEPLOY_DOCS) & HISTORY_EXEMPT_PATHS
    version_paragraphs = 0
    for relative in MANAGED_DEPLOY_DOCS:
        text = _read(relative)
        assert not _FUTURE_LOCK_RE.search(text), f"{relative} 出现未来式锁标签句"
        assert not _OLD_TAG_GUIDANCE_RE.search(text), f"{relative} 把旧标签当现行指引"
        for paragraph in re.split(r"\n\s*\n", text):
            if _VERSION_RE.search(paragraph):
                version_paragraphs += 1
                assert _TAG_SELF_CHECK in paragraph, f"{relative} 版本段缺自查命令：{paragraph}"
    assert version_paragraphs > 0, "被管部署文档没有任何版本段（空集恒真）"
    current = _section(_read("docs/deploy/from-zero.md"), "## 标签现状与升级", None)
    assert "`v0.8.0`" in current and "`afe4907`" in current
    assert _TAG_SELF_CHECK in current


def test_from_zero_install_steps_cover_four_tools() -> None:
    step1 = _section(_read("docs/deploy/from-zero.md"), "## 第 1 步", "## 第 2 步")
    for package_id in ("Git.Git", "Docker.DockerDesktop", "Python.Python.3.12", "OpenJS.NodeJS.LTS"):
        command = f"winget install --id {package_id} -e --source winget"
        assert command in step1, f"第 1 步缺安装命令：{command}"
    for verify in (
        "git --version",
        "docker --version",
        "docker ps",
        "python --version",
        "node --version",
        "npm --version",
    ):
        assert verify in step1, f"第 1 步缺验证命令：{verify}"
    assert step1.count("重开终端") >= 4, "四项安装都须提示装完重开终端"
    for literal in (
        "WSL2",
        "任务管理器",
        "性能",
        "CPU",
        "虚拟化：已启用",
        "dockerDesktopLinuxEngine",
        "Add to PATH",
        "仅构建期",
        "免 Node",
        "wengu-web\\dist",
        "netsh interface ipv4 show excludedportrange protocol=tcp",
    ):
        assert literal in step1, f"第 1 步缺安装/检查字面：{literal}"


def test_docker_install_command_matches_from_zero() -> None:
    for relative in MANAGED_DEPLOY_DOCS:
        assert _DOCKER_INSTALL_COMMAND in _read(relative), f"{relative} 缺一致的 Docker 安装命令"


def test_status_release_annotations_keep_history() -> None:
    lines = [line for line in _read("docs/STATUS.md").splitlines() if _RELEASE_ANCHOR_RE.search(line)]
    assert len(lines) == 3, f"STATUS v0.7.0 发布句必须三处都在：{len(lines)}"
    for line in lines:
        assert "9bbcb6b" in line, "STATUS 历史发布句的 9bbcb6b 被改写"
        for literal in ("v0.8.0", "afe4907", "2026-11-30"):
            assert literal in line, f"STATUS 发布句缺时间性括注字面：{literal}"
