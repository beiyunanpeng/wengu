# 从 0 部署到手机能用（Windows 家庭机实操顺序）

> 这是一份**按顺序执行的 runbook**，不重复细节：每步都指向已有文档。
> 目标只有一件事——把 wengu 跑起来，并让手机/平板在**家里网络之外**也能连上它。
> 适用：Windows 11 + PowerShell 5.1（PS 5.1 **不认 `&&`**，多条命令请分行或用 `;`）。

---

## 第 0 步：先选形态（只选一次）

| 形态 | 什么时候选 | 数据目录 | 前端怎么起 |
|---|---|---|---|
| **A. Docker Compose**（跨机部署） | 目标机装了 Docker Desktop；想让"git pull + up"就升级 | **`<仓库>\data\`** | nginx 容器，浏览器开 `http://localhost:5173` |
| **B. 原生 `deploy-local.ps1`**（不想装 Docker） | Windows 家庭机；一条命令准备依赖、迁移并启动 | **`<仓库>\wengu-api\data\`** | 同一个 uvicorn 进程托管构建产物，浏览器开 `http://127.0.0.1:8000` |

> ⚠️ **A 和 B 的数据目录不是同一个**，两边各有一份独立的 `wengu.db`。混用会出现"我明明录过错题，
> 换种方式启动就没了"的假象——不是丢数据，是开到了另一份库。选定后别再切；真要切就按
> [`docker.md`](./docker.md) §2 把整个 data 目录拷过去。

> 🤖 想让 AI agent（豆包 / 千问办公 / WorkBuddy / Codex / Claude Code 等）替你跑本文的命令：
> 先看 [`agent-ops.md`](./agent-ops.md)——动作分级（只读 / 可逆写 / 需确认 / 对外不可逆）、
> 密钥与个人信息红线、可直接复制的任务描述模板，以及 Windows 上反复踩到的终端坑。

---

## 第 1 步：装前置（检查 → 安装 → 验证）

先检查现有命令；缺哪项就装哪项。**每项装完必须重开终端**（让 PATH 生效），再跑验证命令。
本文面向 Windows 11；极老 Win10 若没有 `winget`，用各项官网兜底安装包。

### Git（两种形态都需要）

```powershell
git --version
winget install --id Git.Git -e --source winget
```

官网兜底：<https://git-scm.com/download/win>。装完重开终端后验证：`git --version` 能输出版本号。

### Docker Desktop（仅形态 A）

```powershell
docker --version
winget install --id Docker.DockerDesktop -e --source winget
docker ps
```

官网兜底：<https://www.docker.com/products/docker-desktop/>。装完重开终端后验证：
`docker --version` 有输出；启动 Docker Desktop 并确认使用 **WSL2 后端**，`docker ps` 能列出容器
（空表也算就绪）且不报 `dockerDesktopLinuxEngine` 连接错误。虚拟化只查不改：
任务管理器 → 性能 → CPU，看「虚拟化：已启用」；若未启用，本文不给 BIOS 改法，先查机型厂商文档。

### Python 3.12（形态 B 需要；形态 A 由容器提供）

```powershell
python --version
winget install --id Python.Python.3.12 -e --source winget
```

官网兜底：<https://www.python.org/downloads/windows/>。安装器勾 **Add to PATH**；
装完重开终端后验证：`python --version` 输出 3.12.x。形态 B 要求 ≥ 3.11，本文统一装 3.12。

### Node LTS（仅构建期需要）

```powershell
node --version
npm --version
winget install --id OpenJS.NodeJS.LTS -e --source winget
```

官网兜底：<https://nodejs.org/en/download>。**仅构建期需要**：形态 B 已有
`wengu-web\dist\index.html` 时**免 Node**；可在另一台机器构建后，把 `wengu-web\dist` 里的内容
拷到目标机同路径（见第 3 步形态 B）。装完重开终端后验证：`node --version` ≥ 18、`npm --version` 有输出。

Windows 特有：`8000` 端口有时被系统保留（Hyper-V 动态端口段）。先查：

```powershell
netsh interface ipv4 show excludedportrange protocol=tcp
```

若 8000 落在保留段，后面所有命令把 `8000` 换成 `8100`（形态 A 用环境变量
`WENGU_API_PORT=8100`，形态 B 改 `deploy-local.ps1` 里的 `$apiPort`）。

