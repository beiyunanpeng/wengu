# 部署速查

> 一页看完四件事：用 Docker 怎么起、不装 Docker 怎么起、让 AI agent 代跑该给它什么提示词、
> 手机在外网怎么连回家。长篇步骤与故障定位在 `docs/deploy/`，本文只做入口。
> 本文**不写版本号**：要哪一版自己取 —— `git fetch --tags origin; git describe --tags`。

## 0. 先选形态（二选一，数据目录不同，混了会"数据看不到"）

| 形态 | 靠什么起 | 要装什么 | 访问入口 | 数据目录 |
|---|---|---|---|---|
| **A Docker** | 仓库根 `docker-compose.yml`（**无 .ps1 包装脚本**） | 只需 Docker Desktop | web `http://localhost:5173` · api `8000` | `<仓库>\data\` |
| **B 免 Docker** | 仓库根 `.\deploy-local.ps1` | Git + Python 3.11+（统一装 3.12）；已有 `wengu-web\dist\` 就不需 Node | 单入口 `http://127.0.0.1:8000` | `<仓库>\wengu-api\data\` |

还有第三种 `.\run-trial.ps1`：**开发用双进程**（uvicorn 8000 + Vite dev 5173），
给家长日常用请走形态 A 或 B，不要分发它。

## 1. 形态 A：Docker（一条命令起全栈）

```powershell
winget install --id Docker.DockerDesktop -e --source winget   # 装完重开终端并启动 Docker Desktop（WSL2 后端）
git clone https://github.com/beiyunanpeng/wengu.git
cd wengu
docker compose up -d --build --wait    # --build 首次或代码更新后要带；--wait 等健康检查过
docker compose ps                      # 看两个服务是否 healthy
```

- **离线换机**：开发机 `git archive --format=zip -o D:\MyProducts\wengu.zip HEAD`，拷到目标机解压。
  别整目录拷贝——`wengu-api\venv` 与 `wengu-web\node_modules` 绑机器、跨机不可用，Docker 也用不到。
- **端口被占**（Windows 有时把 8000 段保留给 Hyper-V）：
  `$env:WENGU_API_PORT=8100; $env:WENGU_WEB_PORT=5000; docker compose up -d --build --wait`
- **日常**：`docker compose logs -f api`（含迁移与 inbox 导入）· `restart api` · `down`（数据在 `.\data`，不丢）。
  开机自启靠 compose 里的 `restart: unless-stopped`，Docker Desktop 起来后自动拉起。
- **升级**：先备份 → `git pull --ff-only` 或 `git checkout <新标签>` → `docker compose up -d --build`
  （起服时自动 `alembic upgrade head`）。
