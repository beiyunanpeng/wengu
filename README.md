# wengu · 温故
> English version: [README-en.md](./README-en.md)（中文为准）

> **本地优先的错题复习工作台（AI 转录为可选外挂）**，面向中国初中家庭、每个家庭自托管自己的一份：**不判真实作业、不生成讲解、内核零模型**。闭环：已批改错题转录归集 → 错因/知识点分类 → 跨科复习调度 → 每日任务 → 家长复盘。
> 不是又一个拍照答疑 App——那部分现成工具够好了。**wengu 做的是个性化错题闭环**，每个家庭部署自己的一份，数据默认只留在本机（唯一例外：你主动启用的外部转录，见 [`PRIVACY.md`](./PRIVACY.md)）。

**A local-first mistake-review workbench for Chinese junior-high families (AI transcription as an optional add-on)** — no grading of real homework, no generated explanations, zero-model core: confirmed mistake intake → knowledge tagging → cross-subject spaced review → same-type quizzes → parent dashboard. Every family runs their own instance; data stays local by default (the optional external transcription step is documented in [`PRIVACY.md`](./PRIVACY.md)).

> 内部代号 StudyDesk。许可分层：**代码 MIT**（[`LICENSE`](./LICENSE)）+ **数据 CC BY-NC 4.0**（[`LICENSE-data.md`](./LICENSE-data.md)，**限个人非商用**；整体不称 OSI 开源软件）。知识点树与题库 seed 数据来自 [`cn-math-taxonomy`](https://github.com/xiaoyang111222/cn-math-taxonomy)（作者 Aifeng），详见 [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md)。

---

## ✨ 核心闭环

- 📥 **卷面批改外移**（孩子在纸上红笔批改 + 订正；外部 agent 整页拍 → 按版本化模板转录 → `data/inbox/` 监听导入）
- 📕 **错题归集**（核对页人工确认后才入本；错题表唯一写入路径，不设独立录入任务）
- 🏷️ **错因建议 + 孩子确认**（外部 agent 给建议，确认值与建议值分来源存储；知识点 = 粗粒度预置 seed + 细粒度受控生长）
- 🔁 **复习调度**（固定阶梯 + 掌握度自适应间隔 + 抗挫败三规则；FSRS 留接口）
- 📝 **同类题考核**（到期自动推题或家长手动组卷，答案钥匙来自题库，**代码判分**）
- 📖 **卷面订正回放**（系统不生成讲解、不调模型；拿不准的题在系统外问豆包/家长）
- 📅 **优先级日队列 + 番茄钟**（自动生成，课表/日历为约束层）
- 👀 **观察复盘型家长看板**（孩子见同一份；两角色 + 本地 PIN，非遥控监控）
- 🔥 **极简打卡**（当天做过任一题即点亮；答错也算，streak 从事实现算、不入库，无积分/徽章）

## 🚫 明确不做（反过度工程）

信奥判题 infra · AI 凭空编数理化题 · 口语 ASR · 时间块排课日程 · 实时监控/锁屏 · **公网 Hosting 多租户账号体系** · 云 GPU 跑模型 · 微服务/Redis/外部 MQ/向量库/K8s · 默认 Postgres · 积分徽章 · 产品内引入 LangGraph/CrewAI/AutoGen 等 agent 框架。

## 🛠 技术栈

| 领域 | 选型 |
|---|---|
| 后端 | Python 3.11+ · FastAPI · async · 模块化单体 |
| 数据库 | SQLite + WAL · SQLAlchemy 2 · Alembic 迁移 |
| 前端 | React 19 · Vite · TypeScript · Mantine · KaTeX |
| 内核 | **零模型**：后端不调用任何云端 VLM/OCR/文本模型，无 provider 抽象、无模型审计表 |
| 判分 | 系统只判自造同类题：运行时 `judgeAnswer` 归一化比对；**AST 白名单沙箱跑 `verify`**（题库入库时） |
| 部署 | Docker Compose 一键起（形态 A）；Windows 免 Docker 单命令、单进程托管（形态 B）；端口默认只绑回环；远程访问 **Tailscale（tailnet 私有网）** |
| 分发 | 代码开源（MIT）+ 数据 CC BY-NC 4.0，**每个家长自托管自己的一份**（单用户实例） |

## 🚀 快速开始（两种家庭部署形态）

> 只想照着命令走、不想读长文：看 [`DEPLOY.md`](./DEPLOY.md)（含让 AI agent 代跑的完整提示词，
> 以及手机/平板远程接入的 Tailscale 步骤）。下面是每种形态的最小命令。

### 形态 A：Docker Compose（跨机部署）

**前置**：Docker Desktop（[官网](https://www.docker.com/products/docker-desktop/)）+ 至少 2 GB 空闲内存。

```bash
git clone https://github.com/beiyunanpeng/wengu.git
cd wengu
cp wengu-api/.env.example wengu-api/.env   # 可选；v2.5 零模型通常无需任何 Key
docker compose up -d --build --wait
# 前端：http://localhost:5173（默认只绑回环；手机/平板远程见 docs/deploy/mobile-access.md）
# 后端健康检查：http://localhost:8000/health
# 外部 agent 转录 JSON 投递目录：./data/inbox（宿主侧）
```

### 形态 B：Windows 原生单进程（免 Docker）

**前置**：Git + Python 3.11+；已有前端构建产物时不需 Node.js/npm。在仓库根目录的 PowerShell 执行：

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\deploy-local.ps1
```

脚本自动准备 venv 与后端依赖、构建或复用前端、迁移数据库，并启动一个监听
`http://127.0.0.1:8000` 的 uvicorn 进程；该进程同时托管 `/assets/*` 与 SPA 深链，不需要 Vite。
`-Rebuild` 强制重建，`-Stop` 停止服务（均可重复执行）。

缺少 `wengu-web\dist\index.html` 时需 Node.js 18+。家长可在另一台机器按**同一服务代码版本**
构建后，把 **dist 目录里的内容**拷到目标检出的 `wengu-web\dist\`（不要形成 `dist\dist`）；
不要拷 `node_modules\`，服务代码升级后必须重新构建并替换 dist。dist 已 gitignore，
**不要提交构建产物**。

> **双库陷阱不变**：形态 B 数据在 `wengu-api\data\`，形态 A 数据在仓库根 `data\`，不是同一份库。
> 切形态前先备份，并按 [`docs/deploy/from-zero.md`](./docs/deploy/from-zero.md) 核对数据目录；
> 不要靠复制运行中的 SQLite 文件迁移数据。

首次打开会看到**设置向导横幅**：家长解锁后可查看学科 seed 覆盖、设置每日复习/背诵上限，
完成后横幅消失；孩子区不需要填任何个人信息。

> 想按顺序一次走完「选形态 → 起服务 → 先备份 → 手机连上 → 录第一条错题」，含每步的期望输出与
> 连不上时的二分定位，见 [`docs/deploy/from-zero.md`](./docs/deploy/from-zero.md)。

> 若 `8000` 被系统保留（Windows Hyper-V 常见），改用：
> `WENGU_API_PORT=8100 docker compose up -d --build --wait`（PowerShell: `$env:WENGU_API_PORT=8100; docker compose up -d --build --wait`）。

> **默认只绑回环**：api/web 都发布到 `127.0.0.1`，同网段设备默认访问不到。要让同 Wi-Fi 的设备直连须显式
> `WENGU_BIND_ADDR=0.0.0.0`（自担风险，孩子区免登录）；手机/平板远程请走 Tailscale，
> 见 [`docs/deploy/mobile-access.md`](./docs/deploy/mobile-access.md)，不要靠开 `0.0.0.0`。

> 国内网络建议在 Docker Desktop → Settings → Docker Engine 配置 registry mirrors（如 `https://docker.m.daocloud.io`），否则拉取基础镜像会很慢或失败。API 镜像构建默认走清华 pip 源，可用 `--build-arg PIP_INDEX_URL=...` 覆盖。

> **查库先停 API；备份走内置导出**：Docker Desktop 的共享挂载下，容器运行期间从宿主机用 SQLite 读写 `data/wengu.db` 会让容器侧 WAL/SHM 失效，可能丢失尚未 checkpoint 的写入（已实测）。家长区「备份」页的导出用 `VACUUM INTO` 生成一致性快照，**服务运行中可安全执行**；手工整目录拷贝 `data/` 仍必须先 `docker compose stop api`；容器运行中查库请走 `docker exec wengu-api python -c "..."`。

### 本地开发（不用 Docker）

```bash
make install-api     # 创建 wengu-api/venv（Python 3.12）并装依赖
make upgrade         # 建/升级 SQLite 到最新迁移
make dev-api         # http://localhost:8000/health
# 另开终端
make install-web     # npm ci
make dev-web         # http://localhost:5173
```

`make test` / `make lint` / `make migration-test` 分别跑测试、ruff、迁移回退测试。
`run-trial.ps1` 保留为开发者双进程试用入口（uvicorn 8000 + Vite dev 5173）；家庭部署请用上面的
`deploy-local.ps1` 单进程形态。
Windows 上若 `make` 不在 PATH，重开终端或安装 [GNU Make](https://winget.run/pkg/ezwinports/make)（`winget install ezwinports.make`）。

> **`make dev-api` 默认只监听 `127.0.0.1`**（与 Docker 口径一致）：同网段手机/平板默认连不上。
> 确需局域网调试时用 `make dev-api HOST=0.0.0.0`，**这是临时调试开关，不是远程访问方案**——
> 孩子区免登录，暴露到局域网等于免鉴权；远程请走 Tailscale（见
> [`docs/deploy/mobile-access.md`](./docs/deploy/mobile-access.md)）。端口仍可用 `PORT=8100` 覆盖。

## 📦 当前进度

- ✅ **P1-0 Repo 骨架**（2026-10-24）：FastAPI `/health` + SQLite WAL + Alembic 基线 + React 空壳（Mantine + KaTeX）+ Docker/CI；`docker compose up` 双服务 healthy 已实测。
- ✅ **P1-1 数据模型 + 事件溯源/幂等 + seed 装载**：事实表、只追加 `learning_events`、确定性重算、`cn-math-taxonomy` 初中子集 seed 与教材包机制。
- ✅ **P1-5 判分纪律（v2.5 收口）**（2026-10-29）：真实作业不在系统内判分/讲解（外部红笔批改 + 转录导入）。系统只判**自造同类题**：`judgeAnswer` 确定性归一化（NFKC、有理数精确、多答案分隔、坐标/单位别名/带分数/acceptableAnswers），运行时不 `eval`；`verify` 仅在题库入库时过 AST 白名单沙箱。
- ✅ **P1-6 保守入本 + 两级标签 + 派生表**（2026-10-25）：只有孩子/家长确认或申诉 `wrong` 才建错题；`category` + `concept` 受控生长；`practice_records` 隔离；复习策略纯函数（不落库、不排期）。
- ✅ **P1-7a 复习排期（用户触发，v2.5 考核优先）**（2026-10-29）：确认错题自动排首次复习、完成排下一次、连续答对毕业；到期队列按主考点推**同类题考核**（附题目/seed，不下发答案），该知识点无题则退回**原题重做（自评）**并标 `bank_gap`；覆盖偏薄（物理）仍出题只给提示；完成自评记 `student_self`、到期考核由服务端判 `system_quiz`，双来源计入掌握度（P1-11 起考核提交走独立 `/quiz` 端点）；状态从事件重放推导，幂等键防重复。
- ✅ **P1-9 最小 Web UI（v2.5 五页）**（2026-10-29）：**导入**（inbox 路径/单批上限说明 + 家长手填最小表单）/ **核对**（题目·错答·正答三栏并排 + 错因确认 + 多知识点挂载 + 主考点 `primary_topic_id`；确认成功后"待确认 N 条"即时递减）/ **错题本** / **复习考核**（到期三态：同类题作答·服务端判分 / 纸上自评 / 原题重做，另有手动组卷）/ **讲解位**（默认收起，展开只回放卷面订正与标签，不调模型）。孩子与家长看同一份界面；数学 KaTeX 渲染。旧采集/批改/讲解页已在 P1-12 随视觉栈一并删除。
- ✅ **v2.5 批改外移 + 核对页入本（批次①②③）**（2026-10-29）：外部 agent 整页拍 → 按版本化模板转录已批改错题 → `data/inbox/` 监听导入 → **核对页三栏回显（题目/错答/正答）一键确认入本**；缺正答 / 占位符的草稿不能转正；主考点与错答可空（无主考点只做原题重做自评、不排同类题考核）；建议值与确认值分来源存储；新增"练习记录"页独立回看同类题考核与变式加练（不进错题本、不排复习）。
- ✅ **P1-10 题库检索引擎**（2026-10-29）：`cn-math-taxonomy` 题库以 JSON 随仓库分发、运行时载入内存倒排（不进 SQLite）；P5-10 起**全量 7431 题**（小学 1800 / 初中 2803 / 高中 2828；数学 3459 / 英语 2896 / 物理 1076）；`find_same_type(primary_topic_id, seed)` 同知识点 + mulberry32 固定种子取 1 题、可 `replay()`；无题知识点返回空并标 `bank_gap`（语文/化学），覆盖偏薄按学科总量标 `thin`（全量收录后各学科均不低于阈值）；每题 `verify` 装载时过 AST 沙箱，纯数值矛盾拒载；题干/选项内联 SVG 白名单净化。（2026-11-19 P5-16 括注：题库已扩至 **14375 题 / 10 学科**，语文/化学已有题、不再是缺口学科；SVG 改**构建期净化 + 装载期验哈希**，见下方 P5-16 条。）
- ✅ **P1-11 同类题考核闭环**（2026-10-29）：到期推考核 / 家长手动组卷（选知识点 → 出 1..N 题）；客观/短答在页面作答、**服务端 `judgeAnswer` 判分**后写 `attempts`（`source=system_quiz`），客户端 `correct` 一律忽略；解答大题/依赖题图降级"纸上做 → 自评"（`student_self`）；题面只下发题干/选项/题型/配图 + 质量标签，**绝不下发答案/解析/verify**；考核结果计入该知识点掌握度、可整表清空、**不新建错题本条目**。
- ✅ **P1-12 零模型收口（删除票）**（2026-10-30）：整条"模型在环"旧链路退役——系统内视觉栈（采集上传 / OCR 切题 / VLM 提取）、`ai_gateway`、provider 适配层与 mock、讲解服务、HTTP 模型判分端点、`model_runs` / `ai_jobs`（迁移 **0013** DROP，可逆）、`llm_prompts/` 与只服务旧链路的评测脚本；前端删除采集 / 批改 / 讲解三页及其 API 类型。保留 `services/grading.py`（intake 依赖）、`judge/`、题库/组卷/复习/inbox/intake 全链。三绿 + 端到端实跑（导入 → 监听 → 核对入本 → 到期三态 → 手动组卷）通过。
- ✅ **P1-6 作废 / 撤销作废入口**（2026-10-30）：`POST /api/mistakes/{id}/void|unvoid` 只翻 `status` + 追加 `mistake_voided` / `mistake_reactivated` 事件（幂等键防重复），不删版本/事件；作废退出活跃列表与到期队列，撤销后未完成排期自然回到队列，历史复习作答仍按现状计入掌握度；错题详情页提供"作废/撤销作废"按钮。
- ✅ **P2-2 番茄钟执行（计时器，不是规划器）**（2026-10-31）：复习页每日队列第一项可“开始专注”——**纯前端 25 分钟倒计时**，可取消（不打点），自然完成或手动“完成”才写一条 `pomodoro_completed` 事实事件（`POST /api/pomodoros`，幂等键按 `started_at`，时长钳制 5–120 分钟，错题可空）。看板与复习页头部显示“今日番茄 / 本周专注”（`GET /api/dashboard` 新增 `pomodoros_today`、`focus_minutes_this_week`，从事件现算）。**不规划、不排程、不自动连跑、不做后台计时或通知**；番茄**不计入掌握度、不计入打卡 streak、不进错题本、不完成复习任务**。无新表/无迁移（head 仍 0015）。
- ✅ **P2-3 课表/日历约束层**（2026-10-31）：导航第 7 项「课表/日历」——家长解锁后录**每周课表**（一节一科，`weekday` 1–7 + `period` 1–12，不做 A/B 周）与**日历硬事件**（考试 / 竞赛 / 请假 / 其它，默认显示今天起 30 天），孩子只读同见；日队列页与看板头部显示“今日课程 + 未来 7 天硬事件”。**唯一影响队列的规则**：日历上今天有 `kind='exam'` 事件时，复习上限按 `exam_day_limit_factor`（`config/app-config.json`，默认 1.5、热生效、200 收口）临时放大，复习页显示提示；竞赛/请假不放宽。**不自动排课、不做时间块、不做考试科目↔知识点重排序、不做冲突检测、不从课表生成任务**；写端点全部挂 `require_parent`（未解锁 403）。迁移 **0015**（可逆）新增 `timetable_slots` + `calendar_events`。
- ✅ **P2-1 日队列（收窄口径：只组织到期复习/考核）**（2026-10-31）：`GET /api/reviews/due` 仍是纯查询，新增每日上限 `daily_review_limit`（`config/app-config.json`，默认 10、改文件即热生效、缺失回退默认）与 `due_total / returned / today_completed / daily_limit` 字段；超限项不返回只计数，排序严格“逾期 `due_date` 升序 → 今日，同组 `mistake_id`”。前端复习页显示“今日任务 x/y 完成”与“其余 M 项顺延（明天还在，不会丢）”，顺延不惩罚、不加重做、不做漏打卡焦虑 UI。背诵铺底 / 作业 deadline / 硬事件抬权重 / 时间块排课本轮未做（依赖 P2-3 与 P3）。
- ✅ **P2-6 极简打卡**（2026-10-31）：看板新增“每日打卡”卡——今日已打卡 / 今天还没打卡、连续 N 天、最长 N 天、累计学习天数、近 30 天日历条，沿用已有掌握度曲线。当天有任一作答事件（复习或自造同类题考核）即打卡，**答错也算**；学习日优先 `completed_on`（本地日期），缺失回退 `occurred_at`；今天缺席但昨天有 → 锚昨天不清零，连续两天缺席才归零。streak **绝不入库**、每次现算，只做习惯展示、不用于学习效果结论；无手动签到按钮、无写库路径、无积分/徽章/等级，孩子与家长看同一份。
- ✅ **P2-5 家长看板（观察复盘型）**（2026-10-30）：`GET /api/dashboard` + 前端 **看板** 页（导航首项），纯只读确定性统计——错题存量（活跃/已作废/未挂考点）、按知识点与学科的薄弱分布、掌握度总览 + 逐 concept + 近 30 天曲线（可调 1–90）、今日/逾期/合计到期、本周完成复习、毕业总数与本周毕业、`bank_gap` 知识点清单、申诉与作废/撤销计数、事件统计。全部从事件与排期现算、与 `recompute` 一致；端点只有 `GET`、不出网、不调模型，孩子与家长看同一份；无推送/锁屏/问责、无积分徽章。
- ✅ **P2-4 两角色 + 本地家长 PIN**（2026-10-30）：孩子区免 PIN；导航右侧"家长区"入口首次引导设置 PIN（4–8 位数字或 6–20 位字符），以 scrypt 哈希存 `user_role.pin_hash`，解锁后签发 HMAC 签名 cookie（12h）。受保护操作：**作废/撤销错题、题库导入/审核/修订（编辑+软作废）、手动组卷**；导入、核对确认、到期复习、考核、错题本与看板只读不受影响。连续 5 次错误锁 60s。**PIN 只防误入，不是安全边界**；公网暴露仍须真鉴权与隔离或走 Tailscale。会话密钥取 `WENGU_SESSION_SECRET`，缺省首启生成到 `data/.session_secret`。
- ✅ **P2-7 错题四区块 / 练习卷打印导出**（2026-10-31）：错题本“导出打印”与复习页组卷“导出练习卷”打开**无导航壳的打印视图**，用浏览器“打印 → 另存为 PDF”（零 PDF 库、零服务端文件）。错题按知识点分组、每题四区块（①原题 ②孩子作答 ③订正正答 ④错因批注，公式走 KaTeX），支持知识点/错因/日期筛选，空结果显示提示；练习卷只含题干与选项，**默认不下发答案**，末页“家长答案页”需家长解锁、单独分页、可不打印。A4 分页（知识点组另起页、题卡不跨页），入口自动携带当前筛选与 `seed` 以保证重印同一张卷。
- ✅ **P3-1 家长录题（真题入库流水线）**（2026-10-31）：家长拍**空白真题 / 教师版** → 外部 agent 按新模板 `doubao_bank_transcribe_v1` 转录 → `data/inbox/` 监听导入到 `bank_drafts` → **家长「题库审核」页逐条确认** → 写入 SQLite `problem_bank`（**不写 seed JSON**）；家长手填表单兜底。**红线：模型不得自行解题生成答案**——模板只在照片明确含答案时转录 `answer`，否则留空由家长补填，缺答案一律拒绝入库。入库统一过 AST `verify` 白名单沙箱（拒绝 `__import__`/赋值/属性访问与纯数值矛盾）、choice 答案必须命中选项、`topic_id` 必须存在于知识点 seed，入库题固定标 `unaudited=true` / `blind_verified=false`。审核与手填端点全部挂 `require_parent`（未解锁 403），孩子区导航不可见。迁移 **0016**（可逆）新增 `bank_drafts` 并给 `problem_bank` 补 `topic_id/question_type/difficulty/choices_json/figure/hide_choice_text/percent`。**P3-1b**：入库题已合并进运行时检索池，参与到期考核与手动组卷；seed 文件仍只读，旧记录跨池 `replay` 显式失败、绝不静默换题。**P3-1c**：`/bank` 页新增「已入库题目（可修订）」区——可按状态/考点筛选、行内编辑（合并后重跑同一套审核闸门）、作废/撤销作废；作废按钮只把题移出检索池（`status=voided`），**不物理删除、不改写历史 attempts/事件/排期**；编辑不改 `external_id`，内容修订不回溯。迁移 **0017**（可逆）给 `problem_bank` 补 `status` + `updated_at`。
- ✅ **P3-8 家长自建章级 seed（语文/化学空 seed 起步）**（2026-10-31）：家长解锁后导航新增「学科 seed」页，按语文/化学录教材章级知识点（语文 `cnl_` / 化学 `cnc_`，40–80 点即止，不做细粒度树）。**JSON 文件是唯一真源**（`<data_dir>/seeds_local/topics_<学科>.json`，同目录 tmp + `os.replace` 原子写、重启后按文件恢复），SQLite `knowledge_seed` 只是装载副本。装载器按 `仓库 seed → seeds/local → data/seeds_local` 多源合并、按 id upsert 幂等；id 冲突拒绝、坏文件只告警不阻塞服务，本地行固定 `source='local'` / `unaudited=true` / `blind_verified=false`。**id 永不复用**：同目录 `_id_counters.json` 单调记录已发放最大序号（删除不回退），装载器/导出脚本跳过下划线开头文件。语文/化学错题从此可挂主考点、题库可挂 `topic_id`，到期考核与手动组卷闭环打通；删除知识点会同步移除文件与行、解绑错题/题目（置 NULL，历史不动）并在确认框显示受影响计数。导出脚本同步合并 local 源，转录模板的 `suggested_topic_id` 可选到语文/化学点。**无迁移**。（2026-11-18 P5-15 括注：本条为当时的事实记录；上游此后已含语文/化学，本地自建命名空间已统一为 `loc_` 单前缀，见设计文档 §19-G-3 与 AGENTS §3 的推翻标注。）
- ✅ **P3-2 主动加练变式**（2026-10-31）：错题详情新增「加练同类题」——按错题主考点从**运行时题池**（seed + 家长题）固定种子抽 1–10 题，可重放且**绝不下发答案**；客观题服务端 `judgeAnswer` 判分，解答/依赖图题在纸上完成后自评。**加练结果只写 `practice_records`（`kind='variant'`）**：不写 attempts、不产生作答事件、不新建错题、**不影响掌握度/复习排期/打卡**，可整表清空；无主考点或该点无题时入口置灰并提示「该知识点暂无同类题」，不报错、不硬凑。**P3-2d**：提交按 `(topic_id, seed, question_id)` 幂等——同卷重复提交不新增行、响应 `reused=true` 并回看已有作答；不同 seed 各自成行；迁移 **0018**（可逆）补 `topic_id`/`seed`/`dedup_key` + 部分唯一索引，旧 NULL 行不受影响；`GET /api/practice` 可按组过滤，练习记录页按「这一组」展示。`/api/practice/*` 全部孩子区免 PIN；「练习记录」页新增「变式 / 加练」tab 与带二次确认的清空按钮。
- ✅ **P3-3a 英语背诵（家长手填 + 记忆阶梯自评）**（2026-11-03）：导航新增「英语背诵」页——孩子在今日卡片上点**记得 / 没记住**完成自评，家长解锁后可新增/编辑/退役条目。阶梯复用 `MEMORY_LADDER=(1,3,7,14,30)`：**记住进一档、没记住保持当前档（不倒退）**，到期日从实际自评日起算，最高档再记住即毕业（条目保留）。每次自评追加一条 `recitation_reviewed` 事件（幂等键 `recitation:{item_id}:{reviewed_on}`，同日重复不产生第二条事实）；**背诵条目不是错题**：不写 `mistakes`/`mistake_versions`/`attempts`/`review_schedules`，不计掌握度。到期队列按热配置 `daily_recitation_limit`（默认 5、上限 20）截断，复习页在考核任务之后显示入口卡片；看板新增「今日背诵 x/N」。打卡口径同步显式扩展为“当天有学习动作”（只背诵也算）。迁移 **0020**（可逆）新增 `recitation_items` + `recitation_reviews`。
- ✅ **P3-3b 教材词表批量导入（CSV / TSV）**（2026-11-03）：「英语背诵」家长区新增批量导入——文件选择或粘贴文本二选一，服务端解析后逐行报告。首个非空行含 TAB 按 TSV、否则按 CSV（stdlib `csv`，支持引号转义与引号内换行）；可选表头、空行与 `#` 注释跳过；`prompt` 必填、`answer`/`unit` 可选。限额：单次 ≤500 行、≤256KB、`prompt ≤200`/`answer ≤500`/`unit ≤40` 字符，超限整批 422 并指明行号；编码只收 UTF-8（BOM 可带，Excel 请用「CSV UTF-8」导出）。重复行（`UNIQUE(subject,prompt)`）与坏行只进报告、**不阻断好行、不覆盖已有条目**；同一份文本重复提交全部报重复、不产生第二条数据。`POST /api/recitations/import` 挂 `require_parent`。**无迁移、无新依赖**。
- ✅ **P3-3c 从错题抽词（候选视图 + 家长勾选入库，零迁移）**（2026-11-03）：「英语背诵」家长区新增「从错题抽词」——从 **active 英语错题当前版本题面**现算候选词（正则 `[A-Za-z][A-Za-z'-]+`、小写、去尾 `'s`、长度 ≥2），去掉硬编码英文停用词（80 词起步集，按试用反馈增删、不做配置化）与**已在背诵池的同词（active/retired 都算已有，不区分大小写）**，同一题内重复只计一次，按「出现错题数」降序、同数按字母升序取前 50。家长勾选后批量入库，逐条报告重复/坏词；**`answer` 一律留空，不自动配释义、不翻译**；成功后可按本批 ids 逐条退役（无新撤销端点）。候选**每次现算**、无后台任务、无定时同步，**必须家长勾选才入库**。`GET /api/recitations/candidates` 与 `POST /api/recitations/candidates/batch` 均挂 `require_parent`。**零迁移、零新依赖**，抽词不改动 `mistakes`/`mistake_versions`/`attempts`/`review_schedules`。
- ✅ **P5-2 备份 v1（导出一致性快照 + 停机恢复）**（2026-10-31）：家长区新增「备份」页——`VACUUM INTO` 一致性快照 + `uploads/`、`seeds_local/`、未处理 `inbox/` 打成 `data/backups/wengu-backup-<时间戳>.zip`，附 `manifest.json`（各文件 sha256、alembic 版本、表计数），只保留最近 10 份；导出全程只读业务库、不写任何表。恢复走 [`scripts/restore.ps1`](./scripts/restore.ps1) + [`docs/deploy/backup-restore.md`](./docs/deploy/backup-restore.md)：停服 → 安全副本 → 整库替换 → 起服核对，**不做运行中热恢复**。三个端点全部家长 PIN 保护，下载名做路径遍历防护。
- ✅ **P5-1a 配置持久化修复 + 家长配置端点**（2026-11-04）：修掉 **Docker 形态下运行时配置永远读不到**的缺陷（旧逻辑读 `PROJECT_ROOT/config/app-config.json`，容器里 `PROJECT_ROOT=/` 而该目录既未 COPY 也未挂载，三个参数静默走默认）。解析顺序改为 `WENGU_APP_CONFIG` → **`<data_dir>/app-config.json`**（Docker 即 `<仓库>/data/app-config.json`，**随 data 卷持久、无需额外挂载**）→ 仓库根 `config/app-config.json`（原生老用户**只读兼容回退**，`GET /api/config` 返回 `legacy` 与迁移提示，**不自动搬运/删除**）；写入一律落 data_dir（同目录 tmp + fsync + `os.replace` + 进程内锁）。新增 `GET/PUT /api/config`（均 `require_parent`）：GET 返回生效值 + 每项来源 + 读写路径 + 兼容提示；PUT 只收 `daily_review_limit 1..200` / `daily_recitation_limit 1..20` / `exam_day_limit_factor 1..3`，非法 422 **不写盘**、未知键与布尔值拒绝，改完不重启即生效。备份包纳入 `<data>/app-config.json`（manifest 记 sha256），`restore.ps1` 同步替换。**无迁移、无新依赖；`/setup` 向导 UI 归 P5-1b**。
- ✅ **P4-1 默认只绑回环 + Tailscale 可达性**（2026-11-04）：Docker 的 api/web 端口默认只发布到 `127.0.0.1`（`WENGU_BIND_ADDR` 可覆盖），原生 Vite 的 `server.host` 同步改回环；新增 `deploy/tailscale/serve.json`（官方 `TS_SERVE_CONFIG` 格式、`AllowFunnel=false`）与分平台 Tailscale 说明（Linux/群晖 sidecar；Windows/macOS 宿主机 `tailscale serve`）；新增只读 `scripts/remote-check.ps1` 与手机/平板接入指南。远程访问口径统一为只认 tailnet，无迁移、无新依赖。
- ✅ **P4-1b 部署面命令体检**（2026-11-05）：删除死 `make backup` 目标与 `.PHONY` 里无规则的 `restore`（备份唯一入口仍是家长区「备份」页导出）；`make dev-api` 默认只绑 `127.0.0.1`，局域网调试用 `HOST=0.0.0.0` 显式覆盖；`make lint` 加 `--no-cache`；修 `seeds/README.md` 的 `--src` 层级与 `make help` 文案；清理 `docs/manuals/` 空骨架。无迁移、无新依赖。
- ✅ **P5-10 全量收录小学与高中 seed**（2026-11-17）：同一上游快照 `d58785ce` 全量内置——知识点 **1821 点**（小学 450 / 初中 664 / 高中 707）、先修边 **2917 条**（跨学段边不再丢弃，初中→小学 74 条回溯复活）、题库 **7431 题**；`import_seed.py` / `import_questions.py` 学段过滤改参数驱动（`--grades primary,junior,senior`，默认仍 junior 可复现可回退）。**初中家庭建议把「学段作用域」调到 9**（`/setup` ②或家长配置页）：默认 16 全学段可见，选择器会多出够不到的点；作用域只收窄主动选择面，诊断回溯仍可向下看见小学根因点。初中面数据逐字不变（664 点 / 1018 边 / 2803 题子集 byte-identical）；转录目录 `topics_junior.tsv` 维持初中-scoped（665 行）不变。新增 4628 题质量如实标注：verified 4258 / unverifiable 370 / mismatch 丢弃 0；`blind_verified` 仍只给初中数学。零迁移、零新依赖。（2026-11-19 P5-16 括注：本条为当时的事实记录；快照已换 `8b57f2e` 并扩至 10 学科，初中面随上游演进**不再逐字不变**，现行数字以 P5-16 条为准。）
- ✅ **P5-14 英文 README**（2026-11-18）：仓库根 [`README-en.md`](./README-en.md) 全译 10 个 section，首段定位句与本页逐字一致（守卫钉死）；数字/命令同源同值（1821 / 2917 / 7431、5173 / 8000、`./data/inbox`）；许可分层写明 MIT + CC BY-NC 4.0 + non-commercial + not OSI-approved；中文文档链接保留中文标题 + 英文括注；**中文为准**。零代码、零前端、零数据改动。（2026-11-19 P5-16 括注：同源数字已更新为 3557 / 5132 / 14375。）
- ✅ **P5-16 全量同步扩科（10 学科，新快照 `8b57f2e`）**（2026-11-19）：上游快照从 `d58785ce` 换到 **`8b57f2e`**（2026-11-15）——知识点 **3557 点**（小学 1481 / 初中 1267 / 高中 809）、先修边 **5132 条**（初中→小学 93 条回溯可达）、题库 **14375 题**（5924 / 5215 / 3236）；`SUBJECT_BY_PREFIX` 扩至 10 学科（新增语文/化学/生物/科学/道德与法治/历史/地理）。**本仓库钉死的是 `8b57f2e`，不是上游最新**（2026-11-19 上游触及 `data/` 的最新提交已前进到 `df0879d0…`）；下一轮同步是有意批量动作（人工决定），`check_upstream` 报「上游有更新」是常态而非故障。取证改为 git clone（带 `.git`）+ detached checkout + `git rev-parse HEAD` 真实探测，四 blob 与 GitHub API（contents/trees）交叉验证，不沿用旧证据串。初中面随上游演进**不再逐字不变**（1267 点 / 1638 边 / 5215 题；7427 道共同题中 1064 道内容有变、422 道答案有变，cnm_p109 点及其 4 题被上游删除）。质量如实标注：verified 12828 / unverifiable 1547 / **mismatch 丢弃 0**；`blind_verified` 仍只给初中数学 315 点。SVG 净化前移构建期 + 逐段 sha256 清单（`figures_sha256.json`，640 段），装载期验哈希、不一致或缺哈希即丢弃计数（家长题装载期净化四处不变）；转录目录 `topics_junior.tsv` 1268 行（CRLF、无 BOM、grade∈7–9）。**体积涨幅（家长 clone 成本）**：`questions.json` 6.12→13.43 MB（盘上缩进+CRLF 口径；同内容紧凑口径 4.94→10.91 MB，净化本身仅 +57 KB），`seeds/data/` 总量 8.29→17.96 MB。零迁移、零新依赖。
- ⏳ **P4-2 Windows 原生单进程部署代码已交付待审**（2026-11-29）：根级 `deploy-local.ps1` 一条命令完成依赖准备、迁移并启动 `127.0.0.1:8000`；已有 dist 时免 Node/npm，FastAPI 条件托管 assets 与 SPA 深链且保护 API/data 404 边界。后端 1049 passed、前端 69/0、10 靶 RED→GREEN；PowerShell 人工验收因 8000 被既有 Docker/WSL relay 占用而阻塞，未停止任何既有进程。
- ⏳ 下一步：P0-1 样本扩容 + P1-7b 前置回溯诊断仍待做；发布打包剩 homepage / Discussions（审核方侧 GitHub 动作）；英文 README 已交付（见上条 P5-14）。

> 完整的工单状态、实测数字、阻塞项与下一步建议见 [`docs/STATUS.md`](./docs/STATUS.md)。

## 📖 文档地图

| 位置 | 内容 |
|---|---|
| [`AGENTS.md`](./AGENTS.md) | 给 AI 编码 agent 的**施工规约与缰绳**（硬约束/已砍清单/不可动设计决定/DoD） |
| [`TICKETS.md`](./TICKETS.md) | 分 Phase 工单（P0-1 到 P5-5），每条含 目标·依赖·交付·DoD·禁止事项 |
| [`docs/STATUS.md`](./docs/STATUS.md) | 开发计划与完成情况快照（工单状态、实测数字、阻塞与下一步） |
| [`docs/audit/pr1-24-retrospective.md`](./docs/audit/pr1-24-retrospective.md) | 交付回顾审计报告（PR#1–#24：票↔卡↔提交↔盘上证据映射、七条红线逐条核对、与设计不符的缺口与文档过实清单） |
| [`docs/specs/architecture/StudyDesk-设计说明文档-v2.md`](./docs/specs/architecture/StudyDesk-设计说明文档-v2.md) | **唯一事实来源**（版本以该文件首行为准，不在此写死）——多轮拷问敲定的完整设计树 |
| [`DEPLOY.md`](./DEPLOY.md) | **部署速查**：两种形态各一条命令、AI agent 完整提示词（可整段粘贴）、Tailscale 内外网接入、全仓脚本与入口索引 |
| [`docs/deploy/backup-restore.md`](./docs/deploy/backup-restore.md) | 备份导出与停机整库恢复（含 Windows 脚本、手动步骤、回滚与核对清单） |
| [`docs/deploy/from-zero.md`](./docs/deploy/from-zero.md) | 从零选择 Docker / Windows 原生形态、单命令启动、免 Node 拷贝与数据目录核对 |
| [`docs/deploy/agent-ops.md`](./docs/deploy/agent-ops.md) | 用 AI agent（豆包 / 千问办公 / WorkBuddy / Codex / Claude Code 等）代跑部署与运维：动作分级、三条红线、任务描述模板、Windows 实证坑、抽查清单 |
| [`docs/deploy/mobile-access.md`](./docs/deploy/mobile-access.md) | 手机/平板怎么连回家里那台机器（Tailscale tailnet，三步 + 只读自检） |
| [`docs/methodology/phase0.md`](./docs/methodology/phase0.md) | Phase 0 实测方法论（手写识别 & 分题型判分，历史记录） |
| [`docs/templates/`](./docs/templates/) | 外部 agent 转录模板（frontmatter `id`+`version`，改语义必递增） |
| [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md) | 第三方数据源归属（`cn-math-taxonomy` CC BY-NC 4.0） |
| [`PRIVACY.md`](./PRIVACY.md) | 隐私声明：数据本土化清单、外部转录上云字段与擦除指引、监护人单独同意文案、离线 `/import` 路径 |
| [`LICENSE-data.md`](./LICENSE-data.md) | 数据许可（CC BY-NC 4.0）：上游署名、快照 commit 与取证、已修改标注、非商用与免责 |

## ⚠️ 安全与合规

- **公网暴露前必须先加鉴权与用户隔离**，或走 **Tailscale（tailnet 私有网）**；wengu 默认按"本机 / 可信内网"设计。
  Cloudflare Tunnel / 公网反向代理同样属于公网暴露，**未支持**——不要把它当成 Tailscale 的等价替代。
  手机/平板接入步骤见 [`docs/deploy/mobile-access.md`](./docs/deploy/mobile-access.md)；只读自检脚本
  [`scripts/remote-check.ps1`](./scripts/remote-check.ps1)。
- **本地家长 PIN 只防误入，不是安全边界**：它只挡"家长区"（作废/组卷/题库审核），孩子区免 PIN，
  也不做登录/账号/多租户。会话 cookie 用 `WENGU_SESSION_SECRET` 签名；未设置时首启生成
  `data/.session_secret`（多实例/公网部署必须显式设置）。
- 密钥只走 `.env`（已在 `.gitignore` 里）；日志**不落题目全文、答案、文件 URL、个人信息**。
- 遵守《个人信息保护法》《未成年人网络保护条例》——学习数据默认只留在你本机；**唯一会出机器的环节是可选的外部转录**
  （擦除 PII、裁剪后的卷面送境内第三方 AI，须监护人单独同意），字段清单与擦除指引见 [`PRIVACY.md`](./PRIVACY.md)；
  不接受就走离线 `/import` 手填路径，核心闭环照样完整。
- 知识点树与题库 seed 数据（若你启用 `seeds/`）**限个人非商用**，见 [`LICENSE-data.md`](./LICENSE-data.md) 与 `THIRD-PARTY-NOTICES.md`。

## 🤝 贡献与联系

本项目当前主要服务自家孩子，欢迎其他家长自托管使用与反馈。Issue / PR 提改进建议前请先读 `AGENTS.md`——**反过度工程是硬约束**，新特性请对应到 `TICKETS.md` 里的工单，别绕过 Phase 闸门。

## 📄 License

**许可分层，整体不称 OSI 开源软件**：

- **代码**：[MIT](./LICENSE)（可商用）。
- **数据**（`seeds/data/` 知识点树 + 题库 + 先修边）：[CC BY-NC 4.0](./LICENSE-data.md)，来自
  [`cn-math-taxonomy`](https://github.com/xiaoyang111222/cn-math-taxonomy)（作者 Aifeng），**限个人非商用**；
  快照 commit、取证与"已修改"标注见 `LICENSE-data.md` 与 `seeds/data/_source.json`。
- 第三方数据源归属与下游分发义务见 [`THIRD-PARTY-NOTICES.md`](./THIRD-PARTY-NOTICES.md)；
  隐私与合规见 [`PRIVACY.md`](./PRIVACY.md)。商用请替换或移除 seed 数据（代码 MIT 不受影响）。