---

## 第 2 步：取代码

```powershell
git clone https://github.com/beiyunanpeng/wengu.git
cd wengu
git fetch --tags origin
$tag = (git describe --tags) -replace '-\d+-g[0-9a-f]+$', ''
git checkout $tag         # 部署只跟已发布标签；不用开发分支或 PR 提交
```

> 部署**只用已发布标签**，绝不用开发分支或 PR 的提交——那会造出"功能莫名丢失"的假象。
> 用 `git fetch --tags origin` + `git describe --tags` 实取当前最新标签；输出若带 `-N-g<sha>` 后缀，
> 取其中 `vX.Y.Z` 标签部分。

---

## 第 3 步：起服务

### 形态 A：Docker

```powershell
docker compose up -d --build --wait
docker compose ps                    # api 与 web 都应是 healthy
curl.exe http://127.0.0.1:5173/health # 期望 {"status":"ok"...}（nginx 把 /health 代理到 api）
```

容器入口命令是 `alembic upgrade head && uvicorn …`，**启动即自动迁移**、无需手工建库。
详细参数与常见坑见 [`docker.md`](./docker.md)。

### 形态 B：原生单进程（免 Docker）

在仓库根目录执行：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass   # 仅当前窗口，关掉即失效
.\deploy-local.ps1
```

脚本依次预检 Git/Python、创建或复用 `wengu-api\venv\`、安装后端依赖；若
`wengu-web\dist\index.html` 不存在，还要求 Node.js 18+ 并执行 `npm install` +
`npm run build`；随后运行 `alembic upgrade head`（失败即停）、清理 8000 端口、只启动一个
uvicorn 进程并打开 `http://127.0.0.1:8000`。重复执行会复用 venv 与已有 dist；强制重建用
`.\deploy-local.ps1 -Rebuild`，停止用 `.\deploy-local.ps1 -Stop`（可重复执行）。

- **新机器首次必须构建前端**：`wengu-web\dist\` 不进仓库，首次运行脚本会执行 `npm install` +
  `npm run build`（需 Node.js 18+）；不想装 Node 时见下方「免 Node 路径」。
- **无需手设任何环境变量，也不要拿 `2>&1`/管道捕获判成败**：脚本自设 `PYTHONUTF8`（新建 venv
  自带的旧 pip 会按本机 locale 解码含中文注释的 `requirements.txt`）；PowerShell 5.1 下把脚本
  的 stderr 合并捕获会让原生命令抛 `NativeCommandError`（假失败），只看进程退出码与脚本
  `throw` 的中文原因。

**免 Node 路径**：已有 dist 时脚本不检查、也不调用 Node/npm，孩子电脑只需 Git + Python。
家长可在另一台机器上按**同一个服务代码版本**构建前端，把 **dist 目录里的内容**复制到目标检出的
`wengu-web\dist\`（最终必须有 `wengu-web\dist\index.html`，不能变成 `dist\dist\index.html`）：

```powershell
$sourceDist = Join-Path (Get-Location) "wengu-web\dist"  # 在已构建的源码仓库根执行
$targetDist = "<目标仓库>\wengu-web\dist"               # 改成目标电脑的实际绝对路径
New-Item -ItemType Directory -Force -Path $targetDist | Out-Null
Copy-Item -Path (Join-Path $sourceDist "*") -Destination $targetDist -Recurse -Force
```

不要拷 `node_modules\`；服务代码升级后必须重新构建并替换 dist，保持前端构建版本与服务代码
同版本。`dist\` 已被 gitignore，**不要提交构建产物**。

> 人工验收“免 Node”时，应从 PATH 中排除 Node/npm 后启动 PowerShell，确认
> `Get-Command node` 与 `Get-Command npm.cmd` 都没有输出；仅改名 `node_modules` 不算免 Node。

> `run-trial.ps1` 仍是开发者的双进程试用脚本（uvicorn 8000 + Vite dev 5173），不是本形态的入口。

### 两种形态共用的首启检查

浏览器打开对应入口：形态 A 是 `http://localhost:5173`，形态 B 是
`http://127.0.0.1:8000`：