- **转录 JSON 投哪**：`<仓库>\data\inbox\`，容器内 watcher 每 2 秒扫一次 → 核对页人工确认才入本。
- 展开版：[`docs/deploy/docker.md`](./docs/deploy/docker.md)；零基础全程（含装 Git / Python / Node
  与 BIOS 虚拟化检查）见 [`docs/deploy/from-zero.md`](./docs/deploy/from-zero.md)。

## 2. 形态 B：免 Docker（一条脚本）

```powershell
cd <仓库根>
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass   # 被执行策略拦截时先跑这行
.\deploy-local.ps1            # 预检 → venv+依赖 → 按需构建前端 → 跑迁移 → 起单进程 http://127.0.0.1:8000
.\deploy-local.ps1 -Rebuild   # 已有 dist 也强制 npm install + npm run build
.\deploy-local.ps1 -Stop      # 停掉占用 8000 的进程（可重复执行）
```

- 前端与 `/api/*` 由**同一个进程**在 8000 端口托管，浏览器只开 `http://127.0.0.1:8000`。
- **新机器首次必须构建前端**：`wengu-web\dist\` 不进仓库，首次运行脚本会执行 `npm install` +
  `npm run build`（需 Node.js 18+）；也可在另一台机器按**同一个服务代码版本**构建后，把
  `dist\` 里的内容拷到目标仓库的 `wengu-web\dist\`，此后运行无需 Node（细节见 from-zero 形态 B）。
- **跑脚本前无需手设任何环境变量**：`PYTHONUTF8` 由脚本自己设（新建 venv 自带的旧 pip 会按
  本机 locale 解码含中文注释的 `requirements.txt`，中文 Windows 上报 UnicodeDecodeError）。
  **不要用 `2>&1` 或管道捕获脚本来判成败**——实测触发点在**合并发生的作用域**：外层以
  `$ErrorActionPreference='Stop'` 合并**子进程**的 stderr（`& powershell.exe -File 脚本 2>&1`
  这类 agent 外壳形态）会把原生命令的 stderr 升级成终止性错误，**即使 pip/alembic 实际成功**
  （2026-12-01 审核方假失败因果复现实证：pip 50 项全部满足、alembic 已升至 head，部署仍被判
  失败）；隔着子脚本边界的合并不触发（`& 脚本 2>&1`、点源、`*>&1` 五种形态实测不炸）。
  新脚本已内置 `Invoke-NativeText` 在脚本作用域内吸收 stderr，但外层合并形态仍可把整个子进程
  判死，故本条纪律不变：只看进程退出码与脚本自己 `throw` 的中文原因（如"后端依赖安装失败"）。
- **转录 JSON** 投 `<仓库>\wengu-api\data\inbox\`；运行时配置在 `<仓库>\wengu-api\data\app-config.json`。
- ⚠ **同机 Docker 正在跑时不要执行它**：`deploy-local.ps1` 会清理 8000 端口监听进程，被杀的是
  Docker 的端口转发，整套 compose 会不可达（`docs/STATUS.md` §7 第 25 条）。要换形态先 `docker compose stop`。
- 展开版：[`docs/deploy/from-zero.md`](./docs/deploy/from-zero.md) 的「形态 B」一节（含已有构建产物时
  免 Node 直接拷 `dist\` 的路子）。

## 3. 让 AI agent 代跑部署：完整提示词（整段复制即用）

适用豆包 / 千问办公 / WorkBuddy / Codex / Claude Code 这类**能读写本机文件、能跑终端命令**的 agent。
分级依据、红线由来与更多实证坑见 [`docs/deploy/agent-ops.md`](./docs/deploy/agent-ops.md)——那里是规则真源，
本节是它的可粘贴成品。

```text
你要在我这台 Windows 机器上部署/维护 wengu——本地优先的错题复习工作台，开源仓库
https://github.com/beiyunanpeng/wengu ，单家庭自托管，内核零云端模型调用。

【环境事实：自己取，不要猜，不要凭文档旧描述】
先跑下面这些，并把命令原文与输出一起回给我：
  git -C <仓库路径> log -1 --oneline
  git -C <仓库路径> describe --tags
  git -C <仓库路径> status --porcelain
  docker compose -f <仓库路径>\docker-compose.yml ps        （装了 Docker 才跑）
  curl http://127.0.0.1:8000/health
部署形态二选一，数据目录不同、绝不混：
  形态 A（Docker）：入口是仓库根 docker-compose.yml，没有 .ps1 包装；数据在 <仓库>\data\
  形态 B（免 Docker）：入口是仓库根 .\deploy-local.ps1；数据在 <仓库>\wengu-api\data\

【动作分级】
L0 只读（可自便，但每条都要回命令原文 + 输出）：git status / git log / docker compose ps|logs /
   alembic current / 只读查库（mode=ro）/ tailscale status / netsh 查端口保留段 /
   .\scripts\remote-check.ps1
L1 本机可逆写（可代跑，跑前先用一句话说清影响面）：家长区「备份」导出或
   python -m scripts.backup_cli、git fetch / git pull --ff-only、docker compose up -d --build、
   alembic upgrade head（随起服自动跑）、构建前端、改 <data_dir>\app-config.json
L2 必须我逐次点头才能做：.\scripts\restore.ps1（停机整库替换）、删除或改名 data\ 内文件、
   改生产库数据、停容器、杀端口占用进程、在同机 Docker 运行时执行 .\deploy-local.ps1
L3 禁止你执行：git push、打 tag、发 GitHub Release、在任何远端仓库发 issue 或评论、
   force-push、改写已推送历史、删除远端分支

【三条红线】
1. 家长 PIN、data\.session_secret、任何 API Key 一律不进对话、不截图、不写进仓库/日志/工单。
   自检只"判存在不回显值"：PowerShell 用 if ($env:X) {'set'} else {'missing'}，禁止 echo %X%。
   一旦明文出现在对话里，按已泄露处置并立即提醒我去平台重置。
2. 孩子的题面、卷面照片、学习记录都是个人信息，不要粘进任何云端对话或仓库文件；
   确需外部转录，按仓库 transcribe/README.md 的 §0 checklist 走，那是唯一被设计过的上云路径。
3. 不许自证通过。说"已完成/测试通过"无效，要给命令原文 + 完整输出 + 退出码；
   关键数字（迁移版本、测试条数、健康检查状态码）我会自己重跑核对。

【Windows 已知坑，直接照做，别自己试错】
- PowerShell 5.1 不认 &&：命令逐行执行，或用 ;
- 控制台是 GBK：中文经管道会乱码，Python 脚本里先 sys.stdout.reconfigure(encoding="utf-8")；
  中文提交信息一律 git commit -F <仓库外的 UTF-8 文件>，不要用 -m "中文"
- cmd 设环境变量是 set X=v（等号两边不能有空格、值不能带引号）；会话级变量不跨进程，
  注入后必须重启服务，改系统环境变量要重开终端
- 容器运行期间不要从宿主机写挂载里的 SQLite：只读可以（mode=ro），写会破坏 WAL/SHM；
  要写就走 docker exec 或 UI/API 正规入口
- 8000 有时落在 Hyper-V 动态保留段：用 netsh interface ipv4 show excludedportrange protocol=tcp
  取证，被保留就换 8100，不要反复重试同一个端口绑定

【交付要求】每条命令原文 + 完整输出 + 退出码；改动前列一次文件清单、改动后再列一次；
任何"我以为"的地方标成未核实，不要写成结论。

【停止条件】出现以下情况立即停下报告，不要自行绕过，也不要重试同一个写操作
（先只读对账再决定）：非快进合并、迁移报错、端口被占用、库文件被锁、测试失败、
盘上事实与本提示词不一致。

【本次目标】<填一件，例如：按形态 A 在 D:\wengu 起服务，确认 docker compose ps 两个服务
healthy 且 http://127.0.0.1:8000/health 返回 200>
```

## 4. 内外网访问：Tailscale（远程只认这一条路）

默认**只绑回环**（compose 的 `WENGU_BIND_ADDR` 与 Vite 的 `server.host` 都默认 `127.0.0.1`，
`deploy-local.ps1` 把单进程固定监听 `127.0.0.1:8000`），所以"手机直接打不开"是默认状态，不是故障。

**手机 / 平板**：装 Tailscale 客户端（iOS App Store / Android Play 或 F-Droid /
<https://tailscale.com/download>），用与家里那台机器**同一个账号**登录（即同一个 tailnet）。
不需要装 Docker、不改路由器、不做端口转发。

**家里那台机器**（Windows 11 / macOS 试用机走这条）：Docker Desktop 不支持 `/dev/net/tun`，
所以在**宿主机**装 Tailscale 客户端并登录同一 tailnet，再转发本机端口：

```powershell
tailscale serve --bg --yes 5173    # 形态 A（Docker，web=5173）
tailscale serve --bg --yes 8000    # 形态 B（deploy-local.ps1，web=api=8000）
tailscale serve status             # 显示 https://<主机名>.<tailnet>.ts.net 转发到哪个本机端口
```

- 首次报 `Serve is not enabled on your tailnet.` 并给出一个 `https://login.tailscale.com/f/serve?node=…`
  链接：**这不是错误**，是 tailnet 级的一次性开关（Serve 依赖 Tailscale 为 `*.ts.net` 自动签发 HTTPS
  证书的能力，默认关闭）。浏览器打开、登录同账号、点启用，再重跑上面两条；整个 tailnet 只需开一次。
- `--bg` 不能省（不带就在前台占住终端窗口）。关闭转发：`tailscale serve reset`。
- 手机浏览器打开 `https://<主机名>.<你的 tailnet>.ts.net` 即可；端口不是默认值时按你的实际端口转发。

**Linux / 群晖**（Docker 支持 `/dev/net/tun`）：启用 `docker-compose.yml` 里**注释块 A** 的 tailscale
sidecar，宿主环境变量给 `TS_AUTHKEY`（去 Tailscale 管理后台自建 auth key，**绝不提交进仓库**）；
`deploy/tailscale/serve.json` 已按 `tailscale serve` 官方格式写好（`AllowFunnel=false`，只走 tailnet）。
Docker Desktop for Windows / macOS 用上面的宿主机客户端（注释块 B 的路子），**不要**启用注释块 A。

**确认结果（只读脚本，可重复跑）**：

```powershell
.\scripts\remote-check.ps1                                # 形态 A
.\scripts\remote-check.ps1 -WebPort 8000 -ApiPort 8000    # 形态 B
```

它会打印 web/api 的实际监听地址、是否只绑回环、compose 端口映射、`tailscale status` 与
`serve status`、本机 `/health` 状态码，最后给一句判定：**仅本机可达**（默认）/
**tailnet 已转发** / **局域网可达**（多半是误设了 `WENGU_BIND_ADDR=0.0.0.0`）。脚本只读，
不打印 cookie 与密钥；对外分享输出前，请把 `tailscale status` 里的设备名与邮箱打码。

**红线**：不要把 5173 / 8000 暴露公网，也不要用 Cloudflare Tunnel / 公网反代 / Funnel 代替
Tailscale——那些属于公网暴露，**必须先有真鉴权与用户隔离，wengu 未支持**。同网段直连只在确有
需要时 `$env:WENGU_BIND_ADDR="0.0.0.0"; docker compose up -d`，用完改回：孩子区免登录，
家长 PIN 只防误入，不是安全边界。展开版：[`docs/deploy/mobile-access.md`](./docs/deploy/mobile-access.md)。

## 5. 仓库里的脚本与入口（一张表看清）

| 路径 | 用途 | 参数 / 用法 | 写盘？ |
|---|---|---|---|
| `docker-compose.yml`（根） | 形态 A 唯一入口：api + web + `./data` 卷 + tailscale sidecar 注释块 | `docker compose up -d --build --wait` / `ps` / `logs` / `down` | 起服时自动跑迁移（写 `<仓库>\data\`） |
| `deploy-local.ps1`（根） | 形态 B：预检 → venv/依赖 → 构建 dist → 迁移 → 单进程起服 | `-Rebuild` / `-Stop` | 是（含清 8000 端口监听进程） |
| `run-trial.ps1`（根） | 开发双进程试用（uvicorn 8000 + Vite 5173），**不分发** | `-Install` / `-Stop` | 是（含清 5173 与 8000） |
| `scripts/remote-check.ps1` | 可达性只读自检，输出三态判定 | `-WebPort`（默认 5173）/ `-ApiPort`（默认 8000）/ `-ComposeFile` | **只读** |
| `scripts/restore.ps1` | 停机整库恢复：校验 zip → 安全副本 → 替换 → 起服轮询健康检查 | `-ZipPath`（必填）/ `-DataDir` / `-ComposeFile` / `-Service` / `-HealthUrl` / `-HealthTimeoutSeconds` / `-SkipServiceControl` / `-SkipHealthCheck` / `-Force` | 是（L2，须你点头） |
| `wengu-api/scripts/backup_cli.py` | 命令行导出备份，与家长区「备份」页同一实现与轮转 | 在 `wengu-api` 目录内 `python -m scripts.backup_cli [--data-dir <路径>]` | 只读业务库，只写 `<data_dir>\backups\` |
| `wengu-api/scripts/`（其余） | seed / 词表 / 题库导入与上游对账等运维 CLI | 见各文件头注释 | 视命令而定 |
| `deploy/tailscale/serve.json` | Tailscale Serve 转发配置（`AllowFunnel=false`） | 由 sidecar 挂载 | 配置文件，不是脚本 |
| `Makefile` | 跨平台开发命令 | `make install-api` / `dev-api` / `dev-web` / `migrate` / `test` / `lint` / `up` / `down` / `backup` | 视目标而定 |

> 脚本目前分在仓库根、`scripts/`、`wengu-api/scripts/` 三处，**不是随手放的**：根目录两个 `.ps1` 用
> `$PSScriptRoot` 反推仓库根（`Join-Path $root "wengu-api"`），`wengu-api/scripts/` 的 CLI 依赖包内导入
> （`-m scripts.backup_cli` 的解析起点就是 `wengu-api`）；把它们并到同一个目录要同时改脚本取径、
> 前端可见文案与既有文档命令。本表按现状给准确路径，未移动前一律以本表为准。
