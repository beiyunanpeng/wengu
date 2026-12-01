# 用 AI agent 做部署与运维（豆包 / 千问办公 / WorkBuddy / Codex / Claude Code 等）

> 适用：你想让通用 AI agent（能读写本机文件、能跑终端命令的那类）替你完成 wengu 的
> 部署、升级、备份、排障动作。本文与 [`../../transcribe/README.md`](../../transcribe/README.md)
> 分工不同：那份讲**用 agent 转录错题**，这份讲**用 agent 运维这套系统**。
> 本文不复制任何第三方 agent 的 Skill 源码或提示词资产，只定义本仓库自己的边界与任务描述格式。

## 0. 一句话原则

**agent 可以替你敲命令，但不能替你担责任。** 凡是"做错能回滚"的，交给 agent；
凡是"做错回不来"或"会对外发声"的，必须你自己点头，一次一授权。

## 1. 动作分级（把这张表贴进你给 agent 的第一句话）

| 级别 | 动作 | 谁执行 | 说明 |
|---|---|---|---|
| **L0 只读** | `git status` / `git log` / `docker compose ps` / `alembic current` / 只读查库（`mode=ro`）/ `netsh … excludedportrange` / `winget show --exact` | agent 可自便 | 要求它把命令原文与输出一起回给你，不许只给结论 |
| **L1 本机可逆写** | 备份导出（`backup_cli` 或家长区备份页）、`git fetch` / `git pull --ff-only`、`docker compose up -d --build`、`alembic upgrade head`（随起服自动跑）、构建前端、改 `data/app-config.json` | agent 可代跑，**跑前先让它说明影响面** | 前提：先做备份这一步；`--ff-only` 失败就停，不许 rebase、不许强推 |
| **L2 需你确认的写** | 恢复整库（`restore.ps1`，会停机替换）、删除/改名 `data/` 内文件、改生产库数据、停 Docker 容器、杀端口占用进程 | **逐次点头** | 尤其：同机 Docker 在跑时不要让它执行 `deploy-local.ps1`（它会清理 8000 端口监听进程，杀到的是 Docker 的端口转发） |
| **L3 对外 / 不可逆** | `git push`、打 tag、发 GitHub Release、在他人仓库发 issue/评论、force-push、改写已推送历史、删除远端分支、把结论写进隐私/合规文档 | **只能你做，或明确授权后 agent 代做** | 授权要指向具体动作（"发这个 Release"），不是一次性批发 |

## 2. 三条红线（任何级别都适用）

- **密钥与凭据**：模型 API Key、家长 PIN、`data/.session_secret` 一律**不进对话、不截图、
  不写进仓库/日志/工单**。用截图给 agent 看配置时，先把密钥区域遮掉；
  一旦明文出现在对话里，**按已泄露处置，立即去平台重置**。
  自检只用"判存在不回显值"：PowerShell `if ($env:X) {'set'} else {'missing'}`、
  cmd `if defined X (...)`，禁止 `echo %X%`。
- **孩子的数据**：错题原文、卷面照片、学习记录都是个人信息（本项目受《个人信息保护法》
  《未成年人网络保护条例》约束）。**不要让 agent 把题面/图片粘进任何云端对话或仓库文件**。
  需要外部转录时走 [`../../transcribe/README.md`](../../transcribe/README.md) 的 §0 合规 checklist，
  那是唯一被设计过的上云路径。
- **不许自证通过**：agent 说"已完成/测试通过"不算数。要求它给**命令原文 + 完整输出 + 退出码**，
  关键数字（测试条数、迁移版本、行数）你自己重跑一遍核对。

## 3. 给 agent 的任务描述模板（复制改填即可）

> 本节是**规则真源**（分级与红线的定义在这里）。已经填好、可整段粘贴的成品在仓库根
> [`../../DEPLOY.md`](../../DEPLOY.md) 的「让 AI agent 代跑部署」一节；两处若不一致，**以本文为准并去修 DEPLOY.md**。

```
【目标】<一句话说清要达成什么状态，而不是"帮我弄一下">
【环境事实】OS：Windows 11；部署形态：Docker Compose / 原生 deploy-local.ps1（二选一，
  数据目录不同：`<仓库>\data\` vs `<仓库>\wengu-api\data\`，别混）；
  当前版本：先跑 `git describe --tags` 与 `git log --oneline -3` 自己取，不要猜。
【允许】L0 全部；L1 按顺序：<列出具体命令>
【禁止】L2/L3 未经我逐次确认不得执行；不许改生产库数据；不许 git push / 打 tag / 发 Release；
  不许把密钥、题面、个人信息写进文件或对话；不许为了让某个检查通过而修改检查本身。
【交付要求】每条命令原文 + 完整输出 + 退出码；改动前列文件清单、改动后再列一次；
  任何"我以为"的地方标成未核实，不要写成结论。
【停止条件】出现以下情况立即停下并报告，不要自行绕过：非快进合并、迁移报错、
  端口被占用、库文件被锁、测试失败、盘上事实与本任务描述不一致。
```

## 4. Windows 上反复踩到的坑（都是本项目实证过的，直接抄进任务描述）