1. 顶部应出现**首次运行横幅**并引导进 `/setup`（P5-1b）——向导只做三件事：展示 seed 覆盖、
   设运行上限、标记完成。**不采集年级、不勾学科**（这是有意设计，见 AGENTS §7）。
2. 知识点树应自动装载（启动时幂等 `load_seed`；JSON 缺失则空 seed 起步并在日志里报
   "seed 装载失败"）。**不需要**手工跑 `make seed-load`——那是开发者重新生成 `seeds/data/` 的动作。
3. 右上角进**家长区**，首次会让你设置 PIN（4–8 位数字或 6–20 位字符）。
   PIN 只防误入、**不是安全边界**；孩子区全程免登录。

---

## 第 4 步：先做一次备份，再动任何东西

**形态 B（原生，有宿主机 venv）**：

```powershell
cd wengu-api
.\venv\Scripts\python.exe -m scripts.backup_cli --dry-run                       # 先看会备份哪份库
.\venv\Scripts\python.exe -m scripts.backup_cli
```

**形态 A（Docker）——今天有两条限制，先看清**：

1. api 镜像只 `COPY app / alembic.ini / migrations`，**没有 `scripts/`**，所以
   `docker compose exec api python -m scripts.backup_cli` 现在**用不了**（已登记为 **P4-1d**）。
2. 因此纯 Docker 家庭的日常备份入口是**家长区「备份」页 → 立即导出**（服务在跑时可用）。

如果你想在 Docker 形态下用命令行（本机有 venv 就行），**先停 api 再导出**最稳
——跨 Windows/Docker VM 的文件锁不适合和写入并发，而"服务停着也能备份"正是这个入口的设计初衷：

```powershell
docker compose stop api
cd wengu-api
.\venv\Scripts\python.exe -m scripts.backup_cli --data-dir ..\data --dry-run
.\venv\Scripts\python.exe -m scripts.backup_cli --data-dir ..\data
cd ..
docker compose start api
```

`--dry-run` 会打印**数据目录 / 实际 db 路径 / 现有备份份数 / alembic 版本 / 错题计数**。
先核对这份 db 是不是你刚录入错题的那一份，再做真实导出。产物落
`<data_dir>\backups\wengu-backup-<时间戳>.zip`，保留最近 10 份；命令行与 UI 两条入口
**同一实现、同一目录、同一轮转**。恢复是停机整库替换，见 [`backup-restore.md`](./backup-restore.md)。

---

## 第 5 步：手机/平板连回家（Tailscale，唯一被支持的远程方式）

完整说明在 [`mobile-access.md`](./mobile-access.md)，这里是执行顺序与判据：

```powershell
# 1) 部署机：确认默认只绑回环；按所选形态指定端口
# 形态 A（Docker）：
.\scripts\remote-check.ps1
# 形态 B（deploy-local.ps1）改用：
# .\scripts\remote-check.ps1 -WebPort 8000 -ApiPort 8000
#    期望判定：「仅本机可达」
#    如果这里显示「局域网可达」，说明有人设过 WENGU_BIND_ADDR=0.0.0.0，先确认是不是你要的

# 2) 部署机：装 Tailscale 客户端（Microsoft Store 搜 Tailscale，或 https://tailscale.com/download 下载 MSI），登录你的 tailnet

# 3) 配转发（裸端口形式，已按 tailscale serve --help 核实；按形态二选一）
# 形态 A（Docker）：
tailscale serve --bg --yes 5173
# 形态 B（原生单进程）把上面一行改为：
# tailscale serve --bg --yes 8000
tailscale serve status
```

> **首次大概率报 `Serve is not enabled on your tailnet.`** 并打印一个
> `https://login.tailscale.com/f/serve?node=…` 链接——这是 **tailnet 级的一次性开关**（Serve 依赖
> Tailscale 给 `*.ts.net` 自动签发 HTTPS 证书的能力，默认关闭）。浏览器打开该链接、登录同一账号、
> 点启用，再重跑上面两条。**只需做一次。**

