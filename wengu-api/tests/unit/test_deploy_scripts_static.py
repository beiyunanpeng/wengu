"""P4-7 部署脚本静态守卫：两份启动脚本的 native 调用写法 / 编码前置 / 对外契约不许回退。

只读文本与字节（R5）：绝不执行 PowerShell，绝不 subprocess 跑 git / alembic / npm / powershell。
逐文件断言（两脚本分别查），凡"凡出现 X 必须 Y"都先配存在性（防"X 一个都没有"恒绿）。
本守卫只钉写法在盘，不保证行为正确——行为验收见 TICKETS.md P4-7【人工验收步骤】。
"""

from __future__ import annotations

import re
from pathlib import Path

REPO_ROOT = Path(__file__).resolve().parents[3]
DEPLOY = REPO_ROOT / "deploy-local.ps1"
TRIAL = REPO_ROOT / "run-trial.ps1"
SCRIPTS = (DEPLOY, TRIAL)

CALL_PREFIX = "$code = Invoke-NativeText {"

DEPLOY_WRAPPED = (
    r"^\s*\$code = Invoke-NativeText \{ & \$py -m pip install --disable-pip-version-check ",
    r"^\s*\$code = Invoke-NativeText \{ & \$npm\.Source install \}\s*$",
    r"^\s*\$code = Invoke-NativeText \{ & \$npm\.Source run build \}\s*$",
    r"^\s*\$code = Invoke-NativeText \{ & \$py -m alembic upgrade head \}\s*$",
)
TRIAL_WRAPPED = (
    r"^\s*\$code = Invoke-NativeText \{ npm install \}\s*$",
    r"^\s*\$code = Invoke-NativeText \{ & \$py -m alembic upgrade head \}\s*$",
)
# 裸调用形态：一旦回退即可命中（Start-Process 行不含这些前缀，天然豁免）
RAW_PATTERNS = (
    r"^\s*& \$py -m pip ",
    r"^\s*& \$py -m alembic ",
    r"^\s*& \$npm\.Source ",
    r"^\s*npm install\s*$",
)

CONTRACT = {
    DEPLOY: (
        "[switch]$Rebuild",
        "[switch]$Stop",
        "$apiPort = 8000",
        "http://127.0.0.1:",
        "后端依赖安装失败",
        "npm install 失败",
        "npm run build 失败",
        "alembic 迁移失败",
    ),
    TRIAL: (
        "[switch]$Stop",
        "[switch]$Install",
        "$apiPort = 8000",
        "$webPort = 5173",
        "http://127.0.0.1:",
        "npm install 失败",
        "alembic 迁移失败",
    ),
}


def _text(path: Path) -> str:
    raw = path.read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf"), f"{path.name} 必须 UTF-8 带 BOM"
    assert b"\r\n" not in raw, f"{path.name} 含 CRLF（仓库纪律 eol=lf）"
    return raw[3:].decode("utf-8")


def _lines(text: str) -> list[str]:
    return text.split("\n")


def _helper_bounds(lines: list[str]) -> tuple[int, int]:
    starts = [i for i, ln in enumerate(lines) if ln.startswith("function Invoke-NativeText(")]
    assert len(starts) == 1, f"helper 定义必须恰好一处：{starts}"
    start = starts[0]
    end = next(i for i in range(start + 1, len(lines)) if lines[i].startswith("}"))
    return start, end


def _helper_body(path: Path, text: str) -> str:
    lines = _lines(text)
    start, end = _helper_bounds(lines)
    return "\n".join(lines[start + 1 : end])


def _wrapped_lines(text: str) -> list[str]:
    return [ln for ln in _lines(text) if CALL_PREFIX in ln]


def test_helper_definition_has_relax_and_restore() -> None:
    for path in SCRIPTS:
        body = _helper_body(path, _text(path))
        assert "$previous = $ErrorActionPreference" in body, f"{path.name} 缺「存旧值」"
        assert '$ErrorActionPreference = "Continue"' in body, f"{path.name} 缺临时放宽 Continue"
        assert "try {" in body and "finally {" in body, f"{path.name} 缺 try/finally"
        assert "$code = $LASTEXITCODE" in body, f"{path.name} 缺按退出码取值"
        assert "$ErrorActionPreference = $previous" in body, f"{path.name} 缺 finally 还原"
        assert "2>&1" in body, f"{path.name} helper 缺样板里的 2>&1 合并"