- **PowerShell 5.1 不认 `&&`**：命令逐行执行，或用 `;`。
- **cmd 里 `set X = 'v'` 是错的**：等号两边不能有空格、值不能带引号，否则造出名字带尾空格、
  值带引号的无效变量（表现为 URL 请求必失败）。正确写法：`set X=v`。
- **会话级环境变量不跨进程**：注入后必须在 agent 自己的终端里重启服务；改"系统环境变量"
  要重开终端/重启 agent 才对已运行进程生效。
- **控制台是 GBK**：中文经管道会乱码，脚本里先 `sys.stdout.reconfigure(encoding="utf-8")`；
  中文提交信息一律 `git commit -F <仓库外的 UTF-8 文件>`，不要用 `-m "中文"`。
- **容器运行期间不要从宿主机写挂载库**：只读查库可以（`mode=ro`），写会破坏 WAL/SHM；
  要写就走 `docker exec wengu-api python -c "..."` 或 UI/API 正规入口。
- **端口保留段**：`8000` 有时落在 Hyper-V 动态保留段，用
  `netsh interface ipv4 show excludedportrange protocol=tcp` 一级取证；被保留就换 `8100`，
  不要反复重试同一个绑定。
- **`2>&1` 捕获部署脚本 = 假失败制造机（触发点在合并的作用域）**：PowerShell 5.1 下
  `$ErrorActionPreference="Stop"` 时，**外层以 Stop 合并子进程 stderr**（`& powershell.exe -File
  脚本 2>&1` 这类 agent 外壳形态）会把原生命令的 stderr 升级成终止性 `RemoteException` /
  `NativeCommandError`——**即使 pip/alembic 实际成功**（2026-12-01 审核方因果复现：pip 50 项
  全部满足、alembic 已升至 head，部署仍被判失败）；隔着子脚本边界的合并不触发（`& 脚本 2>&1`、
  点源、`*>&1`、`-File` 外层重定向五种形态实测不炸）。agent 取证外壳恰好多属前一种。
  根目录两个启动脚本已改用仓内 `scripts/remote-check.ps1` 同款 `Invoke-NativeText`
  （临时放宽 + `finally` 还原，只按 `$LASTEXITCODE` 判成败），在脚本作用域内吸收 stderr；
  但**外层合并仍可把整个子进程判死**。agent 侧仍应**只看退出码与脚本 `throw` 的中文原因**，
  不要"stderr 有内容"就判失败。
- **新建 venv 自带的旧 pip 会按 locale 解码 `requirements.txt`**：该文件无 BOM、含中文注释，
  中文 Windows（cp936）上旧 pip 会 `UnicodeDecodeError`；`deploy-local.ps1` 已在首次 pip 前
  自设 `PYTHONUTF8="1"`，父终端不必手设。**该现象随 pip 版本而变**——新版 pip 已强制 UTF-8
  读取（本机 `pip install --dry-run --no-index -r requirements.txt` 在默认 locale 下不报错），
  所以**不要用"我这边不报错"来判定别人机器没坏**，也别据此删 `requirements.txt` 的中文注释。
- **`deploy-local.ps1` 会清理 8000 端口监听进程**：同机 Docker 在跑时执行它，被杀的是
  Docker 的端口转发，会连带整个 compose 栈不可达（见 `docs/STATUS.md` §7 第 25 条）。

## 5. 验收：让 agent 把证据摆出来，你再抽查

| 你要确认的 | 自己跑一下（只读） |
|---|---|
| 迁移真的落刀了 | `docker compose exec api alembic current`，或只读查 `alembic_version` |
| 代码版本对得上 | `git log -1 --oneline`、`git describe --tags` |
| 服务真的健康 | `curl http://127.0.0.1:8000/health` |
| 备份存在且可校验 | `data\backups\` 里最新 zip 的文件名与 sha256，抄进你的运维记录 |
| 改动没越界 | `git status --porcelain` 与 `git diff --name-only`，逐行看你没授权的文件有没有出现 |

**抽查比信任便宜**：上表五条花不了两分钟，而一次"agent 顺手改了别的文件"通常要半天才被发现。

## 6. 出错了怎么办

1. **先停，不要重试同一个写操作**——写失败（超时 / 502 / 中断）时结果未知，先用只读命令
   对账服务端或磁盘上到底生效了没有，绝不盲目重放。
2. 回滚路径：`scripts/restore.ps1 -ZipPath data\backups\<你的备份>.zip`（停机整库替换，
   替换前会把当前 `data/` 另存到 `backups/pre-restore-<时间戳>/`）。
   两个已知坑：备份包里没有的可选目录会被**置空而非合并**；`data/.session_secret` 不在包内，
   恢复后家长区需要重新输入 PIN。
3. 如果 agent 改了治理文档（`docs/STATUS.md`、`TICKETS.md` 等）而你不认可：
   直接 `git diff` 看它动了什么再决定回退——不要让它"自己解释自己"。

## 7. 与本项目施工流的区别

- **施工票**（加功能、改代码）走 `TICKETS.md` + `docs/tooling/qoder-build-plan.md` 的投单块：
  一张票一个分支一个 PR，验收要跑测试与变异复验——那是给**代码变更**用的。
- **本文的运维任务**不进工单系统：一次一个动作、一条命令一条证据、L3 逐次授权即可。
- 两者共同点只有一条：**结论必须能被命令与输出复现，不接受自证通过。**