> **语法核实记录（2026-11-05，Windows 11 真机 `tailscale serve --help`）**：`<target>` 接受裸端口
> （`3000`）、部分 URL（`localhost:3000`）或完整 URL（`http://localhost:3000/foo`），官方示例就是
> `tailscale serve --bg 3000`；子命令 `status` / `reset` / `clear` / `get-config` / `set-config` 都在。
> **`--bg` 不能省**——help 里 `--bg` 默认 false，不带它 serve 会在前台占住终端窗口。
> 跑通后 `serve status` 应显示 `https://<主机名>.<你的 tailnet>.ts.net` 转发到本机端口；
> 关闭用 `tailscale serve reset`。
>
> 仍未验证的只剩一件事：**手机/平板真机打开那个 https 地址**。这一步只能你自己在设备上做。

```powershell
# 4) 再跑一次自检（形态 B 同样改用 -WebPort 8000 -ApiPort 8000）
.\scripts\remote-check.ps1
#    期望判定：「tailnet 已转发」（且本机仍只绑回环）
```

**手机侧**：装 Tailscale（iOS App Store / Android Play 或官网 APK），用**同一账号**登录，
不需要装 Docker、不需要端口转发、不需要改路由器。然后在手机浏览器打开第 3 步得到的
`https://….ts.net` 地址。

### 连不上时怎么二分定位

| 现象 | 先查什么 |
|---|---|
| `tailscale serve status` 里没有 https 条目 | 第 3 步语法不对，回到 `--help`；或 serve 没在部署机上跑（装在手机上了） |
| 手机 Tailscale 里看不到部署机 | 两边不在同一 tailnet；或部署机客户端没登录/被退出 |
| 有 https 条目但手机打开是空白/报错 | 手机浏览器直接访问 `https://<主机名>.<tailnet>.ts.net/health`，看后端是否通；不通说明 serve 转发的端口不对（形态 A 转 5173，形态 B 转 8000） |
| 手机打开报证书/混合内容错误 | 确认走的是 `https://` 而不是 `http://`；tailnet 域名带真 TLS，不该出现此错 |
| 想先证明"应用本身能被外部访问"，排除 Tailscale 因素 | 临时 `$env:WENGU_BIND_ADDR="0.0.0.0"; docker compose up -d`，手机在同一 Wi-Fi 下访问 `http://<部署机局域网 IP>:5173`。**这一步会把免登录的孩子区开放给同网段所有设备，验完立刻清掉环境变量恢复默认**。它只是诊断手段，不是远程方案。 |

---

## 第 6 步：录入第一条数据，把闭环走一遍

1. 用外部 agent（千问办公 / 豆包）把**卷子上已订正的错题**按 `docs/templates/` 的模板转录成 JSON；
2. 丢进监听目录：形态 A 是 `<仓库>\data\inbox\`，形态 B 是 `<仓库>\wengu-api\data\inbox\`；
   或在手机上直接用 `/import` 页**粘贴整段 JSON**（P1-3e，专为手机准备）；
3. 打开**核对页**确认入本——这是错题本**唯一写入路径**，不确认不进本；
4. 到复习页看到期队列，做一次同类题考核（判分在服务端，答案不会下发到浏览器）；
5. 家长区看板复盘。

---

## 标签现状与升级

- 现行标签：`v0.9.0` → `94b9a45`（annotated tag 对象 `d4f2dd8`）；GitHub Release 已发布（2026-12-02，id `465662934`）。
- 打 tag / 发 Release 属审核方侧动作；部署跟最新已发布标签，不再跟开发分支。
- 自查：`git fetch --tags origin` 后跑 `git describe --tags`；升级前先做第 4 步备份（历史成因：`v0.5.0` 后曾有四张票未进标签而临时跟 main，现已由 `v0.8.0` 收口；`0019` DROP 表先例见 [`upgrade-v0.5.0.md`](./upgrade-v0.5.0.md)）。

## 红线（别为了"方便手机连"踩掉）

- **不做公网暴露**：Cloudflare Tunnel / 端口映射 / 直接开 8000·5173 到公网都不行——
  孩子区免登录，公网等于裸奔。远程只认 tailnet（AGENTS §2.4）。
- **模型密钥只走 `.env`**；本体内核零模型，通常不需要任何 Key。
- **日志与备份产物都不进仓库**：`data/`、`backups/`、`tailscale-state/` 已 gitignore；
  备份 zip 含全部错题与照片，别拷进工作目录、别放公开网盘链接。
