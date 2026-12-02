"""P5-20 文档当前态守卫：head / 业务表数自述必须等于盘上派生值（纯文本 + ORM 元数据，不建库、不联网、不调子进程）。

守六件事：
A. 当前态锚点（目录结构.md / wengu-api/README.md 的 migrations/ 行、STATUS 头部快照行 + §4.8 / §5.2 锚点句）
   里出现的 revision 全名一律 == 盘上唯一 head，业务表数一律 == len(Base.metadata.tables)；
   §5.2 只取首行、且只扫首个「（」前的当前态声明（括注为历史来历，写旧 revision 全名属合法），
   表数的存在性与数值判定都作用在前缀上（数字挪进括注即炸）；
B. 派生值自证：head 有同名迁移文件、表数与 test_migrations.EXPECTED_TABLES 互等（两个独立真源相互制约）；
C. §5.2 锚点句必须留 dictation_sheets / audio_ref / source 三条来历字面（防只改数字不留来历）；
D. 历史留痕反向钉住：CHANGELOG 旧 head 串计数与 deploy 升级表行不得被"顺手翻正"；
E. §5.2 括注里的 revision 全名必须 ∈ 盘上 revision 集合（历史写法合法，凭空伪造的迁移名即炸）；
F. 现行发布版本从 CHANGELOG 定版小节派生（P5-22）：发布只翻文档、不再改守卫；守卫源码禁止
   再出现写死的现行版本（元守卫）。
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
# P5-23：旧指引禁令与未来式锁标签禁令的扫描面（MANAGED_DEPLOY_DOCS 的超集，另立常量而非扩
# MANAGED_DEPLOY_DOCS——后者还牵动 Docker 安装命令相等与版本段自查两条规则，扩它会误红 agent-ops.md）
GUIDANCE_SCOPE_DOCS = (*MANAGED_DEPLOY_DOCS, "docs/deploy/agent-ops.md", "DEPLOY.md")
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
# P5-22：旧指引禁令扩面——凡"现在请跟 `vX.Y.Z`"，其值必须等于派生现行版本（原只抓 v0.[1-7]）
_OLD_GUIDANCE_RE = re.compile(r"现在请跟 `v(\d+\.\d+\.\d+)`")
_RELEASE_ANCHOR_RE = re.compile(r"v0\.7\.0 已发布\*{0,2}（2026-11-17，tag→`9bbcb6b`）")
# P5-22：CHANGELOG 定版小节与现行标签句提交号的形态（提交号只做格式断言，不钉具体值）
_CHANGELOG_RELEASE_RE = re.compile(r"^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$", re.M)
_RELEASE_COMMIT_RE = re.compile(r"→ `([0-9a-f]{7,40})`")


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


def current_release() -> str:
    """从 CHANGELOG.md 派生现行发布版本：自上而下第一个 `## [x.y.z] - YYYY-MM-DD` 小节。

    R1：必须存在（空集恒真防护）；R2：该小节必须紧跟 `## [Unreleased]` 之后（位置断言）。
    日期与提交号不派生——CHANGELOG 里没有 SHA，文档自述另做格式断言。
    """

    text = _read("CHANGELOG.md")
    matches = list(_CHANGELOG_RELEASE_RE.finditer(text))
    assert matches, "CHANGELOG.md 没有任何 `## [x.y.z] - YYYY-MM-DD` 定版小节（现行版本无从派生）"
    first = matches[0]
    unreleased = text.find("## [Unreleased]")
    assert unreleased != -1, "CHANGELOG.md 缺 `## [Unreleased]` 段"
    assert unreleased < first.start(), "定版小节不能出现在 `## [Unreleased]` 之前"
    between = text[unreleased : first.start()]
    heads = re.findall(r"^## \[", between, re.M)
    assert len(heads) == 1, f"`## [Unreleased]` 与最新定版小节之间夹了其他 `## [` 小节：{len(heads)} 个"
    return first.group(1)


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
    current = current_release()
    version_paragraphs = 0
    for relative in MANAGED_DEPLOY_DOCS:
        text = _read(relative)
        for paragraph in re.split(r"\n\s*\n", text):
            if _VERSION_RE.search(paragraph):
                version_paragraphs += 1
                assert _TAG_SELF_CHECK in paragraph, f"{relative} 版本段缺自查命令：{paragraph}"
    assert version_paragraphs > 0, "被管部署文档没有任何版本段（空集恒真）"
    section = _section(_read("docs/deploy/from-zero.md"), "## 标签现状与升级", None)
    assert f"`v{current}`" in section, f"from-zero 标签现状段未写派生现行版本 `v{current}`"
    assert _TAG_SELF_CHECK in section
    # R2②：现行标签句的提交号只做格式断言（7–40 位十六进制），不钉具体值
    first_line = next(line for line in section.splitlines() if "现行标签" in line)
    assert _RELEASE_COMMIT_RE.search(first_line), (
        f"现行标签句缺 `→ `<7–40 位十六进制提交号>``：{first_line}"
    )


def test_tag_guidance_rules_hold_across_guidance_scope() -> None:
    """R1–R4：旧指引禁令与未来式锁标签禁令覆盖 GUIDANCE_SCOPE_DOCS 四份部署指引。

    覆盖面由本测试以 MANAGED_DEPLOY_DOCS 的超集接管（+ agent-ops.md + DEPLOY.md）；
    两条禁令已从 test_managed_deploy_guidance_has_tag_self_check 移出至此——不重复也不留空档。
    """

    # R3①：扫描面必须恰为四份且逐字含两个新增面（防有人把它缩回去）
    assert len(GUIDANCE_SCOPE_DOCS) == 4, f"扫描面必须四份：{GUIDANCE_SCOPE_DOCS}"
    for required in ("docs/deploy/agent-ops.md", "DEPLOY.md"):
        assert required in GUIDANCE_SCOPE_DOCS, f"扫描面缺新增部署指引：{required}"
    # R3②：新面不得与历史豁免面重叠（沿用既有那条断言的同一手法）
    overlap = set(GUIDANCE_SCOPE_DOCS) & HISTORY_EXEMPT_PATHS
    assert not overlap, f"扫描面与历史豁免面重叠：{overlap}"
    current = current_release()
    for relative in GUIDANCE_SCOPE_DOCS:
        text = _read(relative)
        # R3③：先断实际读到内容，防"定义了循环却什么都没读"的恒绿空转
        assert text.strip() and len(text) > 200, f"{relative} 读取为空或过短：{len(text)} 字符"
        # 未来式锁标签句禁令（R2 并入同一循环）
        assert not _FUTURE_LOCK_RE.search(text), f"{relative} 出现未来式锁标签句"
        # 旧指引值必须等于派生现行版本（R1 新面 + R2 搬家）
        for old_value in _OLD_GUIDANCE_RE.findall(text):
            assert old_value == current, (
                f"{relative} 把旧标签当现行指引：`v{old_value}` != 现行 `v{current}`"
            )
    # R4 反向对照：规则是"值必须等于派生现行版本"，不是无脑禁"现在请跟"句式
    allowed = f"现在请跟 `v{current}`"
    assert _OLD_GUIDANCE_RE.findall(allowed) == [current], f"写成派生现行版本应被允许：{allowed}"
    rejected = "现在请跟 `v0.8.0`"
    assert _OLD_GUIDANCE_RE.findall(rejected) == ["0.8.0"], (
        f"非现行版本应被匹配并拒绝：{rejected}"
    )
    assert current != "0.8.0", "反向对照失效：被拒版本与派生现行版本相同"

    # R2 自证：两条禁令须在本测试遍历里真执行；取 def→本块前并剔除整行注释，防本块字面量/被注释行让子串恒真
    src = Path(__file__).read_text(encoding="utf-8")
    body = src[src.index("def test_tag_guidance_rules_hold_across_guidance_scope(") : src.index("    # R2 自证")]
    code = "\n".join(line for line in body.splitlines() if not line.lstrip().startswith("#"))
    assert "_FUTURE_LOCK_RE.search(text)" in code and "_OLD_GUIDANCE_RE.findall(text)" in code, (
        "禁令逻辑被删空：扫描面存在但两条禁令都不再执行（卡面 R2 禁止的空档形态）"
    )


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


def test_current_release_derivation() -> None:
    """R1/R2：现行版本从 CHANGELOG 定版小节派生；位置断言在 current_release() 内。"""

    current = current_release()
    assert re.fullmatch(r"\d+\.\d+\.\d+", current), f"派生版本格式异常：{current}"


def test_status_header_states_current_release() -> None:
    """R4：STATUS 头部基线行的"现行已发布标签"句必须含派生现行版本（现状句对账）。"""

    current = current_release()
    header = _status_line("> 基线：")
    assert "现行已发布标签" in header, "STATUS 头部基线行缺「现行已发布标签」句"
    # 只看「现行已发布标签」之后的分句：行首"发布标签点"本来就含同一版本，整行检查会漏抓尾部
    current_sentence = header.split("现行已发布标签", 1)[1]
    assert f"`v{current}`" in current_sentence, (
        f"STATUS 头部「现行已发布标签」句未写派生版本 `v{current}`"
    )


def test_guard_source_has_no_hardcoded_current_release() -> None:
    """R5 元守卫：守卫源码不许把现行版本写死；派生函数必须被实际调用（防恒绿死代码）。"""

    source = Path(__file__).read_text(encoding="utf-8")
    # 形态①：把现行版本写成断言数据（`v0.8.0` 带反引号写进 in 检查）
    assert not re.findall(r"[\"']`v\d+\.\d+\.\d+`[\"']\s+in\s+", source), (
        "守卫源码出现写死的现行版本字面断言（应改为派生值）"
    )
    # 形态②：恢复 (版本, 提交号, 日期) 写死三元组
    assert not re.findall(r"\(\s*[\"']v\d+\.\d+\.\d+[\"']\s*,\s*[\"'][0-9a-f]{7,40}[\"']", source), (
        "守卫源码恢复了写死的发布三元组"
    )
    # 形态③：现行版本被赋成常量（绕开派生）
    assert not re.findall(r"current\s*=\s*[\"']v?\d+\.\d+\.\d+[\"']", source), (
        "守卫源码把现行版本赋成常量（应调用 current_release()）"
    )
    retired_sha = "afe" + "4907"
    retired_date = "2026-" + "11-30"
    assert retired_sha not in source, "守卫源码仍硬编码退役的 v0.8.0 提交号"
    assert retired_date not in source, "守卫源码仍硬编码退役的 v0.8.0 发布日期"
    assert source.count("current_release(") >= 2, (
        "current_release() 定义了但没有被调用（定义存在却无调用 = 恒绿守卫）"
    )
    def_line = source.index("def current_release(")
    def_body = source[def_line : source.index("\ndef ", def_line + 1)]
    assert "CHANGELOG.md" in def_body, "current_release() 未读 CHANGELOG.md（疑似返回常量）"
    body_literals = re.findall(r"[\"']\d+\.\d+\.\d+[\"']", def_body)
    assert not body_literals, f"current_release() 体内出现写死的版本：{body_literals}"
