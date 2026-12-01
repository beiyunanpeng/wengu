# deploy-local.ps1 — wengu Windows 原生单进程部署（免 Docker）
# 用法：
#   .\deploy-local.ps1            准备依赖、迁移并启动 http://127.0.0.1:8000
#   .\deploy-local.ps1 -Rebuild  已有 dist 也强制 npm install + npm run build
#   .\deploy-local.ps1 -Stop     停止占用 8000 端口的服务（可重复执行）
# 若被执行策略拦截：Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
[CmdletBinding()]
param(
  [switch]$Rebuild,
  [switch]$Stop
)

$ErrorActionPreference = "Stop"
$root    = $PSScriptRoot
$api     = Join-Path $root "wengu-api"
$web     = Join-Path $root "wengu-web"
$py      = Join-Path $api "venv\Scripts\python.exe"
$dist    = Join-Path $web "dist"
$index   = Join-Path $dist "index.html"
$apiPort = 8000
$url     = "http://127.0.0.1:$apiPort"

function Invoke-NativeText([scriptblock]$Command) {
  # PS 5.1 下 EAP=Stop 时，原生命令写 stderr（尤其被外层 2>&1 合并捕获时）会抛
  # NativeCommandError，表现为"脚本假失败、手工逐步跑却成功"（样板同 scripts/remote-check.ps1）。
  # 这里临时放宽，只按退出码判成败，输出逐行照常上屏；finally 必须还原，避免掩盖后续真异常。
  $previous = $ErrorActionPreference
  $ErrorActionPreference = "Continue"
  try {
    & $Command 2>&1 | ForEach-Object { Write-Host $_ }
    $code = $LASTEXITCODE
  }
  finally {
    $ErrorActionPreference = $previous
  }
  return $code
}

function Stop-OnPort([int]$port) {
  try {
    $conns = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue
    foreach ($c in $conns) {
      Stop-Process -Id $c.OwningProcess -Force -ErrorAction SilentlyContinue
      Write-Host "  已停止占用端口 $port 的进程 PID $($c.OwningProcess)"
    }
  } catch { }
}

if ($Stop) {
  Write-Host "停止 wengu 单进程服务…"
  Stop-OnPort $apiPort
  Write-Host "已停止。"
  return
}

Write-Host "预检 Git 与 Python…"
$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) { throw "找不到 Git，请先安装 Git for Windows。" }
$pythonCommand = Get-Command python -ErrorAction SilentlyContinue
if (-not $pythonCommand) { throw "找不到 Python，请先安装 Python 3.11 或更高版本。" }
& $pythonCommand.Source -c "import sys; raise SystemExit(0 if sys.version_info >= (3, 11) else 1)"
if ($LASTEXITCODE -ne 0) { throw "Python 版本过低，需要 3.11 或更高版本。" }
if (-not (Test-Path -LiteralPath $api -PathType Container)) { throw "找不到后端目录：$api" }
if (-not (Test-Path -LiteralPath $web -PathType Container)) { throw "找不到前端目录：$web" }

if (-not (Test-Path -LiteralPath $py -PathType Leaf)) {
  Write-Host "创建 Python 虚拟环境…"
  & $pythonCommand.Source -m venv (Join-Path $api "venv")
  if ($LASTEXITCODE -ne 0) { throw "创建 venv 失败" }
}
if (-not (Test-Path -LiteralPath $py -PathType Leaf)) { throw "venv 不完整，缺少 $py" }

# 编码前置：新机器 venv 自带的旧 pip 会按本机 locale 解码 requirements.txt 里的中文注释，
# 中文 Windows（cp936）上会 UnicodeDecodeError；脚本自设 UTF-8，无需父终端手工设置。
$env:PYTHONUTF8 = "1"

Write-Host "安装后端依赖（pip install -r requirements.txt）…"
$code = Invoke-NativeText { & $py -m pip install --disable-pip-version-check -r (Join-Path $api "requirements.txt") }
if ($code -ne 0) { throw "后端依赖安装失败" }

$needBuild = $Rebuild -or -not (Test-Path -LiteralPath $index -PathType Leaf)
if ($needBuild) {
  $node = Get-Command node -ErrorAction SilentlyContinue
  $npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
  if (-not $node -or -not $npm) {
    throw "需要构建前端，但未找到 Node.js/npm。请安装 Node.js 18+，或在同版本机器构建后把 dist 拷到目标仓库的 wengu-web\dist\。"
  }
  & $node.Source -e "process.exit(Number(process.versions.node.split('.')[0]) >= 18 ? 0 : 1)"
  if ($LASTEXITCODE -ne 0) { throw "Node.js 版本过低，需要 18 或更高版本。" }

  Write-Host "安装前端依赖（npm install）…"
  Push-Location $web
  try {
    $code = Invoke-NativeText { & $npm.Source install }
    if ($code -ne 0) { throw "npm install 失败" }
    Write-Host "构建前端静态文件（npm run build）…"
    $code = Invoke-NativeText { & $npm.Source run build }
    if ($code -ne 0) { throw "npm run build 失败" }
  } finally { Pop-Location }
  if (-not (Test-Path -LiteralPath $index -PathType Leaf)) { throw "构建完成但缺少 $index" }
} else {
  Write-Host "已存在 dist\index.html，跳过前端构建（无需 Node.js）。"
}

Write-Host "应用数据库迁移（alembic upgrade head）…"
Push-Location $api
try {
  $code = Invoke-NativeText { & $py -m alembic upgrade head }
  if ($code -ne 0) { throw "alembic 迁移失败" }
} finally { Pop-Location }

Write-Host "清理端口 $apiPort 的旧服务…"
Stop-OnPort $apiPort

Write-Host "启动单进程服务 $url …"
$service = Start-Process -FilePath $py `
  -ArgumentList @("-m","uvicorn","app.main:app","--host","127.0.0.1","--port",$apiPort) `
  -WorkingDirectory $api -PassThru
Write-Host "  服务 PID $($service.Id)"

Start-Sleep -Seconds 2
Start-Process $url
Write-Host ""
Write-Host "已启动：$url"
Write-Host "数据目录：$(Join-Path $api 'data')"
Write-Host "停止：.\deploy-local.ps1 -Stop"