def test_helper_called_in_each_script() -> None:
    for path in SCRIPTS:
        assert _wrapped_lines(_text(path)), (
            f"{path.name} 没有任何 $code = Invoke-NativeText {{…}} 调用（存在性断言）"
        )


def test_every_native_call_goes_through_helper() -> None:
    for path, wrapped in ((DEPLOY, DEPLOY_WRAPPED), (TRIAL, TRIAL_WRAPPED)):
        lines = _lines(_text(path))
        for pattern in wrapped:
            assert any(re.search(pattern, ln) for ln in lines), (
                f"{path.name} 缺包装调用（存在性）：{pattern}"
            )
        for ln in lines:
            for pattern in RAW_PATTERNS:
                assert not re.search(pattern, ln), f"{path.name} 出现裸调用：{ln.strip()}"
        for literal in ("pip install", "npm install", "npm run build", "alembic upgrade head"):
            for ln in lines:
                if literal not in ln:
                    continue
                stripped = ln.strip()
                if stripped.startswith(("Write-Host", "#")) or "throw " in stripped:
                    continue
                assert CALL_PREFIX in ln, (
                    f"{path.name} 字面 {literal!r} 出现在未包装的行：{stripped}"
                )


def test_pythonutf8_position_on_deploy_only() -> None:
    deploy = _lines(_text(DEPLOY))
    py_lines = [i for i, ln in enumerate(deploy) if ln.strip() == '$env:PYTHONUTF8 = "1"']
    assert len(py_lines) == 1, (
        f'deploy-local.ps1 必须恰有一行字面 $env:PYTHONUTF8 = "1"：{py_lines}'
    )
    pip_lines = [
        i for i, ln in enumerate(deploy) if "Invoke-NativeText { & $py -m pip install" in ln
    ]
    assert pip_lines, "deploy-local.ps1 找不到 pip 调用（存在性）"
    assert py_lines[0] < pip_lines[0], "PYTHONUTF8 必须设在首次 pip 调用之前"
    assert "--disable-pip-version-check" in deploy[pip_lines[0]], (
        "pip 调用行必须带 --disable-pip-version-check"
    )
    assert "PYTHONUTF8" not in _text(TRIAL), "run-trial.ps1 不设 PYTHONUTF8（反向断言）"


def test_no_pip_self_upgrade() -> None:
    for path in SCRIPTS:
        text = _text(path)
        assert "install -U pip" not in text, f"{path.name} 出现 pip 自升级（-U）"
        assert "install --upgrade pip" not in text, f"{path.name} 出现 pip 自升级（--upgrade）"


def test_public_contract_literals_unchanged() -> None:
    for path, literals in CONTRACT.items():
        text = _text(path)
        for literal in literals:
            assert literal in text, f"{path.name} 缺契约字面：{literal}"
        assert text.count("[switch]") == 2, (
            f"{path.name} 参数面必须恰为两个 switch（防加第三个参数）"
        )


def test_bytes_and_eol_of_scripts_and_guard() -> None:
    for path in SCRIPTS:
        raw = path.read_bytes()
        assert raw.startswith(b"\xef\xbb\xbf"), f"{path.name} 必须带 BOM"
        assert b"\r\n" not in raw, f"{path.name} 不许 CRLF"
    own = Path(__file__).read_bytes()
    assert b"\r\n" not in own, "守卫自身必须 LF"
    assert not own.startswith(b"\xef\xbb\xbf"), "守卫自身不许 BOM"
    own.decode("utf-8")


def test_2and1_usage_stays_inside_helper() -> None:
    for path in SCRIPTS:
        lines = _lines(_text(path))
        start, end = _helper_bounds(lines)
        hits = [i for i, ln in enumerate(lines) if "2>&1" in ln]
        assert hits, f"{path.name} helper 内缺 2>&1（样板四步之一）"
        for i in hits:
            assert start < i < end, f"{path.name} 在 helper 之外使用 2>&1：{lines[i].strip()}"
