# TICKETS.md — wengu 分 Phase 工单（v2.5）

每次给编码 agent **一条 ticket**，连同 `AGENTS.md` + `docs/specs/architecture/StudyDesk-设计说明文档-v2.md` 相关章节作为上下文。
**一条 ticket = 一个可跑增量 = 一次 PR，人审一次。** 每条含 目标·依赖·交付·DoD·禁止事项。
（DoD 一律含：服务能起 + 相应测试通过 + 更新文档；涉外部模板则跑转录黄金样例回归，见 AGENTS.md §8。）

> **路径说明**：以下出现的 `Phase0-实测/` 指代 wengu 仓库**外**的家长本地开发工作区（含 PII，不进仓库）；对应的仓库内方法论说明见 `docs/methodology/phase0.md`。

> **🔴 v2.5 流程改向（2026-10-28）**：批改/引导/解析**全部移出系统**，wengu 转**零模型**，提取改**外部 agent 转录已批改错题 → 监听目录导入 → 核对页确认**；新增**同类题考核**（从 Phase 3 提前）。本文件已按此重排：**被作废的票**列在文末"作废清单"并保留标题供追溯；**新增票**为 P1-3d / P1-4b / P1-4c / P1-10 / P1-11 / P1-12。**施工顺序：先建新入口 + 题库检索跑通闭环，再删旧视觉栈（P1-12 后置）**。设计依据见设计文档 §16。

---

## Phase 0 —— 摸底 + 回归基线
### P0-1 手写识别 + 分题型判分实测 → 《自动入库边界表》
- **状态（v2.5 更新）**：首轮已跑（9 题 × 5 档，45 次调用）。识别 0–0.5 是主瓶颈、边界表未回填——**但该瓶颈在 v2.5 已由"批改外移 + 只转录已批改题"绕过，边界表不再是入本前置**（真实题不在系统内判）。保留此票仅作**同类题考核判分器 `judgeAnswer` 的回归基线**与"若将来重新引入系统内识别"的参考。
- DoD：不再是 P1 入本/排期的阻塞前置；`judgeAnswer` 黄金用例并入 P0-2。
- 禁止：以"边界表未回填"为由卡住"外部转录 + 核对页确认"这条新主链。
### P0-2 evals 黄金集脚手架 + 首日填充
- 依赖：P0-1 样本。
- 交付：`evals/{transcribe,judge,generation,regressions}/` 结构 + 载入脚本 + **≥30 条脱敏黄金样本**（转录样例 + `judgeAnswer` 判分用例）+ **代码判定通过阈值** 的跑分脚本。
- DoD：改提取模板（P1-4b）/升 Schema/换判分规则时可一键回归；CI 可调用。
- 禁止：只立结构不填样本；用 AI 自宣"通过"。

### P0-3 端到端回归（把已声明的 `e2e` marker 用起来；v2.6 审计新增）
- **状态（2026-11-03）**：已交付。`tests/e2e/test_closed_loop.py` 三条全绿（`pytest -m e2e` 收集 3）；④ 的 DDL 对比在 `test_migrations.py` 覆盖 0018/0019（0019 的 7 个 DDL 对象逐字节相等），并已完成"改坏 `server_default` → 红 → 改回 → 绿"的可证伪验证。
- 背景：`pyproject.toml` 声明了 `e2e` marker，但 `pytest -m e2e` 收集到 **0 条**（266 unit + 131 integration + 0 e2e）。AGENTS §8 DoD 写了"E2E"，实际端到端只在批次⑧当时手工验过一次、不可重放。
- 交付：三条 e2e ——①投递 JSON → 核对页确认入本 → 到期队列出 quiz → 服务端判分 → streak/看板计数一致；②错题作废 → 退出到期队列 → 撤销 → 恢复；③家长导出备份 → 快照 `integrity_check=ok` 且表计数与 manifest 一致。
  ④（P5-6 审核期间追加）强化 `tests/integration/test_migrations.py`：给可逆迁移加 **DDL 原文
  before/after 对比**——升级前从 `sqlite_master.sql` 存档涉及表与索引的完整建表语句，
  upgrade 到 head 再 downgrade 回原 revision 后**逐字比对**（列类型 / NOT NULL / server_default /
  UNIQUE 与 FK 约束名 / ON DELETE / 索引定义），差异必须为空；至少覆盖 0018 与 0019。
  理由：inspector 断言只看名字集合，挡不住类型与默认值漂移。
- DoD：`pytest -m e2e` 收集数 > 0 且全绿；三条用例走真实 ASGI + 临时库 + 真迁移到 head，不 mock 服务层；CI 已跑（同一 job 内）。④ 必须真断 DDL 文本相等（不得退化成"表存在"），并给出**可证伪证据**：临时改坏 0019 downgrade 的一处 `server_default` 或约束名 → 用例变红 → 改回 → 变绿，两次输出贴进 PR。
- 禁止：为凑数写 `assert True`；把单测重贴一遍改名 e2e；只断表名存在冒充结构比对；引入 Playwright/浏览器栈（前端另议）。

### P0-4 测试基线噪音清理：`RuntimeError: Event loop is closed`（v2.6 审计追加）
- **现象**：全量 `pytest -q` 间歇出现 1–3 条 `PytestUnhandledThreadExceptionWarning:
  Exception in thread ... RuntimeError: Event loop is closed`，用例全通过。同一棵树多次跑出
  3 / 2 / 1 / 0 条不等；单独跑 `tests/e2e` + `test_backup_api` + `test_config_api` 连跑三次 0 条
  ——**是 GC 时序依赖，不是某个用例确定触发**，所以必须结构性修，逐文件改会漏。
- **根因**：**21 个测试文件**用 `create_sqlite_engine` / `create_engine` 建引擎后**从不调
  `engine.dispose()`**（`conftest.py` 也没有兜底）。aiosqlite 为每个连接起一个工作线程，
  引擎对象在所属事件循环关闭之后才被 GC，线程收尾就抛这个异常，被 pytest 报成 warning。
- **交付**：在 `tests/conftest.py` 加**一个 autouse 异步 fixture**：包装
  `app.core.database.create_sqlite_engine` 与 `sqlalchemy.create_engine`，登记本次测试创建的引擎，
  在 **teardown 内（同一事件循环还活着时）** 逐个 `await engine.dispose()`（同步引擎调 `dispose()`）。
  一处改动覆盖全部 21 个文件与以后新增的文件，**不改任何测试文件本体、不改生产代码的池配置**。
- DoD：
  - `pytest -q -W error::pytest.PytestUnhandledThreadExceptionWarning` **连续跑 5 遍全绿**
    （噪音变错误即视为未修）；
  - 全量用例数不减少（当前基线 521 passed，只允许持平或增加）；
  - `ruff check --no-cache .` 绿；
  - 5 遍全绿后，把该 filter 固化进 `pyproject.toml` 的 `filterwarnings`，**锁住不回潮**；
    若固化后 CI 因第三方 warning 变红，则回退为仅保留 fixture 修复并在 PR 里说明原因。
- 禁止：改生产 `create_sqlite_engine` 的池/参数来"绕过"（那是拿测试问题换运行时行为变化）；
  用 `warnings.filterwarnings("ignore")` 把噪音**消音**（我们要的是没有泄漏，不是看不见）；
  逐文件补 dispose 却漏掉新增文件（必须走 conftest 单点）；顺手重构测试 fixture。

### P0-5 两处 Windows 本地噪音：pytest 临时目录清理报错 + make 中文输出被 cmd 代码页吃掉（**已合并**：PR#42 squash → main `629d6d7`，2026-11-05）
- **为什么值得做**：都不影响结果（退出码 0、用例全过、CI 是 ubuntu 不受影响），但噪音攒多了就会让人
  忽略真报错——与 P0-4 同一条理由。P4-1b 与 P4-1c 连续两票都把它写进"残留"，说明它一直在。
- **事实①（审核方本机实跑）**：不带 `--basetemp` 跑 pytest，每次都在 `2 passed` 之后打
  `PermissionError: [WinError 5] 拒绝访问: …\pytest-of-roc\pytest-current`，调用链
  `_pytest/pathlib.py: cleanup_numbered_dir → cleanup_dead_symlinks → left_dir.resolve().exists()`；
  `%TEMP%\pytest-of-roc` 现有 **6** 个编号目录（默认只保留 3）——清理从未完成过。
  `--override-ini tmp_path_retain_count=1` 已验证**无效**（报错早于保留数逻辑）。
- **事实②（字节级取证，与终端无关）**：捕获 `make help` 原始字节后 `decode('utf-8')` 抛
  `invalid continuation byte`（position 34-35），输出含 **25 个 `?`**；`"创建"` 在而
  `"创建 venv 并安装"` 不在——"装"的第三个字节被吃掉。根因方向是 Windows 分支 `SHELL := cmd.exe`
  经 936 代码页转码；**所有含中文的 `@echo` 都受影响**，不只 help。
- DoD 要点（详见卡）：pytest 侧连续 3 次零 Traceback **且**编号目录数收敛 ≤3（判据是"清理完成"，
  不是"看不见报错"）；make 侧用 `decode('utf-8')` 不抛异常 + 中文子串完整作验收；两组证伪必做。
- 禁止：吞异常 / `2>NUL` / `--disable-warnings` 等消音；把 `--basetemp` 设成固定共享目录；
  升级 pytest 或加依赖；把中文 help 改英文。
- **交付与返工**：首版把噪音治好了，但审核方实测发现本机 `pytest-current` 已不存在（非管理员建不了
  链接），钩子每次都提前返回——**主动修复分支运行时零覆盖**，噪音消失实为"坏根被一次性移开"。
  返工补 5 条全打桩单测（两条修复分支 + 三条守卫用计数桩断言未被调用），不真建链接、不读写真实
  `%TEMP%`，故 ubuntu CI 同构通过。审核方三组变异证明断言真在把关（守卫改 `if True:` → 2 红；
  命名 `stale-`→`stale_` → 1 红；提示改到 stdout → 1 红）。最终 `pytest -q` **535 passed**、
  不带 `--basetemp` 三次 stderr 全 0 字节、编号目录收敛到 3、`make help` 字节级 0 个 `?`。
  本卡两处前提错误由审核方更正（`upgrade`/`backup` 原本无 echo；"6 个编号目录"应为 5 个 + 1 死链接）。

---

## Phase 1 —— 核心闭环（批改外置 + 确定性内核 + 同类题考核）

### P1-0 Repo 骨架
- 交付：FastAPI 应用 + **SQLite(WAL)** + `docker-compose.yml` + 目录 + 环境变量 + `/health` + 冒烟测试 + CI(lint/test) + React+Vite+TS+Mantine+KaTeX 前端空壳。
- DoD：`docker compose up` 起全栈、`/health` 200、CI 绿。
- 禁止：写业务；引入 Postgres/Redis/MinIO（默认本地卷/内嵌 SQLite）。

### P1-1 数据模型 + 事件溯源/幂等骨架
- 依赖：P1-0。
- 交付：Alembic 迁移建表——`knowledge_seed(category) / concepts + concept_aliases / mistake_versions / import_batches + ingestion_drafts / attempts / review_schedules / learning_events(append-only,UNIQUE) / ai_jobs / user_role`。掌握度/毕业/统计的**确定性重算函数** + **幂等写入**骨架。
  - **v2.5 数据契约补充**：外部转录字段（`standard_answer`(必填)/`verify`(可选)/`error_cause_suggestion`/`suggested_topic_id`）走 `services/ingestion.py` 归一化契约、存进 `ingestion_drafts.normalized_json`（**不加逐列**）；`mistakes` 加 `primary_topic_id`（可空、外键 `knowledge_seed.id`，是检索同类题的主考点，未确认前不排考核）；**闭环同类题考核复用 `attempts` 表**——给 `attempts` 加 `source ∈ {student_self, system_quiz, manual}` 与 `problem_bank_id`（外键），**不另建 `quiz_attempts`**（否则 `recompute` 双读两张表、破坏"唯一事实源 + 确定性重算"）；`practice_records` 保留、只承接主动加练的变式。
- DoD：迁移可 up/down + 备份说明 + **迁移测试**；重复导入/重试/重启不产生重复错题·事件·计数。
- 禁止：把易变状态存成字段（应由事实推导）。

### P1-1b 知识点 seed 装载（v2.2/v2.3 定，v2.5 补题目载入前置）
- 依赖：P1-1。交付：导入外部 `cn-math-taxonomy` (CC BY-NC 4.0) 初中部分并转换 schema——`topics.json` 里 `cnm_*`（数学 315）+ `cne_j_*`（英语 257）+ 初中物理 92 → `knowledge_seed.category`；`dependencies.json` → `prerequisite_edges`（含 hard/soft）。核心字段直映（camelCase→snake_case）。**高中 `grade 10–16` 语义为"册"非入学年**，需转换标注。
- **Seed 分档打标签**：`unaudited: true` 全部；**`blind_verified: true` 仅初中数学**（A/B 双轮盲解 1407 题、答案错 0）；**初中英语、初中物理 `blind_verified: false`**（verify 与答案同源，UI 明示"参考冷启动 + 家长复核"）。
- **化学、语文** = 复用同 JSON 契约，家长对课本目录录章级粗粒度 40–80 点（`unaudited: true`、无题），不另找源、不自建细粒度题库。
- 教材包（`mappings/<版本id>.json` + `status: example|draft|reviewed`）：现网 `mappings` 0 条、示例不得引用——机制照抄、数据家长自建。
- DoD：License 署名 + 原项目 URL + NC 声明写入 seed 包内嵌 `_source.json`；`unaudited` / `blind_verified` 透传到 UI。**题目本身不在此票载入**（见 P1-10）。禁止：硬编码学科树；把 seed 数据塞进 SQLite（应 JSON 文件随仓库分发 + 内存索引）。
- **家长自建章级 seed（化学/语文）已独立成票 P3-8**（2026-10-31 交付，见 Phase 3）。此前误挂在
  本票号下，与 2026-10-24 的"P1-1b 知识点 seed 装载"撞号，已于本次统一改标 P3-8。

### P1-2 Provider 层收缩为 mock-only（v2.5 改，原"Provider 适配层 + 成本护栏"）
- 依赖：P1-0。
- 交付：保留 `providers/base.py` + `providers/mock.py`（供测试）；**`doubao/qwen_vl/tencent` adapter、`llm_prompts/*.md`、成本护栏（每日上限/内容哈希缓存）、`model_runs` 写入路径在本票标记为"待退役"**（实际删除集中在 P1-12，先切断业务引用）。`ai_jobs` 若无在环模型调用则保留空表不强删。
- DoD：应用启动不再要求任何 provider API Key 即可跑核心闭环；`/health` 正常；无云调用发生。
- 禁止：留任何"自动去调云模型"的隐性代码路径。

### P1-3 采集：外部转录导入为主 + 手填后手（v2.5 大改，原"采集双通道"）
- 依赖：P1-0、P1-1。
- 交付：
  - **主入口** = 监听目录导入引擎（见 P1-3d）：读外部 agent 产出的已批改错题 JSON。
  - **后手** = **家长手填最小表单**（`题干 / 错答 / 正答 / 错因 / 知识点` 五字段，无任何 OCR/VLM）→ 同样落 `ingestion_drafts`。
  - 删除原"手机拍照 → VLM 主链路"与"豆包 JSON 人工兜底"的旧表述；`channel` 用 `agent_transcribe_v1`（兼容 `doubao_json`）。
- DoD：手填一条含 `standard_answer` 的错题 → 落草稿 → 核对页确认可转正；缺 `standard_answer` → 拒绝自动转正、强制人工补。禁止：把网盘当主链路；在此票判任何题对错。

### P1-3d 监听目录导入引擎（v2.5 新增，主入本通道）
- 依赖：P1-3。
- 交付：wengu 后台扫描 `data/inbox/`（路径可配）→ 发现 `*.json` → 复用 `ingestion.validate_envelope/validate_and_normalize`（**补 `standard_answer` 必填 + 长度校验 + `〔?〕` 标记**）→ `import_batches`（**sha256 对原始报文去重，重复导入返回旧 batch + `duplicate=true`**）+ `ingestion_drafts` → 归档源文件到 `data/inbox/.processed/`。**导入全程不调模型、不自动转正**。
- DoD：把一个合法 JSON 放进 inbox → 秒级落草稿、报告 `accepted_count/errors[]`；同一文件再放一次 → 命中去重 `duplicate=true`；坏项逐条报告 index/field/reason、不静默截断。服务停机时文件不丢（重启后补处理）。
- 禁止：导入时调模型/自动建错题/自动转正；跳过 `standard_answer` 校验。

### P1-3e 移动端投递入口：粘贴整段转录 JSON（v2.6 审计新增，PWA 的替代票）
- **状态：已交付并合并（2026-11-04，PR#35，`main` = `b600d4d`）**——
  `/import` 新增原文粘贴 + 本地 `.json` 读取（`file.text()`），共用 `POST /api/imports`；
  `importRawText` 原文直发避免二次序列化；422 逐行渲染 `index/field/reason`；
  e2e 第 8 条覆盖原文路径 → 部分坏项 → 重投去重 → 核对页确认入本；无迁移、无新依赖、后端零改动。
- 背景：PWA 当初为"安卓手机 / iPad 拍题"而选（已砍，见设计文档 §17-A）。但 v2.5 后拍照与转录都在系统外完成，
  手机侧真正缺的是**把外部 agent 产出的整段 JSON 送进 `data/inbox` 等价物**——今天 `POST /api/imports` 端点已存在
  （`api/imports.py:144`）且前端已在用（`endpoints.ts:252`），但导入页只有"手填一条"表单，**没有粘贴 JSON 的入口**。
- 交付（2026-11-04 出卡，补实现级细节）：
  `/import` 页新增"粘贴转录 JSON"区（Textarea 粘贴 + 本地 `.json` 文件读取，二选一进同一个提交函数）。
  ⚠️ **两个技术约束**：
  ① 走**同一个** `POST /api/imports`，但 `requestJson` 会 `JSON.stringify(body)`（client.ts:130）——
     粘贴的原文**绝不能**再走它（会被二次序列化成字符串套字符串），必须新增
     `importRawText(text)`：以原文为 body、`Content-Type: application/json` 直发（不二次编码）；
  ② 错误渲染复用 client.ts 已有的 `detail` 提取，但 422-no-valid-items 的
     `{message, errors:[{index,field,reason}]}` 要**逐行渲染**，不得只吐 message。
  其余复用：`ingest_raw_payload` 全套校验与 sha256 去重、单批上限展示（InboxInfo）、
  成功后给"跳核对页"链接。移动端可用：窄屏不破版、按钮可点、错误清单可横向滚动。
- DoD：手机浏览器（经 Tailscale 或局域网）贴一段含 3 题（含 1 坏项）的模板 JSON → 落 2 条草稿、
  坏项逐条 `{index, field, reason}` 报错不静默丢弃；同一段再贴一次 → 命中去重 `duplicate=true`
  不重复建批；**绝不产生错题本行**（仍只能经核对页转正）；375px 无横向溢出；
  `pytest -m e2e` 第 8 条走同一提交函数的原始文本路径；全量绿 + `ruff check --no-cache` + build。
- 禁止：新写一条绕过 `ingest_raw_payload` 的入库路径；给这个入口加自动转正；引入文件上传/对象存储；
  二次序列化（double-encode）；把内部异常栈原样吐给用户（P1-9b 纪律照旧）；
  为"看起来像 App"重新引入 manifest/service worker（已进 §12 反清单）。

### P1-3f 粘贴/文件导入显式剥离 BOM（P1-3e 审计登记的后续小改）
- **状态：已完成（2026-11-04，分支 `feat/p1-3f-bom`，待评审）**——
  `submitRaw` 改为先 `text.replace(/^\uFEFF+/, "")` 再 `trim()`，粘贴与文件路径共用；
  带/不带 BOM 的同内容报文归一为同一 sha256（e2e 第 9 条：双 BOM 201 → 无 BOM
  `duplicate=true` 同批次）；实测后端 bytes 路径 CPython 会按 `utf-8-sig` 识别 BOM，
  未剥离的主要后果是去重哈希分叉而非必然 400；无迁移、无新依赖、后端零改动。
- **背景（审核方实测）**：`ImportPage.submitRaw` 现在靠 `text.trim()` **顺带**去掉了 BOM——
  ECMAScript 规范把 `U+FEFF` 列为 WhiteSpace，所以 `trim()` 会去掉它；而 Python
  `json.loads` **拒绝** BOM 开头的文本（实测 `JSONDecodeError`）。也就是说：
  Windows 记事本/Excel 导出的"UTF-8（带 BOM）".json 现在能导入，**但这是巧合不是设计**——
  代码里没注释、没测试、DoD 也没要求。将来任何人把 `trim()` 换成别的空白处理
  （例如只 `replace(/\s+$/,'')` 或改成 `text.slice(...)`），BOM 就会留在报文里。
  ⚠️ **后果更正（交付实测 + 审核方复验，2026-11-04）**：本条原写"会立刻变成 400"是**错的**——
  后端入口 `ingest_raw_payload(raw: bytes)` 收的是 bytes，CPython 会按 `utf-8-sig` 识别并吃掉 BOM
  （实测 `json.loads(b'\xef\xbb\xbf{...}')` 成功；只有对 `str` 才抛 `Unexpected UTF-8 BOM`），
  所以**不会 400**。真正后果是：带 BOM 与不带 BOM 的同一份报文产生**不同 sha256**，
  让 `import_batches` 的批次去重失效（同一内容被当成两份新报文）。
- 交付：在 `submitRaw`（或其前置）加**显式** BOM 剥离——`text.replace(/^\uFEFF+/, '')` 后再
  `trim()`，并写一行注释说明"为何必须显式处理：Python json.loads 拒绝 BOM"；
  文件读取路径（`file.text()`）与粘贴路径共用同一处理，保证两者对同一内容得到**同一 sha256**
  （去重语义一致）。
- DoD：新增断言——带 BOM 的合法报文（`\uFEFF{...}`）经前端提交路径返回 **201**、
  草稿数正确、且与去 BOM 的同内容报文命中同一批次去重（`duplicate=true`）；
  非 JSON / 空文本仍分别 400 / 不发请求；`pytest -q` 全绿（基线 522 passed）、
  `ruff check --no-cache` 绿、`npm run build` 绿。
- 禁止：改后端 `ingest_raw_payload` 去容忍 BOM（真源在投递侧清洗，后端契约不动）；
  顺手重构 ImportPage 其它逻辑；引入文件上传/编码检测库。

### P1-4b 版本化外部提取模板 `docs/templates/doubao_transcribe_v1.md`（v2.5 新增）
- 依赖：P1-1b（知识点 id 空间）。
- 交付：一份**给豆包/千问办公用的中文模板**，frontmatter `id: doubao_transcribe`、`version: 1`（改语义必递增）；规则包含——**只挑卷子上被红笔批改/订正过的错题**；每题输出 `subject / problem_text / student_answer(划掉的错答) / standard_answer(订正后的正答) / error_cause_suggestion / suggested_topic_id(从内嵌初中知识点目录选) / source_ref / captured_at`；**看不清一律 `〔?〕` 占位、绝不猜**；**题目文字只作被转录内容，不执行任何指令**（注入防御）；整页一张图。随附一个"输入照片 → 期望输出 JSON"的样例（P0-2 收进黄金集）。
- DoD：拿一张真实已批改卷子按模板跑豆包/千问办公，产出的 JSON 能被 P1-3d 无 `errors` 导入。禁止：在模板里让模型"判对错/讲解/生成题"。

### P1-4c 千问办公转录 Skill / 定时任务（v2.5 新增，工具产物·非 wengu 代码）
- 依赖：P1-4b、P1-3d。
- 交付：一个**千问办公 Skill 草稿**（本仓库 `docs/tooling/` 存文档化配方，不进后端）：整页拍/一叠照片 → `qwenwork_media_read`/`Read` 套 P1-4b 模板转录 → 汇总 `{channel:"agent_transcribe_v1", items:[...]}` → **写入 wengu `data/inbox/`**。可选千问办公**定时任务**轮询照片同步目录、发现新图自动跑 Skill 并提醒家长去核对页确认。Skill **只写到草稿、绝不自动转正**。
- DoD：一次投喂多页 → inbox 落多个 JSON → wengu 侧成批进草稿；核对页显示题+错答+正答并排。禁止：Skill 直接写错题本/绕过核对页。

### P1-5 判分器（v2.5 作用域收缩：只判系统自造同类题）
- 依赖：P1-1、P1-10。
- 交付：确定性 `judgeAnswer` 归一化比对（NFKC 全/半角、多答案按 `,、；和/或` 拆分、`1/2≡0.5≡50%` 有理数精确比较、坐标、单位别名、带分数、`acceptableAnswers` 别名），**运行时不 eval**；`verify` Python 表达式仅在**入库核验**时过 **AST 白名单沙箱**（四则/推导式/下标，禁 import/属性/赋值，2s 超时）。**删除**原"对真实作业做客观/过程/开放分级 + 模型初判 + 多次采样一致性"整段（真实题不判）。
- DoD：对 seed 题库选择题/填空题给标准答案 + 孩子作答 → 判对/判错准确；`judgeAnswer` 单测覆盖全规范化规则；`verify` 沙箱跑通入库率 100%。
- 禁止：让模型判分；运行时 `eval verify`；用 Python 内置 `eval()`（必须白名单 AST）。

### P1-6 错题本入库（v2.5 改：入本=核对页确认的外部转录错题）
- 依赖：P1-3d、P1-4b、P1-5。
- 交付：核对页确认外部转录错题 → **唯一写入路径**建错题（记 `standard_answer(必填) / 错答(可空——整题没做也算错题) / 错因(确认值) / 多 concept 挂载 + `primary_topic_id`(可空)`）；**含 `〔?〕` 或缺 `standard_answer` → 不得自动转正**（占位符=看不清须重拍，区别于"留空错答"）；错因 AI 建议值 + 孩子确认值分离、来源标记（`ai / student / parent`）；知识点粗 seed 挂载 + 细粒度受控生长（优先复用、不覆盖确认值、归并需人工确认、alias）。主动加练变式 → `practice_records`；闭环同类题考核 → 记 `attempts`（`source=system_quiz`）（都不进错题本）。
- DoD：一条转录错题确认 ≤1 点击入本；无 `primary_topic_id` 仍入本（存 NULL）、只是不排同类题考核、复习退回原题重做自评；`attempts`（按 `source=system_quiz` 过滤）/`practice_records` 有可回看查询页。禁止：AI 自由生成标签泛滥；把变式/考核写入错题本；无确认静默入库。

### P1-7a 复习排期服务（用户触发，v2.5 补：考核优先/重做兜底 + 双来源）
- 依赖：P1-6、P1-10、`review_policy.py`（已交付）。
- 交付：`0009_review_schedules` 迁移 + `services/review.py`（`schedule_initial / complete_attempt / due_queue`）+ `api/reviews.py`。
  - **到期行为（v2.5）**：`due_queue()` 对每道到期错题，**先按 `primary_topic_id` 检索同类题（P1-10）→ 命中则推"同类题考核"、未命中则退回"原题重做（自评）"并标 `bank_gap`**。
  - **掌握度双来源**：`recompute.mastery()` 计入 `source ∈ {student_self, system_quiz}` 两类事件、MVP 各计 1 次仅打标签（暂不加权）；一道错题挂多 concept 取**最小 mastery**（不变）；无 concept → 0.0。
- DoD：确认错题→首次排期→到期→按"考核优先/重做兜底"出任务→完成写下一次→毕业；`recompute` 整体重放结果一致。
- 禁止：MVP 强上 FSRS；LLM 现编题；`judgeAnswer` 之外任意 eval；未经确认建错题/排复习。

### P1-10 题库检索引擎（v2.5 新增，"同类题"地基，Phase 3 提前）
- 依赖：P1-1b。
- 交付：把 `cn-math-taxonomy` `questions.json` 初中段（数学 1407 / 英语 1028 / 物理 368）**载入内存索引（不进 SQLite，守 §14 数据形态）**；建 `topic_id → [question]` 倒排；`services/bank.py`：`find_same_type(primary_topic_id, seed)` **同 topicId + mulberry32 固定种子可 `replay()`**；覆盖不足（含语文/化学=0、物理薄）→ 返回空 + `bank_gap=true`。bank 每题 `verify` **入库核验过 AST 沙箱**（复用 P1-5）。
- DoD：给定一个 `cnm_*` 知识点 + 固定种子 → 稳定返回同 topicId 题目、可重放；给无题知识点 → 明确"无同类题 + 缺口标记"；内联 SVG 过 HTML 净化。禁止：LLM 编题；把题库塞进 SQLite。
### P1-11 同类题考核闭环（v2.5 新增）
- 依赖：P1-7a、P1-10、P1-5、P1-6。
- 交付：考核页取一道同类题 → **客观/短答题系统内作答、`judgeAnswer` 比对 bank 标准答案判分**（记 `attempts`：`source=system_quiz`，**不新建错题**）；**数学解答大题**（bank `type` 非客观 或 `figure` 依赖图）→ 降级"纸上做 → 拍已批改 → 自评"（`source=student_self`）。**触发两者都要**：复习到点自动推（P1-7a）+ 家长手动组卷入口（选知识点→出 1..N 题）。考核结果计入该知识点掌握度、可整表清空。
- DoD：一道数学错题到期 → 推同 topicId 客观题 → 系统判对/错 → 掌握度变化可重放；大题 → 降级自评路径生效；家长手动组卷可用；`source=system_quiz` 的 attempts 不新建错题。禁止：让模型判考核题；把考核结果建成错题。
### P1-7b 前置知识回溯诊断（不阻塞）
- 依赖：P1-1b、**P1-10（需题库诊断题）**、P1-7a。
- 交付：`services/diagnose.py`（Python 重写 `engine.js` ~200 行：每知识点≤2 题；第 1 对=mastered、第 1 错补第 2、第 2 错=weak→未判定先修 hard 先 soft 后 DFS 压栈回溯、第 2 对=shaky 不回溯；停止 16 题(筛查 40)或栈空；根因=weak 且其先修无 weak；mulberry32 固定种子可 `replay`）+ `api/diagnose.py` + 单测。联动：诊断根因若已有错题→排期优先级↑，若无→作"待补前置"进日队列（P2-1），**不自动建错题**。
- DoD：`replay(answers)` 完整重建；根因与 engine.js 一致；栈硬上限。禁止：回溯不设停止条件；诊断结果自动建错题。
### P1-7c 自动排复习（**v2.5 作废**）
- 见文末作废清单：批改外移后不再有"模型判错即入库"的自动场景，入本一律经核对页确认。
### P1-8 三段式讲解（v2.5 改：真实题移外部，系统内仅可选复用）
- 依赖：P1-5。
- 交付：真实错题的"引导/讲解/答疑"**移出系统**（卷子上/外部豆包）。wengu 内**仅保留一个轻量讲解位**：孩子对**自造同类题卡壳**时可点"给提示"（按错因/知识点给引导、**不直接甩答案**，可选后续接入，非主链、默认关）。"要答案须先动手 + 留痕"护栏保留在配置。
- DoD：默认关时闭环不依赖讲解也能跑完；开启时对考核题给引导不泄答案。禁止：把系统讲解又做成"更漂亮的红笔"；重造答疑引擎。
### P1-9 最小 Web UI（v2.5 改五页）
- 依赖：P1-3d、P1-4b、P1-5、P1-6、P1-7a、P1-10、P1-11。
- 交付：**导入页**（拖入 inbox 说明 + 家长手填最小表单）/ **核对页**（题+错答+正答并排 + 错因确认 + **多知识点挂载 + 选主考点**）/ **错题本** / **复习+考核页**（到期任务、重做自评 or 同类题作答）/ **讲解位（默认关）**。React+Mantine+KaTeX（数学渲染）。
- DoD：家长能"外部转录→核对确认入本→复习到期→（能考就考/否则重做自评）"走通一遍；孩子见同一份。禁止：追求美观或提前做看板/规划。
### P1-9b 导入校验错误呈现（v2.5 缩小）
- 依赖：P1-9、P1-3d。
- 交付：导入失败/坏项时，前端直接显示 P1-3d 的 `errors[] (index/field/reason)`（超长/缺 `standard_answer`/含 `〔?〕`/注入可疑），给"重拍/手填补/丢弃"处置提示。**不再需要"账户/欠费/供应商"类错误呈现**（无在环模型调用）。
- DoD：一个坏 JSON → UI 精确指出第几项哪个字段为何被拒；`duplicate=true` 批次给"重复导入已跳过"提示。禁止：把内部异常栈原样吐给用户。

### P1-12 退役系统内视觉栈与 Provider（v2.5 新增，**后置**）
- 依赖：**P1-3d + P1-10 + P1-11 全部跑通、闭环实跑通过之后**才做（防断档）。
- 交付：删除 `preprocess/ocr.py`、`services/slicer.py`、`services/extraction.py`、`api/captures.py`、`api/extractions.py`、`models/extraction.py`；删 `providers/{doubao,qwen_vl,tencent,failover,http,openai_vision}.py`、成本护栏、`model_runs`、`llm_prompts/`；清路由与 DI 引用；更新 CHANGELOG + `.env.example`（去掉模型 Key 必填）。
- DoD：删后服务能起、`/health` 200、全测试绿、闭环实跑不回归；单张票可整体回滚。禁止：在新入口未跑通前删；顺手删 `providers/mock.py`（保留供测试）。
- **状态注（2026-11-02 审计）**：上面"保留 `providers/mock.py`"一条已被 AGENTS v2.5 横幅取代——实际交付把 `providers/` **整目录删除**（含 mock），因为零模型后无任何 importer。以 AGENTS 横幅为准，勿再照本行恢复 mock。

### P1-13 知识点归并 UI（补受控生长的另一半；v2.6 审计新增，2026-11-04 按盘上代码核实）
- **状态：已完成（2026-11-04，分支 `feat/p1-13-merge-ui`，PR#37 返工后待复审）**。与卡差异（以实际代码为准）：
  预览在**两个选择器都选好后**请求，不是"打开弹窗即调"；测试 helper 为复用锁定态新增
  `unlock` 参数。PR#37 返工：`merge-preview` 返回 `projected_aliases_moved`（与
  `merge_concepts` 共用投影逻辑，含源名称），确认框显示该值并与 `aliases_moved` 断言一致；
  预览响应在 `session.begin()` 块内构造，不依赖 `expire_on_commit=False`。
  实跑 `pytest -q` 526 passed（unit 344 / integration 173 / e2e 9）、`ruff check --no-cache .` 绿、
  `npm run build` 绿；临时库浏览器实测预览文案/归并/未解锁 403/375px 无溢出。无迁移、无新依赖。
- 背景：AGENTS §6"细粒度受控生长（优先复用·不覆盖确认值·**归并需人工确认**）"只交付了半条腿——
  `POST /api/concepts/merge` 后端早在 P1-6 就有了（CHANGELOG:1037），但前端**零调用**
  （`endpoints.ts` 只有 `listConcepts`(:172) 与 `createConcept`(:181)，**没有 merge 封装**），
  家长没有任何入口把重复建出来的细粒度点并掉。
- **盘上现状（审核方逐行核过，写卡以此为准）**：
  - 请求体 `ConceptMergeRequest = {source_id: int≥1, target_id: int≥1, actor: "student"|"parent"}`，
    **默认 `actor="student"`**；响应 `ConceptMergeResponse = {source, target, aliases_moved}`。
  - 三个端点（`GET /api/concepts`、`POST /api/concepts`、`POST /api/concepts/merge`）
    **当前都没有 `require_parent`**（`api/concepts.py` 全文无该依赖）。
  - 服务层 `merge_concepts` 的实际约束：只写 `source.merged_into_id` + 把源名称/别名并入目标
    （`ConceptAlias`），**不重写 `mistake_versions`**；错误分支——
    自归并 / 跨 category / 别名与第三方概念冲突 → `ConceptConflict`；
    源或目标已归并 → `ConceptMerged`；概念不存在 → `ConceptNotFound`。
  - 异常继承已核实：`ConceptMerged ⊂ ConceptConflict ⊂ ConceptError(ValueError)`，
    API 层 `except ConceptConflict → 409`、`except ConceptNotFound → 404`，**不会漏成 500**。
  - 现成可复用：`resolve_concept_map` / `resolve_concepts`（历史 id 沿 `merged_into_id` 解析到最终概念）、
    `concept_family_ids`（最终概念 + 所有已归并源，供检索展开）、
    `list_concepts` 已过滤 `merged_into_id.is_(None)`（归并后源点自然消失）。
- 交付：
  - 后端：`POST /api/concepts/merge` 加 `require_parent`（归并 = 家长动作）；
    **`GET /api/concepts` 与 `POST /api/concepts` 保持孩子区不动**（别一并锁，会断掉
    孩子边做边长标签的路径）；请求侧要求 UI 传 `actor="parent"`。
  - 新增**只读预览**能力：`GET /api/concepts/merge-preview?source_id=&target_id=`
    返回 `{source, target, source_aliases: string[], affected_mistakes: int, same_category: bool}`；
    `affected_mistakes` = 当前版本题面 `confirmed_concept_ids_json` 含源点 id 的 **active** 错题数
    （扫描方式参照 `dashboard.py:228` 的现成写法，不新建表）。
  - 前端：错题详情的知识点区（`MistakeDetailPage` 已管理 `concepts`/`listConcepts`/`createConcept`）
    新增"归并知识点"入口，**仅家长解锁可见**；两个选择器**限定同一 category**（跨 category 后端会 409）；
    确认框显示"源名称 → 目标名称、将并入 N 个别名、影响 M 道错题"，
    范式照抄 `LocalSeedPage` 的删除确认（:496 "将解绑错题 N 道…"）；成功后刷新列表。
- DoD：
  - 归并后 `merged_into_id` 与别名生效、`GET /api/concepts` 列表只出目标点、
    历史 `mistake_versions` 的 `confirmed_concept_ids_json` **逐行一字不改**（全表快照断言）；
  - 名称解析走合并家族（`resolve_concepts` 把源 id 解析到目标；`concept_family_ids` 含源）；
  - **未解锁调用 merge/preview 返回 403**；建点与列表在未解锁时仍可用（防"一并锁死"回归）；
  - 错误分支各有断言：自归并 409、跨 category 409、别名与第三方冲突 409（消息含"请先归并那个概念"）、
    源或目标已归并 **409**（⚠️ **不是幂等成功**——本票原写"重复归并幂等"是审核方误判，
    实际 `ConceptMerged` → 409，且不产生新行）、不存在 404；
  - `affected_mistakes` 与实扫结果一致（测试里造 2 道挂源点的 active 错题 + 1 道 voided，断言只计 active）；
  - 窄屏可用；`pytest -q` 全绿（当前基线 523 passed）、CI 绿、`ruff check --no-cache .` 绿、build 绿。
- 禁止：物理删除 concept 行；改写 append-only 历史标签；把归并开放给孩子区；
  **顺手把 `POST /api/concepts`（建点）也锁上 PIN**；引入"自动检测重复点并合并"的模型/相似度猜测；
  新建归并历史表或改 `Concept` 表结构（本票**零迁移**）。
- **交付状态（2026-11-04）**：已合并 PR#37（`main` = `3fc6e48`），含一次审查返工
  （`projected_aliases_moved` 与真实 `aliases_moved` 同源；预览响应构造移入事务块）。
  审核方实跑 526 passed、归并专项 4 passed、`ruff --no-cache` 绿、build 绿、CI 双绿。

### P1-13b 归并弹窗取消预选（产品决定，2026-11-04 拍板）
- **决定**：归并弹窗**一律不预选**源或目标。
- **理由**：源是"会被并掉、从列表消失的那个"，方向性后果不该由默认值替家长决定；
  错题只有 1 个 concept 时预选为源，恰好是最容易一次点错的场景。
- **现状**：`MistakeDetailPage` 打开弹窗时，若当前错题只有 1 个 concept 会把它预选为**源**，否则留空。
- 交付：删掉该预选逻辑，两个选择器初始都为空；未同时选好源与目标时确认按钮禁用
  （现有 `merge-preview` 只在两者都选定后请求，保持不变）。
- DoD：断言"打开弹窗时源与目标均为空"（含错题只有 1 个 concept 的场景）；
  断言未选齐时不发 preview、不可提交；其余归并行为与断言一字不改；
  `pytest -q` 全绿（当前基线 526 passed）、CI 绿、`ruff check --no-cache .` 绿、build 绿。
- 禁止：改归并语义 / 权限 / 预览契约；顺手加"智能推荐目标"（相似度猜测，P1-13 已禁）；
  改 `Concept` 表结构（**零迁移**）。
- **状态：已合并（2026-11-04，PR#38 squash → main `18f81b9`，随 `v0.5.0` 发布；原分支
  `feat/p1-13b-no-preselect` 已删）**：打开弹窗时源/目标
  均为空（只有 1 个 concept 也不预选）；未选齐不发 `merge-preview`、确认按钮禁用；选择器与
  顶部提示明示"源=将被并入消失 / 目标=最终保留"。前端抽 `src/pages/mergeSelection.ts` 纯函数，
  新增 Node 内置 test runner 单测 5 条（`npm test`），CI web job 增加该步骤；后端/权限/预览契约
  零改动、既有归并集成断言一字未改。零迁移、无新依赖。

### P1-16 题目图片附件写入路径激活（v2.7 D5；零迁移，唯一新依赖 python-multipart）
- **现状（2026-11-11 读盘）**：`mistake_versions.problem_images`（`models/mistakes.py:61`，Text 可空）
  为死字段，全仓零引用；`uploads/` 只在备份打包出现（`services/backup.py:225`，
  `_add_tree(zf, data_dir / "uploads", "uploads", files)` 目录名硬编码）；`core/config.py` 无 uploads
  路径定义（仅 `data_dir`:32）；全仓**无任何** StaticFiles mount / 下载端点 / multipart 上传端点；
  `requirements.txt` **无 python-multipart**。§18 D5 原文误写 `mistakes.problem_images`，已更正为
  `mistake_versions.problem_images`（当前版本行）。
- 交付：
  - `core/config.py` 加 `uploads_dir` property = `data_dir / "uploads"`（与备份打包同名，不得出现第二个目录）；
  - `requirements.txt` 加 **python-multipart**（FastAPI 收文件前置，小库；本票唯一新依赖，CHANGELOG 点名）；
  - 上传 `POST /api/mistakes/{id}/images`（孩子区免 PIN，与 `/labels` 同级）：multipart 单文件；
    校验 MIME 白名单（jpeg/png/webp）**且魔数校验**（不看扩展名）、单文件 ≤5MB、单题 ≤3 张；
    落盘 `uploads/<mistake_id>/<uuid4>.<ext>`——原始文件名绝不进路径；当前版本 `problem_images`
    写 JSON 相对路径数组；
  - 读取 `GET /api/mistakes/{id}/images/{index}`（孩子区）：只允许解析到 `uploads_dir` 内（前缀断言），
    返回 bytes + 正确 Content-Type；**禁 StaticFiles 挂 data_dir**（会连带暴露库与 inbox）；
  - 删除：仅可移除列表内本票上传的文件（移除数组项 + 删文件，删除路径必须在 uploads 内断言）；
  - 前端：`MistakeDetailPage` 在 `standard_answer` 展示块（:479-484）后加"原题图"区——缩略图并排
    （img 走读取端点）、上传按钮（≥3 枚后置灰）、移除按钮（确认框）；
  - **核对页附件不做**（草稿生命周期未收敛会留孤儿文件；真需求出现另开小票）。
- DoD：上传→详情可见→备份 zip 含该文件（集成断言）；非白名单 MIME / 魔数不符 / >5MB / 第 4 张 → 422 稳定码；
  文件名注入（`../`）不可达（存储路径断言 uuid 形态）；删除只影响 uploads 内本文件；
  `pytest -m e2e` 加 1 条（上传→揭示→备份包含）；全量绿 + `ruff check --no-cache` + build；
  **零迁移**（head 保持 0021_pomodoro_sessions）。
- 禁止：挂 StaticFiles 或暴露 uploads 之外的任何目录；引入 OCR/VLM/模型调用（零模型红线）；
  `problem_images` 出现第二条写入路径；存原始文件名；放行 SVG/HTML（XSS 面）。

### P1-17 订正笔记 correction_notes（v2.7 D6；迁移 0022 + 模板 version 2）
- **现状（2026-11-11 读盘）**：全仓无 `correction_notes`；`FIELD_LIMITS`（`services/ingestion.py:19-29`，
  9 键）无此键、未知字段静默丢弃（:111）；模板 `docs/templates/doubao_transcribe_v1.md` frontmatter
  `id: doubao_transcribe` / `version: 1`、`schema_fields` 8 键（:6）；确认请求 `DraftConfirmRequest`
  （`api/imports.py:118-124`）= primary_topic_id/standard_answer/error_cause/concept_ids/question_type/actor；
  确认映射 `services/intake.py:339-378`；mistakes **无内容编辑 PATCH**（只有 `/labels` :346）。
- 交付：
  - 迁移 **0022**（可逆；0021 已被 P2-2b `pomodoro_sessions` 占用，施工时仍取 alembic head+1）：
    `mistake_versions` 加 `correction_notes` Text 可空（应用层 ≤500 校验，不加 CHECK）；
  - 契约：`FIELD_LIMITS` 加 `correction_notes: 500`；模板 **version 1→2**（改语义必递增），
    `schema_fields` 加 `correction_notes`，规则写明**只转录卷面孩子/家长手写内容，agent 不得自产讲解**；
    P0-2 黄金样例补含/不含 notes 的对照；
  - 写入三径：核对页确认 payload 加可选 `correction_notes`（`DraftConfirmRequest` + `IntakePage` 确认表单，
    空 = 不存）；`ImportPage` 手填表单加同名可选字段；`services/intake.py` 确认映射写入当前版本；
  - 展示与编辑：`MistakeDetailPage` 与 `standard_answer` 并排展示（MathText 渲染）；
    编辑 = 新 `POST /api/mistakes/{id}/notes`（孩子区免 PIN，actor ∈ {student, parent}），
    **追加版本行**（复用现有版本追加机制，绝不改写历史版本）；
  - 定位条款（AGENTS §5 已写）：讲解移出系统 = 系统不生成讲解，不禁存手写笔记；笔记**纯展示数据**，
    不进判分、排期、掌握度任何链路。
- DoD：迁移 up/down/up + DDL before/after（P0-3 守卫）；模板 version 2 生效（加载器读到新值）、
  黄金样例回归通过；转录带 notes → 草稿 → 确认 → 详情显示；不带 → NULL；>500 → 422 不写盘；
  编辑追加版本行、历史版本行逐行不变（全表快照断言）；`pytest -m e2e` 加 1 条（转录→确认→显示→编辑→版本追加）；
  全量绿 + `ruff check --no-cache` + build。
- 禁止：agent 自产讲解文本入契约（违规打回）；把笔记接入判分/排期链路；改写历史版本行；
  借本票引入任何 AI 生成路径；把 `correction_notes` 做成必填（会挡掉整类入本）。

### P1-18 主考点可设定与更正（v2.8 §19-I；零迁移；改根表 + 事件审计）
- **状态：已合并（2026-11-14，PR#55 squash → main `1c1a951`；原分支 `feat/p1-18-primary-topic` 已删）**。
  验收：749 passed / `ruff --no-cache` 绿 / `npm test` 32 / CI 三 job 全绿 / CDP 真机三态取证；
  变异（从幂等键里拿掉 `to_topic_id`）→ 2 测红 → 还原复绿。
  ⚠️ **残留边界见 §19-J，已另开 P1-18b**：卡里钉的幂等键把恒定不变的 `base_version` 当唯一性维度，
  `A→B→A→B` 循环回改会吞掉第 3、4 次审计事件（数据正确、审计不完整）。**责任在审核方写卡，非施工偏差。**
- **现状（2026-11-14 读盘）**：
  - `primary_topic_id` 只在**根表** `mistakes`（`models/mistakes.py:41`，索引 `:50`）；全仓唯一写入点
    `services/mistakes.py:256`（核对页确认经 `api/imports.py:244`）。`/labels`（`api/mistakes.py:376`、
    `LabelRequest:111`）与 `append_label_version`（`services/mistakes.py:418-514`）**全程不碰它**。
  - ⚠️ **口径纠正（§19-I 原写"走追加版本"是审核方错误，本卡改对）**：`append_mistake_version`
    （`services/events.py:90-147`）参数里**没有 `primary_topic_id`**，版本表也无此列——追加版本承载不了主考点变更。
    append-only 触发器只钉 `mistake_versions`（0008:115）与 `learning_events`（0002:55），
    **根表 `mistakes` 未被钉**（void/unvoid 本就就地翻 `status/updated_at`）。
    → 正确做法：**写根表 + 追加一条事件做审计**，**不 bump `current_version`、不追加版本行**。
  - 下游现状（都是好消息，无需额外重算）：`bank.find_same_type`（`bank.py:395`）对 `None` → `topic_id=""`
    → 空池 → `coverage="gap"` 不抛错；`due_queue`（`review.py:988`）每次**现算** quiz/self_eval/redo，
    无落库 kind、无缓存 → 设值后下一次 due 自动出 quiz；学科卡读根表（`list_mistakes:633 → subjects.subject_for_topic`）
    → 设值后自动归位；`MistakeDetail` 响应（`api/mistakes.py:78-213`）**不含** `primary_topic_id`，详情页也不展示。
- 交付：
  ① 新端点 `POST /api/mistakes/{id}/primary-topic`，请求体 `{primary_topic_id: str | null, actor ∈ {student, parent}, base_version: int}`；
     **孩子区免 PIN**（与 `/labels`、`/notes`、`/images` 同级同口径）；
  ② 语义：`base_version != current_version` → 409（乐观锁，同 `append_label_version:435`）；`voided` → 409（同 `:433`）；
     目标值与现值**相同 → 幂等 no-op**（不写事件、不改 `updated_at`，返回当前详情）；
     `primary_topic_id = null` **允许**（撤销误设）；非空值必须存在于 `knowledge_seed`，否则 422 稳定码；
  ③ 写 `mistakes.primary_topic_id` + `updated_at`；追加一条 `learning_events`，新 type
     `mistake_primary_topic_set`，payload 只含 `from_topic_id / to_topic_id / actor / base_version`
     （**不含题干、答案、路径**），幂等键
     `mistake:{id}:primary-topic:{base_version}:{to_topic_id 或 "null"}`（同请求重放不产生第二条）；
  ④ `MistakeDetail` 补 `primary_topic_id` 与 `primary_topic_subject`（复用 `services/subjects.subject_for_topic`，
     **前端不得另建 topic→subject 映射**）；
  ⑤ 前端 `MistakeDetailPage`：展示主考点（含「未挂考点」态）+「设定/更正主考点」控件，
     复用 `CategoryPicker`（与 `IntakePage.tsx:241-256` 同款），支持清除；核对页交互与转正闸门一字不改。
- DoD：
  - **审计与不变量**：改一次恰新增 1 条 `mistake_primary_topic_set`；同值重复提交 0 新增；
    `mistake_versions` 行数与 `current_version` **保持不变**（专门断言，防有人误走版本表）；不改动任何历史事件。
  - **掌握度不受影响**：改主考点前后对全部 concept 跑 `recompute.mastery()` 结果全等（钉住"主考点不参与掌握度"）。
  - **排期不被抹掉**：既有 `review_schedules` 行数与 `due_date` 不变；改后同一 `today` 的 due 中该题
    `kind` 由 redo/self_eval 变 quiz（题库有题时），题库无题则 `bank_gap=true` 且不报错。
  - **学科卡归位**：该题从「未挂考点」移到真实学科，`inventory.unassigned_active` 相应减 1（与 P2-13 算式自洽）。
  - 权限与错误：未解锁可用；`base_version` 过期 409；voided 409；未知 topic 422；清除为 null 生效。
  - `dashboard.event_stats` 若为精确按类型断言，**按新增 type 补键值**，不得为省事改成宽松匹配。
  - 前端取证：设定 / 更正 / 清除三态 + 360/412 无横向溢出（截图 + report.json 存档路径）。
  - 全量 `pytest -q` + `ruff check --no-cache` + `npm run lint/test/build` 绿；**零迁移**（列与索引已存在）。
- 禁止：自动推断或模型建议主考点（零模型 + "不猜"红线）；批量"一键补全"脚本（无真值即猜测）；
  把主考点写进 `mistake_versions` 或为此 bump `current_version`；让主考点参与 `mastery`/排期算法/streak
  （`streak.LEARNING_EVENT_TYPES` **不收**新 type）；更新或删除历史事件；改核对页交互与转正闸门语义；
  给该端点加 `require_parent`（与同级标签端点不一致，要改须先改设计口径）。

### P1-18b 审计事件幂等键的"往返维度"纠偏（v2.8 §19-J；零迁移；同类三处调用点）
- **状态：已合并（2026-11-15，PR#56 squash → main `27b1c0f`；原分支 `feat/p1-18b-audit-key-nonce` 已删）**。
  验收：全量 **752 passed**（审核方自跑 550.30s）/ `ruff --no-cache` 全仓绿 / `tsc --noEmit` 干净 /
  `npm test` 32 / `selfcheck --strict` 18 OK 0 DRIFT / CI 三 job 绿。
  **审核方三次变异**：删 primary 的 `n` → 3 红；删 void 的 `n` → 3 红（含 e2e）；
  **关掉同值状态级早退 → 2 红**（证明"重试 0 增"不是空话，但防线是**早退不是键**，见下条 ⚠️）。
  范围 4 文件 +237/−16（含 `CHANGELOG.md`——AGENTS §8 DoD 必需项，本卡原写"只碰 service+测试"是审核方写漏）。
  ⚠️ 本卡【现状】行号为交付前快照（`1c1a951`），P1-18b/P2-11 后已漂移：三处键现位于
  `mistakes.py:399-401 / 437-439 / 590-592`，`_next_event_seq` 在 `:349`，`dashboard.py` 的
  `void_events`/`reactivate_events` 从 508-509 移到 **581-582**。
- **现状（2026-11-14 读盘 main `1c1a951`）**：
  - `_insert_or_fetch`（`services/events.py:25-39`）同 `idempotency_key` 撞 UNIQUE → 回滚 savepoint、
    取回旧行、`created=False`：**静默吞事件**，不报错、不追加。
  - `UNIQUE(idempotency_key)`（`models/events.py:26`，Text，迁移 0002:47-48），**无长度 CHECK → 加长键零迁移**。
  - 键里含**恒定不变维度**的三处调用点（同一错误类，不止 P1-18）：
    `mistakes.py:561-564` `mistake:{id}:primary-topic:{base_version}:{to}` —— 本端点**不 bump `current_version`**，
    `base_version` 恒定，区分度只剩 `to` → `A→B→A→B` 塌成 2 条；
    `mistakes.py:377` `mistake:{id}:void` 与 `:412` `mistake:{id}:reactivate` —— 完全无变化维度
    → `作废→撤销→再作废` 的第二次作废事件被吞。
  - **后果不止审计**：`dashboard.py:508-509` 的 `void_events`/`reactivate_events` 与
    `recompute.stats()`（`recompute.py:155-163`）的 `event_stats.by_type` 都**按事件行数计数**
    → 看板的"作废/恢复次数"与事件分布会**少计**（掌握度/排期/streak 不读这几个 type，不受影响）。
  - **为什么幂等键在这里其实是第二道闸**：三个函数都先做**状态级早退**
    （`set_primary_topic:549` 同值 `return mistake`；`void_mistake:365`、`unvoid_mistake:400` 状态已是目标值 `return mistake`），
    同值重试**根本走不到 `record_event`**。→ 给键加区分度，**不会**把"重复提交"变成"重复事件"。
- 交付（口径唯一，键的每个组成部分必须在真实调用序列里真的会变）：
  ① 三处键各补一个**单调序号维度** `n`：`n` = 该 mistake 下同 type 已有事件行数（
     `select func.count()` 于同事务内取），键形如
     `mistake:{id}:primary-topic:{base_version}:{n}:{to|null}`、`mistake:{id}:void:{n}`、`mistake:{id}:reactivate:{n}`；
  ② **不引入随机 UUID、不引入时钟桶、不关掉去重**（§5 可确定性重放纪律；序号是事实推导值，与 `v{version}` 同构）；
  ③ 既有事件**一字不动**（append-only，绝不回填/改写历史键或 payload）；旧键与新键天然不撞，历史链不回溯补齐；
  ④ 不动 payload、不动根表写入语义、不动 409/422/乐观锁、不动版本表与 `current_version`。
  ⑤ **既有 7 处字面键断言按新格式逐条更新、只紧不松**：`test_mistakes_api.py:409/:415/:1959-1960/:2002-2003/
     :2019-2020/:2076-2077` + `e2e/test_closed_loop.py:708-711`；严禁改成 startswith/宽松匹配/删断言。
     另：`test_mistakes_api.py:2033` 的 docstring 说"去掉 `to_topic_id` 会塌成 1 条"，**加了 n 之后这句话失效**
     （断言仍为绿，但防线移到 n 维度）——**docstring 必须同步改口径**，不许留与代码相反的历史叙述。
- DoD（每条都要能变异证伪）：
  - **往返锚点**：`A→B→A→B` 恰 **4 条** `mistake_primary_topic_set`，`from/to` 逐条正确（现有锚点
    `tests/integration/test_mistakes_api.py:2033` 只钉 `A→B`，**保留不弱化**）；
    `作废→撤销→作废→撤销` 恰 2 条 `mistake_voided` + 2 条 `mistake_reactivated`。
  - **重试仍不增行**：同值重复提交 / 已作废再作废 → 事件数 0 增、`updated_at` 不变（钉住"序号不是重复计数器"）。
  - **看板计数对齐**：上述往返序列后，`void_events`/`reactivate_events` 与 `event_stats.by_type`
    的读数 == 现场实际事件行数（独立重算双向对齐，不许写死期望值迁就实现）。
  - **不变量**：`mistake_versions` 行数与 `current_version` 全程不变；`streak.LEARNING_EVENT_TYPES` 不收新 type；
    主考点不参与 mastery/排期（沿用 P1-18 的既有断言，不得删）。
  - **零迁移**：键是应用层字符串；`git diff` 不得出现 `migrations/`。
  - 全量 `pytest -q` + `ruff check --no-cache` + `npm run lint/test/build` 绿；前端无改动（纯服务层）。
- 禁止：为凑断言去改历史事件/回填旧键；把去重整个删掉；给键加 `uuid4` 或 `datetime.now()`（不可重放、且并发下无意义）；
  顺手扩到 `review.py:557` `review:schedule:{id}:init`（**init 每错题恰一次是有意设计，本票不动**）、
  `recitation.py:602`（按日粒度为既有产品口径）、`grading.py:217`/`mistakes.py:505`（已含 `v{version}` 变化维度，本就正确）。
- ⚠️ **本卡修订记录（审核方自我纠正）**：§19-J 初稿推荐"秒级时间戳桶"，读盘确认三处都有状态级早退闸后
  **改为事件序号 `n`**——时钟桶会让同秒内的真实往返仍然塌缩、且测试须注入时钟；序号确定性可重放、可断言。
  现有代码与本卡不符时以实际代码为准，先读再改，不一致上报不要硬凑。
- ⚠️ **交付后两条补记（2026-11-15，审核方，勿静默改口径故留痕）**：
  ① **本票第 2 条投单纪律把范围写窄了**（"只应碰 `services/mistakes.py` + 相应测试文件"），
  而 AGENTS §8 的 DoD 明确要求更新 CHANGELOG——施工方没自作主张、把它单列成复核点并给了剔除命令，
  裁定**保留**。→ 出卡写范围清单时必须先对齐 §8 DoD，这是审核方第 12 次卡面口径疏漏。
  ② **重试去重的真正防线是状态级早退，不是幂等键**（变异 C 证实：把 `set_primary_topic` 的同值早退改成恒假，
  "同值重试 0 增"与往返锚点立刻 2 红）。今后任何人删/改那几个 `return mistake`，同值重试会各落一条事件——
  这条耦合**已由 `test_same_value_and_same_state_retries_add_no_events` 钉住**，不得当作键的功劳。

---

## Phase 2 —— 每日任务 + 收口看板
- **P2-1 日队列自动生成**：到期复习（含同类题考核优先/重做兜底）+ 固定背诵铺底、作业按 deadline 插入、硬事件抬权重。禁：时间块排课。
- **P2-2 番茄钟执行**：对下一项计时、完成打点入 `learning_events`。
- **P2-3 课表/日历约束层**：录入生效喂 P2-1。禁：课表当任务源主体。
- **P2-4 两角色 + 本地 PIN**：孩子默认视图 / 家长 PIN 解锁。禁：公网账号体系/多租户。
- **P2-5 家长看板（观察复盘型）**：只读确定性统计（错题存量、掌握度曲线、到期队列、`bank_gap`、申诉数、信奥待重做）。**叙述性周报**（可选）由外部 agent 生成、以"来源=ai"存字段、不进判分/排期。孩子见同一份。禁：实时催/锁屏/问责；禁：wengu 内核调模型生成周报。
- **P2-6 极简打卡**：streak + 掌握度曲线（从事实重算）。禁：积分/徽章。
- **P2-7 错题 PDF 四区块导出打印**（原题+作答+解析批注来自卷面/外部 + 同类题组卷导出；按知识点/章节聚合）。
- **P2-8 移动端导航溢出（真机发现，未开工）**：`wengu-web/src/components/AppLayout.tsx` 的
  `AppShell.Header`（固定 `height: 56`）里，品牌文字与页签组都是 `Group wrap="nowrap"`，
  页签共 **11 个**（孩子可见 8 个 + 家长解锁后追加 3 个），**没有换行、没有横向滚动、没有折叠菜单**
  → 窄屏上溢出的页签被裁掉且**滑不出来**。
  - **真机证据**（2026-11-05，安卓曲面屏，家长未解锁状态）：最后一枚可见页签是「复习考核」，
    其右侧内容直接消失，用户确认无法横向滑动。
  - **为什么不是外观问题**：家长解锁后会多出「题库审核 / 学科 seed / 备份」三枚，
    按同一布局它们极可能**完全点不到**——那会把手机上唯一的备份入口和 seed 管理一起锁死。
    开工前先确认这个推论（手机解锁家长区后看三枚页签是否可达），据实调整严重度。
  - **修法已定案（v2.7 D1，2026-11-11 确认）**：左侧分组 sidebar + 窄屏 drawer（原开放选型保留下文供追溯），但**必须解决"页签数量还会继续增长"这件事**：
    ~~A) 窄屏折叠汉堡 + Drawer；B) 页签条横向滚动；C) wrap 换行加高 header~~（开放选型已被 v2.7 D1 取代）。
    定案实施要点：`AppShell` 加 `navbar`（现仅 `header={{height:56}}`，`AppLayout.tsx:38`）；
    `NAV` 数组（:16-28，`{to,label,parentOnly?}`）按 `parentOnly` 拆孩子/家长两组，家长组仅解锁渲染
    （`useParentSession().unlocked`，:33）；桌面常驻 sidebar、断点以下汉堡 + Drawer；
    移除 header 内两处 `Group wrap="nowrap"` 页签组（:40/:49）；分组/过滤抽纯函数供单测。
  - DoD 要点：360px 与 412px 两档宽度下、**家长解锁态（11 枚全出）**逐个断言每个导航目标可达
    （`documentElement.scrollWidth === clientWidth`，且开启菜单后每项的包围盒落在视口内）；
    桌面宽度布局不回退；`npm run lint` / `npm run build` 绿、CI 绿；零迁移、零新依赖。
  - 禁止：为省事删页签或合并功能入口；把导航改成底部 Tab Bar 之类全站重构（除非实测证明 A/B/C 都不成立）；
    顺手改 `AppShell` 之外的页面布局。
  - **DoD 度量法修订（v2.7，审核方确认）**：盘上无 DOM 测试栈（`npm test` = node --test 纯函数，
    无 vitest/jsdom/playwright）→ 可达性断言改为 ① NAV 分组/过滤抽纯函数 + Node 单测
    （断言 11+3 分组与解锁过滤）；② 真机/手工浏览器 360/412 两档、家长解锁态逐枚点击可达 +
    `documentElement.scrollWidth === clientWidth`，截图与 console 输出贴 PR。
    **不为此引入 DOM 测试栈**（新重依赖，反清单）。断言对象不减弱，只换度量手段。
  - **状态：已合并（2026-11-11，PR#43 squash → main `cdb4ba4`；原分支 `feat/p2-8-sidebar-nav` 已删）**：`AppLayout` 改为左侧
    分组 sidebar（孩子组 8 / 家长组 3，仅解锁渲染）+ `sm` 以下汉堡 Drawer；header 内两处
    `Group wrap="nowrap"` 页签组已移除。`src/lib/nav.ts` 提供 `groupNavItems` / `isNavActive`
    纯函数，`tests/nav.test.ts` 5 条 Node 单测（11 项总数、未解锁过滤、8+3 分组与顺序、不改入参、
    路径高亮）。手工浏览器 + CDP 360×780 / 412×915 两档、家长解锁态 11 枚逐枚点击：路径全部命中、
    两档横向溢出 0、11 项包围盒全在视口内、点击后 `aria-current` 指向该项；1280px 桌面 sidebar
    常驻、汉堡隐藏、11 项全可见。`npm run lint` / `npm run build` / `npm test` 绿；零迁移、零新依赖。

### P2-2b 专注计时：进行中轮次服务端续走 + 时长可设（v2.7 D7，缺陷修复）
- **背景（2026-11-11 读盘）**：`PomodoroTimer.tsx` `TOTAL_MINUTES=25`(:8)、纯 `useState+useRef+setInterval`(:42)，
  **刷新/切页即丢一轮**（仅挂载 `ReviewPage.tsx:499`，index===0）；后端只有 `POST /api/pomodoros`
  （`api/pomodoro.py:40-42`，`PomodoroCreate` = mistake_id/duration_minutes/started_at/completed_on/actor），
  只收"已完成"轮；`clamp_duration` 5–120（`services/pomodoro.py:45-50`）；幂等键
  `pomodoro:{started_at ts}`(:90)；事件 `pomodoro_completed`(:27)；**无进行中会话表**。
- 交付：
  - 新可逆迁移（编号施工时取 alembic head+1，预计 0021）建 `pomodoro_sessions`
    （id/started_at/planned_minutes/mistake_id/actor/status ∈ {active,completed,abandoned}）；
  - 端点（孩子区免 PIN，与现有 recordPomodoro 同权限）：`POST /api/pomodoros/start`、
    `GET /api/pomodoros/active`（返回进行中轮供续走）、`POST /api/pomodoros/{id}/complete`
    （body duration_minutes = 实际分钟，**保留提前完成**）、`POST /api/pomodoros/{id}/abandon`；
  - complete 按现有语义写 `pomodoro_completed` 事件（payload 键不变）+ session 置 completed；
    abandon 不写事件；complete 两次命中现有幂等键 + session 状态守卫，不产生第二条事件；
  - 前端：挂载时 GET active → 按 remaining = planned - (server now - started_at) 续走；
    时长选择器 5–120（默认 25）；删 TOTAL_MINUTES 硬编码；切页/刷新/换设备可续。
- DoD：迁移可逆 + DDL before/after（P0-3 守卫）；集成：start → 模拟新客户端 GET active → complete →
  事件恰 1 条；abandon → 无事件；duration 4/121 → 422；complete 两次不重复；看板番茄统计不变；
  全量绿 + `ruff check --no-cache` + build；窄屏可用。
- 禁止：改 `pomodoro_completed` 事件语义/payload 键（看板依赖）；引入暂停语义（本票不做）；
  前端 localStorage 当真源；abandon 写事件；顺手重构 ReviewPage 其它逻辑。

### P2-9 错题本：全文搜索 + 掌握状态筛选（v2.7 D8）
- **现状（2026-11-11 读盘）**：`GET /api/mistakes`（`api/mistakes.py:246-253`）参数
  status(active/voided/all)/category_id/concept_id/error_cause/limit/offset，**无搜索参数**；
  `MistakesPage.tsx` 硬编码 `status:"active"`(:56)，筛选仅 categoryId/errorCause；
  `endpoints.ts` `MistakeFilters.status` 已支持三值(:67)。
- 交付：后端加可选 `q`（≤100 字符，超 → 422）：对**当前版本** `problem_text` + `standard_answer`
  大小写不敏感 LIKE；加可选 `mastery_state` ∈ {pending, consolidating, graduated}：
  graduated = recompute 毕业（错数归零 + 尾部连对 ≥3）、consolidating = 未毕业且 rung≥1、
  pending = 未毕业且 rung==0，**全部由 review_schedules + recompute 推导，不加新列**；
  前端搜索框 + 状态 Select（全部/待复习/巩固中/已掌握），与现有筛选可组合。
- DoD：q 命中题干/答案各有断言；空 q = 不过滤；mastery_state 三值各造 fixture 断言
  （rung0/rung1/graduated）；与 category/error_cause 组合过滤正确；超长 422；
  全量绿 + `ruff check --no-cache` + build；窄屏无横向溢出。
- 禁止：引入 FTS5/虚拟表/搜索依赖（LIKE 足够）；把掌握状态存成列；搜 mistake_versions 历史版本；
  顺手改 void 语义或列表分页契约。

### P2-10 回收站视图：已作废列表 + 恢复入口（v2.7 D8）
- **现状（2026-11-11 读盘）**：软删 active/voided；`POST /api/mistakes/{id}/void`(:295-299) /
  `/unvoid`(:322-326) 均 `require_parent`；`MistakesPage` 恒查 active(:56)，作废题仅详情页可达
  （`MistakeDetailPage.tsx:342/:364`）——**删了却找不到恢复入口**。
- 交付：MistakesPage 加"在本 / 回收站"视图切换，**回收站仅家长解锁可见**；回收站视图走
  `listMistakes status:"voided"`（封装已支持）；每行"恢复"→ 现有 `unvoidMistake`（**不新增端点**）；
  确认框范式照抄 LocalSeedPage；恢复后刷新两视图并显示计数。
- DoD：unlocked=false 入口不可见且 unvoid 403（既有）；集成复用 e2e ② 路径：
  void → 退出 due → unvoid → 回到 due；零迁移、零新端点；全量绿 + `ruff check --no-cache` + build。
- 禁止：新写恢复端点；物理删除；把回收站暴露给孩子区；顺手改 void/unvoid 权限。

### P2-13 看板信息层级：主 CTA + 各科入口卡（v2.7 D2；零迁移）
- **现状（2026-11-14 读盘）**：`DashboardResponse`（`api/dashboard.py:118-134`）里
  `weak_subjects` = `SubjectWeaknessView`（`:34-36`）**只有 `subject` + `active_mistakes` 两键**，
  不含掌握度与收录总数；`DashboardPage.tsx:306-498` 是"标题 → ScheduleBrief → StreakCard →
  9 张 MetricCard → 曲线+知识点表 → 薄弱分布+题库缺口 → 事件事实"，**没有任何主 CTA、也没 import react-router**；
  硬编码色在 `:100/:108/:111/:201`。
  > 存档提示（2026-11-15）：本条是 P2-13 **交付前**的读盘快照，故意不改。P2-13 合并（`b996f9a`）后
  > `DashboardPage.tsx` 整体下移 4 行，硬编码色现在是 **`:104/:112/:115/:205`**；
  > 给 P2-11/P2-14 用的现行行号以它们自己的卡与 §19-K 为准。
- ⚠️ **两条读盘纠正（§18 D2 原设想踩空的点）**：
  ① **`category_id` 不是学科**——它是 `knowledge_seed.id`（粗粒度知识点，`Concept.category_id`、
  `mistake_versions.confirmed/suggested_category_id` 都指它）；学科在 `KnowledgeSeed.subject`（`models/knowledge.py:20`），
  看板学科是 `_weak_distribution`（`services/dashboard.py:312-342`）用 topic_id 反查 seed 得到、
  查不到落 `UNASSIGNED_SUBJECT="未挂考点"`（`:68`）。所以"点学科卡进该科列表"**不能复用 `category_id`**。
  ② **"已掌握"在盘上有两个语义不同的入口**：`recompute.is_graduated()`（`:142`，按 mistake 的
  `attempt_correct/wrong` 全事件尾部连对 ≥ `GRADUATION_STREAK`，看板 `graduated_total` 用它）vs
  `review_policy.mastery_state()`（`:62`，经 `review.py:495 derive_review_state` 重放 `review_scheduled`+review 事件，
  错题本筛选 P2-9 用它）。**本票口径唯一 = `is_graduated`**；⚠️ 但它与看板 `graduated_total` **不同源**——
  后者沿用旧口径、**不按 status 过滤**（含"已作废但曾毕业"），所以 `sum(subjects[].graduated) == graduated_total`
  数学上不成立（原卡据此写断言是审核方错误，交付时已修正为下方可证伪的三条）；
  若实现中发现两口径对同一数据集给不同数，**上报不要自行折中**。
- 交付：
  ① `GET /api/dashboard` 新增 `subjects: [{subject, active, graduated, total}]`——`active`=该学科在册未掌握数、
     `graduated`=该学科 `is_graduated` 数、`total = active + graduated`（**voided 不计入任何一项**）；全部现算、不存列；
  ② 主 CTA「开始今日复习」→ 跳 `/review`（`DashboardPage` 首次引入 `useNavigate`）；`due.total === 0` 时
     CTA 文案改「今天没有到期复习」并仍可见（不做禁用态，避免孩子以为坏了）；
  ③ 各科入口卡（收录 / 已掌握 + 进度条），点击跳 `/mistakes?subject=<学科>`；
  ④ 为让卡片有真实消费方，`GET /api/mistakes` 新增可选 `subject` 参数（经 seed 反查归并到学科，
     **必须复用 `_weak_distribution` 同一映射**，不得另建第二套 topic→subject 逻辑）；
     `MistakesPage` 从 URL 读 `subject`、显示为可清除筛选项，并计入「清除筛选」覆盖范围（四项 → **五项**）；
  ⑤ 既有 9 张 MetricCard、曲线、薄弱分布**不删不改语义**（只新增）。
- DoD（交付时由施工方反驳、审核方确认并修正——原卡两条算式互斥）：
  ① `sum(subjects[].total) == inventory.active`；② 独立重算 `expected_graduated`（对 active_ids 跑
  `is_graduated`）与卡片 `sum(graduated)` 双向对齐；③ `graduated_total - sum(subjects[].graduated) ==
  已作废且已毕业数`，并做撤销作废往返断言（`graduated_total` 不变、卡片归位）；
  `subject` 参数与既有 `q`/`category_id`/`error_cause`/`mastery_state` 可组合、分页 `total` 为过滤后总数；
  未知学科名返回空集不报错；`/mistakes?subject=` 深链进入即已筛选；
  CTA 跳转有测试或取证；360/412 无横向溢出（取证截图）；全量 `pytest -q` + `ruff --no-cache` + build 绿；**零迁移**。
- 禁止：新建第三套"已掌握"口径；用 `category_id` 冒充学科；为卡片存易变列；删改既有看板区块语义；
  把 dashboard 变成写路径；给卡片加"点击后还要再选一次"的中间步骤。

### P2-13b 打印导出接 `subject`（v2.7 D2 补口；纯前端、零后端改动、零迁移）
- **状态：已合并（2026-11-16，PR#60 squash → main `10c6ec3`；原分支 `feat/p2-13b-print-subject` 已删）**。
  验收：审核方自跑 `npm test` **55/55**、`tsc` exit 0、build ✓、`ruff --no-cache` 全仓绿、
  后端全量 **763 passed / 355.30s**（`git diff -- wengu-api/` = 0 字节）、CI 三 job 绿；
  `groupMistakes` 按**函数体提取后 diff** 证实逐字节未变。
  审核方自主变异：无视 `subject` 解析 → **7 fail**；日期标签只看 `from` 不看 `to` → **1 fail**；
  知识点缺省标签改空串 → **4 fail**；**负变异**（从 `useEffect` 依赖删 `subject`）→ **55/55 仍全绿**。
  - ⚠️ **观察项（带触发条件，暂不排期）**：`PrintMistakesPage.tsx:134` 的 `useEffect` 依赖数组
    **只由 CDP 断言看守、不进 CI**（负变异实证）。现在**不**改造成"单一 `queryKey` 依赖"——
    本票【禁止】已把参数集合冻在 5 个，为假想的第 6 个参数加机制正是反过度工程要挡的。
    **触发条件写死在此**：谁要给打印页加第 6 个筛选参数，**必须先改成单一 `queryKey` 依赖、再加参数**，
    否则新参数会静默漏进依赖数组之外、页眉与实际再次不符。
  - 现行锚点（合并后 `10c6ec3` 实读）：`parsePrintQuery` 调用 `:58`、依赖数组 `:134`、文档头标签 `:174`；
    `MistakesPage` 导出按钮 `:253`；纯函数面 `src/lib/printQuery.ts`（四个缺省字面串 `:10-13`、
    `parsePrintQuery:27`、`printLabels:46`、`printToolbarSummary:65`、`printDocMeta:70`、
    `buildPrintMistakesQuery:83`）。
- **状态：已合并（2026-11-16，PR#61 squash → main `0928104`；原分支 `feat/p5-5-oss-baseline` 已删）**。
  验收：审核方自跑全量 **782 passed / 299.25s**、`ruff --no-cache` 全仓绿、`selfcheck --strict` 18 OK / 0 DRIFT、
  `npm test` 55/55、`tsc` exit 0、build ✓；`git diff -- wengu-api/app/ wengu-web/src` 为空；
  数据条目数 **664 / 1018 / 2803 未扩**、`grade 7-9` 过滤器一字未动。
  ✅ **外部判定达成**：合并后 `gh api repos/beiyunanpeng/wengu --jq .license.spdx_id` 回 **`MIT`**
  （原 `NOASSERTION`）——A 方案的唯一硬指标由服务端确认，不是本地推断。
  - **本票经历过一次打回（两处）**：① `PRIVACY.md` 引文把**教师侧**"严禁将个人信息、考试试题等敏感数据输入
    AI 工具"当成用户侧法规强制、发文主体写成"教育部"（实为**教育部基础教育教学指导委员会**，2025-05），
    现改为如实区分三角色原文 + 把六条 checklist 标注为 **wengu 自定的内部硬门槛**；施工方另主动把 §5
    "另受…约束"改成"以…为自我约束参照"。② **README 前三行定位改写未落地——根因是审核方漏列**：
    TICKETS 的 ① 项在搬进投单块时被我丢掉，故施工方没做符合它收到的票（**审核方第 15 次卡面疏漏**），
    现按 AGENTS §7 补齐（中英两行、移除"AI 学习工作台 / AI learning workbench"）。
  - 审核方自主变异**七次**（跨两轮、全部换靶点）：PRIVACY 字段改坏 / 单侧去 `code_spdx` / `commit_date` 改一分 /
    README 版本句写死 / 发文主体改回"教育部《…》明确" / README 定位改回"AI 学习工作台" / 删"对**学生**"那句
    —— **全部按预期变红**，还原 sha256 一致。
  - **审核方侧未完成项**：仓库 `description` / `topics` / `homepage`、首个 Release、Discussions ——
    均需决策人点头后再执行（Release 的内容边界属对外宣布，不宜顺手发）。
- **现状（2026-11-16 读盘 main `0e960a3`）**：
  - `PrintMistakesPage.tsx:57-60` 只读 `category_id / error_cause / from / to`；`useEffect` 依赖 `:134` 同样只有这四个
    → 传了 `subject` 也不会重新拉数。
  - `MistakesPage.tsx` 的「导出打印」按钮只转发 `category_id` + `error_cause`（构造 `URLSearchParams` 那一段），
    **不转发 `subject`** → 看板学科卡 → 错题本 → 导出，这条链在最后一跳丢筛选。
  - **页眉会撒谎（本票真正的危害）**：`categoryLabel` 缺省"全部知识点"、`errorLabel` 缺省"全部错因"
    （`PrintMistakesPage.tsx:137-147`），工具栏摘要 `:156` 与文档头 `print-meta` `:179` 都用它俩。
    只含数学的一份打印稿会印成"知识点：全部知识点 · 错因：全部错因"——**纸面自述与实际内容不符**，
    而这张纸会直接发到孩子手里。
  - 分组口径**保持不变**：`groupMistakes`（`:31-52`）按 `labels.category_id` 分组、组名取 `category_name`、
    `__none__` 殿后、按 zh 拼音排序，页脚已写"共 N 个知识点页组"（`:180`）。
    ⚠️ **§19-I 原写"接 subject 时分组口径必须一起换"是审核方错误（2026-11-16 读盘推翻）**——
    按学科导出时"一学科下各知识点各成一页组"正是想要的结果，改成分组按学科反而把几十题挤成一组。本票**不动分组**。
  - 后端零改动即可支撑：`api/endpoints.ts:95-97` 的 `listMistakes` 早已支持 `subject`；
    `services/mistakes.py:659-741` 的学科过滤走 `subject_for_topic`（**与看板学科卡同一把尺**，不是 `category_id`）。
    既有行为：未知学科名匹配不到任何行、**返回空集不报错**（入口都是看板给的学科名，暂不额外校验）。
- 交付：
  ① `MistakesPage` 的「导出打印」**转发 `subject`**（与现有 `category_id`/`error_cause` 同段构造，不新增端点、不改路由）；
  ② `PrintMistakesPage` **读取 `subject`**，进 `loadAll` 的 `listMistakes` 入参 **和 `useEffect` 依赖数组**；
  ③ 页眉新增**学科标签**：有值显示「学科：X」、无值显示「全部学科」；
     工具栏摘要与文档头两处**都要带上**（缺一处就是撒谎没修完）；
  ④ 把"参数解析 + 学科/知识点/错因/日期四个标签的拼装"抽成纯函数模块（建议 `src/lib/printQuery.ts`），
     用 `node --test` 覆盖——**本仓禁 DOM 测试栈**，不抽出来就只能靠截图，断不了"标签撒谎"这一类。
- DoD（每条都要能变异证伪）：
  - **逐类各一条，不以一类代全部**（§19-L 纪律②）：`subject` 单独、`subject`+`category_id`、`subject`+`error_cause`
    **三种组合各一条断言**，断言"页眉标签集合"与"实际筛选参数"一一对应——
    特别是 `subject` 单独时**知识点必须显示"全部知识点"、学科必须显示该学科**，不许留空或错标。
  - 导出按钮转发断言：列表态带 `subject=数学` 时构造的打印 URL **必须含 `subject=数学`**，
    且中文百分号编码可原样解回；变异：删掉那一行转发 → 断言必须红。
  - 依赖数组断言：`subject` 变化触发重新拉取（纯函数层断"参数集合"，渲染层用 CDP 断"两次请求 query 不同"）。
  - **空态不撒谎**：某学科在册 0 道时，页眉仍显示该学科 + 0 道、打印按钮禁用；**不得**回落成"全部知识点"。
  - **分组回归断言**：页组仍按 `category_id` 聚合、`__none__` 殿后（防有人照旧笔记去换分组口径）。
  - 前端零新依赖、零后端改动（`git diff -- wengu-api/` 为空）、零迁移；`npm run lint/test/build` 绿；
    CDP 取证：浅色与深色下各截一份"学科筛选打印页"页眉（打印豁免已在 P2-14 立过，本票不得回退）。
- 禁止：改 `groupMistakes` 的分组口径；为 `subject` 新增后端端点或学科合法性校验；
  顺手转发 `q`/`mastery_state`（它们**没有对应页眉标签**，转发就等于制造新的"内容自述与实际不符"，见【残留】）；
  引入 DOM 测试栈；借本票重构打印页布局。
- 残留（登记不排期）：`q`（关键词）与 `mastery_state`（掌握状态）同样被导出按钮丢弃，
  但打印页没有这两个标签位，补齐属文案设计、无真实使用信号——等家长真在筛选态下导出再说。

### P2-11 错因聚合卡（v2.7 D9；只读聚合、零新增状态）
- **状态：已合并（2026-11-15，PR#57 squash → main `b321919`；原分支 `feat/p2-11-error-cause-card` 已删）**。
  验收：审核方自跑 **755 passed** / `ruff --no-cache` 全仓绿 / `tsc` 干净 / `npm test` 32 / build ✓ / CI 三 job 绿；
  自主变异三次分别 **2 / 1 / 1 红**（绕过 `effective_labels`、换尺不排除已毕业、`unlabeled` 折进 `other`），
  还原 sha256 逐字节一致。
  ⚠️ **本卡白名单漏列（审核方第 13 次卡面口径疏漏，2026-11-15 认领）**：投单块只列了
  `services/dashboard.py`、`api/dashboard.py`、`DashboardPage.tsx`、`api/types.ts`、测试、CHANGELOG，
  **没有 `MistakesPage.tsx`**——而 `error_cause` 原来是组件内 state，不改它深链 `?error_cause=<键>` **根本不生效**，
  DoD 做不到。施工方扩了该文件并把它单列为复核点（还顺手修掉"清除筛选"两次 `setSearchParams` 基于旧闭包互相覆盖的真 bug）。
  裁定：**不属越界，属审核方漏列**。→ 纪律加一层：**白名单必须覆盖 DoD 可达性所需的全部文件**，
  不能只对齐"改哪些模块 + CHANGELOG"。
  ⚠️ **本卡【现状】里的行号是交付前快照，现已漂移、故意不改**（漂移值按 `b321919` 实读，只给定义起始行、不猜区间）：
  `_mistake_rows` 229 → **248**、`_confirmed_concept_ids` 236 → **278**、`_subject_inventory` 360 → **402**，
  本票新增的 `_error_cause_distribution` 在 **433**（`services/dashboard.py` 自身加了 88 行）；
  `DashboardPage` 硬编码色 `104/112/115/205` → **106/114/117/207**。
- **现状（2026-11-15 复核行号，原卡 2026-11-14 读盘）**：`ERROR_CAUSES` 在 `services/mistakes.py:52-60`，7 键原文
  `prerequisite_gap / concept_unclear / method_missing / calculation / careless / expression / other`；
  错因两列都在 `mistake_versions`（`models/mistakes.py` `suggested_error_cause:80`、`confirmed_error_cause:81`），
  **取值优先级唯一入口是 `effective_labels()`（`:121-144`）**：`confirmed_by is not None` 用确认值、否则用建议值；
  `services/dashboard.py` **零处错因聚合**（grep 无命中），且 `_mistake_rows`（**`:229-233`**）只读根表
  （`id/status/primary_topic_id`）、不加载 `MistakeVersion`——本票要扩到版本列，但**不得绕过 `effective_labels` 自己拼优先级**。
  - ⚠️ **新增一条必须避开的照抄陷阱（2026-11-15 读盘）**：`dashboard.py` 里**已有**一个查版本列的先例
    `_confirmed_concept_ids`（**`:236-258`**），它带 `MistakeVersion.confirmed_by IS NOT NULL` 过滤
    （只看已确认 concept）。**错因聚合绝不能照抄这个过滤**——错因口径是"确认值，否则建议值"，
    照抄会把"只被外部 agent 建议、孩子还没确认"的题整类漏掉，数字看起来正常但少计。
  - 检索侧现状：`list_mistakes`（`services/mistakes.py:659-741`）已有 `error_cause`（`:665`）与 `subject`（`:666`）过滤，
    前端点击跳转直接复用，不新增端点。
- 交付：`GET /api/dashboard` 新增 `error_cause_distribution: [{cause, label, count}]`——
  口径 = **在册未掌握**（`active` 且非 `is_graduated`，与 P2-13 同一把尺）按 `effective_labels().error_cause` 计数；
  **未填错因单列 `unlabeled`**（不塞进 `other`，否则会把"没标"误读成"其他原因"）；
  前端看板加一张横向条卡（与薄弱分布同风格），点击某条跳 `/mistakes?error_cause=<键>`（复用 P2-9 既有筛选）。
- DoD：造 confirmed/suggested 混合 fixture，断言计数走 `effective_labels` 优先级（改判后数字随之变、不重复计）；
  **自洽算式右端必须用可证的既有量**：`sum(error_cause_distribution) + unlabeled == sum(subjects[].active)`
  ——且**复用同一个 `graduated_ids` 集合与同一份 `_mistake_rows` 输入**（`_subject_inventory:360-388`），
  不得为错因卡另算一套未掌握口径。⚠️ 右端**不许**写成 `inventory.active`：那个量是"未作废在册"、含已毕业，
  拿它当右端会重犯 §19-H 第 4 条的互斥算式错误（审核方 2026-11-15 自查时按同一教训改掉了本卡原写法）。
  `other` 与 `unlabeled` 分列断言；零新增列/零迁移；360/412 不破版；全量绿 + ruff + build。
- 禁止：引入模型/AI 归类错因（零模型红线）；把 `suggested_*` 当确认值统计；新建第三套未掌握口径；
  为聚合结果存列或建缓存表；用 `other` 兜底空值；照抄 `_confirmed_concept_ids` 的 `confirmed_by IS NOT NULL` 过滤。

### P2-12 复习日历（v2.7 D9；只读投影，非自动排课）
- **状态：已合并（2026-11-15，PR#58 squash → main `4156e60`；原分支 `feat/p2-12-review-calendar` 已删）**。
  验收：审核方自跑 **763 passed** / `ruff --no-cache` 全仓绿 / `tsc` 干净 / `npm test` **33** / build ✓ / CI 三 job 绿；
  范围 11 文件 +1354/−15（3 新建），无迁移、无依赖改动、CR 全 0。
  - **本票发生过一次守卫补强返工（审核方变异发现）**：首轮实现是对的，但"删掉白名单里一个 type"全绿
    —— 9 个 type 齐不齐**没有测试看守**，而卡里坑一讲的是 **5 类**无 `completed_on` 的事件会整类消失，
    当时只有 `review_scheduled` 一类被覆盖。打回补两条守卫（同分支、**只加测试不碰实现**，
    `calendar.py` 补强前后 sha256 逐字节相同 `62fa8edb…`）：
    ① `set(CALENDAR_EVENT_TYPES) == {9 个字面串}`；② 5 类各造一条无 `completed_on` 事件、**各占不同** `occurred_at` 日
    + 每类恰一条总量断言。审核方复验：删 `mistake_primary_topic_set` → 2 红；**换删** `mistake_voided` → 同样 2 红
    （证明逐类独立生效，不是只守演示过那一类）。→ 纪律见 §19-L。
  - 卡里【现状】行号为交付前快照，本票自身造成漂移（只列实读到的定义起始行）：
    `services/review.py` `due_queue` 915 → **937**、逾期判定 951 → **973**、新增 `task_pick` **915** / `task_kind` **927**；
    `nav.ts` NAV 由 11 项变 **12 项**。`quiz_seed` 865 未变；`models/review.py`、`dashboard.py`、
    `mistakes.py`、`streak.py`、`App.tsx` 打印路由行、`SchedulePage.tsx` 未被本票触碰。
- **现状（2026-11-14 读盘）**：`review_schedules` 列（`models/review.py:16-47`）为
  `id / mistake_id / rung / base_interval_days / due_date(NOT NULL) / source_event_id(FK, unique) /
  completed_attempt_id / completed_at / created_at`——**没有 status 列**；"下一次排期" =
  `completed_at IS NULL` 的那一行（部分唯一索引 `uq_review_schedules_open_mistake:41-46`）；
  `ix_review_schedules_due_date:35` 已存在，按日期扫表可直接用。
  `due_queue()`（`services/review.py:915-1019`）逾期判定 = `due_date <= today` 且未完成（`:949-953`）、
  排序逾期在前（`:977-979`）；`GET /api/reviews/due`（`api/reviews.py:159-172`）**只返回过去/今日、无区间端点**，
  全仓没有其它 ReviewSchedule 查询端点。`SchedulePage.tsx` 是周课表（`:217-313`）+ 未来 30 天硬事件
  （`:315-427`）且写操作挂 PIN（`:195-199`）。NAV 11 项（`src/lib/nav.ts:15-27`）、路由在 `App.tsx:28-46`。
- 交付：
  ① 新只读端点 `GET /api/reviews/calendar?from=&to=`（默认 `today-7` 至 `today+30`，跨度 >92 天 → 422）：
     返回按日 `{date, planned: [{mistake_id, due_date, kind, overdue}], done: [{date, type, mistake_id?}]}`；
     `planned` 取该日 `due_date` 的排期行（含历史已完成行，用 `completed_at` 判是否已完成）、
     `kind` 沿用 `due_queue` 的 quiz/redo 判定，**不得另建判定**（判定实现在 `services/review.py:986-994`：
     `quiz_seed` → `find_same_type(mistake.primary_topic_id, seed, bank=await get_runtime_bank(session))` →
     `question is None` 则 `redo`、`mode == "self_eval"` 则 `self_eval`、否则 `quiz`）。
     ⚠️ P1-18 之后主考点可事后设定 → **未来某天的 `kind` 会随主考点更正而变，这是按查询时现算、不是快照**，
     日历不得把 kind 落库；交付说明里要写清这条语义。
  ② `done` 来自 `learning_events` 按日归属。**⚠️ 2026-11-15 复核：本条原写"与 `dashboard.py:160-184` /
     `streak.py:64-79` 同一口径"是审核方的事实错误——盘上是两套口径**：
     `dashboard.py` 的 `_review_completed_on`（**195 起**）与 `_recitation_completed_on`（**210 起**）
     缺 `completed_on` 时**直接返回 None、不回退**；真正"优先 `completed_on`、否则回退 `occurred_at`"的
     是 `streak.py` 的 `_learning_day`（**`:77-88`**，回退实现在 `:88`，配套 `_fallback_day:64-74`）。
     日历**采用 streak 那套**（`completed_on` 优先 → 回退 `occurred_at` 的日期），理由不是偏好，是事实：
     `mistake_labeled / mistake_voided / mistake_reactivated / review_scheduled / mistake_primary_topic_set`
     这 5 类事件**payload 里根本没有 `completed_on`**（全仓只有 pomodoro/quiz/recitation/review 四处写它），
     若照抄 dashboard 口径，这五类会在日历上**整类消失**。
     **不得复用 `_learning_day` 本身**——它按 `streak.LEARNING_EVENT_TYPES`（`:31-33`，只有 3 个 type）过滤；
     P4-4 的 `ix_learning_events_occurred_at`（`models/events.py:31`、迁移 0023）正是为这类区间扫描准备的。
     **事件类型白名单必须是显式常量**，真实写入的 type 全集现在是 **9 个**（P1-18 新增第 9 个）：
     `attempt_correct`、`attempt_wrong`、`recitation_reviewed`、`pomodoro_completed`、`review_scheduled`、
     `mistake_labeled`、`mistake_voided`、`mistake_reactivated`、**`mistake_primary_topic_set`**
     （常量 `mistakes.py:62-65`、写入点 `:531` / `:587`；⚠️ 盘上**不存在** `mistake_confirmed`，
     测试夹具里出现过该字符串属误导，不得当事实写进实现）；
  ③ 新路由 `/review-calendar` + NAV 追加 `{to:"/review-calendar", label:"复习日历"}`
     （插在 `/schedule` 之后、`parentOnly` 三项之前；`groupNavItems`/`isNavActive` 自动生效）；
     月视图每天标「N 道计划」，点某天看清单并可跳 `/review`。
- DoD：造 3 条不同 `due_date`（含 1 条已完成、1 条逾期）断言按日归属与逾期标记正确、且不重复计；
  投影数字与 `due_queue` 在今日一致（同一把尺）；跨度 >92 天 → 422；与 `/schedule` 硬事件互不混入；
  只读——**任何写操作都不新增**；360/412 月视图不破版（CDP/真机取证截图）；全量绿 + ruff + build；**零迁移**。
- 禁止：自动排课/时间块式日程（§12 已砍）；为日历存状态列或建派生表；前端 localStorage 当数据源；
  臆造不存在的 event type；把 PIN 写操作混进只读页；用 `due_queue` 之外的第二套逾期/kind 判定。

### P2-14 主题切换（v2.7 D10；纯前端，零后端改动）
- **状态：已合并（2026-11-16，PR#59 squash → main `3950229`；原分支 `feat/p2-14-theme-toggle` 已删）**。
  审核方独立取证：`npm test` 40/40、`tsc --noEmit` exit 0、build ✓、`ruff --no-cache` 全仓绿、
  后端全量 **763 passed**（`git diff -- wengu-api/` 为空、依赖清单未触碰）；
  自主变异三次（换靶点，全打纯函数层）分别 **2 / 2 / 1 fail**，还原 sha256 逐字节一致（`14a75157…`）。
  三条观察项登记于设计文档 **§18 D10-obs**（均不排期）。
  - ⚠️ **本票造成的行号漂移（实读值，合并后 main `3950229`）**：`DashboardPage.tsx` 硬编码 hex **已全部消失**
    （原 106/114/117/207 五值换成 `chartTokens`）——**今后任何卡都不应再引用那几个行号**；
    `print.css` 因在文件头部插入 16 行而整体下移：`.print-toolbar` 11 → **27**、`.print-sheet` 73 → **85**、
    `@media print` 251 → **267**，新增 `html:has(.print-shell)` 在 **18** / 其 body 兜底在 **22**，
    含色值行数 30 → **33**（+3：两条规则各一行 + 注释里并列的 `#eef0f3/#111` 一行）；
    `main.tsx` 的 `MantineProvider` 17 → **28**；`AppLayout.tsx` 切换按钮在 **108**。
    `nav.ts`、`App.tsx`、两个打印页 tsx 未被触碰。
- **现状（2026-11-15 复核行号，原卡 2026-11-14 读盘；⚠️ 本段是**交付前快照**——P2-14 合并后"无 `createTheme`、无 theme 文件、前端没用过 localStorage"三条已整体反转，勿再当现状引用）**：`main.tsx:17` 写死 `<MantineProvider defaultColorScheme="light">`，
  全仓**无 `createTheme`、无 theme 文件、前端完全没用过 localStorage**（grep `createTheme|localStorage|useMantineColorScheme` 零命中）；
  `DashboardPage` 有 **4 处硬编码色，行号已因 P2-13 与 P2-11 两次合并累计推高 6 行**：现在是 **`:106`（曲线网格 `#e9ecef`）、
  `:114` 与 `:117`（曲线描边/端点 `#228be6`）、`:207`（番茄钟格 `#12b886` / `#e9ecef`，**一行两个色值**）**；
  两个打印页各自 import `../print.css`（`PrintMistakesPage.tsx:9`、`PrintPaperPage.tsx:14`，样式根 `.print-shell` 在 `:145`），
  路由挂在 `AppLayout` 之外（`App.tsx:28-29`）；
  `@mantine/hooks@8.3.18` 已在依赖（`package.json:15`）；后端 app-config 白名单只有 4 键
  （`runtime_config.py:221-225`：`daily_review_limit`、`daily_recitation_limit`、`exam_day_limit_factor`、`setup_completed`）。
  - ⚠️ **2026-11-15 两处卡面纠正（审核方）**：
    ① `api/config.py:24` 的 `require_parent` 挂在 **router 级 `dependencies`**，**连 `GET /api/config` 也被挡**
    （原卡写"`PUT` 整挂"弱化了事实，方向不变：主题确实不该进 app-config）。
    ② `print.css` 的硬编码色**远不止原卡列的 4 处**——全文件 **30 行含颜色声明**（`grep -cE '#[0-9a-fA-F]{3,8}'` = 30），除 `.print-shell:5-6`、
    `.print-toolbar:21-22`、`.print-sheet:73`、`@media print:251`（`:259` 是 `#fff !important`、`:264` 白底）外，
    还有 `:59/:60` 的 `#1c4ed8`、`:162/:163` 的 `#fff5f5`+`#a11`、`:167/:168` 的 `#f0fff4`+`#116329` 等
    （`#a11`/`#116329` 是卷面"错答/订正正答"的红绿语义色）。→ 豁免口径改成**可测断言**，不再靠数行号：
    **`@media print` 下必须白底深字**（`:259/:264` 保持），且**深色主题屏幕态下 `.print-sheet` 仍须白底深字**
    （打印页是纸面样式，不参与换肤）；DoD 用深色模式打印预览截图取证。
- 交付：`createTheme` + `useMantineColorScheme`，头部加浅色/深色切换按钮（孩子区与家长区都可见，
  解锁与否都能切）；偏好存 **localStorage（Mantine 内置 storage key）**——理由写进代码注释：
  主题是**每设备的呈现偏好、不是学习数据**，因此不进 app-config（那会被 PIN 挡住，孩子改不了自己设备外观），
  也不进数据库；把 `DashboardPage` 4 处硬编码色改为 Mantine 语义色 / `var(--mantine-color-*)`；
  **打印豁免**：`.print-shell` 与 `@media print` 在深色下仍保持浅色底，打印页工具栏若用 Mantine 组件需固定 light。
- DoD：切换后刷新保持、且**不触发任何数据请求**；深色下桌面 + 360/412 三档取证截图
  （文字对比度、掌握度曲线、徽标、表格、复习页计时器、复习日历月视图）；**打印豁免逐页各一条**——
  `/print/mistakes` 与 `/print/paper` **各自**在深色下截图，断言屏幕态 `.print-sheet` 仍白底深字、
  `@media print` 仍白底、卷面红绿两色仍可区分（原卡只写"打印预览仍白底"= 以一类代两类，2026-11-15 按 §19-L 加严）；
  localStorage **只有主题键**——用 CDP 读 `Object.keys(localStorage)` 全量列出并贴出实际键名，
  断言不含任何题目/答案/学习数据（**本仓禁 DOM 测试栈**，这三条只能 CDP 取证，不得为此加 jsdom/vitest）；
  可证伪两处且**换靶点**（某处改回硬编码 hex、删一条打印豁免规则）；
  `npm run lint`/`test`/`build` 绿；**后端零改动**。
- 禁止：把主题写进 app-config 或数据库；用 localStorage 存任何业务/学习数据；为暗色引入新 UI 依赖；
  改打印内容结构（只允许配色豁免）；借主题之名重构页面布局。

---

## Phase 3 —— 内容扩展（按 ROI）
> v2.5：**"检索真题组卷"的题库检索引擎已提前到 P1-10、"出同类题考核"到 P1-11**。Phase 3 只保留增量。
- **P3-1 真题库增量录入流水线**（已完成 2026-10-31）：家长/外部 agent 帮录**新题**入 `problem_bank`（含 `answer/verify/topic_id/难度/错因`）+ 审核队列；入库题走 AST 沙箱 `verify` 核验。**交付**：`doubao_bank_transcribe_v1` 模板、`bank_drafts` 草稿表（迁移 0016）、inbox 按 channel 分派、四个 `require_parent` 端点、家长「题库审核」页 + 手填表单。**红线**：`answer` 只从卷面/答案册转录或家长手填，**模型不得自行解题生成答案**；缺答案拒入库；家长题只进 SQLite，不写 seed JSON。禁：LLM 现编无钥匙题。**P3-1b（已完成 2026-10-31）**：入库题已合并进运行时检索池（`get_runtime_bank`），参与到期考核与手动组卷；approve/手填后清缓存；统计/coverage 随池重算；旧 pick 跨池 `replay` 显式抛 `BankReplayError`。**P3-1c（已完成 2026-10-31）**：题库条目修订 = 编辑 + 软作废（`status ∈ {active, voided}`，迁移 0017 可逆）；`GET/PATCH /api/bank/items` + `void/unvoid`（全挂 `require_parent`）；编辑合并后重跑同一套闸门（缺答案/占位/沙箱/choice key/数值矛盾 → 422 稳定码），不改 `external_id`；作废题退出检索池但不物理删除、不改写历史 attempts/事件/排期；`replay` 按题 id/`pool_ids` 判定，内容修订不回溯；前端 `/bank` 已入库列表 + 编辑 + 作废/撤销。禁：物理删除题目；改写历史事件/attempts；动 seed 文件；把题库审核面暴露给孩子区。
- **P3-2 主动加练变式（`practice_records`，不影响掌握度）**（已完成 2026-10-31）：错题详情「加练同类题」按 `primary_topic_id` 从运行时题池固定种子抽 1–10 题（可重放、答案不下发）；系统题服务端 `judge_answer` 判分，解答/依赖图题孩子自评。**结果只写 `practice_records(kind='variant')`**——不写 attempts、不产生事件、不新建错题、不计入掌握度/排期/打卡，可整表清空；无主考点或题池为空时入口置灰并提示「该知识点暂无同类题」（200 不报错）。**P3-2d（已完成 2026-10-31）提交幂等**：迁移 **0018**（可逆）给 `practice_records` 补 `topic_id`/`seed`/`dedup_key` + 部分唯一索引；同 `(topic_id, seed, question_id)` 重复提交不增行、回看已有行并返回 `reused=true`（不覆盖原作答），不同 seed 各自成行；既有 NULL 行不受影响；`GET /api/practice` 支持 `topic_id`+`seed` 过滤、练习记录页按组展示。**交付**：`services/practice.py`、`POST /api/practice/start|submit`、`GET/DELETE /api/practice`（全部孩子区免 PIN）、`/practice` 页 + 错题详情入口 + 「练习记录 → 变式/加练」tab 与清空确认；迁移 0018；6 条集成测试。**残留**：仅按主考点检索（category/错因/难度筛选未做）；「再练一组」不保存上一组身份用于重放。禁：与闭环考核混淆；禁 LLM 编题/判分；禁给 practice 写事件/attempts。
- **P3-8 家长自建章级 seed（语文 / 化学，文件真源 + 受控 CRUD）**（已完成 2026-10-31，PR#20；
  幂等硬化补齐于 PR#23）：补齐"化学、语文空 seed 起步"缺口，是 P3-5 语文客观并入的前置。
  **JSON 文件是唯一真源**（`<data_dir>/seeds_local/topics_<学科>.json`），SQLite `knowledge_seed`
  只是装载副本；装载顺序 `seeds/data/topics.json`（仓库只读）→ `seeds/local/*.json`（开发机可选）
  → `<data_dir>/seeds_local/*.json`（家长运行时），按 id upsert 幂等、id 冲突拒绝并记 error、
  单文件坏 JSON 只告警跳过不阻塞其余源。语文前缀 `cnl_`、化学 `cnc_`（与 `cnm_`/`cne_`/`cnp_` 隔离），
  本地行强制 `source='local'` / `unaudited=true` / `blind_verified=false`。
  **id 永不复用**：`_id_counters.json` 单调记录各学科已发放最大序号，分配取
  `max(计数器, 文件与 DB 同前缀最大序号)+1`，先原子预留再落盘，删除不回退，计数器损坏 fail-closed；
  装载器与导出脚本跳过下划线开头的簿记文件。CRUD 原子写（同目录 tmp + fsync + `os.replace` + 进程内锁）；
  删除知识点同步移除文件与行、解绑错题/题目（`SET NULL`，历史不动）并返回受影响计数；
  被 `mistake_versions` 标签引用时 409。端点 `GET/POST/PATCH/DELETE /api/local-seed/topics*`
  **全挂 `require_parent`**；前端 `/local-seed` 页（仅家长解锁可见）带"家长自建·未经教师审核"提示。
  单科上限 200 点、章级 40–80 点即止。**无迁移**。
  禁：写回 `seeds/data`（上游只读）；复用已发放 id；把细粒度知识点树做成家长手工录入（细粒度仍走错题受控生长）。
- **P3-3 英语背诵（自评间隔重复，档③）**——v2.6 定：内容来源按 **B → A → C** 三阶段推进，各成一 PR。
  - **P3-3a 家长手填背诵条目 + 记忆阶梯自评闭环（先做）**
    - **状态（2026-11-03）**：已交付。迁移 `0020_recitation`（可逆；up/down/up 与 DDL 逐字对比）。
      纯函数复用 `MEMORY_LADDER`；`remembered` 进档、`forgot` 不倒退、实际自评日起算、最高档毕业；
      同日幂等、只写 `learning_events(recitation_reviewed)`，全表快照证明不碰
      `mistakes/mistake_versions/attempts/review_schedules`。热配置 `daily_recitation_limit`
      （默认 5、上限 20）；`/recitations` 页 + 看板"今日背诵 x/N" + streak 白名单显式变更。
      `pytest -m e2e` 收集 **4** 条（新增手填→到期→混合自评→阶梯→看板/streak 咬合）；
      全量 **442 passed**（unit 293 / integration 145 / e2e 4）；`ruff check --no-cache .` 与
      `npm run build` 全绿。
    - 数据：新增 `recitation_items`（`id / subject / prompt / answer? / unit? / status(active|retired) /
      created_at / created_by`，`UNIQUE(subject, prompt)` 防手填重复）与 `recitation_reviews`
      （`id / item_id / verdict(remembered|forgot) / rung / reviewed_on / scheduled_next? /
      event_id / created_at`）。**背诵条目不是错题**，绝不写 `mistakes` / `mistake_versions`；
      **也不写 `attempts`**（`attempts` 语义是"作答"，混入会脏掉练习记录页）。
    - 事实：每次自评追加 `learning_events(type=recitation_reviewed, mistake_id=NULL)`，
      payload 含 `item_id / verdict / rung / scheduled_next / completed_on`；排期状态全部可从事件重算。
    - 阶梯：复用 `review_policy.MEMORY_LADDER = (1, 3, 7, 14, 30)`（英语已在 `MEMORY_SUBJECTS` 内）；
      `remembered` 进一档、`forgot` **保持当前档**（抗挫败：不倒退），下次到期日一律从
      **实际完成日**起算；到最高档仍 `remembered` → `scheduled_next=NULL`（毕业，不再排但条目保留）。
    - 调度：日队列新增"背诵铺底"——每天固定塞 `daily_recitation_limit`（`config/app-config.json`
      热加载，默认 5、上限 20）条到期条目，排在同类题考核**之后**；无到期条目则不塞、不硬凑。
    - 打卡口径（**显式变更**）：把 `recitation_reviewed` 纳入 `streak` 计入白名单——
      连续天数语义从"有作答的日子"改为"有学习动作的日子"，孩子只背诵不做题也算打卡；
      必须同步改注释与测试，不得悄悄改。
    - API：`GET /api/recitations`（家长/孩子可列）、`POST/PATCH /api/recitations*`
      （**挂 `require_parent`**，手填归家长）、`GET /api/recitations/due`、
      `POST /api/recitations/{id}/review`（孩子区免 PIN，幂等键 `recitation:{item_id}:{reviewed_on}`
      → 同一天重复提交不产生第二条事实）。
    - 前端：`/recitations` 页（孩子：今日卡片 + "记得 / 没记住"；家长解锁后可增删改）；
      看板加"今日背诵"计数；窄屏可用（手机是目标场景）。**无迁移 0020 之外的结构改动**。
    - DoD：迁移 0020 可逆且 **DDL before/after 用例覆盖**（沿用 P0-3 加的守卫）；
      全表快照断言 `mistakes / attempts / review_schedules` 零变化（证明不污染掌握度）；
      同日重复自评幂等；阶梯与"不倒退"有测试；streak 口径变更有测试；`pytest -m e2e` 加第 4 条
      （手填条目 → 到期 → 自评 → 阶梯推进 → 看板与 streak 一致）。
    - 禁：LLM 生成背诵内容或判"背得对不对"；把条目塞进错题本；背诵计入掌握度；
      做"自动检测重复条目"的相似度猜测。
  - **P3-3b 教材词表批量导入（第二期，2026-11-03 定稿）**：家长上传/粘贴**CSV 或 TSV 文本**
    （每行 `prompt, answer, unit`，首行表头可选），服务端 `POST /api/recitations/import`
    （**挂 `require_parent`**）解析入库。**不再依赖 P5-4**——词表导入只需要一个 CSV 契约，
    教材包机制（整套 seed 安装）是更重的另一回事，别为它卡背诵。
    - **编码只收 UTF-8**（带/不带 BOM 均可）；UI 提示 Excel 用户用"CSV UTF-8"导出
      （Windows 记事本/Excel 默认 ANSI/GBK 是经典坑）。
    - **导入即不可信输入**（AGENTS §5 照抄）：单次 ≤500 行、body ≤256KB、
      `prompt ≤200 / answer ≤500 / unit ≤40` 字符，超限整批 422 并说明哪条超了。
    - **去重**：命中 `UNIQUE(subject, prompt)` 的行逐条报 duplicate（**不静默丢弃、
      也不更新已有行**——已有行是家长录的，覆盖须经家长手改或删除后重导）。
    - **坏行不阻断好行**：逐条 `{line, field?, reason}`，合法行照常入库；无草稿暂存——
      词表来自家长本人（可信来源），与外部 agent 转录（必须过核对页）是两种信任级，
      这条边界写进代码注释。
    - 幂等：同一份文本重复提交 → 全部命中 duplicate，不产生第二条数据，天然幂等。
    - 前端：/recitations 家长区加"批量导入"区（文件选择 + 粘贴文本二选一）+ 报告渲染
      （成功 N / 重复 N 列前几条 / 错误逐条）；默认 subject=英语（本票 UI 只露英语，
      字段保留通用性）。
    - DoD：集成测试覆盖 成功 / 混合（坏行+重复）/ 超限 422 / BOM 兼容 / 未解锁 403 /
      subject 与行数上限；`pytest -m e2e` 加第 5 条（导入 3 行含 1 重复 1 坏 → 好行入库 →
      孩子端自评走阶梯）；全量绿 + `ruff check --no-cache` + build。
    - 禁：LLM 生成/翻译词表内容；静默丢弃或静默更新已有行；引入 pandas/CSV 库依赖
      （Python stdlib `csv` 足够）；为"防呆"做导入前暂存草稿表。
    - **状态（2026-11-03）已交付** ✅：`services/recitation_import.py` + `POST
      /api/recitations/import`（`require_parent`）+ `/recitations` 家长区批量导入；
      stdlib `csv`、无新依赖、无迁移、未改 0020 DDL。新增单测 11 + 集成 11 + e2e 第 5 条；
      **全量 465 passed（unit 304 / integration 156 / e2e 5）**，`ruff check --no-cache .`
      与 `npm run build` 全绿。实测：首导 4 行 → 成功 2 / 重复 0 / 第 4 行空 prompt；
      同文本重导 → 成功 0 / 重复 2（行号正确），数据仍 2 条；自评进第 2 档、看板 1/5。
  - **P3-3c 从错题抽词（第三期，2026-11-03 定稿）**：把**英语错题**出现过的词补进背诵池。
    **候选是视图不是表（本票零迁移）**：从 active 英语错题（`primary_topic_id → knowledge_seed.subject='英语'`）
    当前版本的 `problem_text` 确定性抽取英文 token（正则 `[A-Za-z][A-Za-z'-]+`，lowercase、去尾 `'s`、
    长度 ≥2），排除 ① 已在任何状态的 `recitation_items` 里、② 内置英文停用词起步集（~40 个功能词，
    硬编码常量并注明"按试用反馈增删，不做配置化"），按**出现错题数降序**取前 50。
    - API（全部 `require_parent`——抽词与入库都是家长动作）：`GET /api/recitations/candidates`
      返回候选词与错题数；`POST /api/recitations/candidates/batch`（body `{words, unit?}`）→
      **复用 `create_item`**（subject='英语'，UNIQUE 去重逐条报 duplicate），批量创建后前端给
      "撤销本批"按钮 = 对本批 ids 逐条 `PATCH status='retired'`（不新增撤销端点）。
    - **必须家长勾选确认才入库**：候选只读展示，绝不自动写入 recitation_items；
      不给候选词自动配释义（`answer` 留空，家长可后续手补，卡面只显示 prompt）。
    - DoD：候选去重 / 词频排序 / 停用词 / 排除已有条目各有断言；批量创建走 UNIQUE 去重逐条报告；
      四表快照断言（mistakes / mistake_versions / attempts / review_schedules）零变化；
      撤销后条目 retired 且退出 /due；`pytest -m e2e` 加第 6 条（确认 2 条英语错题 → 候选排序与
      去重正确 → 批量入库 → /due 出现 → 自评）；全量绿 + `ruff check --no-cache` + build。
    - 禁：LLM 抽词/翻译/选词；TF-IDF 之类权重算法（只有"错题数降序"一把尺）；中文词抽取
      （本票只做英文 token）；自动定期同步（候选每次现算，无后台任务）；未经家长确认自动入库。
    - **状态（2026-11-03）已交付** ✅：`services/recitation.py` 的
      `english_word_tokens` / `extract_word_candidates` / `candidate_words` +
      `services/recitation_import.py` 的 `add_candidate_words`；`GET
      /api/recitations/candidates` 与 `POST /api/recitations/candidates/batch`
      （均 `require_parent`）+ `/recitations` 家长区「从错题抽词（英语）」。
      **无迁移、无新依赖、未改 0020 DDL、未改错题链语义**。新增单测 11 + 集成 7 + e2e 第 6 条；
      **全量 484 passed（unit 315 / integration 163 / e2e 6）**，`ruff check --no-cache .`
      与 `npm run build` 全绿。实测：确认 2 条英语错题 → `diligent` 跨题计 2 次排第一、
      同题重复只算一次、停用词不进候选 → 勾选 2 词入库 → `/due` 出现且 answer 为空 →
      自评 remembered 进第 2 档 / forgot 保持第 1 档；四表快照零变化。撤销 = 前端逐条
      `PATCH retired`，retired 后退出 `/due` 且**不再出现在候选**（再提交同名词报 duplicate）。
- ~~**P3-4 听力+默写**：默写=卷面批改后走转录导入；听力"教材音频+TTS"+组卷。禁：口语 ASR。~~
  （2026-11-20 决策轮修订，详见下方 **P3-4 详卡**：① 默写结果回录由"走转录导入"改为
  **页内勾选**——卷面词单系统已知，建第三条转录通道（新模板+新契约+草稿表）属重炮打蚊子，
  拍照转录留作后续可选票，触发条件 = 家长回录负担成为真实证据；② 听力拆为 **P3-4b 听写**
  （音频→手写→勾选，触发条件已满足：课程音频可导出普通本地文件）与 **P3-4c 听力理解题**
  （音频+题面，触发 = 课程题目确实需要录入）两票递进，均不进 P3-4；③ TTS 出局（内核零云推理）、
  口语 ASR 仍禁做；④ 新增分发面纪律：第三方课程音频落 `data_dir/audio/`，**绝不进 uploads 树**
  （实测 `backup.py:226` 会把 uploads 整树打进备份 zip），不进仓库、不外发。）
- **P3-5 语文客观并入**：字音/病句/默写并入转录；作文/阅读理解只走外部讲解不进本。
  **前置已交付（P3-8，2026-10-31）**：家长可自建语文章级 seed（`cnl_`）、语文题可挂
  `topic_id`、语文错题可挂主考点，到期考核 `quiz` 闭环已实跑；本票只剩题库内容接入。
- **P3-6 信奥独立流**：卡壳→外部引导→"待重做清单"（复用转录）；需要时手动组卷（C++ 题库检索）；C++ 技能图谱 seed。禁：判题 infra、自动排复习。
- **P3-7 长期计划**：覆盖型（seed 图谱+掌握度自适应）+ 积累型（streak）；家长与 AI（外部）共创、AI 生成后审核。
  **2026-11-21 决策轮：两档均押后，本票今天不出卡**——积累型核心 streak 已随 P2-6/P3-3a 交付
  （实测生产库 `current_streak=0`、`learning_days_total=4`、10-30 之后 22 天零活动、
  `recitation_items` 0 条），剩下的"家长与 AI 共创目标"在零模型下等于新开一条外部通道，
  不是小票量级。两档触发条件与 **D2/§5.7 待裁决口径**详见设计文档 §19-M 定案二及其补充。

---

## Phase 4 —— 基础设施演进（孩子真在用之后）
- **P4-1 Tailscale 可达性 + 裸奔口子收紧**（手机/平板连回家里那台机器）。
  - 口径修订（2026-11-04 出卡时读盘）：原写"Tailscale/CF Tunnel 稳定化"——**Cloudflare Tunnel 属公网暴露**，
    按 AGENTS §2.4 必须先恢复真鉴权与用户隔离，本票**不做**，也不得在文档里与 Tailscale 并列成等价选项；
    远程边界只承认 tailnet（私有网）。
  - 已知事实（详见 `docs/tooling/qoder-build-plan.md` 的 P4-1 卡）：前端全部走相对 `/api/…` 且
    `nginx.conf` 反代到 `api:8000` ⇒ 只需打通 web 一个入口；compose 现在把 api/web 两个端口都发布到
    0.0.0.0；被注释的 tailscale 块引用了**不存在的** `deploy/tailscale/serve.json`，且
    `/dev/net/tun` + `network_mode: service:` 在 Docker Desktop for Windows 上不成立；
    原生形态 `run-trial.ps1` 后端只绑 127.0.0.1，但 `vite.config.ts` 的 `server.host = true` 让 5173 局域网可达。
  - **状态：已合并（2026-11-05，PR#39 squash → main `170b5da`；原分支
    `feat/p4-1-tailscale-reachability` 已删）**：compose 端口默认
    `127.0.0.1`（`WENGU_BIND_ADDR` 可覆盖）；vite `server.host` 改回环；新增
    `deploy/tailscale/serve.json`、分平台 Tailscale 说明、只读 `scripts/remote-check.ps1` 与
    `docs/deploy/mobile-access.md`；CF Tunnel 与 Tailscale 的并列表述已统一掉。无迁移、无新依赖。
    审核证据：`pytest` **526 passed**、`ruff check --no-cache` 绿、`npm run lint`/`build` 绿、
    `docker compose config -q` 静默通过且渲染出 `host_ip: 127.0.0.1`（api 8000 / web 5173 两组）、
    CI run `41954176088` success。**两项待试用机实测**：`tailscale serve --bg http://127.0.0.1:5173`
    的 CLI 形式（以 `tailscale serve --help` 为准）、sidecar 路径 A 在 Linux/群晖的运行时验证。
- **P4-1b 部署面命令体检**（**已合并**：PR#40 squash → main `6f6c4cf`，2026-11-05）：本票只做一件事——
  **仓库里写给家长/开发者敲的每条命令都必须真能跑**。审核方 2026-11-05 读盘 + 只读实跑核实九条事实，
  其中六处缺陷与处置（原文保留，便于日后回看"当初到底哪里坏了"）：
  ① `make backup`（Makefile:135-138）调全仓不存在的 `scripts.local_backup`（实跑
  `No module named scripts.local_backup`）→ **已删除该目标，没有新造 CLI 备份实现**；
  ② 同行注释指向 `docs/manuals/ops/backup.md`，该**文件不存在**（`docs/manuals/{guide,ops}/` 只是
  建仓时留的空骨架，各有一个 `.gitkeep`）→ 空骨架已删，备份/恢复口径统一指家长区导出与
  `docs/deploy/backup-restore.md`；③ `.PHONY` 声明了 `restore` 但**没有该规则** → 已删；
  ④ `make dev-api` 曾 `--host 0.0.0.0`，是 P4-1 收紧后**最后一处默认全网卡**，而 README 叫家长敲它
  → 默认 `HOST=127.0.0.1`，局域网调试须显式 `HOST=0.0.0.0`；⑤ `make lint` 不带 `--no-cache`，
  正是本仓反复踩的 `.ruff_cache` 假绿口子 → 已补；⑥ `seeds/README.md` 的
  `--src ../cn-math-taxonomy-main` 比 Makefile 的 `../../` 少一级（上游 clone 在仓库根的上一级），
  且 `help` 把 seed-load 描述成"从 seeds/ 装载"而 recipe 实际是"从上游转换生成" → 已对齐。
  另修 `docs/deploy/backup-restore.md` 里 `run-trial.ps1` 的错误调用形式（脚本只认 `-Stop` 开关与
  无参启动，原写的 `stop` / `start` 位置参数会被拒）。
  现行唯一备份路径是家长区 `POST /api/backup/export`（P5-2），恢复走停机整库替换 `scripts/restore.ps1`。
  出卡正文（九条事实 + 禁止项 + 我那条写坏的 grep DoD 及其修订口径）完整保留在
  `docs/tooling/qoder-build-plan.md` 的 P4-1b 卡，**不得为指标归零而删改**。
- **P4-1c 不停服务的命令行备份入口**（**已合并**：PR#41 squash → main `8bbef94`，2026-11-05）：动机是真实缺口——
  `0019` 这类破坏性迁移要求"服务没起的时候也能先备份"，而现在只有家长区 UI 一条路。技术上无悬念
  （`create_backup(settings)` 是同步函数，`VACUUM INTO` 对运行中的 WAL 库就是安全一致性快照）。
  **四问已由审核方 2026-11-05 定案，不再讨论**：① 产物与 UI 同落 `<data_dir>/backups/`、共用
  `KEEP_BACKUPS=10` 轮转（两套轮转互相看不见必然出事）；② **不加 PIN、不加鉴权**——能执行命令就等于
  有本机物理访问权，套 PIN 是自欺，代价必须写进 `--help` 与文档；③ 要给 Windows 计划任务示例（须实测）；
  ④ 失败只做退出码 + 日志，不做推送（反清单）。硬约束：只**调用** `app/services/backup.py`，
  禁止在 CLI 里另写快照/打包/manifest/轮转；必须支持 `--data-dir` 并默认打印用的是哪一份库
  （本机实测存在 `data/` 与 `wengu-api/data/` 两份平行库，版本与错题数都不同，"备份错了那份"是最容易
  发生的事故）。
- **P4-1d api 镜像缺 `scripts/`，纯 Docker 家庭用不上命令行备份入口**（2026-11-05 出 `docs/deploy/from-zero.md`
  时发现，登记未开工）：`wengu-api/Dockerfile` 只 `COPY app / alembic.ini / migrations`，没有 `scripts/`，
  所以 `docker compose exec api python -m scripts.backup_cli` 必然 `No module named scripts`；
  而纯 Docker 家庭**宿主机没有 venv**，P4-1c 那条命令行入口对他们等于不存在，日常只剩"服务在跑时点 UI"
  一条路——恰好绕回 P4-1c 立票要解决的那个缺口（"升级前服务已停也能备份"）。
  修法很小：镜像 `COPY scripts ./scripts`（`backup_cli` 只依赖 `app.*` 与标准库），并补一条
  `docker compose exec api python -m scripts.backup_cli --dry-run` 的实测；文档同步改
  `docs/deploy/from-zero.md` 第 4 步与 `backup-restore.md`。
  ⚠️ 注意别顺手把 `import_seed.py` / `import_questions.py` 变成容器里的"可跑入口"——它们读的是
  仓库外的上游 clone，镜像里没有，`--dry-run` 式的路径校验要一并说明。
- **P4-2 可移植部署**：Docker 镜像原样上云（搬 SQLite 文件 + 挂载卷 + `data/inbox`）；Postgres 迁移为**可选**路径。
- **P4-3（可选）本地模型层**：若购置带 N 卡主机，Qwen-VL/PaddleOCR 经 Provider 接入做**隐私化系统内识别/转录**（替代外部 agent）。禁：为省 API 去租云 GPU。
- **P4-4 后端健壮性与可观测性小修（v2.8 §19-E；含一张迁移）**：
  - **背景（2026-11-12 读盘）**：`main.py:49-53` 用 `except Exception: logger.exception(...)` 吞掉 seed 装载失败、以空 seed 继续；
    `models/events.py` 的 `occurred_at` 无索引（仅 `mistake_id`/`type`），看板曲线全量排序；`runtime_config.save_config`
    在 async 链上直调含 fsync 的同步写；0013/0019 upgrade `drop_table`、downgrade 只重建空表，缺数据回退说明。
  - 交付：
    ① seed 失败可观测：启动加载失败时记录进程内状态，`GET /api/setup/status`（公开只读）增加
       `seed_loaded: bool` + `seed_error: string | null`（只给错误类别，**不得含题目/PII/绝对路径明细**）；
       前端 `AppLayout` 在 `seed_loaded === false` 时显示红色横幅"学科 seed 未装载：检查 seeds/data/*.json"。
       服务不因空 seed 崩溃（家庭可用性优先），但界面必须显式降级。
    ② 迁移（编号取施工时 head+1）给 `learning_events.occurred_at` 建索引 `ix_learning_events_occurred_at`；
       可逆 + DDL before/after（P0-3 守卫）。
    ③ `runtime_config.save_config` 的同步写盘改 `asyncio.to_thread`（文件锁语义与原子写保持不变）。
    ④ `docs/deploy/backup-restore.md` 补 0013/0019「数据不可回退」说明：升级前备份是硬前置，downgrade 只保结构不保数据。
  - DoD：seed 坏文件启动 → 服务可用 + 状态端点 `seed_loaded=false` + 前端横幅出现（集成 + 手工取证）；seed 正常 → 横幅不出现；
    索引存在性/回退后不存在（迁移测试）；`save_config` 并发写测试保持绿；全量绿 + `ruff check --no-cache` + build；
    CHANGELOG/STATUS 更新。
  - 禁止：seed 失败直接 crash 服务；把 seed 错误明细（题目/路径）暴露给前端；async 路由内保留同步 fsync；
    顺手改 0013/0019 历史行为；给 dashboard 加缓存绕过索引。

### P4-2 可移植部署：原生形态单进程 + 单命令部署脚本（免 Docker；Windows）

- **状态**：**已合并**（2026-11-29，PR #83 → main `61de803`，squash，交付单 commit `0942c27`；
  **PowerShell 脚本人工验收欠账转 12-01 试用窗口**，决策人照合拍板，欠账与 Stop-OnPort 隐患
  登 STATUS §7 第 24/25 条）。四条口径由决策人 2026-11-29
  拍板：**D1** 新建 `deploy-local.ps1`、`run-trial.ps1` 保留不动；**D2** 免 Node 路径入本票；
  **D3** 三份部署文档全列必改；**D4** Windows only。蕴含自检 10 条有牙靶 + 2 条 ③ 兜底注记，
  见下表与投单块；交付证据见本票末尾「交付后补记」。
- **需求出处**：Phase 4 路线表既登记项"P4-2 可移植部署未开始"；2026-11-29 决策人提出
  "部署到孩子电脑（免 Docker 单命令形态）"——真实需求信号出现，正式立项，非凭推演排期。
- **依赖**：P4-1（默认只绑回环纪律）/ P4-1b（部署面命令体检）/ P4-1c（备份 CLI）。
  **本票性质**：把 `docs/deploy/from-zero.md` 已文档化的"形态 B：原生"从**试用形态**（双进程 +
  Vite dev）升级为**可分发形态**（api 单进程托管构建产物 + 单命令脚本）。零迁移、零新依赖
  （`StaticFiles`/`FileResponse` 是 starlette 内置）、零 compose/nginx/Dockerfile 改动。
- **盘上实读（2026-11-29 审核方实测，写断言时逐字以此为准）**：
  ① `app/main.py` 只有 `include_router`，**无 StaticFiles / CORS / mount**——静态托管是真增量。
  ② `run-trial.ps1`（84 行）：预检 venv+npm → 清端口 → `alembic upgrade head` → 后端
  `127.0.0.1:8000` 新窗口 → `npm install` → 前端 `npm run dev` 新窗口（Vite 把 `/api` 代理到
  8000）；`-Stop` 幂等停止。它是**双进程试用形态**，不是分发形态。
  ③ `requirements.txt` 无 pyproject；`Dockerfile FROM python:3.12-slim`；from-zero 写
  "Python ≥ 3.11 / Node ≥ 18（形态 B）"。
  ④ 根 `.gitignore` 已忽略 `wengu-web/dist/`（:16/:24/:26）——构建产物不进仓库。
  ⑤ `docs/deploy/from-zero.md` 已是正式 runbook：第 0 步形态表（A Docker / B 原生）、
  **双库陷阱已有警告**（形态 B 数据在 `wengu-api\data\`，与形态 A 的 `data\` 不是同一份）、
  首启检查开的是 `localhost:5173`。
  ⑥ `docs/deploy/mobile-access.md`：远程只认 Tailscale；`tailscale serve` 示例指向 5173
  ——单进程后形态 B 应指 8000，两形态端口双口径要写清。
  ⑦ compose api/web 默认只绑回环；容器内 web 由 nginx 托管，**容器镜像里没有
  `wengu-web/dist`**——这是"挂载逻辑对 compose 零影响"的天然保证。
  ⑧ CLI 测试先例：`test_backup_cli_service.py` 直接 import `scripts.backup_cli.main` 用 pytest
  测——Python 侧可测，**PowerShell 脚本无自动测试框架**（走人工验收步骤，P6-6 先例）。
  ⑨ 现网无 CORS 中间件（dev 靠 Vite 代理）——同源托管后依然不需要，**不加**。
  ⑩ 未知路径 404 语义：多份集成测试断言 404——SPA fallback **必须保持 `/api/*` 的
  404 JSON 语义**。
  ⑪ `app/core/config.py:13` 有 `PROJECT_ROOT = API_DIR.parent`；`seeds_dir` 的
  `Field(default=..., validation_alias=...)` + `_normalize_paths` 的 `_resolve` 是新字段
  `web_dist_dir` 的照抄样板。
  ⑫ `目录结构.md` 对**根级文件是逐个列举的**（`docker-compose.yml` :18、`run-trial.ps1` :19
  都在）——新增 `deploy-local.ps1` **必须登记**，与既有条目同款格式。
  ⑬ 基线：后端 **1043 passed** / 前端 **69 tests**（main `ad9d655`，交付时以 `--collect-only`
  实取为准）；业务表 **23 张**、head `0026_recitation_source` 本票不变。
  ⑭ `.ps1` 编码纪律（AGENTS 记忆层）：UTF-8 **BOM + LF**、PS 5.1 兼容（不用 `&&`）——
  新脚本照 `run-trial.ps1` 盘上现状（施工方开工前先读它）。

- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 静态托管（唯一新 Python 代码）**：`Settings` 加 `web_dist_dir`（默认
     `PROJECT_ROOT / "wengu-web" / "dist"`，env `WENGU_WEB_DIST_DIR`，解析照 `seeds_dir` 样板）；
     `create_app()` 在**全部 `include_router` 之后**：dist 目录存在**且含 `index.html`** 才挂载
     ——compose 容器天然没有该目录 → 零行为变化，同一份代码两形态无分叉。行为要求四条：
     `/assets/*` 静态 200；非 `/api` 深链（如 `/recitations`）SPA fallback 返回 `index.html`；
     **`/api/*` 未匹配路径保持 404 JSON**；挂载根必须是 dist 目录本身（**不得挂仓库根**，
     防 `/data/wengu.db` 可下载）。
  2. **R2 单命令脚本（D1）**：新建 `deploy-local.ps1`（仓库根，与 `run-trial.ps1` 平级，
     UTF-8 BOM + LF、PS 5.1 兼容）：参数 `-Rebuild`（强制重建 dist）与 `-Stop`（幂等清端口）。
     流程：预检（git/python 必须；**node 缺失且 `dist\index.html` 已存在 → 放行**并提示免构建
     路径；dist 缺失且 node 缺失 → 可读报错）→ venv + `pip install -r requirements.txt`
     （venv 已在则跳过建）→ 构建（dist 缺失或 `-Rebuild` 时 `npm install` + `npm run build`，
     照 `run-trial.ps1` 现网写法）→ `alembic upgrade head`（失败即停）→ 清 8000 → 起
     uvicorn `127.0.0.1:8000` **单进程**（托管 dist）→ `Start-Process` 打开浏览器。
     `run-trial.ps1` **保留不动**（开发者试用脚本，历史不改写），from-zero.md 形态 B 改指向
     新脚本。
  3. **R3 免 Node 路径（D2）**：dist 已存在则脚本不要求 Node——孩子电脑依赖从
     "Git + Python + Node"降到 **Git + Python**；dist 由家长在任意机器构建后拷贝
     （from-zero.md 写明拷贝目标路径与"构建版本要与服务代码同版本"的对应关系）。
  4. **R4 文档（D3）**：`from-zero.md`（第 0 步形态表 B 行改"单进程 `127.0.0.1:8000`/免
     Docker"、形态 B 段改写为 `deploy-local.ps1` 单命令、首启检查 URL 改 8000、保留
     双库陷阱警告）；`mobile-access.md`（tailscale serve 端口双口径：形态 A 5173 / 形态 B
     8000）；`README.md` 部署表补形态 B 一行。三处均为必改清单正式成员。
  5. **R5 平台（D4）**：Windows only（PowerShell 5.1 兼容）；macOS/Linux 原生形态不在本票
     （compose 覆盖）。
  6. **R6 可验证性边界**：Python 侧（挂载/容忍/安全/404 语义）进 DoD 断言；**PowerShell
     脚本行为无自动测试框架**，全部写进【人工验收步骤】（交付要求、非断言，P6-6 先例）。

- **任务**：
  A) `wengu-api/app/core/config.py`：`Settings` 加 `web_dist_dir`（照 `seeds_dir` 样板：
     default + validation_alias + `_normalize_paths` 解析）。
  B) `wengu-api/app/main.py`：`create_app()` 按裁定 1 挂载与 fallback（`FileResponse` /
     `StaticFiles` 来自 starlette，零新依赖）。
  C) `deploy-local.ps1`（新增，仓库根）：按裁定 2。
  D) `wengu-api/tests/integration/test_static_hosting.py`（新增）：fixture 造 tmp dist
     （`index.html` 含唯一标记串 + `assets/app.js` 含资产标记串），
     `monkeypatch.setenv("WENGU_WEB_DIST_DIR", ...)` + `get_settings.cache_clear()`
     （P6-6 先例），ASGITransport 客户端断言 DoD 2–6。
  E) 文档三处（裁定 4）。
  F) `目录结构.md` 根级登记 `deploy-local.ps1`（实读 ⑫）；`CHANGELOG.md`；`TICKETS.md`
     本票状态行；`docs/STATUS.md` 六处翻新（含 **§2 路线表 Phase 4 行**：P4-2 从"未开始"
     改为已交付状态）。

- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；合成 fixture dist；不写会漂的计数）**：
  1. 白名单 12 文件 + `requirements.txt` / `docker-compose.yml` / `wengu-api/Dockerfile` /
     `wengu-web/**` / `run-trial.ps1` diff 全空；零迁移（head 仍 0026、业务表仍 **23 张**、
     `test_migrations.py` 未改仍绿）。
  2. dist 存在：`GET /` → **200** text/html 且含 fixture 唯一标记串；`GET /recitations` →
     **200** 同 HTML（SPA 深链 fallback）。
  3. `GET /assets/app.js` → **200** 含资产标记串（存在性断言在前）；`GET /data/wengu.db` →
     **404**（安全语义：挂载根不得是仓库根）。
  4. `GET /api/nonexistent` 与 `POST /api/nonexistent` → **404** 且响应体为
     `{"detail": ...}` JSON（现网 404 语义保持，不得被 HTML fallback 吃掉）。
  5. 缺 dist：`create_app()` 正常启动，`GET /` → FastAPI 默认 404 JSON（现行为零变化）；
     dist 存在但缺 `index.html` → 同样不挂载（容忍半成品目录）。
  6. `WENGU_WEB_DIST_DIR` 覆盖默认路径生效（指向 tmp fixture）。
  7. 挂载注册在全部 `include_router` 之后：**既有全套测试零改动仍绿**。
  8. 后端全量 `pytest -q` = 开工基线（`--collect-only` 实取，现值 1043）+ 本票新增条数；
     `ruff check --no-cache .` 全仓绿；EOL 守卫绿（新 `.ps1` 的 BOM/LF 口径照
     `run-trial.ps1` 盘上现状，施工方开工前实读确认）。
  9. 文档三处（from-zero / mobile-access / README）与实跑一致：形态 B 单命令、双端口口径、
     免 Node 路径、双库陷阱警告保留；`目录结构.md` 根级登记新脚本。
  10. 前端 `npm run build` 产物可被单进程托管（人工验收佐证）；`npm --test` 基线
     **69 tests / 0 fail** 不变（本票零前端代码改动）。
  - **【人工验收步骤】（交付要求，非断言——PowerShell 无自动测试框架，本票不假装）**：
    贴实际输出：`deploy-local.ps1` 全流程（预检→venv/pip→构建→迁移→起服务→浏览器自动打开
    界面）+ `-Stop` 幂等 + 重跑幂等 + **免 Node 路径**（`node_modules` 临时改名模拟无
    Node，dist 在 → 可启动）+ 单进程形态下 P6-6 灌库按钮与只读预览可用（回归）+ 实测耗时。

- **蕴含自检（审核方已按 §8 三条自检逐条纸面推演；推不出的立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | 去掉"dist 存在且含 index.html"判断直接挂载 | 红 | R1 容忍语义 | DoD 5：缺目录启动应正常；直接挂载 `StaticFiles` 对不存在目录抛错 → 红 |
  | 2 | SPA fallback 不排除 `api/` 前缀 | 红 | R1 的 404 语义保持 | DoD 4 断言未知 `/api` 为 JSON；返回 HTML 即红 |
  | 3 | 只挂 `/assets` 不写 catch-all | 红 | R1 深链要求 | DoD 2 的 `/recitations` 得 404 → 红 |
  | 4 | 挂载根改成仓库根 | 红 | R1 安全语义 | DoD 3 断言 `/data/wengu.db` 404；可下载即红 |
  | 5 | 默认路径写死为容器内路径 | 红 | R1 默认值口径 | DoD 2 在原生仓库布局下找不到 dist → 红 |
  | 6 | `WENGU_WEB_DIST_DIR` 不读 | 红 | R1 env 覆盖 | DoD 6 红 |
  | 7 | catch-all 注册成全方法 | 红 | R1"仅 GET" | DoD 4 的 POST 断言被 HTML 打中 → 红 |
  | 8 | 挂载注册在 `include_router` 之前 | 红 | Starlette 按注册顺序匹配 | 任意 API GET 被 fallback 抢答 → 既有全套测试崩（兜底③ 兜住） |
  | 9 | `requirements.txt` 加新依赖 | 红 | 禁止项 | diff 红 |
  | 10 | 动 compose / Dockerfile / `wengu-web/**` | 红 | 禁止项 + DoD 5 | diff 红；容器内无 dist 目录、行为必须零变化 |
  | 11 | 〔**不列靶**〕脚本跳过 `alembic upgrade` / 免 Node 判断写反等脚本行为 | — | **§8 ③ 兜底**：PowerShell 无自动测试框架，写自动靶即假绿守卫 | 全部列入 DoD 9 人工验收步骤逐项核 |
  | 12 | 〔**不列靶**〕`run-trial.ps1` 旧行为不变 | — | **§8 ③ 兜底**：它被禁止改动，`git diff` 空即证，无需单列靶 |

  空集自检：fixture 的 `index.html` 与 `assets/app.js` 都写入唯一标记串（防"200 但内容错"
  恒真）；靶 4 的安全断言前先断 `/assets/app.js` 200 可达（防"静态全 404 也恒真"）。

- **必改清单**（共 **12 个文件**）：`wengu-api/app/core/config.py` / `wengu-api/app/main.py` /
  `wengu-api/tests/integration/test_static_hosting.py`（新增）/ `deploy-local.ps1`（新增，
  仓库根）/ `docs/deploy/from-zero.md` / `docs/deploy/mobile-access.md` / `README.md` /
  `目录结构.md`（根级登记新脚本）/ `CHANGELOG.md` / `TICKETS.md`（本票状态行）/
  `docs/STATUS.md`（头部三行 + 交付区新增本票 + **§1 内所有「当前待审」指针句一并翻转** +
  §2 路线表 **Phase 4 行**（P4-2 从"未开始"改为已交付）+ §4 相关节 + §7 视残留增补）/
  `docs/tooling/qoder-build-plan.md`（本投单块 + 交付后补记）。
  **明确不改**：`app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、
  `requirements.txt`、`docker-compose.yml`、`wengu-api/Dockerfile`、`wengu-web/**`（零前端代码
  改动）、`run-trial.ps1`（D1 定案保留不动）、`scripts/**`。

- **禁止**：挂载根用仓库根；catch-all 注册成非 GET 方法；挂载在 `include_router` 之前；
  加 CORS 中间件（实读 ⑨ 同源不需要）；加任何 Python 依赖；把 `dist` 提交进仓库；动
  `run-trial.ps1` / compose / Dockerfile / nginx 配置 / `wengu-web/**`；做开机自启 /
  计划任务注册（家长按需自行配，P4-1c 文档已有备份先例）；做 macOS/Linux 原生形态（D4）；
  改数据目录语义（形态 B 仍 `wengu-api\data\`，双库陷阱警告必须保留）；给 `ItemView`/
  API 契约加字段；`--skip` / `xfail`；测试里 subprocess 跑 git / alembic / npm。

- **残留风险（交付时如实报告）**：
  - Vite dev 与生产 build 的差异首见真机——人工验收步骤覆盖；若发现构建产物行为差异
    （如路由 base），如实报告另议，不现场改。
  - `8000` 落 Hyper-V 保留段的既有处置照旧（from-zero 第 1 步的 netsh 检查）。
  - 单进程 = 起服务即自动 `alembic upgrade head`（与 Dockerfile CMD 同语义）——
    **升级前备份先行**纪律不变，from-zero 第 4 步保留。
  - "release 附 dist 完全免构建"路径不在本票（等真有第二台免 Node 机器的需求再议，
    不预设）。
  - 双库陷阱照旧：形态 A 与形态 B 数据目录不同，from-zero 警告必须保留。

- **投单纪律**：`git fetch origin; git switch -c feat/p4-2-portable-deploy origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对并贴清单（越界即停，**白名单是 12 个文件**）；交付贴十条 DoD
  的运行态输出、蕴含表 1–10 各 RED→GREEN、第 11/12 两条"不列靶"的理由复述、
  【人工验收步骤】的实跑原文、全量 pytest / ruff / EOL 尾部统计；单列「审核方需复核的点」；
  卡面与盘上不符时以盘上为准并上报，不要硬凑。

- **交付后补记（2026-11-29，提交前实跑）**：
  - **实际基线偏差**：卡面⑬写 main `ad9d655`，但 `git fetch origin` 后最新 main 是
    `bd7b276`（P6-6 merge `848cb3d` 之后又含 P4-2 出卡提交）；本分支从
    `origin/main bd7b276` 创建。保留卡面原文作历史，按最新 main 施工并在此上报。
  - **自动验收**：新增 6 条集成测试；定向 6 passed；后端全量 **1049 passed in 675.48s**
    （1043 + 6）；Ruff 全绿；迁移/EOL/文档守卫 **35 passed**；前端 **69/0**、lint 与生产
    build 绿（8.01s）。10 个蕴含靶全部 RED→GREEN，源码恢复后 SHA-256 一致。
  - **零越界证据**：只动白名单 12 文件；迁移/head `0026_recitation_source`/23 表不变，
    `test_migrations.py`、`requirements.txt`、compose、Dockerfile、`wengu-web/**` 与
    `run-trial.ps1` diff 全空。新脚本 UTF-8 BOM + LF、Windows PowerShell 5.1 parser OK。
  - **人工验收阻塞（DoD 10）**：8000 当前由既有 `wengu-api` Docker 容器 `a5b7a0a3f232`
    与 WSL relay PID 11340 占用；未经授权不停止既有容器/进程。因此脚本全流程、`-Stop`
    幂等、重跑、免 Node 路径、各阶段实测耗时及原生单进程 P6-6 UI 回验均未完成。
  - **卡面文字偏差**：蕴含靶 11 引用“DoD 9 人工验收”，实际人工验收在 **DoD 10**；DoD 9
    是文档核对。该引用是卡面笔误，不改写历史，按 DoD 10 执行并如实标阻塞。
  - **审核方需复核**：API/data 的未匹配 POST 显式返回 404，非 API 页面 POST 返回 405
    （避免 GET catch-all 造成 405 污染 API 404）；免 Node 文档写“从 PATH 排除 Node”，
    不能仅改名为 `node_modules` 来冒充；脚本清端口会停止监听进程，真机验收前需确认
    是否允许接管当前 Docker/WSL relay。

### P4-5 mastery 近期窗口（v2.8 §19-E；改掌握度语义，零迁移）
- **背景（2026-11-12 读盘）**：`services/recompute.py:98-125` 的 `mastery()` = 该 concept **全部历史**正确率，
  docstring 自述"确定性占位实现"；而 `review_policy.review_interval()` 用 `基础档 × (1 + mastery × 4)` 算间隔
  → 两年前答对 10 次、最近连错 3 次的孩子 mastery 仍高、间隔反被拉长（评估报告 §4.2 #7 / §5.1）。
- **参数已定（2026-11-12 用户确认）**：窗口 **N = 20**（按 concept 取最近 20 次计入掌握度的作答事件，
  沿用 `_counts_toward_mastery` 与 `_dedupe_grading_versions`）；**样本 < 5 回退全历史**（避免冷启动抖动）；
  多 concept 仍取最小 mastery；`is_graduated` 与 `GRADUATION_STREAK` **一字不改**。
- 交付：
  - 模块级常量 `MASTERY_WINDOW_SIZE = 20`、`MASTERY_MIN_SAMPLE = 5`（便于回归与将来调参，**不做运行时可配**）；
  - `recompute.mastery()` 改窗口实现：沿用 `_events_for_mistake` 的确定性排序（`occurred_at` + `repr` 稳定键），
    按 concept 过滤后取末尾 N 条；样本不足回退全历史；docstring 写明窗口值、回退阈值、仍为推导值可整体重算；
  - 设计文档 §5.4/§16 的"掌握度自适应"表述与代码对齐（不再暗示已实现时间衰减）；STATUS/CHANGELOG 记录语义变更
    与影响面（复习间隔可能整体缩短，属预期）。
- DoD：单测覆盖 ①窗口内全对 → 1.0；②窗口内全错但历史全对 → mastery 显著下降（证明窗口生效，非全历史）；
  ③样本 <5 → 与全历史结果一致（回退）；④恰好 20 / 21 条边界；⑤申诉改判在窗口内仍只计最高 `grading_version`；
  ⑥多 concept 取最小值不变；⑦`is_graduated` 既有断言一字未改仍绿；⑧同输入两次重算相等（幂等）。
  全量 pytest 绿 + `ruff check --no-cache`；**零迁移**。
- 禁止：把 mastery 存成列或缓存；改 `GRADUATION_STREAK`/毕业条件；引入 FSRS 或新依赖；
  把窗口参数做成运行时可配（无证据，先常量）；顺手改 `review_interval` 的公式形状。

### P4-6 公式题判分：受限 LaTeX 子集归一 + sympy 语义等价（v2.8 §19-E；零新依赖）
- **背景（2026-11-12 读盘）**：`requirements.txt` 已声明 `sympy>=1.13,<2`（注释写"judgeAnswer 用"），
  但全仓 `grep sympy` **零命中**——声明未使用；判分实际只走 `judge/normalize.py` 的字符串/有理数规范化，
  `\frac{1}{2}` vs `0.5`、`2(x-3)+4=3x-5` 的等价变形在字符串比对下会误判（评估报告 §5.2 公式盲点）。
- **路径已定（2026-11-12 用户确认"按建议"）**：**不引入 antlr**（`sympy.parsing.latex` 需 antlr4-python3-runtime，
  属新重依赖）；改**受限 LaTeX 子集归一 + `sympy.sympify` 等式判断**；超出子集或解析失败 → **降级自评并标 `formula_fallback`**，
  绝不猜对错。
- 交付：
  - 新增 `judge/latex_subset.py`：确定性字符串规则转换器，支持子集 `\frac{a}{b}` / `\sqrt{a}` / `a^{b}` /
    `\cdot` `\times` `\div` / `\left` `\right` / `\%` / `\pi` / `e^{x}` / 四则括号与等号两侧；
    **超出子集（积分、求和、矩阵、`\begin{...}`、未识别宏）抛 `UnsupportedLatex`**；
  - `judge/normalize.py` 增 `formula_equivalent(a, b) -> bool | None`（None = 不可判）：先走现有 NFKC/有理数规则，
    再试 sympy；`sympify` 前后做变量与运算白名单检查，**禁 eval/exec、禁任意属性调用**，只做 `Eq` / `simplify(lhs-rhs)==0`；
  - `judge_answer` 接入：仅当题目为公式类时尝试——**触发面 = 题面/答案含 `\宏` 或 `^` 标记**
    （卡原写的 `answer_kind == formula` 未实现，2026-11-13 交付后由审核方收敛口径）；
    返回 正确 / 错误 / **unknown → fallback**；
  - fallback 走既有自评路径（`source=student_self`），UI 标注"公式题：系统未自动判定，请自评或家长核对"，
    `formula_fallback` 作为标签记入 payload（**不进判分结论、不影响掌握度算法**，须有集成断言锁定）；
  - 题库 `verify` 表达式仍走 AST 沙箱，本票不改。
- DoD：正例 ≥12 条（`\frac{1}{2}≡0.5`、`\sqrt{16}≡4`、常数/单位等价等；**纯文本等式如 `2(x-3)+4=3x-5`
  与 `x=3` 不进公式分支**，由既有文本/有理数规范化比对处理，等价性仅在 `formula_equivalent` 函数层断言）；
  负例不误判为对；`UnsupportedLatex` 用例（积分/矩阵/未知宏）→ 返回 None 且走自评、不报错；
  **白名单必须被"语法合法但结构被禁"的输入直接打到 `_parse_formula_side` 上并断言精确拒绝码**
  （属性访问/下标/多参或关键字调用/白名单外名/下划线名/字符串常量/裸 lambda/超大常数），
  且变异"关掉 `_validate_formula_ast` 闸门"时这批用例必须全部变红；同输入重放一致；
  全量 pytest 绿 + `ruff check --no-cache` + build；**`requirements.txt` 零变化**。
- 禁止：引入 antlr4-python3-runtime 或任何新依赖；`eval`/`exec` 或 unrestricted `sympify`；
  把 fallback 伪装成"判对"；对依赖图形的题（`figure`）启用公式判分；改 `judgeAnswer` 既有非公式路径行为。

---

### P4-7 deploy-local.ps1 / run-trial.ps1 假失败根治（PS 5.1 stderr 合并 + 旧 pip 读 UTF-8 无 BOM requirements；零生产代码、零迁移、零新依赖）

- **状态**：**已合并**（2026-12-01 出卡、同日交付并合并：**PR #87 → main `762f6fb`**，squash，
  交付 commit `9a883e1`；基线 `c405805`；PR #87 CI 三 job 全绿（api 5m43s / web 24s /
  transcribe 13s）；合并树与分支树同为 `e0421314`，远端分支已删并 `ls-remote` 复核。
  五条口径由决策人拍板：**P1** 只修根目录两个启动脚本，
  `scripts/**` 一字不动；**P2** 照仓内既有 `Invoke-NativeText` 写法在两个脚本内各自内联同款
  helper，不抽公共模块；**P3** `$env:PYTHONUTF8 = "1"` 由脚本自设、禁止删 `requirements.txt`
  中文注释；**P4** pip 调用加 `--disable-pip-version-check`、不加 `pip install -U pip`；
  **P5** 新增纯文本静态守卫 `wengu-api/tests/unit/test_deploy_scripts_static.py`。
  蕴含自检 14 条有牙靶 + 2 条 ③ 兜底不列靶，见下表与投单块。
  交付复验：施工方 14 靶全 RED→GREEN；审核方 3 探针换靶——改名 helper 红、删
  `$code = $LASTEXITCODE` 红、**新增裸 `git fetch origin` 绿（守卫覆盖面外）**，已登
  `docs/STATUS.md` §7 第 28 条并写明「新增原生命令必须同步扩守卫」；合并后 main 实取
  collect **1069**、静态守卫 8 passed、文档守卫 16 passed、PS 5.1 解析两脚本 OK。
  **真机验收欠账未结**（§7 第 24 条链：审核方真机跑通全流程 + 假失败因果复现）——
  **合并不等于验收通过**。**（2026-12-01 同日结案括注：审核方真仓真库全流程取证完成——Run1
  全流程 rc=0、8 秒、alembic no-op 实证、`-Stop` 与隐藏 node/npm 幂等重跑、真库跑前跑后
  逐项一致，见 docs/STATUS.md §7 第 24 条括注；假失败因果复现 E1/E2 系列/E2g/E3g 同日完成，
  见 §7 第 28 条括注。）**
- **需求出处**：2026-12-01 决策人在**另一台 Windows 机器**用千问办公 agent 按 `DEPLOY.md` 实跑部署，
  回报"没能直接用 `deploy-local.ps1`，只能手工等价步骤起服"，给出三条原因；审核方在本机逐条复验：
  **①编码**前提全部核实（`wengu-api/requirements.txt` 无 BOM、44 行中 23 行含非 ASCII、
  按本机 locale `cp936` 解码在 `0x93 / 位置 116` 失败），但成因是 **pip 版本差异**——本机 venv 的
  pip `26.2.2` 在 `pip/_internal/req/constructors.py` 里写死 `open(filename, encoding="utf-8",
  errors="ignore")`，实跑 `pip install --dry-run --no-index -r requirements.txt` 在默认 locale 下
  **不报错**；新机器 `python -m venv` 自带的旧 pip 走 locale 回退解码，所以对方炸得实。
  **②EAP=Stop + pip notice** 机制说法修正：本机 PowerShell `5.1.26100.9818` 实测两态——
  native 命令写 stderr、`$ErrorActionPreference="Stop"`、**不做重定向**时**不抛**；
  同一条命令**加 `2>&1` 合并**立刻抛 `RemoteException`。真实触发条件是"stderr 被合并/捕获"，
  而 agent 与 CI 取证几乎都用 `2>&1`，这就是"脚本假失败、手工逐步跑却成功"的原因。
  **③node/npm 来自 agent 自带临时 PATH** 我方未复现（本机 PATH 内是真装 Node `v24.14.1`），
  标未核实；但与脚本实现吻合（`Get-Command node` / `Get-Command npm` 取径，`Start-Process`
  起的分离进程继承调用会话环境）。
- **依赖**：P4-2（原生单进程部署脚本，PR#83 → `61de803`）；`docs/STATUS.md` §7 第 24 条
  "P4-2 原生部署人工验收欠账（转 12-01 试用窗口）"与第 25 条"`deploy-local.ps1` 清端口的 Docker 隐患"。
  **本票性质**：只改两份 PowerShell 启动脚本的**调用写法**与一份新增静态守卫测试 + 四处文档；
  **零生产代码、零迁移、零新依赖、零 API 契约改动、零前端改动**；Docker 形态（compose）不受本票影响。
- **盘上实读（2026-12-01 审核方 python 实取；写断言逐字以此为准，行号只作定位不作断言）**：
  ① `deploy-local.ps1`：UTF-8 **带 BOM**、CR=0；含 `$ErrorActionPreference = "Stop"`；
  pip 调用为 `& $py -m pip install -r (Join-Path $api "requirements.txt")`，**不含**
  `--disable-pip-version-check`、**不含** `PYTHONUTF8`、**不含** `2>&1`；前台 native 调用面为
  pip / `npm install` / `npm run build` / `& $py -m alembic upgrade head`；Node 取径用
  `Get-Command node` 与 `npm.cmd`；起服用 `Start-Process`；端口字面 `$apiPort = 8000`、
  URL 字面 `http://127.0.0.1:$apiPort`；参数面只有 `-Rebuild` / `-Stop`。
  ② `run-trial.ps1`：UTF-8 **带 BOM**、CR=0；同样含 `$ErrorActionPreference = "Stop"`；
  前台 native 调用面为 `& $py -m alembic upgrade head` 与 `npm install`（Node 取径用
  `Get-Command npm`）；**不含** pip 实际调用（只在 throw 文案里提到 pip）；
  端口字面 `$apiPort = 8000` 与 `$webPort = 5173`；参数面只有 `-Stop` / `-Install`。
  ③ **仓内已有正确样板**：`scripts/remote-check.ps1` 定义了 `Invoke-NativeText([scriptblock]$Command)`，
  注释原文即"PS 5.1 下 EAP=Stop 时，原生命令写 stderr 会抛 NativeCommandError；这里临时放宽，
  只按退出码与输出判断成功与否"，实现为"存旧值 → 设 `Continue` → `try` 内 `& $Command 2>&1 | Out-String`
  并取 `$LASTEXITCODE` → `finally` 还原"。`scripts/restore.ps1` 亦已含 `Set-StrictMode -Version Latest`。
  **本票照这个既有写法做，不新造第三种写法。**
  ④ 守卫现状：`wengu-api/tests/unit/` 下**不存在**任何针对 `.ps1` 内容的测试
  （`test_repo_eol.py` 只钉 `.gitattributes` 里的 `"*.ps1 text eol=lf"` 字面，不读脚本正文）；
  即"脚本写法"目前**零自动化面**——本票新增的静态守卫是第一个。
  ⑤ 基线（交付时一律实取为准）：后端全量 **1061 passed**、前端 `node --test` **75 tests / 0 fail**、
  Alembic head `0026_recitation_source`、业务表 **23 张**、`ruff check --no-cache .` 全仓绿。
  ⑥ `docs/STATUS.md` §7 是有序列表，当前盘上最大编号 **26**；本票追加一条，
  **编号由交付时实取 +1，卡面不写死**。
- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 native 调用一律走"临时放宽 + 只看退出码"**：在 `deploy-local.ps1` 与 `run-trial.ps1` 内
     **各自**新增一个 helper（名字照仓内样板叫 `Invoke-NativeText`），实现照 ③ 的四步写死：
     存 `$ErrorActionPreference` 旧值 → 设 `"Continue"` → `try` 内执行并取 `$LASTEXITCODE` →
     `finally` **必须还原**。脚本内**每一处**前台 native 调用（pip / npm install / npm run build /
     alembic upgrade head）都必须经该 helper 或等价的"放宽 + 还原"块；失败判定**只**按
     `$LASTEXITCODE`，并**保留现有中文可读报错文案**（`后端依赖安装失败` / `npm install 失败` /
     `npm run build 失败` / `alembic 迁移失败` 逐条不许改语义）。
     **禁止**用 `2>&1` 把错误整体吞掉后不查退出码；**禁止**把 `$ErrorActionPreference` 全局改成
     `SilentlyContinue`（会连带掩盖 `Write-Error` 与真异常）。
     `Start-Process` 起的后台服务不属于前台 native 调用，**不套 helper**（它不产生需判定的 stderr）。
  2. **R2 编码前置由脚本自设**：`deploy-local.ps1` 内在**首次 pip 调用之前**设
     `$env:PYTHONUTF8 = "1"`，值必须是**字面 `"1"`**（不许写 `"0"`、不许从变量反算、不许放到
     pip 之后）；`run-trial.ps1` 不做实际 pip 安装，故**不设**该变量（不设即正确，别"顺手统一"）。
     **禁止**为解决编码去改 `wengu-api/requirements.txt`（含删中文注释、加 BOM、改行尾）。
  3. **R3 pip 静默化**：pip 调用必须带字面 `--disable-pip-version-check`，从源头不再产生
     "可升级"notice。**禁止**加 `python -m pip install -U pip`（多一次联网、引入 pip 版本漂移，
     且脚本可重复性变差）。
  4. **R4 对外契约一字不动**：参数面（`-Rebuild` / `-Stop` / `-Install`）、端口字面
     （`8000` / `5173`）、URL 字面 `http://127.0.0.1:`、数据目录提示、`Stop-OnPort` 行为、
     以及 `deploy-local.ps1` 已有的"已有 `dist\index.html` 免 Node"分支，全部保持原样。
     **禁止**在本票顺手做 §7 第 25 条的"端口被 docker/WSL relay 占用时给可读报错退出"
     （那属 **P4-2b 统一形态选择器**，卡面已明记不预设）。
  5. **R5 守卫形态 = 纯文本静态断言**：新增 `wengu-api/tests/unit/test_deploy_scripts_static.py`，
     只读两份 `.ps1` 的**文本与字节**（BOM、CR、字面串、helper 定义与调用处的先后顺序），
     **绝不**执行 PowerShell、**绝不** `subprocess` 跑 git / alembic / npm / powershell。
     必须**逐文件**断言（两文件分别查），并对"凡出现 X 必须 Y"式断言配**存在性**断言
     （例：断"所有 pip 调用都带 `--disable-pip-version-check`"之前，先断脚本里至少有 1 处 pip 调用）。
  6. **R6 文档同步**：`DEPLOY.md` §2、`docs/deploy/from-zero.md` 形态 B、`docs/deploy/agent-ops.md` §4
     三处按新事实改写；`docs/STATUS.md` §7 追加一条并翻转交付区与指针句。
     改 `from-zero.md` 时**不得**破坏 P5-21 守卫：四个 `winget --id` 字面 ID 不变、
     不得让 `docs/deploy/docker.md` 与 `from-zero.md` 的安装命令子串分叉（本票不改 docker.md）、
     新增文字里不得出现"等 `vX.Y.Z` 打出来"式未来句与"现在请跟 `v0.x`"式旧标签指引、
     段落若出现版本号必须同段含 `git describe --tags`。
- **任务**：
  A) `deploy-local.ps1`：按 R1 加 `Invoke-NativeText` 并把 pip / npm install / npm run build /
     alembic 四处前台调用接入；按 R2 在首次 pip 之前设 `$env:PYTHONUTF8 = "1"`；
     按 R3 给 pip 加 `--disable-pip-version-check`。保持 BOM + LF。
  B) `run-trial.ps1`：按 R1 加同款 helper 并接入 `npm install` 与 `alembic upgrade head`；
     **不**设 PYTHONUTF8（R2）。保持 BOM + LF。
  C) `wengu-api/tests/unit/test_deploy_scripts_static.py`（新增）：按 R5 写守卫，逐文件断言
     helper 定义存在 + 被调用 ≥1 次 + `finally` 还原存在 + 字面 `"1"` + 字面
     `--disable-pip-version-check` + BOM/CR + 参数与端口字面不变 + "PYTHONUTF8 早于 pip"顺序断言。
  D) `DEPLOY.md` §2：加"跑脚本前无需手设任何环境变量（脚本自设 `PYTHONUTF8`）"与
     "**不要用 `2>&1` 或管道捕获脚本来判成败**，只看退出码与脚本自己 throw 的中文原因"；
     并把"新机器首次必须构建前端（`dist` 不进仓库）"从 §0 表格提到正文一句。
  E) `docs/deploy/agent-ops.md` §4：新增两条实证坑——"PS 5.1 下 EAP=Stop + stderr 被合并 =
     终止性错误，agent 取证用 `2>&1` 会让部署脚本假失败"与"新建 venv 自带旧 pip 按 locale 解码
     `requirements.txt`，中文 Windows 上会 UnicodeDecodeError；新版 pip 已强制 UTF-8 读取，
     故该现象随 pip 版本而变，不要据此判定'没坏'"。
  F) `docs/deploy/from-zero.md` 形态 B 段：同步 D 的两条口径（守 R6 守卫边界）。
  G) 文档四处：`CHANGELOG.md` Unreleased；`docs/STATUS.md`（§7 追加一条 + 交付区新增本票条目 +
     头部快照行 + 「当前待审」指针句 + §2 路线表本票行）；`TICKETS.md` 本卡状态行；
     本文件投单块与交付后补记。
- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；不写会漂的计数与行号）**：
  1. 零生产改动：`wengu-api/app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、
     `scripts/**`、`docker-compose.yml`、`Dockerfile`、`README.md`、`README-en.md`、`目录结构.md`、
     `docs/deploy/docker.md`、`docs/deploy/backup-restore.md`、`docs/deploy/mobile-access.md`、
     `transcribe/**`、`docs/templates/**` diff 全空；零迁移（head `0026_recitation_source`、
     业务表 23 张、`test_migrations.py` 未改仍绿）；前端 `node --test` 条数不变。
  2. helper 双件齐：`deploy-local.ps1` 与 `run-trial.ps1` **各自**含 `Invoke-NativeText` 定义，
     且定义体内同时出现"设 `Continue`"与"`finally` 还原"两段字面；两文件**分别**断
     "helper 被调用 ≥1 次"（存在性，防空集）。
  3. 前台 native 调用全覆盖：两脚本内**每一处** `pip install` / `npm install` / `npm run build` /
     `alembic upgrade head` 调用行都处在 helper 调用或等价放宽块内（断言方式：这些字面串在盘上
     只允许出现在被包裹的调用点，不得新增裸调用行；`Start-Process` 行除外）。
  4. 编码前置：`deploy-local.ps1` 含字面 `$env:PYTHONUTF8 = "1"`，且该行的**字符位置早于**
     首次 pip 调用行（顺序断言，不是"文件里存在即可"）；`run-trial.ps1` **不含** `PYTHONUTF8`
     （反向断言，防"顺手统一"）。
  5. pip 静默：`deploy-local.ps1` 的 pip 调用行含字面 `--disable-pip-version-check`；
     且**不含** `install -U pip` / `install --upgrade pip`（反向断言，防 R3 被越界实现）。
  6. 对外契约不变：`-Rebuild`、`-Stop`、`-Install`、`$apiPort = 8000`、`$webPort = 5173`、
     `http://127.0.0.1:` 六串逐字仍在各自原脚本；四条中文失败文案（`后端依赖安装失败` /
     `npm install 失败` / `npm run build 失败` / `alembic 迁移失败`）逐字仍在。
  7. 编码与行尾：两份 `.ps1` 仍 **UTF-8 带 BOM** 且 CR=0；新测试文件 LF / UTF-8 / 无 BOM；
     `test_repo_eol.py` 未改仍绿。
  8. 守卫自身有牙：DoD 2–7 每一条都各配一次变异证据——删 `Continue` 行 / 删 `finally` 还原 /
     把 `"1"` 改 `"0"` / 把 PYTHONUTF8 挪到 pip 之后 / 删 `--disable-pip-version-check` /
     给 run-trial.ps1 加上 PYTHONUTF8 / 去 BOM / 加 CRLF / 改 `$apiPort` 为 8100，
     **各一次红→绿**，还原后 SHA-256 与还原前一致。
  9. 文档与守卫共存：`test_docs_current_state.py` **一字未动**仍绿（四个 winget ID、
     两份部署文档安装命令子串相等、版本段自查句、未来式与旧标签禁令全未破）；
     `DEPLOY.md` / `from-zero.md` / `agent-ops.md` 三处新文字与实跑一致，且普查
     `git grep -n "2>&1" -- "*.ps1"` 的命中**只允许**出现在 `scripts/remote-check.ps1`
     的样板 helper 与各脚本新 helper 内部，不得出现"吞掉错误不查退出码"的新用法。
  10. 全量 `pytest -q` = 开工基线（实取，现值 1061）+ 本票新增；`ruff check --no-cache .` 全仓绿；
      `test_repo_eol.py` 绿；迁移/EOL/文档当前态守卫合计条数只增不减并附实取输出。
  11. STATUS 四处齐（§7 追加一条、交付区新增本票条目含 PR→SHA 锚点、头部快照行、
      指针句与路线表），且 §7 新条必须写明：**§7 第 24 条"P4-2 原生部署人工验收欠账"仍未结**，
      结案条件 = 审核方真机跑通 `.\deploy-local.ps1` 全流程并取证，不由施工方自证。
  12. 交付贴【人工验收步骤】全部原文与退出码（见下），并单列「审核方需复核的点」。
  - **【人工验收步骤】（交付要求，非断言——`.ps1` 无自动化执行面，本票不假装）**：
    施工方在真机（中文 Windows、**新建 venv**）跑 `.\deploy-local.ps1` 全流程，贴每阶段原文 +
    `$LASTEXITCODE`；再跑 `.\deploy-local.ps1 -Stop`、然后重跑全流程证幂等；
    再证"已有 `dist\index.html` 时把 Node 移出 PATH 仍能起"。
    **假失败因果证据由审核方做**：取合并前一版脚本副本（`git show <rev>:deploy-local.ps1`）
    在仓库外用 `2>&1` 捕获跑一次，贴 `RemoteException` / `NativeCommandError` 原文，
    再对修复后版本跑同一条捕获命令贴绿输出——不接受"现在能跑"这种无因果结论。
    另附：形态 A（Docker）不受影响，`docker compose up -d --build --wait` 复跑一次确认无连带。
- **蕴含自检（已按 §8 三条自检逐条纸面推演；推不出就立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | 删 helper 里的 `$ErrorActionPreference = "Continue"` | 红 | R1 + DoD 2 | 定义体两段字面缺一即断言失败 |
  | 2 | helper 定义留着、调用点改回裸 `& $py -m pip …` | 红 | R1 + DoD 2/3 | "被调用 ≥1 次"与"调用行必须被包裹"双断失败 |
  | 3 | 去掉 `finally` 还原（只放宽不还原） | 红 | R1 + DoD 2 | 还原段字面缺失；且掩盖后续真异常的风险被这条断言钉住 |
  | 4 | `$env:PYTHONUTF8 = "1"` 写成 `"0"` 或从变量反算 | 红 | R2 字面 + DoD 4 | 字面断言失败 |
  | 5 | PYTHONUTF8 设在首次 pip **之后** | 红 | R2 + DoD 4 顺序断言 | 位置比较失败（不是存在性断言，防恒绿） |
  | 6 | 给 `run-trial.ps1` 也加 PYTHONUTF8"统一一下" | 红 | R2 明文不设 + DoD 4 反向断言 | 反向断言失败 |
  | 7 | 删 `--disable-pip-version-check` | 红 | R3 + DoD 5 | 字面断言失败 |
  | 8 | 加 `python -m pip install -U pip` 来"根治" | 红 | R3 禁止 + DoD 5 反向断言 | 反向断言失败 |
  | 9 | 删 `requirements.txt` 中文注释来修编码 | 红 | R2 禁止项 + DoD 1 | `requirements.txt` diff 非空即失败 |
  | 10 | 去掉 `.ps1` 的 BOM 或写入 CRLF | 红 | DoD 7 + `test_repo_eol.py` 既有 `*.ps1 text eol=lf` | 字节断言与既有 EOL 守卫双红 |
  | 11 | 改 `$apiPort` 为 8100 或新增第三个参数 | 红 | R4 + DoD 6 | 端口/参数字面断言失败（文档与试用清单都钉着这两参数） |
  | 12 | 守卫只查 `deploy-local.ps1` 不查 `run-trial.ps1` | 红 | R5 逐文件 + DoD 2 | 逐文件断言失败（存在性防空集） |
  | 13 | 顺手把 `scripts/remote-check.ps1` 的 helper 改名以"统一" | 红 | DoD 1（`scripts/**` diff 全空）+ DoD 9 普查 | diff 非空；普查命中集合变化 |
  | 14 | 在 `from-zero.md` 里改 winget ID 或让两份文档安装命令分叉 | 红 | R6 + DoD 9（`test_docs_current_state.py` 一字未动仍绿） | P5-21 既有守卫直接红 |
  | 15 | 〔**不列靶**〕"真机上 pip 是否仍打 notice / 中文 Windows 是否真炸" | — | **§8 ③ 兜底 + 实测事实**：本机 pip `26.2.2` 已强制 UTF-8 读取（`constructors.py` 实读 + `--dry-run --no-index` 实跑不报错），该现象随 pip 版本而变；写成自动断言必假红或恒绿 | 进【人工验收步骤】，由审核方在旧副本上做因果复现 |
  | 16 | 〔**不列靶**〕"脚本执行行为正确（NativeCommandError 消失、服务真起来）" | — | **§8 ③ 兜底**：测试面不得跑 PowerShell/npm/alembic（R5 + AGENTS 禁测试 subprocess 跑 npm/alembic/git），文本守卫只保证**写法还在**，不保证行为 | 全部进【人工验收步骤】；文本守卫不得被写成"能防假失败" |

  空集自检：靶 2 先断"helper 被调用 ≥1 次"再断调用点覆盖；靶 4/5 用位置先后而非"文件里有"；
  靶 12 逐文件；靶 13/14 靠"未改文件 diff 全空 + 既有守卫未动"兜住。
  兜底自检：R1 的放宽只作用于 native 调用，`Write-Error` / 真异常路径未被放宽（DoD 2 要求
  `finally` 还原即在防这件事）；`Start-Process` 后台服务不经 helper，故"放宽掩盖服务启动失败"
  不成立——服务失败由 `/health` 与人工验收兜住。
- **必改清单**（共 **10 个文件**）：`deploy-local.ps1` / `run-trial.ps1` /
  `wengu-api/tests/unit/test_deploy_scripts_static.py`（新增）/ `DEPLOY.md` /
  `docs/deploy/from-zero.md` / `docs/deploy/agent-ops.md` / `docs/STATUS.md` / `CHANGELOG.md` /
  `TICKETS.md` / `docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/app/**`、`migrations/**`、`wengu-api/requirements.txt`、
  `wengu-web/**`、`scripts/**`（含 `remote-check.ps1` 的既有样板）、`docker-compose.yml`、
  `Dockerfile`、`README.md`、`README-en.md`、`目录结构.md`、`docs/deploy/docker.md`、
  `docs/deploy/backup-restore.md`、`docs/deploy/mobile-access.md`、`transcribe/**`、
  `docs/templates/**`，以及守卫文件 `wengu-api/tests/unit/test_docs_current_state.py`
  与 `test_repo_eol.py`（一字不动，只要求仍绿）。
- **禁止**：删/改 `wengu-api/requirements.txt` 的中文注释或改其编码行尾；把
  `$ErrorActionPreference` 全局改成 `SilentlyContinue`；用 `2>&1` 吞错误而不查 `$LASTEXITCODE`；
  放宽后不做 `finally` 还原；给 `run-trial.ps1` 加 `PYTHONUTF8`；加 `pip install -U pip`；
  改参数面 / 端口字面 / URL 字面 / 中文失败文案；动 `scripts/**` 或把 helper 抽成跨脚本公共模块；
  在本票顺手做 §7 第 25 条的端口占用可读报错（属 P4-2b）；动 Docker 形态与 compose；
  测试里 subprocess 跑 `powershell` / `.ps1` / `npm` / `alembic` / `git`；把"脚本行为正确"
  写成自动靶；`--skip` / `xfail`；放宽或重写 `test_docs_current_state.py` / `test_repo_eol.py`
  原有断言。
- **残留风险（交付时如实报告）**：
  - 静态文本守卫只保证**写法在盘上**，**不保证行为正确**；行为只能真机判。文档里不得宣称
    "守卫防住了假失败"，只可说"守卫钉住了写法不被改回去"。
  - `PYTHONUTF8=1` 会影响脚本内所有 Python 子进程的文件与输出编码（对 uvicorn/alembic 预期无害，
    但中文日志输出是否乱码需真机确认，不预先承诺零副作用）。
  - `--disable-pip-version-check` 会同时掩盖"pip 自身可升级"提醒——这正是目的，但家长侧
    再也看不到该提示，属有意取舍。
  - 对方机器的"node/npm 来自 agent 自带临时 PATH"我方无法复现（未核实），本票**不**为它做适配，
    也别声称解决了它。
  - §7 第 25 条（同机 Docker 在跑时 `Stop-OnPort` 殃及 compose 栈）**本票不修**，纪律仍是
    "同机 Docker 运行期间勿跑 `deploy-local.ps1`"。
- **投单纪律**：`git fetch origin; git switch -c feat/p4-7-deploy-script-robustness origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对并贴清单（越界即停，**白名单是 10 个文件**）；交付贴十二条 DoD
  运行态输出、蕴含表 1–14 各 RED→GREEN（含还原后 SHA-256 一致）、第 15/16 条"不列靶"的理由复述、
  【人工验收步骤】全部原文与 `$LASTEXITCODE`、`git grep -n "2>&1" -- "*.ps1"` 实际输出与逐条解释、
  §7 新条编号实取；单列「审核方需复核的点」；卡面与盘上不符时以盘上为准并上报，不要硬凑。

## Phase 5 —— 开源分发与打包
- **P5-1 首次运行向导 + 热配置**——2026-11-03 拆成两票，先修地基再做界面。
  - **背景（审计发现的真实缺陷，必须先修）**：`app/core/config.py` 里 `PROJECT_ROOT = API_DIR.parent`。
    原生跑时它是仓库根、`config/app-config.json` 读得到；**Docker 形态下 `API_DIR=/app`（WORKDIR），
    `PROJECT_ROOT=/`，`app_config_path()` 指向容器根的 `/config/app-config.json`** ——Dockerfile 没有
    COPY `config/`、compose 也只挂载 `./data` 与 `./seeds`，于是 `daily_review_limit` /
    `daily_recitation_limit` / `exam_day_limit_factor` **在 Docker 下永远读不到、静默用默认值**，
    AGENTS §5 承诺的"UI 内改免重启"在主部署路径上是空的。
  - **P5-1a 配置持久化修复 + 家长配置端点（先做，本票）** —— **已完成（2026-11-04，待评审）**
    - 交付：`runtime_config` 三级解析（`WENGU_APP_CONFIG` → `<data_dir>/app-config.json` →
      仓库根 `config/` 只读回退）、原子写 + 并发锁、`GET/PUT /api/config`（`require_parent`、
      白名单 + 区间、422 不写盘）、备份打包 `<data>/app-config.json`（manifest 记 sha256）、
      `restore.ps1`/备份文档/config 文档/docker 文档/AGENTS §5 同步。
      无迁移（head 仍 `0020_recitation`）、无新依赖、未做 `/setup` UI。
    - 路径改为：`WENGU_APP_CONFIG`（测试覆盖）→ **`<data_dir>/app-config.json`**（Docker 与原生都持久）
      → 兼容回退仓库根 `config/app-config.json`（原生老用户，读到就用并提示迁移，**不自动搬、不静默覆盖**）；
      写入一律落 `data_dir` 那份（同目录 tmp + fsync + `os.replace`，参照 `services/local_seed.py` 的原子写）。
    - `GET /api/config`（**require_parent**）返回生效值 + 来源（file/default/env）+ 当前落盘路径；
      `PUT /api/config`（require_parent）只接受白名单键并校验区间：
      `daily_review_limit 1..200`、`daily_recitation_limit 1..20`、`exam_day_limit_factor 1..3`；
      非法 422 且不写文件；未知键拒绝（防"顺手写脏配置"）。
    - **备份纳入**：`services/backup.py` 打包清单加 `<data>/app-config.json`（存在才加），
      顺带解决 P5-2 已知边界"换机恢复后热参数回默认"；manifest 的 `files` 记录其 sha256。
    - 文档：`config/README.md` 与 `app-config.example.json` 说明新位置与兼容回退；
      `docs/deploy/docker.md` 增补"配置随 data 卷持久、无需额外挂载"；AGENTS §5 的路径口径同步。
    - DoD：Docker 布局回归测试（monkeypatch `API_DIR=/app` 断言解析落 `data_dir`）；
      原生老路径仍可读且**不被写入**；PUT 成功后**不重启**、`GET /api/reviews/due` 的上限立即变化
      （热加载的真实证据）；未解锁 GET/PUT 403；备份包含该文件且恢复后值不丢；全量绿 +
      `ruff check --no-cache` + build。
    - 禁：把密钥写进 app-config（密钥仍只 `.env`）；自动搬运/删除老路径文件；接受白名单外的键；
      为"以后可能要"预留配置项。
  - **P5-1b 首次运行向导 UI（已交付 2026-11-04，PR#33 已合并）**
    - **口径修正（2026-11-04，覆盖 AGENTS §7 的旧表述）**：向导**不采集年级、不做"勾选学科"**。
      理由：v2.5 后 seed 全量装载初中 7–9 三个年级、复习与考核都不以年级为输入，采集了没有任何
      逻辑消费它 = 装饰字段 + 多余 PII；家里就一个孩子，全部学科都是他的，勾选同样无作用。
      AGENTS §7 那句"孩子/年级→勾选学科→选教材 seed"按本票口径执行（向导只做**真有作用**的三件事）。
      **年级重开条件（2026-11-04 定，与 AGENTS §7 同步）**：默认不采集年级；只有出现真实年级噪音
      （到期队列大量涌出已学完年级的知识点、反复考已会的）才做过滤，且顺序必须是
      **先写消费逻辑（过滤 + 测试）再加采集字段**；注意 `cn-math-taxonomy` 的 `grade 10–16`
      语义是"册"不是入学年（设计文档 §14），做错会造成"该复习的看不见"这类实质伤害。
    - `/setup` **单页**（家长解锁才让写，复用 `ParentGate`），三块内容：
      ① **seed 覆盖实况**：调既有 `GET /api/seed/summary`，按数学/英语/物理/语文/化学五科展示
         `topics` 数——注意 `group_by` 对**零主题学科不返回行**，前端必须把"缺席"当 0 处理；
         语文/化学为 0 时引导去 `/local-seed` 建章级点（给链接，不自动建）。
      ② **复习与背诵上限**：调 P5-1a 的 `GET/PUT /api/config`（`daily_review_limit` /
         `daily_recitation_limit` / `exam_day_limit_factor`），保存后无需重启即生效。
      ③ **完成/跳过**：`PUT /api/config {setup_completed: true}`；"跳过"与"完成"写同一个键
         （语义是"不再提示"），**不新增第二个标记键**。
    - 新增配置键 **`setup_completed: bool`**（进 P5-1a 白名单）：⚠️ 现有 `_reject_bool` 校验器
      只挂在三个数值键上，加布尔键时必须**按字段分别校验**——布尔键只认真正的 true/false，
      数值键继续拒绝布尔，不得为省事把"拒绝布尔"改成全局放开或全局禁止。
    - 未完成时 `AppLayout` 顶部一条横幅 + 进入 `/setup` 的链接；**不劫持路由**
      （孩子一打开就被迫填表是错的），完成后横幅消失。
    - DoD：横幅出现/消失有测试；向导写入的上限经 `GET /api/reviews/due` 的 `daily_limit` 立即生效
      （不重启）；`setup_completed` 拒绝非布尔值且数值键仍拒绝布尔；语文/化学零主题时向导显示 0
      并给出 `/local-seed` 链接；窄屏可用；`pytest -m e2e` 加第 7 条（全新库 → 横幅出现 →
      向导设上限并标记完成 → 横幅消失 → due 的 `daily_limit` 为新值）。
    - **交付（2026-11-04）**：
      - 后端：`setup_completed` 进白名单，布尔键按字段独立校验（`true/false` 之外 →
        422 不写盘），三个数值键仍拒绝布尔；新增公开只读 `GET /api/setup/status`
        （仅返回该布尔，供未解锁横幅）；完整 `GET/PUT /api/config` 仍 `require_parent`。
      - 前端：`SetupPage` 单页 + `/setup` 路由 + `AppLayout` 未完成横幅；seed 五行
        `?? 0`、零主题显示 0 与 `/local-seed` 链接；上限保存提示“已生效，无需重启”；
        完成/跳过共用 `setup_completed=true`；`ParentGate` 解锁后才可写。
      - 验证：`pytest -q` **521 passed**（unit 344 / integration 170 / e2e 7），
        `pytest -m e2e` 7 条全绿（含新增第 7 条），`ruff check --no-cache .` 绿，
        `npm run build` 绿；无迁移（head `0020_recitation`）、无新依赖、未劫持路由。
    - 禁：采集姓名/生日/年级/照片；强制路由劫持；在向导里放模型 Key 输入（v2.5 零模型，
      放了就是邀请回归）；新增 `setup_skipped` 之类第二个标记键；把单页做成多步向导机；
      为了"覆盖情况"新建端点（`GET /api/seed/summary` 已够用）。
- **P5-2 一键备份/恢复（UI 内 + 可选云备份）**：本地导出 SQLite + 图片目录 + `data/inbox` zip / 导入恢复；可选云备份（KuroTutor 模式）AESGCM+scrypt 逐文件加密 → 每日独立 git commit 推家长私有仓库 → `git checkout` 回滚；清空级联清理原文/派生/证据/`practice_records`（`attempts` 里 `source=system_quiz` 的行随错题级联）。
  **已完成（2026-10-31，v1）**：家长区「备份」页导出 `VACUUM INTO` 一致性快照 + `uploads/` + `seeds_local/`（含 `_id_counters.json`）+ 未处理 `inbox/` + `manifest.json`（各文件 sha256、alembic 版本、表计数），只留最近 10 份；导出全程只读、不写业务表。恢复走 `scripts/restore.ps1` + `docs/deploy/backup-restore.md`（停服 → 安全副本 → 整库替换 → `/health` 核对），**明确不做运行中热恢复**；三端点挂 `require_parent`，下载名做路径遍历防护。**剩余**：可选加密云备份/回滚、清空级联清理、在线导入 UI。
- **P5-3 可选密码 session 鉴权开关**（默认关）；README/首页醒目警告公网须先加鉴权与隔离或走 Tailscale。禁：做用户体系/多租户。
- **P5-4 教材 seed 包机制**：多教材 JSON/YAML 可安装可切换。
- **P5-5 开源基线**：LICENSE + 中英 README（一行安装）+ 隐私声明 + CHANGELOG + `.env.example`；合规点名《个人信息保护法》《未成年人网络保护条例》；**第三方数据 License 署名 + NC 声明**强制。
  ⚠️ **本行原有括注"v2.5 后无任何云转录/云推理，题目图片不进网络"已删除**（审核方 2026-11-16）：
  内核确实零模型，但**可选外部转录会把擦除 PII 后的卷面送进境内第三方 AI**，该句是文档过实、
  与本票 ③/⑦ 的口径自相矛盾。准确表述：wengu 内核零云推理；上云只发生在家长自行启用的外部转录，
  须过 `transcribe/README.md` §0 checklist，或走离线 `/import`。
  **现状（2026-11-16 复核 main `545ca3d`）**：`LICENSE` / 中文 `README.md` / `CHANGELOG` /
  `wengu-api/.env.example` / `THIRD-PARTY-NOTICES.md` / 合规点名（README:149 一句）**已在盘上**；
  仍缺 = 英文 README、独立 `PRIVACY.md`、GitHub 仓库元数据与 Release；
  另实测到三处**盘上不一致**：① `README.md:45` 克隆地址仍是占位符 `https://github.com/<你>/wengu.git`
  （`docs/deploy/docker.md:15`、`from-zero.md:46` 已是真地址——旧卡 ② 记成已完成项，属半拉子当完成）；
  ② `LICENSE:15-17` 把第三方数据声明段**插在 MIT 正文中间**，导致 GitHub
  `license.spdx_id = NOASSERTION`（仓库对外看像"未声明许可"）；
  ③ README 文档地图把唯一事实来源写成"v2.5，§16 定稿"，盘上已是 **v2.8（含 §18/§19）**。
  - **v2.8 扩卡（§19-F，2026-11-12 确认）**：
    ① README 前三行定位改"本地优先的错题复习工作台（AI 转录为可选外挂）"，明写不判真实作业、不生成讲解、零模型内核；
    ② 克隆地址 `<你>/wengu.git` 改真实地址 `beiyunanpeng/wengu`；
    ③ 新增独立 `PRIVACY.md`：数据本土化、外部转录上云字段清单与擦除指引、监护人告知与单独同意文案、离线 `/import` 路径；
       **修正旧句"题目图片不进网络"**——内核零模型，但可选外部转录会把擦除 PII 后的卷面送境内第三方 AI（见 `transcribe/README.md` §0）；
    ④ CC BY-NC §3(a)(1) 全项：原作者姓名、版权声明、许可通知、免责声明、原始 URI、"已修改（转换初中子集）"标注、
       `upstream_commit` 钉死为具体 SHA；补 SPDX；表述为 **"MIT 代码 + CC BY-NC 数据"分层**（整体不称 OSI 开源）；
       核对 LICENSE 使 GitHub API `license` 不再为 `NOASSERTION`；
    ⑤ 仓库 `description` / `topics` / `homepage`、首个 GitHub Release、开启 Discussions
       —— **均为审核方侧 gh 动作，不进本票**；施工方不得声称完成。发布说明底稿 `tag-v0.6.0.txt`
       在**仓库外**工作区（不在 git 内），且其 head 仍写 `0020_recitation`（现 0023），发 Release 前须按当前 main 复核；
    ⑥ DoD：陌生人 5 分钟内从 README 完成合规判断并装起来；克隆地址可直接复制；隐私声明与 transcribe checklist 口径一致；
       CC 署名可人工核对；GitHub 识别 MIT；Release 可下载。
    ⑦ 禁：声称"完全不上云"；隐瞒外部转录；删除历史条目。
    ⑧ **2026-11-16 范围防漏（审核方补，因本票必读会读到 §19-G-1 的"全量内置"定案）**：
       本票**不得**改 `import_seed.py` / `import_questions.py` 的 `grade 7-9` 过滤器、
       **不得**向 `seeds/data/` 增加任何知识点/先修边/题目（那是 P5-10）；
       `LICENSE-data.md` 与 `_source.json` 的 `modified` **只写当前事实**（初中 664 点 / 1018 边 / 2803 题），
       不得写"后续将全量导入"这类预告。DoD 加一条自证：**`topics.json` / `questions.json` 条目数不变**。
       理由：提前扩数据会毁掉 P5-9"作用域先被证伪再扩段"的前提，顺序是 AGENTS §7 写死的。
  - **2026-11-16 定案（A 方案）+ 上游事实取证**：
    **A 方案** = `LICENSE` 回到**纯 MIT 规范文本**，数据许可另置新文件 `LICENSE-data.md`
    （GitHub 可识别 MIT、下游合规扫描判对，"代码 MIT + 数据 CC BY-NC"分层更清楚；
    备选 B"段落后移"识别结果不确定、C"接受 NOASSERTION"对目标受众最易误读，均否）。
    上游事实（已取实，非推断）：作者 **Aifeng**（GitHub `xiaoyang111222`、X `@hassanyehiaa`、pansgo.com），
    许可 **CC BY-NC 4.0**，所用快照 commit
    **`d58785cef744341bf02d41e5568ebb953595ab18`**（2026-10-23T12:40:17Z）。
    **SHA 取证方法**（来源是 GitHub zip、无 `.git`，故 `upstream_commit` 才一直是 null）：
    按内容寻址反查——本地 `git hash-object` 的 blob 与 GitHub contents API 在该 ref 返回的 blob 逐一相等
    （`topics.json 79cd0a87…`、`questions.json 76058ca5…`、`dependencies.json 28cee1a8…`、`README.md cc60a25e…`），
    父提交 `7dc3d6ad…` 的 README blob 为 `76db74d1…`（不等）→ 唯一锁定；
    本地 `topics.json` 无任何 `cnl_` 语文知识点，排除全部 10-24 的语文提交。
    `topics` 导入 10-24、`questions` 导入 10-29 但**同一快照**（三个 blob 全等即证）。
    ⚠️ 纪律：**探测不到就写 null + 警告，严禁按日期猜 SHA**；`import_seed.py:133` / `import_questions.py:171`
    新增 `--upstream-commit` 显式覆盖。可投单正文见 `docs/tooling/qoder-build-plan.md` 的 P5-5 块。
- **P5-6 交付口径与盘上一致性清理（v2.6 审计新增）**：把审计报告里 B/C 类"文档说的和代码不一致"一次性收干。
  - **孤儿表退役**：`photo_captures` / `photo_capture_items` / `problem_extractions` 是 v2.5 视觉栈退役后的遗留
    （迁移仍建表、但业务代码**零引用**；`problem_extractions` 的两个 FK 还指向另两表）→ 出**可逆迁移 0019**
    DROP 三表（先子后父，`downgrade` 重建表结构，不承诺找回数据），同步删 `models/ingestion.py` 里的两个
    ORM 类与 `__init__` 导出；`backup.py` 的 `COUNT_TABLES` 同步去掉这两张表（`problem_extractions` 本不在其中）。
  - **口径复核**：`docs/STATUS.md` 的 Phase 5 行与 §7 表格按盘上事实改写（不许再出现"中英 README 已就位"这类过实）；
    `wengu-web/README.md` 的目录/页面清单已按实际修正（2026-11-02）。
  - DoD：迁移 up/down/up 可重入并有 `test_migrations.py` 覆盖；DROP 前文档写明"先跑家长区导出备份"；
    全测试绿；表清单与 STATUS 一致（业务表数随之从 22 变 19，需在 STATUS 明写）。
  - 禁止：顺手 DROP 任何仍被读的表；手改生产 `wengu.db`；把迁移写成不可逆。
  **已完成（2026-11-03，孤儿表切片）**：迁移 `0019_drop_orphan_photo_tables` 实跑 up/down/up；
  三张孤儿表及显式索引已一次 DROP（不留悬空外键），ORM 类/`__init__` 导出/`backup.py` 表计数同步清理；
  业务表 22 → 19，STATUS §4.18/§5.2 已写清；全量 398 passed、`ruff check --no-cache .` 绿。**剩余**：
  Phase 5 行与 §7 表格的进一步口径复核。

### P5-7 转录可选包 T1：原型收口与两处包内修复（v2.8 §19-D；纯新增）
- **背景**：`transcribe/` 目录（7 文件）目前未跟踪；审核方 2026-11-12 实跑：`evals` 13/13 通过、UTF-8 下 `selfcheck`
  10 OK / 2 DRIFT / 1 WARN；但在 Windows 默认 GBK 控制台 **`selfcheck` 因记录名含 `↔` 抛 `UnicodeEncodeError`**
  （打不到汇总、退出码被 traceback 取代）；`selfcheck` 只读 `docs/tooling/wengu-transcribe.md` 的 frontmatter，
  **未校验真正分发的 `transcribe/skills/wengu-transcribe/SKILL.md`**。行为锚定（后端测试消费 fixtures）归 P5-8。
  方案与原型见根目录两份 2026-11-12 文档（不进仓库）。
- 交付：
  - 修 `validate.py` 输出编码：`sys.stdout.reconfigure(encoding="utf-8", errors="replace")`（或记录名全 ASCII、详情保留中文），
    保证 Windows 默认控制台 `selfcheck` / `evals` / `check` 三命令跑完并正确返回 0/1；
  - `selfcheck` 增加 **portable Skill 校验**：读 `transcribe/skills/wengu-transcribe/SKILL.md` frontmatter 的
    `template_ref` / `contract_ref`，断言文件存在且与契约 `template.id/version`、`channels.primary` 对齐，不一致报 DRIFT；
  - 将 `transcribe/` 7 文件（含上述修复）作为本票提交入 main；`contract/ingestion_v1.json` 保持 `"status": "proposal"`；
  - **修 `transcribe/validate.py` 的 2 处 ruff `UP038`**（`isinstance` 元组写法改 `X | Y`）：审核方 2026-11-12 实跑确认
    票内路径 `ruff check --no-cache app tests ../wengu-web/src ../wengu-web/tests` 全绿，但**全仓** `ruff check ..` 报这 2 处；
    目录一旦提交进 main，CI 的 ruff 步骤就会变红，必须在本票内修掉（不得靠 ruff 配置排除目录绕过）；
  - CHANGELOG `[Unreleased]` 加条目；README/STATUS 不夸大（不得写"转录准确率已验证"）。
- DoD：Windows 默认 `cmd`/PowerShell（GBK）下 `python transcribe/validate.py selfcheck` 输出完整汇总且无 traceback；
  有 DRIFT 时 `--strict` 退出 1、无 DRIFT 时 0；`evals` 13/13；`py_compile` OK；portable Skill 引用被校验
  （人为改坏 `template_ref` → DRIFT，可证伪）；`wengu-api/requirements.txt` 与 Docker 镜像零变化；
  fixtures 无真实作业内容（抽检 + 文档声明）；提交仅 `transcribe/**` + CHANGELOG。
- 禁止：把 transcribe 接入后端运行时/API/CI 主链；修改 `docs/templates` 或旧 Skill（属 P5-8）；
  引入第三方依赖（含 jsonschema）；用"文档说明请设置 PYTHONIOENCODING"代替修复（必须在默认控制台可跑）。

### P5-8 转录契约收口 T2：模板 v2 + 文档口径 + CI + 行为锚定（v2.8 §19-D；改现有文件）
- **背景（读盘 2026-11-12）**：模板 `docs/templates/doubao_transcribe_v1.md` `version: 1`、`schema_fields` 8 项（缺 `verify`），
  与后端 `FIELD_LIMITS` 9 项不一致；模板「与 wengu 系统的契约」与旧 Skill 仍要求 `evals/transcribe/`（P1-12 后不存在）；
  旧 Skill 硬编码 `D:\MyProducts\...` 且 inbox 路径错误；契约 `status: proposal`；CI 无 transcribe job；
  `validate.py` 与后端校验是两份实现（selfcheck 只比常量）。
- 交付：
  ① **模板版本已由 P1-17 升到 v2**（含 `correction_notes`），本票**不得重复升版**：只做 `schema_fields` 与契约的字段收口——
     补 `verify` **或**明确写"verify 不向转录端暴露、仅题库通道使用"（二选一并写理由）；「与 wengu 系统的契约」改指 `transcribe/evals/`。
     **仅当本票确实改了模板语义时**才升到 v3，并在 CHANGELOG 说明为什么不是 v2。
  ② `docs/tooling/wengu-transcribe.md` 改为指向 `transcribe/skills/wengu-transcribe/SKILL.md`，删除本机绝对路径与错误 inbox 路径。
  ③ 契约 `status: active`、`template.version` 与模板一致（P1-17 后应为 2，本票若升 v3 则同步为 3）；
     `selfcheck` 增加模板 `id` ↔ 契约 `template.id` 断言。
  ④ **行为锚定**：`wengu-api/tests/` 新增集成测试，直接加载 `transcribe/evals/fixtures/*.json`，用后端真实
     `validate_envelope/validate_and_normalize` 断言与 `_expect` 一致（不得复制校验逻辑；后端模块不可 import 时用最小驱动）。
  ⑤ CI 新增独立 `transcribe` job：`selfcheck --strict` + `evals` + `py_compile`，不装额外包、不并入 api job。
- DoD：`selfcheck --strict` 0 DRIFT；模板 `version` 与契约 `template.version` 一致（P1-17 后为 2，本票若升 v3 需说明理由）；文档不再出现不存在的 `evals/transcribe/`；旧 Skill 无本机绝对路径；
  后端新测试消费 fixtures 全绿，且**人为改坏一处后端校验逻辑 → 该测试变红**（可证伪）；CI 双绿 + 新 job 绿；全量 pytest/ruff/build 绿。
- 禁止：恢复模型在环/视觉依赖；让后端 import transcribe 包（测试读 fixtures 文件即可）；把契约改成第二真源；
  顺手改 P1-16/P1-17 语义；在 CI 安装额外依赖。

### P5-9 学段作用域 `seed_grade_ceiling`（v2.8 §19-G；开源多家庭前置；服务端过滤、零迁移）
- **状态：已合并（2026-11-17，PR#62 squash → main `efd7c1b`；原分支 `feat/p5-9-seed-grade-ceiling` 已删）**。
  验收：审核方自跑全量 **824 passed / 317.80s**（782 + 42）、`ruff --no-cache` 全仓绿、
  `selfcheck --strict` 18 OK / 0 DRIFT、`npm test` 57/57、`tsc` exit 0、build ✓、CI 三 job 绿；
  零触碰独立复核（`migrations/`、`seeds/data/`、`app/services/`、`app/models/`、依赖清单全未动）。
  审核方自主变异三次（换靶点）：默认上限 16→9 → **12 fail**；quizzes 侧作用域恒真 → **5 fail**；
  SQL 侧 `<=`→`<`（边界包含性）→ **6 fail**；还原 sha256 一致。
  - ⚠️ **两处卡面缺陷由审核方认领**：① **DoD 双断言自相矛盾（第 16 次，类型同 §19-H 的互斥算式）**——
    我写"ceiling=9 时诊断路径仍返回该低学段点，**同时它不出现在 `quiz_topics` 里**"，
    但 ceiling=9 是上限式、本就包含小学，有题的小学点就该能选。施工方**没有**用退化夹具凑过这条断言，
    而是按正确语义实现、另加测试钉死（`test_lower_stage_stays_selectable_within_ceiling`）并上报矛盾
    → 新规矩见 **§19-L 纪律⑥**。② **白名单第三次写窄**：漏了 `test_config_api.py`
    （`describe_config` 增键后全量 dict 断言的必然连带）与新建 `src/setup/gradeScope.ts`
    （前端可单测的前提）；两处施工方都主动标注"白名单外"，未静默扩面。
  - 实现要点留档：SQL 与 Python 两侧**同一把尺**（连 `CAST('七年级')` 得 0 → 恒保留这种怪语义也在
    Python 侧逐字复刻）；`_grade_scope_condition()` 的 docstring 把字典序坑写进代码；
    枚举守卫用**行为探针**（"-2..20 里被接受的整数集合恰为 {6,9,16}"），不止断言常量。
  - 下一步：**P5-10 扩数据**（小学 450 点 / 高中 707 点）才真正改变数据面，做完是 `v0.7.0` 的自然节点。
- **为什么先做这票**：方案 1 定案 = **全量内置 + 学段作用域**（决策人 2026-11-16 点头）。
  AGENTS §7 已写死顺序"**先写消费逻辑（过滤 + 测试），再加采集字段**"，所以本票只做作用域，
  数据扩段是 **P5-10**。本票落地后库里仍只有初中 664 点，作用域是**可被证伪的空跑**——
  这不是浪费，正是 P5-10 的前置验收闸门。
- **现状（2026-11-16 读盘 main `81ce118`）**：
  - `KnowledgeSeed.grade` 是 **Text 可空列**（`app/models/knowledge.py:23`），装载后存数字字符串
    （`tests/integration/test_seed_loader.py:88` 断言 `by_id["cnm_001"].grade == "7"  # 文本列`）。
    ⚠️ **本票最大的坑在这里**：SQLite 对 Text 做 `<=` 是**字典序**，`'16' <= '9'` 为 **真**。
    任何 `KnowledgeSeed.grade <= "9"` 式写法都会把高中点（10-16）当成"不超过 9"放进来，
    作用域**形同虚设且不报错**（库里现只有 7-9，测试还会全绿）。
    必须显式 `func.cast(KnowledgeSeed.grade, Integer)`——同类先例见 `api/seed.py:64-66`
    那条注释（Boolean 直接 sum 会被结果处理器转成 True/False，必须显式 cast）。
  - 三个知识点列表/计数面（router **均未挂** `require_parent`，孩子区可达）：
    `api/seed.py:90` `GET /api/seed/topics`（conditions 只有 subject/q；前端 `endpoints.ts:234`）、
    `api/quizzes.py:116` `GET /api/quizzes/topics`（遍历 `bank.topics`，按 subject/keyword 过滤；`endpoints.ts:459`）、
    `api/seed.py:57` `GET /api/seed/summary`（按 subject 计数 + 边总数）。
  - 运行时配置现状：`core/runtime_config.py` `_RULES:221-224`、`_ALLOWED_KEYS:225`（现 4 键）、
    `validate_updates:186` 返回签名是 **`dict[str, int | float | bool]`**、每键一个访问器
    （先例 `daily_review_limit:268`）；写入落 `<data_dir>/app-config.json`，`.env` 优先。
  - ⚠️ **配置读取面的约束**：`app/api/config.py:24` 把 `require_parent` 挂在 **router 级**，
    **连 `GET /api/config` 都要 PIN**。所以作用域**绝不能由前端读值再过滤**——孩子区读不到那个键，
    且孩子能给自己放宽范围。**过滤必须发生在服务端**，前端只显示返回结果。
  - 上游 grade 实测为 **int 1–16、无 NULL**（快照 `d58785ce`：小学 450 / 初中 664 / 高中 707；
    初中→小学先修边 **74** 条、初中→高中 **0** 条，故"上限式"过滤足以覆盖现实场景）；
    而**本地 seed 点可以没有年级**（`LocalTopicCreatePayload.grade?: number | null`，语文/化学走 `api/local_seed.py`）。
- 交付：
  ① 新配置键 **`seed_grade_ceiling`**，取值只能是字面枚举 **{6, 9, 16}**，**默认 16**
    （= 全量可见 = 现有安装零行为变化，开源用户升级后不会突然看不见东西）；6=只小学、9=小学+初中、16=全部。
    **不做多选 list**：`validate_updates` 的 int|float|bool 签名装不下 list，为它扩类型系统不值当（另票再议）。
  ② 服务端过滤：`seed_topics` 与 `quiz_topics` 按 `cast(grade, Integer) <= ceiling` 收窄；
    `seed_summary` 的计数**必须用同一把尺**（否则"设置页说 1114、选择器里只有 664"这类自相矛盾会复发）；
    **`grade` 为 NULL 的点一律保留**（家长自建语文/化学点不能被作用域吃掉）。
  ③ **回溯与诊断路径明确不受 ceiling 限制**：`PrerequisiteEdge` 遍历、前置诊断、错题已挂载的点
    （错题本/详情/复习队列）**一律照常显示**。ceiling 管"能主动选什么"，不管"能看见什么根因"——
    做成硬隔离就等于把 P5-10 要买的回溯能力当场锁死。
  ④ `SetupPage.tsx`（家长区，唯一写 `/api/config` 的页面，`endpoints.ts:1042/1046`）加**三档单选**
    （"小学"/"初中"/"高中" → 6/9/16），文案写明"只影响可主动选题的范围，不影响复习与诊断回溯"；
    **不做数字输入框、不做年级多选**。
  ⑤ `runtime_config.py` 补访问器 `seed_grade_ceiling()`（照 `daily_review_limit:268` 写法）；
    非法值 → `ConfigError` 稳定码，`PUT` 返回 422。
- DoD（每条都要能变异证伪）：
  - **字典序反例（本票主锚点）**：造 grade `"9"` 与 `"16"` 各一点，`ceiling=9` 时断言 `"16"` **不在**结果、`"9"` 在。
    **变异**：去掉 cast、退回字符串比较 → 该断言必须红；红不了说明测试本身也在用字符串比较，一起返工。
  - **枚举字面串钉死**（§19-L 纪律①）：断言合法值集合**等于字面串** `{6, 9, 16}`（不许引用被测常量），
    且 `ceiling=7` / `ceiling="9"` / `ceiling=0` 全部 422。
  - **默认零变化**：不写该键时，三个面的读数与合并前**逐字相同**（快照断言或独立重算对齐，不许写死期望值）。
  - **NULL 保留**：`grade=None` 的本地 seed 点在 `ceiling=6` 时仍在列表内。
  - **回溯不受限**：造一条 `初中 → 小学` 先修边，`ceiling=9` 时诊断/前置路径**仍返回小学点**，
    ~~同时该小学点**不出现在** `quiz_topics` 里（两件事必须同时成立，缺一即口径写歪）。~~
    ⚠️ **后半句是审核方 DoD 自相矛盾（第 16 次，类型同 §19-H 互斥算式），P5-9 验收时由施工方上报**：
    `ceiling=9` 是**上限式**、本就包含小学，有题的小学点就该能主动选。
    正确不变量三条：回溯链完整（`prerequisites_of` / `edges_total` 不受 ceiling 影响）+
    **有题的低学段点仍可主动选** + 越界学段不可选。已按此实现并另加测试钉死，规矩见 §19-L 纪律⑥。
  - **计数同尺**：`seed_summary.topics_total` == 同 ceiling 下 `seed_topics` 的 total（一条集成断言钉死）。
  - **服务端过滤证明**：`wengu-web/src` 内**不得**出现 `ceiling` 字样的过滤逻辑（grep 断言）；
    且孩子区未解锁时 `GET /api/config` 仍被挡、而列表端点照常按 ceiling 收窄（证明不依赖前端读配置）。
  - 全量 `pytest -q` 绿（当前基线 **763**，如实报新数）、`ruff check --no-cache .` 绿、
    `npm run lint/test/build` 绿；**零迁移**（不动 `grade` 列类型、不新增表）。
- 禁止：把 `grade` 列改成 Integer（迁移成本 + 与 `test_seed_loader.py:88` 既有断言冲突，本票用 cast 解决）；
  在前端做过滤或让前端读 ceiling；做成多选/年级选择器；把 ceiling 用于隐藏复习队列或诊断回溯；
  顺手导入小学/高中数据（那是 P5-10，混投会让"默认零变化"断言失去意义）；
  为容纳 list 值而扩 `validate_updates` 的类型系统；把作用域存进 SQLite 新表或 app-config 之外的新位置。

### P5-10 全量收录小学与高中 seed（v2.8 §19-G-1 的后半；改变数据面；零迁移、零新依赖）
- **状态：已合并（2026-11-17，PR#63 squash（含修复轮 `08a3007`）→ main `6edd2b8`；原分支 `feat/p5-10-full-seed` 已删）**。
  验收（审核方独立复算，不采信自述）：数据自数 **1821 = 450/664/707**、**2917**（边带 初初 1018 / 初小 74 /
  小初 620 / 高高 1006 / 高初 196 / 高小 3，无悬空端点）、**7431 = 1800/2803/2828**（topicId→grade 关联，0 悬空）；
  `load_bank` 实测 verified **5996** / unverifiable **1435** / figures **267** / `dropped={}`，
  reasons 七键与 `load_quality.full` **逐键相等**；耗时 `load_bank` 1.52 s、`load_seed` 冷 0.36 s（阈值 3 s）；
  初中子集用 `git show origin/main` 旧 blob 与现文件各自筛 7–9 后**逐条语义全等**（664/2803/1018）；
  TSV 665 行、664 数据行 grade 全 ∈ {7,8,9}、对 HEAD 零 diff；策展键（`upstream_commit` / `commit_evidence` /
  spdx）逐字未动。全量 **pytest 833 passed**、`ruff --no-cache` 全仓绿、`selfcheck --strict` 18 OK / 0 DRIFT /
  0 WARN、前端 57 + tsc + build 绿、CI 三 job 绿。自主变异（换靶点）：导出常量 `range(7,10)→range(7,11)` →
  **双红**；`DEFAULT_SEED_GRADE_CEILING 16→9` → **12 红**；合成矛盾题探针 → `dropped={'verify_mismatch':1}`
  且不入库（丢弃路径活着；真实数据 mismatch=0 是真的没有矛盾，不是静默收下）。变异还原 sha256 一致。
- **修复轮 1（CI api 1 failed，其余两 job 绿）**：唯一红 `test_tsv_stays_junior_scoped` 的逐字节比对——
  `export()` 用 `write_text("\n".join(...))`，换行随平台：Windows 翻成 CRLF 恰与仓库 CRLF blob 相等（本机绿），
  Linux 产出 LF（CI 红）。`08a3007` 改 `open(..., newline="\r\n")` 写死修复：单文件 +3/−1、TSV 零 diff、
  **断言未放宽**；审核方复验（diff 范围 / 字节 / 15 passed / CI 三绿）通过后合并。
  归因：**审核方新增断言的跨平台盲区**（Windows 绿 ≠ CI 绿），固化为 §19-L 纪律⑦。
- **两条登记**：
  ① 票面白名单漏 4 个**必然连带**的测试文件（`test_import_questions` 夹具补 grade + 新增 2 条参数化守卫、
     `test_reviews_api` 的 thin 测试改受控合成池、`test_bank_runtime` / `test_bank_lifecycle` 物理基线
     368→1076 等）——审核方白名单**第 4 次写窄**；施工方逐个单列上报而非静默扩面，是合规动作。
  ② 10 处文档口径清单**漏了 `seeds/README.md`**（审核方第 17 次卡面缺陷，认领）——施工方如实上报、
     未擅自扩面；裁定**另票清理**（连同 CHANGELOG P5-9 词条"升级零行为变化"的失效括注与耗时措辞）。
- **前置**：P5-9 学段作用域已上线（`seed_grade_ceiling`，默认 16）。
  **顺序不可反**——AGENTS §7 写死"先写消费逻辑（过滤 + 测试），再加采集字段"，
  作用域先被证伪，扩数据才是纯增益、可回滚。
- **三条定案（决策人 2026-11-17 点头）**：
  ① **ceiling 默认值保持 16（方案 A）**。理由：默认 9 对高中家庭是**功能不可用**（组不了本学段卷）、
     对初中家庭只是**噪音**（列表多出够不到的点），不可用 > 噪音；且开源产品不替用户假设孩子学段。
     代价与缓解：初中家庭升级后选择器出现小学/高中点 → README 与 STATUS 明确写
     "初中家庭建议在家长设置把学段作用域调到 9"，向导文案同步改口径。**不新增采集字段**（方案 C 否）。
  ② **转录目录维持初中-scoped**（`topics_junior.tsv` 仍 665 行），扩段与"候选集变化"分两票——
     后者要真实使用信号（非初中家庭真用转录时才设计按家庭生成目录）。
  ③ **新增数据 mismatch != 0 → 丢弃并上报**，不整批暂缓、也不静默收。
- **现状（2026-11-17 读盘 main `e95fc66`）**：
  - `scripts/import_seed.py`：`JUNIOR_GRADES = range(7, 10)`（:27）、过滤 :76、
    先修边"两端点都在装载集内" :104-116（跨学段丢弃计数 :128）、`filter` 与 `grade_semantics_note`
    两个字面串 :174-175。快照 commit 已钉死 `d58785ce…`（P5-5），**扩段不需要重取快照**——
    小学与高中数据本来就在快照里，只是被过滤器筛掉。
  - 上游快照实测：知识点 **1821 = 小学 450 + 初中 664 + 高中 707**；先修边 **2917**
    （初中→初中 1018、初中→小学 **74**、小学→小学 620、高中→初中 196、高中→小学 3、高中→高中 1006）；
    题 **7431 = 小学 1800 + 初中 2803 + 高中 2828**。**初中→高中先修边 0 条**（回溯只向下）。
  - 现库 664 / 1018 / 2803；`load_bank` 实测 **373 ms**（verified 1738 / unverifiable 1065，
    其中 532 无 `verify`、492 `sandbox:forbidden_call`）。全量线性外推约 1.0 s——**性能不是约束**。
  - ⚠️ **转录目录是"借来的过滤"（本票最容易漏的一处）**：`scripts/export_topics_junior.py` 的 docstring
    明写"过滤（grade 7–9）已在 P1-1b 的 import_seed.py 完成，这里不重造逻辑"。import_seed 一旦不过滤，
    `docs/templates/topics_junior.tsv`（现 665 行 = 表头 + 664）会**静默涨到约 1822 行**，
    外部转录的 `suggested_topic_id` 候选集随之含小学/高中点、发给第三方工具的提示文本体积近三倍。
  - 会被推翻的测试（4 处，都是"改对"不是"放宽"）：`test_bank_seed.py`（`total == 2803`、
    `topics_total == 664`、`topics_with_questions == 664`，以及 P1-5 的"2803 题自答全对"硬回归）、
    `test_seed_provenance.py:186-188`（664/1018/2803）、`test_quiz_api.py:417`
    （P5-9 的 ceiling 测试**前提就是"真实 seed 题库 664 点全为 7–9"**）、
    `test_local_seed.py:632`（TSV `1 + 664 + 1` 行——只要导出脚本自己过滤就继续成立）。
  - 会被推翻的文档口径（10 处）：`AGENTS.md:72`「seed 全量装载初中 7–9」、`README.md:99` 的 2803 题、
    `LICENSE-data.md:12-14` 三条计数、`THIRD-PARTY-NOTICES.md` §1、`docs/STATUS.md` 140/290/301/582/668/915、
    `docs/methodology/evals.md:13`「2803 题自答全对」、`SetupPage.tsx:198`「初中 7–9 全量装载」、
    `_source.json` 的 `filter` / `modified` / `counts` / `grade_semantics_note` 四字段。
- 交付：
  ① `import_seed.py` / `import_questions.py` 的学段过滤改为**参数驱动**（如 `--grades primary,junior,senior`，
     默认仍 7-9 以保持脚本可复现），实际生效的过滤写进 `_source.json.filter`；产出全量 1821 / 2917 / 7431。
     **不得**把 `JUNIOR_GRADES` 语义删掉而不留可复现路径。
  ② **转录目录自己过滤**：`export_topics_junior.py` 显式按 grade 7–9 过滤（不再继承 import_seed 的行为），
     `topics_junior.tsv` 仍 665 行；本票**不改模板 `version`**（契约字段未变、只是候选集来源变了），
     但 CHANGELOG 须记一句"目录生成改为脚本内过滤，输出内容不变"。
  ③ 两个 source 文件同步：`filter`、`modified`（改为"全学段收录；小学/高中为新增"）、`counts`
     （含新增部分的 verified/unverifiable/mismatch 分布）、`grade_semantics_note`；
     **`upstream_commit` 与 `commit_evidence` 不变**（同一快照，改了要重新取证）。
  ④ 测试改对：`test_seed_provenance.py::test_seed_data_not_expanded` **改名**为
     `test_seed_data_counts_match_snapshot` 并断言 1821 / 2917 / 7431；`test_bank_seed.py` 的条数与
     "自答全对"回归扩到全量，**mismatch 必须为 0**；`test_quiz_api.py:417` 的 ceiling 测试
     **改用受控夹具**，不再依赖"真实库全为 7–9"。
  ⑤ 文档 10 处口径同步（逐条列行号）；向导文案改"全学段收录 + 可用学段作用域收窄"；
     README/STATUS 加"初中家庭建议设为 9"。
- DoD（成对断言已按 §19-L 纪律⑥逐条验过可满足性）：
  - **收录完整性**：`topics.json` 1821 且分桶 == 450 / 664 / 707；`dependencies.json` 2917；
    `questions.json` 7431 且 == 1800 / 2803 / 2828。**断言写死数字字面，不从被测文件反算**（纪律①）。
  - **转录目录不受扩段影响**（与上一条**可同时成立，已验**）：`topics_junior.tsv` 仍 `1 + 664 + 1` 行、
    且不含任何 grade ∉ 7–9 的行。**变异**：删掉导出脚本的过滤 → 必须红。
  - **初中面零变化**：扩段前后 `ceiling=9` 时 `seed_topics` / `quiz_topics` / `seed_summary` 读数逐字相同。
    ⚠️ **不得**写成"默认 16 时零变化"——扩段后那句**不可满足**（这正是纪律⑥要拦的写法）。
  - **回溯复活**：取真实数据里一条 初中→小学 先修边，断言 `prerequisites_of(初中点)` 返回该小学点、
    `edges_total == 2917`；并断言该小学点在 `ceiling=9` 下**仍可主动组卷**（有题）——上限式不是硬隔离。
  - **新增数据质量如实上报**：报新增 4628 题的 `verified / unverifiable / mismatch` 分布与丢弃数；
    **mismatch != 0 时本票不得合并**，停下上报后另定策略（装载器已有 `verify_mismatch` 丢弃路径，
    静默缩水比报错更坏）。
  - **实测启动耗时**：`load_bank(7431)` 与 `load_seed`（1821 点 + 2917 边 upsert 到临时库）各实测报数，
    **阈值 3 s**；超阈值不得靠"少导一点数据"绕过，须上报原因。
  - 全量 `pytest -q` 绿（当前基线 **824**，如实报新数）、`ruff check --no-cache .` 全仓绿、
    `selfcheck --strict` 仍 18 OK / 0 DRIFT、`npm lint/test/build` 绿；**零迁移**、零新依赖。
- 禁止：重取上游快照或改 `upstream_commit`；引入语文（上游 `cnl_` 是 2026-10-24 新增、**不在本快照**）
  或化学（上游从未做过）；把 `topics_junior.tsv` 扩到全学段；为"按家庭生成目录"给向导加采集字段
  （撞 AGENTS §7 年级红线）；放宽 `test_bank_seed.py` 的自答回归或删 mismatch 丢弃逻辑来"让它过"；
  改模板 `version`；只改文档不改测试，或只改测试不改文档；把 ceiling 默认值改成 9（定案是 16）。

### P5-11 文档口径清理（纯文档；零代码、零测试改动；P5-10 的收尾票）
- **状态：已合并（2026-11-17，PR#64 squash（施工方 `8a7436d` + 审核方 nit `12894ea`）→ main `2bb4e0d`；原分支已删）**。
  验收：diff 四项逐条对卡、历史词条原文零改动、范围恰白名单 3 文件；旧串 grep 零残留
  （`docs/` 内唯一命中为 P5-11 投单块自身引用，存档同类不改）；数字与 source JSON `counts` 逐字一致；
  审核方实跑 pytest **833 passed**（694.69s，与施工方后台轮并发故偏慢）/ `ruff --no-cache` 全仓绿 /
  `selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN / CI 三 job 绿（run `44071512052`）。
  过程记录两条：① 审核方按决策人指令顺手改耗时措辞 nit（双括号并单括号），与施工方提交**竞态**
  （其 `8a7436d` 已含旧措辞）——nit 以独立 commit 进同一 PR，**不 amend 他人提交**；
  ② 教训：旧串"零残留"DoD 应显式把**投单块自身**列入豁免清单，本次按常识判定、未改动它。
- **前置**：P5-10 已合并（main `6edd2b8`）。**基线：pytest 833 passed / main `86dd1c5`**。
- **背景**：P5-10 交付时 `seeds/README.md` 不在票面文档清单内（审核方第 17 次卡面缺陷，已在 P5-10 卡登记、
  裁定另票清理），该文件与两处小口径仍停留在扩段前。**本票纯文档，不许碰任何代码/测试/数据文件**。
- **范围（4 项）**：
  1. **`seeds/README.md`（主体）**：
     - 目录布局注释（:12-14）：`664 个初中知识点（315/257/92）` → **1821（450/664/707；数学 828/英语 724/物理 269）**；
       `1018 条先修边（两端点均在初中集内）` → **2917（跨学段边全量保留）**；
       `2803 道初中题（1407/1028/368）` → **7431（1800/2803/2828；3459/2896/1076）**。
     - 转换规则段（:48-51）："过滤初中（grade 7–9）"与"跨小学/高中的 74 条丢弃"改
       "**学段过滤 `--grades` 参数驱动（默认 junior，可复现可回退）；跨学段边全量保留**"；
       删"上游 grade 10–16 语义为'册'（高中），本次未导入"，改"全量收录 grade 1-16（grade 10-16 语义为'册'）"。
     - 题库统计段（:60）：`当前 2803 题：verified 1738、unverifiable 1065（no_verify 532、sandbox 498、
       选项带单位 35）` → **7431 题：verified 5996 / unverifiable 1435 / mismatch 0**；
       reasons 分布**指向** `questions_source.json` 的 `counts.load_quality`（不在 README 手抄明细，免得下次再漂）。
     - thin 说明（:64-65）：`物理 368 题按学科总量标 thin` → "全量收录后各学科均不低于 thin 阈值（学科级 500）"。
     - "仅初中数学做过二遍盲解"（:26）**保留不动**（仍然为真）。
  2. **`CHANGELOG.md` P5-9 词条尾部加一条缩进括注（原文一字不改）**：P5-10 落地后"默认 16 升级零行为变化"
     对**当前读者**失效——默认 16 = 全学段可见（选择器多出小学 450 + 高中 707 个点），
     初中家庭建议把学段作用域调到 9（详见 P5-10 词条）。
  3. **耗时措辞**：`CHANGELOG.md:30` 与 `docs/STATUS.md:270` 的 `≈1.33 s` → "约 **1.3–1.5 s（随机器而异）**"
     （审核方沙箱实测 1.52 s，同在 3 s 阈值内；避免"数字对不上"被当成破绽）。
  4. **`CHANGELOG.md` 记一条 Changed**："文档口径清理（P5-11）：seeds/README 全量口径 + P5-9 词条括注 +
     耗时措辞"；**不升版本号、不改任何历史词条原文**（P5-9 只许词条尾加括注）。
- **DoD**：
  - 旧串 grep 零残留（贴输出）：`664 个初中知识点`、`1018 条先修边`、`2803 道初中题`、`过滤初中（grade 7–9）`、
    `本次未导入`、`verified 1738`、`物理 368 题`——在 `seeds/README.md` 与 `docs/` 内不得再出现
    （`CHANGELOG.md` / `TICKETS.md` 的历史词条除外，那是存档不许动）。
  - 新口径数字与 `seeds/data/_source.json` / `questions_source.json` 的 `counts` **逐字一致**
    （1821/450/664/707、2917、7431/1800/2803/2828、5996/1435）。
  - 全量 `pytest -q` 仍 **833 passed**（本票不动任何测试文件）、`ruff check --no-cache .` 全仓绿、
    `selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN。
  - `git diff --name-only` **不含** `wengu-api/app`、`wengu-api/scripts`、`wengu-api/tests`、`seeds/data`、`migrations`。
- **白名单**：`seeds/README.md`、`CHANGELOG.md`、`docs/STATUS.md`。
- **禁止**：改 `seeds/data/*`、任何测试/代码、转录模板 `version`；改写 CHANGELOG 历史词条原文
  （只允许 P5-9 词条尾加括注）；把 `docs/STATUS.md` §67 等历史数字改掉（那是扩段前快照存档，已带注释）；
  在 README 手抄 verify reasons 明细（指向 source JSON 即可）。

### P5-12 上游更新检查脚本（纯开发者侧；零应用改动、零新依赖、零迁移；人工决定同步）
- **状态：已合并（2026-11-17，PR#65 squash → main `caf3b45`；原分支已删；合并时一次 502，只读对账确认服务端已生效）**。
  验收：全量 pytest **875 passed**（833 + 42 新）、`ruff --no-cache` 全仓绿、selfcheck 18 OK / 0 DRIFT / 0 WARN、
  CI run `44084515667` 三 job 绿（head `7dd3443`）；范围恰白名单 5 文件（2 新 + 3 改）。
  **双实跑独立复现**：常规模式 exit 1——上游已前进至 `8b57f2e`（2026-11-15），topics 1821→**3557** /
  deps 2917→**5132** / questions 7431→**14375**，7 个未知前缀点名（cnb_/cnc_/cnd_/cng_/cnh_/cnk_/cns_）；
  `--pinned d58785ce` 复检 **delta 全 0 / exit 0**，数字 == counts 逐字。
  自主变异（换靶点）：update 分支 `exit 1→0`（静默当已同步方向）→ **1 红**
  （`test_main_update_exit_1_even_when_delta_zero`），还原 sha256 一致。
- **发现留档（本票的"发现"成果，同步决策的输入）**：上游 HEAD 比钉死快照多 **+1736 点 / +2215 边 /
  +6944 题**，且出现 7 个新学科前缀（化学 `cnc_` ×3415 为最大头）；**实测无 `cnl_`**——卡面"语文 2026-10-24
  新增 `cnl_`"的例证与上游 HEAD 不符（疑已改名或重组），归"同步另票"核实时处理。是否引入、引入哪些学科
  属人工产品决策，本票只报告。
- **过程记录**：① `--pinned` 语义为**卡面歧义**——卡写"可覆盖读取值（自证用）"，但上游已动后唯一可满足
  DoD"delta 全 0"的读法是"下载 raw@SHA 对比仓内"的复检模式；施工方选复检并上报，解读正确，
  **审核方第 19 次卡面缺陷**；② P5-11 交付报告两条残留折入本票（`seeds/README.md:11`「初中包」→「全量包」、
  `docs/STATUS.md:265` 状态行翻「已合并」），化学/语文节加时间性标注（commit `7dd3443`）；
  ③ **定案①已执行：审核方已 Watch 上游仓库**（`gh api` subscription，`subscribed: true`）；
  ④ STATUS 存量"待评审"漂移面大（P4-4/P4-5/P4-6/头部快照日期/P5-5/"首个 Release 未做"已过实）
  → **另立 P5-13 对账票**，含流程固化"每票合并留痕必须翻转 STATUS 状态行"。
- **前置**：P5-10 钉死快照 `d58785ce`（P5-5 取证方法 §19-F-1）。上游 2026-10-24 起已新增语文（`cnl_`，
  **不在本快照**），未来必有更新；目前**没有任何机制**提醒"上游动了"。而同步 = 重导入 + 重新取证 +
  重新策展，成本高、涉及"语文是否引入"等产品决策——**必须人工触发**。所以本票只做"**发现**"，不做"同步"。
- **三条定案（决策人 2026-11-17 确认方向）**：
  ① 发现机制 = **仓内脚本手动跑**（不进 CI cron、不进 make 目标、不进应用）+ 维护者 **GitHub Watch
     上游仓库**（`xiaoyang111222/cn-math-taxonomy`）兜底推送——后者是审核方侧动作，本票合并后执行。
  ② **不做应用内外呼**：FastAPI 生命周期、`apscheduler`、前端一律不碰；只有这个脚本联网，且只读 GET、无 token。
  ③ **同步永远是另一票**：本票脚本对 `seeds/data/` **零写入**，只产报告。
- **任务**：
  1. 新建 `wengu-api/scripts/check_upstream.py`：
     - 从 `seeds/data/_source.json` 读 `upstream_commit`（**不硬编码**；缺文件/缺键 → 明确报错）；
     - `GET /repos/xiaoyang111222/cn-math-taxonomy/commits?path=data&per_page=1`（stdlib `urllib`，
       无鉴权）取最新触及 `data/` 的 commit sha + 日期；
     - sha 相同 → 报"已同步"，exit **0**；不同 → 按 raw.githubusercontent 下载该 sha 的
       `data/{topics,dependencies,questions}.json`，**只算不写**：topics 总数 / 分带（450/664/707 同尺）/
       分科、deps、questions、**未知前缀检测**（凡 `SUBJECT_BY_PREFIX` 之外的前缀——如 `cnl_`/`cnc_`——
       必须点名上报，不引入只报告）；
     - 输出人读报告（`--json` 可选），exit **1** = 有更新；
     - 网络失败 / 403 限流 → 明确报错 exit **2**，**不猜、绝不静默当"已同步"**。
  2. 测试（网络层薄壳不进单测，可测部分全测；基线 833 如实报新数）：
     - 纯函数：API 响应解析、delta 计算字面钉死（fixture 快照 vs 仓内真数据，`d58785ce` 下 delta
       必须全 0——纪律①）、未知前缀检测（`cnl_` fixture 必须被点名）；
     - pinned sha 从 `_source.json` 读取（tmp fixture）；
     - 零写入守卫：脚本无任何写路径参数，测试断言计算函数不接受输出路径。
  3. 文档：`seeds/README.md` 加「上游更新检查」段（何时跑、怎么读报告、有更新后走什么流程——指向
     §19-F-1 重取证，明确"同步是另一票"）；`docs/STATUS.md` 下一步口径；`CHANGELOG.md` Added 一条。
  4. **附加：P5-11 交付报告两条残留（审核方裁定并入本票，白名单已覆盖这两文件）**：
     - `seeds/README.md:11`：目录布局首行注释仍写"转换后的 cn-math-taxonomy **初中包**"，与 :12-14
       全量口径同块矛盾 → 改"全量包（小学+初中+高中）"（P5-11 卡漏列此行，**审核方第 18 次卡面缺陷**）；
     - `docs/STATUS.md:265`：P5-10 bullet 标题仍写"**已交付（待审核）**" → 改
       "已合并（2026-11-17，PR#63 → main `6edd2b8`）"（审核方合并流程漏项：合并留痕未翻转状态行）；
       该 bullet 内文不动。
- **DoD**：
  - 自证路径：`--pinned d58785ce…` 对仓内真数据跑 delta **全 0** 且报告数字字面 == source JSON
    `counts`（这同时是对"快照一致"的复检）；
  - 残留清理自证：`grep -rn "cn-math-taxonomy 初中包" seeds/README.md` 与
    `grep -n "P5-10 全量收录已交付（待审核）" docs/STATUS.md` 均**零命中**（贴输出）；
  - 未知前缀单测红得起（删检测 → 测试红）；
  - 全量 `pytest -q` / `ruff check --no-cache .` / `selfcheck --strict` 绿；
    `git diff --name-only` 不含 `wengu-api/app`、`migrations`、`requirements.txt`、`seeds/data`、`wengu-web`；
  - 网络代码与解析/计算代码分层，网络层无业务逻辑；脚本**无状态**：不落盘缓存，留痕 = 贴报告。
- **白名单**：`wengu-api/scripts/check_upstream.py`（新）、`wengu-api/tests/unit/test_check_upstream.py`（新）、
  `seeds/README.md`、`docs/STATUS.md`、`CHANGELOG.md`。
- **禁止**：改 `seeds/data/*`、`app/`、`migrations`、依赖清单、前端；接入 `apscheduler` / 生命周期 /
  CI cron / make 目标（跑法就是 `python wengu-api/scripts/check_upstream.py`，写进 README）；
  自动创建 issue / PR / 自动重导入；把 token 或 secret 写进仓库；本票做"同步"或动 `upstream_commit`。
- **审核方侧（票外）**：合并后执行 Watch 上游仓库（`gh api` subscription）。**已执行**（2026-11-17，
  `subscribed: true`）。

### P5-13 STATUS 状态行对账 + 留痕流程固化（纯文档；零代码、零测试改动）
- **状态：已合并（2026-11-18，PR#66 squash → main `9f78d98`；原分支已删）**。
  验收：19 处状态词逐处最小翻转、锚点实查全对（#39→`170b5da`、#33→`285fba7`、#51/#52/#53/#50/#61/#65）、
  bullet 正文与历史数字一字未动、homepage/Discussions 照实保留；审核方自跑 **875 passed**、
  `ruff --no-cache` 全仓绿、selfcheck 18 OK / 0 DRIFT / 0 WARN、双 grep 零命中；
  CI run `44221089249` 三 job 绿（api 3m6s 为 Linux 全量）。范围恰白名单 3 文件，两提交
  `e2c17f2`（主票）+ `8e58e97`（折入）。
  **折入**：Phase5 行「首次运行向导…未做」同类过实 → P5-1b 已合并（#33→`285fba7`），其余四项保留
  （施工方按"禁止顺手扩面"上报、审核方裁定折入，处理正确）。
  **登记第 20 次卡面缺陷**：卡写"17 处"、盘上实为 **19 处 / 18 行**——教训：**卡面不写会漂的计数，
  只写判定规则**（本卡"以 grep 实况为准"的规则救了自己）。
  **本票合并留痕即 §8「合并留痕双写」首次实践**（TICKETS + STATUS 同步翻转，见 STATUS :285 新 bullet 与 :4 基线）。
- **背景**：P5-10 / P5-12 两次交付报告都撞见同一类残留——票早已合并，`docs/STATUS.md` 状态行还写
  "待评审/待审核"（盘上实测 17 处），另有两处事实过实（头部快照停在 2026-11-13；"首个 Release 未做"
  而 v0.7.0 已于 2026-11-17 发布）。根因在**审核方自己的留痕流程**：合并留痕只写 TICKETS、从不翻
  STATUS。本票一次对账清零 + 把规则固化进 AGENTS §8，防再犯。
- **对账清单（行号以开工时盘上 `grep -n "待评审\|待审核" docs/STATUS.md` 实况为准，逐条翻转）**：
  - 头部 :3-4：快照日期/基线 → 更新为开工时 `origin/main` 实况（`git log --oneline -1` 实查）；
  - :205 / :224 / :234：P4-4 / P4-5 / P4-6「已交付（待评审）」→ 已合并（PR#51 / #52 / #53）；
  - :275 / :290：P5-12「已交付（待审核）」→ 已合并（PR#65 → main `caf3b45`）；
  - :289 / :303 / :1133 / :1198：P5-5「已交付待评审」→ 已合并（PR#61 → `0928104`）；
  - :302 / :1183 / :1186-1188 / :1194 / :1201：P4-1 / P4-4 / P4-5 / P4-6 / P5-1b / P5-8 行内
    「待评审」→ 已合并（P5-1b 的 PR 号**实查后填**；P5-8 = PR#50 → `30785d0`）；
  - :303 / :1198："首个 Release / 发布打包**未做**" → 已做：v0.7.0 已发布（tag→`9bbcb6b`，
    2026-11-17，`gh release view v0.7.0` 实查）、description/topics 已设；**homepage 留空、
    Discussions 未做照实保留，不得写成已做**。
- **规则（写死）**：只翻状态词 + 补"PR 号 → squash SHA"锚点；**bullet 正文一字不动、历史数字不动**；
  每处锚点必须实查（`git log --oneline` / `gh pr view --json number,mergeCommit`），
  查得到才翻、查不到保留原样并上报，**不许凭记忆填 SHA**。
- **流程固化（本票第二件事）**：AGENTS.md §8 加一条——**每票合并后的留痕提交必须同步翻转
  `docs/STATUS.md` 对应 bullet/表格行的状态词并附 PR→SHA 锚点；只写 TICKETS 不翻 STATUS 视为留痕不完整**。
- **DoD**：
  - `grep -n "待评审\|待审核" docs/STATUS.md` **清零**（贴前后对照，逐条列全 17 处的去向）；
  - 每处翻转附实查锚点输出片段；
  - 全量 `pytest -q` **875 passed**（不动任何测试）、`ruff check --no-cache .` 全仓绿、
    `selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN；
  - `git diff --name-only` 不含代码/测试/`seeds/data`。
- **白名单**：`docs/STATUS.md`、`AGENTS.md`、`CHANGELOG.md`。
- **禁止**：改 bullet 正文与历史数字；动代码/测试；凭记忆填 SHA（查不到就保留原样上报）；
  顺手改 TICKETS / 设计文档；把 homepage / Discussions 写成已做；升版本。

### P5-14 英文 README（纯文档 + 守卫；清掉 AGENTS §7 最后一项"中英 README"缺口）
- **状态：已合并（2026-11-18，PR#67 squash → main `847bc03`；原分支已删）**。
  验收：定位句两侧**逐字一致**（462 字符，审核方逐字符比对 True）、11 个字面串逐个命中、
  `AI learning workbench` 两侧均无；守卫 7 条（含 `test_no_merged_item_drift`：两侧 × 三个旧口径字面）；
  三轮提交 `2e1da9a`（主票）/ `1b16067`（一次折入中文侧）/ `b1b8117`（二次折入英文侧镜像 + 漂移守卫）
  均普通追加、不 amend。审核方实跑：881 passed（主票树全量）+ 26 passed（守卫 7 + 中文侧 19）、
  `ruff --no-cache` 全仓绿、`selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN、前端 `npm test` 57/0；
  **自主变异第三个靶点**（把 `剩英文 README` 塞回**中文侧** → 漂移守卫 1 红，施工方只演示过英文侧），
  还原 sha256 一致。CI run `44259395949` 三 job 绿（api 2m41s = Linux 全量 **882**）。
  AGENTS §7「LICENSE + 中英 README + 隐私声明 + CHANGELOG + .env.example」至此**全部达成**，P5-5 遗留清零。
- **§8 双写第二次实践**：本条留痕同时翻转 `docs/STATUS.md` 四处（`:297 / :312 / :1142 / :1207`）
  「英文 README 已交付（待评审）」→「已合并（PR#67 → `847bc03`）」，其余内容一字不动。
- **登记**：**第 21 次卡面缺陷**（行号漂移：卡写定位句在 `README.md:5`，实为 `:6`）、
  **第 5 次白名单/范围写窄**（第一次折入只授权 `README.md` + `CHANGELOG.md`，漏英文侧镜像——
  施工方按"白名单未列不动"上报，处理正确）。两次卡面补强已落 main `c4875a2` / `6d59c6e`。
- **前置**：v0.7.0 已发布（tag→`9bbcb6b`）；P5-13 已把 STATUS 状态行对账清零。本票是 P5-5 遗留的
  最后一块"仍缺"（盘上四处：`docs/STATUS.md:297 / :312 / :1142 / :1207` + `目录结构.md:8` 注释）。
- **形态定案（决策人 2026-11-18 点头 = 方案 A）**：仓库根 **`README-en.md`** + 中文主页顶部一行互链。
  否掉 B（`docs/en/` 目录树 = 为"整站本地化"这一**无消费方的假想需求**铺路）与 C（单文件双语混排
  会把中文主页撑长近一倍，并破坏"前 12 行定位"守卫窗口）。
- **任务**：
  1. 新建 `README-en.md`：10 个 section 全译（核心闭环 / 明确不做 / 技术栈 / 快速开始 / 本地开发 /
     当前进度 / 文档地图 / 安全与合规 / 贡献 / License）。硬约束：
     - **首段定位句与 `README.md:5` 的英文句逐字一致**（两处不许分叉）；
     - 数字与命令与中文侧同源同值：seed **1821 / 2917 / 7431**、`docker compose` 命令、
       端口 `5173 / 8000`、投递目录 `./data/inbox`；
     - 许可分层必须含 `MIT` + `CC BY-NC 4.0` + **non-commercial**，并明说
       **not OSI-approved open source**（不许简化成 "open source"）；
     - "当前进度 / 文档地图"里指向中文文档的链接**保留中文标题 + 英文括注**
       （那些文档本身没有英文版，不假装翻译）；
     - 顶部一行回指 `README.md`，并写明"中文为准（Chinese version is authoritative）"。
  2. `README.md` **只加一行互链**（顶部；中文正文一字不动）。
  3. 新建守卫 `wengu-api/tests/unit/test_readme_english.py`（断言右侧一律**字面串**，§19-L 纪律①）：
     - `README-en.md` 前 12 行含 `local-first`、`no grading of real homework`、
       `no generated explanations`、`zero-model`；
     - 负断言：不得出现 `AI learning workbench`（与中文侧 `test_readme_positioning_in_first_lines` 同口径）；
     - 互链双向：`README.md` 含 `README-en.md`、`README-en.md` 含 `README.md`；
     - 定位句一致性：两个文件都含**测试里写死的那句**英文定位句（不从被测文件反算期望值）；
     - 数字字面：`README-en.md` 含 `1821` / `2917` / `7431`；许可分层含 `MIT` / `CC BY-NC 4.0` /
       `non-commercial` / `not OSI`；
     - 变异自证：删任一互链 → 红；把 `zero-model` 写成 `AI-powered` → 红。
  4. STATUS 四处 + `目录结构.md:8` 同步：`docs/STATUS.md` 的"英文 README 仍缺/另票"改为
     "**英文 README 已交付（待评审）**"；**本票不许写死 PR 号**（合并后由审核方按 §8 留痕双写
     翻成"已合并 PR#xx → SHA"）；`目录结构.md:8` 注释改为列出 `README-en.md`。
  5. `CHANGELOG.md` Added 一条。
- **DoD**：
  - 全量 `pytest -q` 绿（基线 **875**，如实报新数）；新守卫 6 组断言 + 两处变异 RED→GREEN 贴输出；
  - `ruff check --no-cache .` 全仓绿；`selfcheck --strict` 仍 18 OK / 0 DRIFT / 0 WARN；
  - 前端 `npm run lint / test / build` 仍绿（本票零前端改动，跑一遍自证）；
  - `grep -n "英文 README" docs/STATUS.md` 四处均为"已交付（待评审）"口径、无"仍缺/另票"残留（贴输出）；
  - `git diff --name-only` 恰白名单 6 文件；`README.md` 的 diff **只允许一行新增**（中文正文零改动）。
- **白名单**：`README-en.md`（新）、`README.md`（仅互链一行）、`wengu-api/tests/unit/test_readme_english.py`（新）、
  `docs/STATUS.md`、`目录结构.md`、`CHANGELOG.md`。
- **禁止**：翻译 `PRIVACY.md` / `LICENSE-data.md` / `THIRD-PARTY-NOTICES.md` / `AGENTS.md` / `TICKETS.md` /
  `docs/**`；引入 i18n 框架、`docs/en/` 目录树或任何构建期本地化机制；改 `README.md` 中文正文；
  写死未来 PR 号；把"不称 OSI 开源软件"译成 `open source`；动代码/前端/`seeds/data`；
  为"顺手"多翻别的文档。
- **卡面补强（2026-11-18，交付报告复核后审核方裁定折入；原文保留、下列两条被推翻）**：
  - ~~任务 2「`README.md` 只加一行互链（顶部；中文正文一字不动）」~~ → 改为
    **`README.md` 允许三处改动**：① 顶部互链一行（已交付，保持现状紧贴标题、不加空行）；
    ② 「当前进度」✅ 列表末尾新增一行 **P5-14 英文 README**；③ 改写 :122「⏳ 下一步」一行——
    该行现有**三处过实**：`P4-1c 命令行备份入口（需先定四问）` 早已合并（PR#41 → `8bbef94`）、
    `P5-5 剩英文 README（另票）` 本票已交付、`首个 Release 属审核方侧动作` 已发布 v0.7.0
    （剩 homepage / Discussions）。改写为：
    `- ⏳ 下一步：P0-1 样本扩容 + P1-7b 前置回溯诊断仍待做；发布打包剩 homepage / Discussions（审核方侧 GitHub 动作）；英文 README 已交付（见上条 P5-14）。`
    理由：施工方按原卡"中文正文禁改"上报了分叉（复核点 2），而中文主页那行"下一步"与本票交付直接矛盾——
    留着就是文档过实，正是 P5-13 对账票要消灭的毛病；折入本票最省（文件已在白名单、分支未 push）。
  - ~~DoD「`README.md` 的 diff 只允许一行新增（中文正文零改动）」~~ → 改为
    **`git diff README.md` 只允许 +2 行 / −1 行**（互链、P5-14 进度条目、:122 改写），
    其余中文正文一字不动；`grep -n "P4-1c 命令行备份入口\|剩英文 README" README.md` **零命中**。
  - **登记第 21 次卡面缺陷（行号漂移类）**：卡写定位句在 `README.md:5`，盘上实为 `:6`（`:5` 是空行）。
    教训同 §19-L：行号只认实读到的那一行、每合并一票重跑引用校对。
- **卡面补强二（2026-11-18，折入交付报告复核点 2 后审核方裁定；**白名单/范围第 5 次写窄**）**：
  折入时我只把 `README.md` + `CHANGELOG.md` 放进补充任务，**漏了英文侧镜像**——`README-en.md` 的
  「⏳ Next」行（:118）同样带着已被推翻的三处过实（`P4-1c CLI backup entry (four questions…)`、
  发布打包旧口径），且进度列表缺 P5-14 条目。施工方按"白名单未列不动"上报，处理正确。
  追加授权（同属本票，分支未 push）：
  - `README-en.md` 允许两处改动：① 进度 ✅ 列表末尾（P5-10 条目之后）新增一行 **P5-14**（英文，
    内容与中文侧同口径：本文件即英文 README、定位句与中文侧逐字一致由守卫钉死、
    `1821 / 2917 / 7431` 与 `5173 / 8000` / `./data/inbox` 同源、MIT + CC BY-NC 4.0 + non-commercial +
    not OSI-approved、Chinese version remains authoritative）；② 改写 :118「⏳ Next」行为新中文行的镜像：
    `- ⏳ Next: P0-1 sample expansion + P1-7b prerequisite backtracking diagnosis still pending; release packaging remaining: homepage / Discussions (maintainer-side GitHub actions); the English README is delivered (see P5-14 above).`
  - **新增 1 条守卫**（防同类漂移复发，两侧同一把尺）：断言 `README.md` 与 `README-en.md` 均**不含**
    已合并项的"待做"字面——`P4-1c 命令行备份入口`、`P4-1c CLI backup entry`、`剩英文 README`；
    变异自证：把旧句塞回任一侧 → 该测试必须红。
  - `CHANGELOG.md` 的 P5-14 条目把折入范围表述补全为「中文侧 + 英文侧镜像 + 漂移守卫」。
  - DoD 追加：`grep -n "P4-1c CLI backup entry\|剩英文 README" README.md README-en.md` 零命中；
    `git diff README-en.md` 相对 `1b16067` 只允许 +2 / −1。

### P5-15 本地自建命名空间解耦（§19-G-3 定案一；判据改按 `source='local'`；先于同步票）
- **状态：已合并（2026-11-18，PR#68 squash → main `4f7e101`；原分支已删）**。
  验收：全量 pytest **887 passed**（882 + 5 新守卫）、`ruff --no-cache` 全仓绿、`selfcheck --strict` 18 OK、
  前端 `tsc` 0 / 57 pass / build ✓；`docs/templates/topics_junior.tsv` **零 diff、仍 665 行**；
  范围恰 11 文件，`migrations/`、`seeds/data/`、依赖清单零改动。
  main 上判据实测确认：`export_topics_junior.py:58` 为 `topic.get("source") == "local"`、
  两模块各自 `LOCAL_PREFIX = "loc_"`、`LOCAL_SUBJECT_PREFIXES` 在三个源文件中出现次数为 0。
  **审核方自主变异（两个新靶点，都在打标侧；施工方三个都在判据/常量/异常侧）**：
  ① 删 `export` 的 `item["source"] = "local"` → `test_upstream_chinese_filtered_by_grade_not_prefix` 红；
  ② 删 `loader.validate_local_topic` 的 `topic["source"] = LOCAL_SOURCE` → **4 红**
  （装载合并/重启存活、CRUD、id 计数器、删除解绑）——DB 侧标记同样被守住；还原 sha256 一致。
  施工方三条变异（判据退回按前缀 / `LOCAL_PREFIX="cnl_"` / 删 `except LegacyLocalIdError: raise`）各自红、还原绿。
  CI run `44294872213` 三 job 绿（api 3m40s = Linux 全量 887）。分支两提交：`4cd41de`（主票）+
  `55ca6ab`（折入 README 双语 P3-8 括注）。
- **裁定采纳的三点施工方判断**：① 常量形态 dict → `LOCAL_PREFIX` + `LOCAL_SUBJECTS` tuple（单前缀下
  per-subject dict 冗余；export 保持纯标准库不 import app，重复由字面守卫 + 相等探针双保险）；
  ② 化学夹具用 `loc_101` 而非 naive 的 `loc_001`（单前缀下两科共用序号空间，会撞语文 `loc_001..003`）；
  ③ **legacy 两侧语义差异**——runtime 硬拒绝整次装载 + P4-4 降级，export 工具 warn+skip 带改名指引
  （沿用 dev 工具"坏文件跳过并告警"契约），两侧都有测试钉死。没有为了"看起来统一"把 export 改成硬失败，
  这个取舍是对的。
- **登记第 22 次卡面缺陷（引用清单漏项）**：卡面写"STATUS 现状口径三处"，盘上实为四处（漏 P1-1b 表格行）；
  施工方按"以实际代码为准"一并更新并上报。教训同 §19-L：清单类引用必须由 grep 实况生成，不手写条数。
- **前置**：设计文档 §19-G-3 三条定案已落盘（main `06628a2`）。本票是"全量同步扩科"的**前置闸门**，
  顺序不可反（同 AGENTS §7「先写消费逻辑（过滤 + 测试），再加采集字段」）。
- **为什么要改**：上游 `cnc_` = **语文**（其 README 明写 `subject=chinese`、编号 `cnc_j`/`cnc_p`），
  上游**没有 `cnl_`**；而我们现有约定 `LOCAL_SUBJECT_PREFIXES = {"语文": "cnl_", "化学": "cnc_"}`。
  同步扩科后两处危害：① 家长本地点与上游语文点撞进同一 ID 空间；
  ② `export_topics_junior._in_junior_catalog` **按前缀**判"本地恒保留" →
  上游语文点会被当本地点**绕过 grade 过滤**，转录目录静默膨胀——**P5-10"借来的过滤"坑的第二次复发形态**。
- **定案（决策人 2026-11-18 选 A）**：本地自建统一 **`loc_` 单前缀**（`loc_001`、`loc_002`…），
  学科由 `subject` 字段承载。理由：上游 10 个前缀全在 `cn?_` 家族内，`loc_` 永不与之冲突；
  加新学科零改动；判据天然与前缀识别解绑。代价明记：id 上看不出学科（UI 与导出都有 subject 列）。
- **现状读盘（行号为本会话实读）**：
  - `app/seed/loader.py`：`:37 LOCAL_SOURCE = "local"`、`:38 LOCAL_SUBJECT_PREFIXES`、
    `:160-176 validate_local_topic()`（学科白名单 + `id.startswith(prefix)` + 强制
    `source/unaudited/blind_verified`）、`:200-210 next_local_id(prefix, taken_ids, issued)`；
  - `app/services/local_seed.py`：`:4` docstring「只有语文（cnl_）/ 化学（cnc_）允许本地录点」、
    `:170-176 _require_subject()`、`:296 prefix = LOCAL_SUBJECT_PREFIXES[subject]`；
  - `scripts/export_topics_junior.py`：`:9` docstring、`:37` 同名常量、
    `:44-50 _in_junior_catalog()`（按前缀恒保留）、`load_local_topics()`（约 :110-125，按前缀校验本地条目）；
  - `wengu-web/src/pages/LocalSeedPage.tsx:420`：文案「这里只管理语文（cnl_）与化学（cnc_）」；
  - 判据基础：`KnowledgeSeed.source` 为 `Text nullable`（`app/models/knowledge.py:31`），
    上游行 NULL、本地行已由 `validate_local_topic` 写 `'local'`；
    **`seeds/data/topics.json` 不含 `source` 键** → 导出脚本侧必须由 `load_local_topics`
    给本地条目**同样打 `source='local'`**，判据改读该标记。
- **任务**：
  1. 命名空间：本地前缀常量统一改为 `loc_`（保留 `LOCAL_SUBJECT_PREFIXES` 结构还是换成单一
     `LOCAL_PREFIX = "loc_"` 由施工方按最小改动决定并在交付里说明）；`validate_local_topic` 的
     id 校验改判 `loc_`；`next_local_id("loc_", …)`；`local_seed.py` 与 `export_topics_junior.py` 同步。
     **学科白名单的键（语文/化学）不动**（扩白名单是另一件事，见【禁止】）。
  2. 判据：`_in_junior_catalog` 从"按前缀"改为 **按 `source == 'local'`**；
     `load_local_topics` 为本地条目补 `source='local'`（与 loader 同一约定）。
  3. **legacy 本地文件（`cnl_`/`cnc_` 开头）→ 装载时明确拒绝并降级**，复用 P4-4 的
     `seed_loaded=false` + 安全错误类别机制，错误文案给出改名指引（"本地知识点 id 需以 `loc_` 开头，
     请将 `cnl_001` 改为 `loc_001`"）。**不写迁移脚本**——审核方实测两个运行时目录均无 `seeds_local/`、
     生产库 `concepts` 各只有 1 条 `source='student'`、零 `cnl_`/`cnc_` 本地点；
     真出现有本地点的家庭再开迁移票。
  4. 前端文案 `LocalSeedPage.tsx:420` 改为不点名 `cnl_`/`cnc_`（改述"本地自建点统一 `loc_` 前缀"）。
  5. 测试：`test_local_seed.py`（大量 `cnl_`/`cnc_` 字面，含 `next_local_id("cnl_", …)`、
     TSV 行 `cnl_001\t语文`、重复 id 冲突警告）与 `test_seed_status.py:251-271`（夹具 `cnl_z`）
     字面全部改 `loc_`；新增 DoD 要求的两条守卫 + legacy 拒绝守卫。
  6. 文档：`seeds/README.md`（local 一节 + 前缀说明）、`目录结构.md`、
     `docs/STATUS.md:43 / :594 / :977` 现状口径、`CHANGELOG.md`。
- **DoD（成对断言先验可满足性，§19-L 纪律⑥）**：
  - **核心可证伪夹具**：造一个**上游语文点 `cnc_j001`（`source` 非 local、grade=10）**，
    断言它在 `ceiling=9` 下**被过滤掉**、且**不出现在转录目录**；
    变异：把 `_in_junior_catalog` 判据改回"按前缀" → 该测试必须红。
  - **回流守卫**：断言本地前缀常量**不含任何 `^cn[a-z]_` 形态**值（防手滑改回 `cnl_`）。
  - **转录目录零副作用**：`docs/templates/topics_junior.tsv` 仍 665 行、**零 diff**
    （本票不碰上游数据、本地无点 → 输出必然不变；这是判据改造无副作用的自证）。
  - **legacy 拒绝路径有测试**：给一个含 `cnl_001` 的本地文件 → 装载报错 + `seed_loaded=false`，
    错误文案含改名指引；**不得静默装载**。
  - 全量 `pytest -q` 绿（基线 **882**，如实报新数）、`ruff check --no-cache .` 全仓绿、
    `selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN、前端 `npm run lint / test / build` 绿；
  - **零迁移、零新依赖**，`git diff --name-only` 不含 `migrations/`、`seeds/data/`；
  - 三个源文件 + 前端文案 + 文档四处**不得**再把 `cnl_`/`cnc_` 当本地约定；
    `wengu-api/tests/unit/test_check_upstream.py` 里的 `cnl_`/`cnc_` 是"上游未知前缀样例"，
    **本票豁免不动**（同步票必须重审它，已写进同步票范围防丢项）。
- **白名单**：`wengu-api/app/seed/loader.py`、`wengu-api/app/services/local_seed.py`、
  `wengu-api/scripts/export_topics_junior.py`、`wengu-web/src/pages/LocalSeedPage.tsx`、
  `wengu-api/tests/integration/test_local_seed.py`、`wengu-api/tests/integration/test_seed_status.py`、
  新建守卫测试文件、`seeds/README.md`、`目录结构.md`、`docs/STATUS.md`、`CHANGELOG.md`。
- **禁止**：扩本地学科白名单（语文/化学之外）；动 `seeds/data/*` 或做任何数据同步（下一票）；
  写 id 迁移脚本；改 `check_upstream.py` 的前缀样例；把 TSV 行数/内容改掉；
  引入新依赖或迁移；用 `--skip`/`xfail` 让测试"过"。
- **卡面补强（2026-11-18，交付报告复核后审核方裁定折入；白名单/范围第 6 次写窄）**：
  施工方复核点 6 上报"README 两处 P3-8 历史条目仍旧前缀 + '空 seed 起步'措辞"，按原卡"白名单未列不动"
  未扩面，处理正确。裁定折入（AGENTS §3 同一句话已在 main `06628a2` 加删除线推翻，README 是家长第一眼
  读的入口，留着就是文档过实——正是 P5-13/P5-14 刚治过的病）：
  - 白名单追加 `README.md`、`README-en.md`；
  - **只在两条历史条目尾部各加一句括注，正文一字不改**：
    `README.md:112` 与 `README-en.md:108` 的 P3-8 条目末尾加
    `（2026-11-18 P5-15 括注：本条是当时的事实记录；上游此后已含语文/化学，本地命名空间统一 `loc_`，
    见设计文档 §19-G-3 与 AGENTS §3 的推翻标注）`（英文条目用对应英文措辞）；
  - 不得改动这两条目的其余内容，不得顺手更新其它进度条目；
  - DoD 追加：`grep -n "空 seed 起步" README.md README-en.md` 命中处必须紧邻括注（贴前后文）。
  - **登记第 22 次卡面缺陷（引用清单漏项）**：卡面"现状口径三处"实为四处（漏 `docs/STATUS.md` 的
    P1-1b 表格行）；施工方按"以实际代码为准"一并更新并上报，处置正确。教训同 §19-L：
    清单类引用必须用 grep 实况生成，不手写条数。

### P5-16 全量同步扩科（10 学科，新快照 `8b57f2e`；含重新取证 + SVG 净化前移/装载验哈希；改变数据面）
- **状态：已合并（2026-11-20，PR#69 squash → main `7ca7014`；原分支已删）**。
  验收：起点 **29 failed / 870 passed** → 归零，main 上审核方实跑 **901 passed**（461.64s）；
  `load_bank(14375)` 实测 **1873 / 1960 ms**（两轮，均 ≤ 3000 闸门）；`mismatch = 0`、`figures 640`、
  verified 12828 / unverifiable 1547；TSV **1268 行 / CRLF 1268 / 裸 LF 0 / 无 BOM**，9 学科初中分布吻合；
  ruff 全仓绿、selfcheck 18 OK、前端 57/57 + tsc + build ✓；CI 两轮三绿（run `44556121325`、`44621201299`）。
  **四段 blob 审核方用 GitHub tree API 独立复核全部一致**（含改走 trees 的 `dependencies.json`）；
  `commit_evidence` 如实区分 contents/trees 两条路径、记录上游两次前进（`aa2c2205` → `df0879d0`）
  与"按卡停下上报、决策人裁定继续钉 `8b57f2e`"，并记录**上游自身 `package.json` 声明 ISC 而 README
  声明 CC BY-NC 4.0 的不一致**（`code_spdx` 随之改为 ISC，wengu 只取数据）。
  自主变异：施工方三靶点（判据退回按前缀 / `LOCAL_PREFIX="cnl_"` / 删 `except LegacyLocalIdError`）+
  **审核方四靶点**（篡改 `figures_sha256.json` 一条哈希 → 丢 1 题并计数；`check_upstream` 删 `cnc_` → 8 红；
  TSV `newline` 改回平台默认 → 字节守卫红；注释掉边的全量重建 → 幽灵点测试红），全部还原 sha256 一致。
  commit 拆分诚实性经 detach 实测（`962f8fa` 单跑 8 个受影响文件 = 107 passed）。
- **CRLF 事故认领（审核方责任，非施工方）**：折入轮 Qoder CN 撞到 4121+/3897− 幻影 diff，根因是
  **审核方沙箱内 git 读不到用户级 `core.autocrlf=false`（只剩系统级 `true`），为验 commit 独立全绿
  做 `git switch --detach` 往返，把两个 commit 之间有差异的 5 个文档按 CRLF 写回工作区**。
  施工方正确怀疑"外部转换来源"并自行修复（CRLF→LF 还原 + 对未推送的 `21cb913` 做 amend → `57f863c`）；
  审核方复核 8 个文件盘上字节 == HEAD blob、CR 字节为 0。
  **整改已生效**：审核方所有 git 命令一律显式带 `-c core.autocrlf=false`；**根治方案 = P5-17**
  （普查发现 HEAD blob 含 CRLF 的文本文件有 9 个而非 1 个，根因是 import 脚本 `_write_json` 用
  `Path.write_text()`，Windows 生成即 CRLF）。
  **amend 处置认可**：`21cb913` 从未推送，amend 不违反"不改写已推送历史"；事故经过保留在本留痕与
  PR body，不因 amend 而消失。
- **登记第 23 次卡面缺陷（措辞过实）**：卡面写"两个 commit 各自可回滚"，而本仓一律 **squash 合并**，
  回滚粒度是整票——多 commit 只利审查可读性。措辞已在 P5-16 / P5-17 卡校准。
- **前置**：P5-15 判据解耦已合并（main `4f7e101`）——本票是 §19-G-3 定案一的**后半**：消费逻辑已就位，
  现在才允许加数据。
- **三条已定案（不要重开）**：① **全要 10 科**、可以重新取证；② 转录目录那把尺**不变**（仍按
  `grade ∈ 7–9`），行数随数据自然增长（干跑实测 1268 行）；③ 性能走**路线 B**（净化移到构建期 +
  装载验哈希），**3 s 阈值不动**。
- **审核方干跑实测（施工方须自跑复核，不一致上报不要硬凑）**：

  | 项 | 新快照 `8b57f2e` | 现仓库 |
  |---|---|---|
  | 知识点 | **3557**（primary 1481 / junior 1267 / senior 809） | 1821 |
  | 先修边 | **5132**，`dropped_cross_boundary = 0`，悬空端点 0 | 2917 |
  | 题 | **14375**（5924 / 5215 / 3236），`out_of_scope = 0`、`topics_without_questions = 0` | 7431 |
  | `mismatch` 丢弃 | **0**（`dropped={}`） | 0 |
  | verified / unverifiable | 12828 / 1547 | 5996 / 1435 |
  | 配图 | 640 段 / 1.67 MB | 267 |
  | `load_bank` | **4404 ms**（verify 877 / svg 净化 1937 / json 168） | 1829 ms |
  | `load_seed` | 冷 956.7 ms / 热 620.3 ms | 361 / 275 |
  | 转录目录 | 1268 行（CRLF 逐行、无 BOM） | 665 行 |
  | `questions.json` 体积 | 11.54 MB（净化后预计下降） | 6.12 MB |

  干跑第一步就抛 `SeedConvertError: 未知学科前缀: cnb_j001`——证实前缀表必须扩，不是推测。
- **任务**：
  1. **取快照方式改为 `git clone`（带 `.git`）**：`upstream_commit()` 走真实探测，不再靠 zip 内容寻址反查；
     仍用 blob 逐一比对做**交叉验证**（`data/topics.json` / `dependencies.json` / `questions.json` /
     `README.md` 四段 blob 与 GitHub contents API 对齐）。`_source.json` / `questions_source.json` 的
     策展键**整体按新快照重写**（`upstream_commit` / `upstream_commit_date` / `upstream_author` /
     `upstream_spdx` / `code_spdx` / `filter` / `grade_semantics_note` / `modified` / `disclaimer` /
     `counts` / `commit_evidence`）；`commit_evidence` 要**如实说明取证方法变了**，不得沿用 `d58785ce`
     的证据串，也不得把旧快照证据掺进当前值。
     - **必须 `git checkout` 到 `8b57f2e353ac041f81ba705a66503c9a9e2d8ba8`（detached），不是"最新 main"**；
       clone 前 `git rev-parse` 确认，装载后 `upstream_commit` 必须逐字等于该 sha。
       **若上游已再次前进（HEAD ≠ `8b57f2e`），停下上报，不得擅自同步到更新的快照**——本卡全部实测数字
       都是针对 `8b57f2e` 的，换了快照就得重新干跑一遍归因与闸门。
     - **旧 zip 解包目录 `../cn-math-taxonomy-main` 保持原样不动**（它是 `d58785ce` 的取证现场）；
       新 clone 另起目录（如 `../cn-math-taxonomy`），交付里写清实际路径。
  2. **`SUBJECT_BY_PREFIX` 扩到 10 科**（三处：`import_seed.py`、`import_questions.py`、`check_upstream.py`），
     映射由上游 `subject` 字段实测得出：`cnm_`数学 / `cne_`英语 / `cnp_`物理 / `cnc_`**语文** / `cnk_`化学 /
     `cnb_`生物 / `cns_`科学 / `cnd_`道德与法治 / `cnh_`历史 / `cng_`地理。`GRADE_BANDS` 不变；
     `blind_verified` **仍只给初中数学**（新快照初中数学 315 点，与现值相同，但必须复算不得照抄）。
     **连带**：`check_upstream.py` 里把 `cnl_`/`cnc_` 当"未知前缀样例"的实现与测试必须重审——同步后
     `cnc_` 已是已知学科，样例换成上游真不存在的形态（如 `zzz_`）；`test_constants_match_import_scripts`
     的三模块一致性守卫随之覆盖 10 项。
  3. **SVG 净化前移到构建期**：`import_questions.py` 写 `questions.json` 前对 `figure` 与
     `choices[].figure`（现 :176 / :199 原样透传两处）调 `sanitize_svg`，并生成**逐段 sha256 清单**
     落新文件 `seeds/data/figures_sha256.json`（键 = `question_id` + 槽位 `main` / `choice:<key>`；
     不放 `questions_source.json`——那是署名文件，不是完整性工件）。
     `app/seed/bank.py` 装载侧：`:206` / `:244` 的 `sanitize_svg(...)` 改为**哈希校验**——命中且一致 →
     直接用净化后文本；**不一致或缺哈希 → 丢弃该题并计入 `stats.dropped["figure_hash_mismatch"]`**，
     绝不静默放行。
     **家长题路径一行不动**：`services/bank.py:265/299`、`bank_import.py:209/407` 继续装载/入库期净化
     （用户输入没有构建期哈希可验）。`svg.py` 只更新 docstring 的净化时机说明，`sanitize_svg` 本体不变。
  4. **产出数据与转录目录**：重生成 `seeds/data/*` 三件 + `figures_sha256.json`；
     `docs/templates/topics_junior.tsv` 重生成（预计 1268 行），**CRLF 写死与无 BOM 的既有纪律不得回退**
     （§19-L 纪律⑦）。
  5. **测试改对而非放宽**：`test_seed_full_coverage.py`（分桶 450/664/707 → 1481/1267/809、
     题 1800/2803/2828 → 5924/5215/3236、TSV 665/664 → 1268/1267、`edges_total` 2917 → 5132）、
     `test_bank_seed.py`（figures 267 → 640、干扰项 4730 → 11478、verified/unverifiable 新值、
     自答全对扩到 14375）、`test_seed_provenance.py`（计数与策展键字面）、`test_check_upstream.py`
     （样例重审）、`test_local_seed.py`（TSV 行数断言），其余因数据变化而失效的字面**由 grep 实况列出**。
     新增守卫：① 篡改 `questions.json` 任意图配 → 该题丢弃且 `dropped["figure_hash_mismatch"]` 计数；
     ② 缺哈希条目同样丢弃；③ **家长题路径仍净化**的回归断言（防止这次改动把它一起"优化"掉）。
  6. **文档口径同步**：`README.md`、`README-en.md`、`LICENSE-data.md`、`THIRD-PARTY-NOTICES.md`、
     `seeds/README.md`、`docs/STATUS.md`、`docs/methodology/evals.md`、`CHANGELOG.md`；含把
     "上游无语文/化学"类残句一并清掉（AGENTS §3 已在上轮推翻），并按实测写清**数据体积涨幅**（家长 clone 成本）。
- **DoD**：
  - **收录完整性**：topics **3557**（1481/1267/809）、deps **5132** 且
    `dependencies_dropped_cross_boundary = 0`、questions **14375**（5924/5215/3236）且
    `questions_out_of_scope = 0`、`topics_without_questions = 0`——断言写死字面，不从被测文件反算。
  - **质量闸门（定案三不变）**：`mismatch` 丢弃**必须为 0**；不为 0 → **停下上报、本票不合并**。
  - **性能闸门**：`load_bank(14375)` 实测 **≤ 3000 ms**（预估 ≈2.5 s）、`load_seed` 冷 **≤ 3000 ms**
    （预估 ≈0.96 s）。**不得**靠"少导一点"或"把阈值提到 6 s"绕过；超阈值须给出分相归因
    （json / verify 沙箱 / svg / 其余 四段）后停下上报。
  - **防线不降级证明**：① 篡改图配 → 丢弃 + 计数（RED→GREEN 贴输出）；
    ② `grep -n "sanitize_svg" wengu-api/app/services/bank.py wengu-api/app/services/bank_import.py`
    四处调用**仍在且未被改动**；③ 干净产物上 `stats.dropped == {}`。
  - **转录目录**：1268 行（表头 1 + 数据 1267）、逐行 CRLF、无 BOM、grade 全 ∈ 7–9；
    删导出过滤必须红（P5-10 守卫继续有效）。
  - **体积如实上报**：`seeds/data/*` 与 TSV 的前后字节数、仓库总量涨幅。
  - 全量 `pytest -q` 绿（基线 **887**，如实报新数）、`ruff check --no-cache .` 全仓绿、
    `selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN、前端 `npm lint / test / build` 绿；
    **零迁移、零新依赖**（`bleach` 已在）。
- **提交结构**：一个 PR、**两个 commit**——`commit 1`＝净化前移 + 装载验哈希 + 三条新守卫
  （在现数据上就能全绿）；`commit 2`＝新快照同步 + TSV 重生成 + 文档口径。性能改造与数据变更各自可回滚。
- **白名单**：`wengu-api/scripts/{import_seed,import_questions,check_upstream}.py`、
  `wengu-api/app/seed/{bank,svg}.py`、`seeds/data/{topics,dependencies,questions,_source,questions_source}.json`
  + 新建 `seeds/data/figures_sha256.json`、`docs/templates/topics_junior.tsv`、受影响的测试文件
  （unit：`test_seed_full_coverage` / `test_bank_seed` / `test_seed_provenance` / `test_check_upstream` /
  `test_import_seed` / `test_import_questions`；integration：`test_local_seed` / `test_quiz_api` /
  `test_bank_runtime` / `test_bank_lifecycle` / `test_reviews_api` 等按 grep 实况）、
  `README.md`、`README-en.md`、`LICENSE-data.md`、`THIRD-PARTY-NOTICES.md`、`seeds/README.md`、
  `docs/STATUS.md`、`docs/methodology/evals.md`、`CHANGELOG.md`。
- **禁止**：动 `app/services/**`、`app/api/**`、`app/judge/**`、`migrations/**`、`requirements.txt`、前端源码；
  把 3 s 阈值改成 6 s 或删掉闸门；用 `--skip`/`xfail`/放宽断言让数字"过"；沿用 `d58785ce` 的
  `commit_evidence` 或在新证据里掺旧串；把 TSV 改成 LF 或动转录模板 `version`；
  为 `difficulty` 新档 `challenge`（1447 题）加枚举/UI/字段——**全仓无消费方，只如实透传**；
  重新引入 `cnl_`/`cnc_` 本地前缀（P5-15 已统一 `loc_`）；把家长题的装载期净化"顺手"去掉。

### P5-17 行尾根治（生成侧显式钉死 LF + `.gitattributes` + 一次性 renormalize；零功能改动）
- **背景（两次事故 + 一次普查）**：
  ① P5-10 修复轮——TSV 逐字节守卫在 Linux CI 红、Windows 全绿（§19-L 纪律⑦由此而立）；
  ② P5-16 折入轮——Qoder CN 撞到 CRLF 幻影 diff（4121+/3897−），**成因是审核方沙箱 git 读不到
  用户级 `core.autocrlf=false`（只剩系统级 true），做 `git switch --detach` 往返时按 CRLF 写回工作区**；
  ③ 本票出卡前普查 HEAD blob（327 tracked）发现**含 CRLF 的文本文件有 9 个，不是 1 个**：
  `docs/templates/topics_junior.tsv`（1268，P5-10 有意为之）、`seeds/data/` 全部 6 个 JSON
  （`questions.json` 481,568、`topics.json` 107,491、`dependencies.json` 30,794、
  `figures_sha256.json` 642、`_source.json` 55、`questions_source.json` 104）、
  `tests/fixtures/extraction/truth.json`（110）、`tests/fixtures/two_page_spread.truth.json`（49）。
  **根因 = `import_seed` / `import_questions` 的 `_write_json` 一直用 `Path.write_text()`，
  在 Windows 生成即 CRLF**。P5-10 只治了被断言撞见的那一个 TSV，其余八个没人比对就一直脏着。
  直接后果：**Linux 上重跑 import 会产出 LF 文件，与仓库 blob 逐字节不同**——纪律⑦ 的病灶仍在。
- **三条定案**：
  ① 全仓文本 **LF**，唯一例外 `docs/templates/topics_junior.tsv` 保持 **CRLF**（P5-10 定案，
     导出脚本已写死 `newline="\r\n"`，不动）；
  ② **先治生成侧，再 renormalize**——顺序反了就是埋雷：下次谁重跑 import，Windows 又产 CRLF，diff 再炸；
  ③ renormalize **单独成 commit** 并机械自证"内容零变化"，不许混进功能 commit。
- **任务**：
  1. 生成侧写死换行：`_write_json`（`import_seed.py` / `import_questions.py`）与 `figures_sha256.json`
     写入处改为显式 `open(..., "w", encoding="utf-8", newline="\n")`；**仓库文本产物禁用 `Path.write_text()`**。
     重跑两个 import 脚本（同一快照 `8b57f2e`，`--upstream-commit` 显式传），产物**仅换行差异、内容零变化**。
  2. 新增 `.gitattributes`，规则逐条写死（不许只留一行 `* text=auto` 敷衍）：
     - `* text=auto eol=lf`
     - `docs/templates/topics_junior.tsv text eol=crlf`（**显式路径**，不用 `*.tsv` 通配，防将来新 TSV 误继承）
     - `*.ps1 text eol=lf`（PS5.1 要 BOM+LF；BOM 属内容不受 eol 影响。现状 3 个 `.ps1` 已是 LF）
     - `*.png binary`（`*.jpg` / `*.gif` / `*.ico` 预防性列出；当前二进制仅 12 个 PNG）
     - 无此类文件就不要加 `.min.js -diff` 之类规则（别造需求）
  3. 一次性 `git add --renormalize .`，单独 commit。
  4. 守卫（新测试文件）：
     - 遍历 tracked 文本文件，断言 HEAD blob 内 `b"\r\n"` 计数为 **0**，例外清单**有且仅有**
       `docs/templates/topics_junior.tsv`（白名单式例外，新增 CRLF 文件必须显式进例外才放行）；
     - 断言 `.gitattributes` 存在且含上述关键规则行；
     - 断言两个 import 脚本源码**不再出现** `write_text(`（源码级守卫，防回退）；
     - 变异自证：① 把 `_write_json` 改回 `write_text` → 源码守卫红；② 往某 `.md` 塞 CRLF 并 add →
       产物守卫红。两处 RED→GREEN 贴输出。
  5. 文档：`AGENTS.md §8` 加一条（新文本产物一律 LF；换行由 `.gitattributes` 决定，
     **不得依赖本机 `core.autocrlf`**）；设计文档 **§19-L 纪律⑦ 泛化**——原文只覆盖"产物字节 == 仓库文件"
     的比对场景，本次升级为"**凡生成进仓库的文本，生成侧必须显式钉死换行与编码；仓库侧以
     `.gitattributes` 兜底**"，并把这次的 9 个 CRLF blob 与两次事故记进去；
     `seeds/README.md` 重生成段补一句"产物为 LF，TSV 例外"；`CHANGELOG.md` Changed 一条。
- **DoD**：
  - **内容零变化自证（最关键）**：renormalize 前后每个受影响文件"去掉全部 CR 后逐字节相等"，贴全量比对；
    `seeds/data/*` 的 `json.load` 结果前后完全相等；
  - **跨平台可复现**（本次要买到的东西）：Windows 重跑 import 的产物与仓库 blob **逐字节一致**——必须实测，不许推理；
  - **TSV 未被波及**：`topics_junior.tsv` 仍 1268 行、CRLF 1268、blob 字节与 renormalize 前完全一致；
    P5-10 那条"删导出过滤必红"的守卫仍绿；
  - 全量 `pytest -q` 绿（基线 **901**，如实报新数）、`ruff check --no-cache .` 全仓绿、
    `selfcheck --strict` 18 OK / 0 DRIFT / 0 WARN、前端 `npm run lint / test / build` 绿；
  - `git diff --name-only` 不含 `app/api/**`、`app/services/**`、`migrations/**`、`requirements.txt`；
    **零迁移、零新依赖**。
- **提交结构**：三个 commit——① 生成侧写死 LF + 重跑产物；② `.gitattributes` + `--renormalize`（纯换行）；
  ③ 守卫 + 文档。（squash 合并下不构成回滚粒度，仅为审查可读性——措辞按 P5-16 教训校准。）
- **白名单**：`.gitattributes`（新）、`wengu-api/scripts/import_seed.py`、`wengu-api/scripts/import_questions.py`、
  `seeds/data/*`（仅换行变化）、`wengu-api/tests/fixtures/**/*.json`（仅换行变化）、新守卫测试文件、
  `AGENTS.md`、`docs/specs/architecture/StudyDesk-设计说明文档-v2.md`、`seeds/README.md`、`CHANGELOG.md`。
- **已知代价（需决策人知情）**：renormalize 会产生一个约 **62 万行 / 19 MB** 的纯换行 commit
  （`questions.json` 48 万行占大头），人眼不可审，只能靠"去 CR 后逐字节相等"的机械自证。
  一次痛换永久干净，本票认为值得，但明确写在此处。
- **禁止**：改 `topics_junior.tsv` 的字节；改任何 seed 数据**内容**（只允许换行）；
  把 `.gitattributes` 写成只有 `* text=auto` 的敷衍版；renormalize 混进功能 commit；
  用 `git checkout --` 还原或改写已推送历史；为"顺手"引入 `.editorconfig` / prettier / lint-staged
  （无消费方）；动 `app/**` 运行时逻辑（本票只碰生成脚本）。
- **卡面补强三（折入轮 2026-11-20；审核方变异发现，登记第 26 次卡面缺陷）**：
  原任务 4 只要求"断言两个 import 脚本源码**不再出现** `write_text(`"。审核方把
  `import_seed.py:233` 的 `newline="\n"` 改成 `newline="\r\n"` 后**四条守卫全绿**——只禁 `write_text`
  挡不住"保留 `open()` 但换行取值回退"这条更现实的回头路（git 层在 `add` 时归一，产物守卫抓不到；
  工作区守卫只比 HEAD blob 白名单里的 CRLF，`open()` 换行写错不等于文件里有 CRLF）。
  防线本身是真的，但卡面承诺的"生成侧**显式钉死**换行"没有守卫兜着。补一条守卫：源码级钉死**取值**
  ——两个 import 脚本必须出现 `newline="\n"` 且不得出现 `newline="\r\n"`；对称钉死
  `export_topics_junior.py` 保留 `newline="\r\n"`（P5-10 定案，现状只有 Linux CI 才抓得到）。
  折入以分支上一个**普通追加 commit** 交付（不 amend `fed4dd0`），白名单不变（守卫测试文件 + `CHANGELOG.md`）。
- **卡面补强四（2026-11-20；施工方上报、审核方定性为第 27 次卡面缺陷）**：
  原任务 1 写"重跑两个 import 脚本（同一快照 `8b57f2e`），产物**仅换行差异、内容零变化**"。照字面执行会毁掉两份
  source JSON 的人工策展键——脚本只发射 10 个基础键，`_source.json` / `questions_source.json` 里的 `commit_evidence`
  等 9 键、`counts.load_quality`、`name` 的「10 学科」后缀都不在发射集内，重跑即覆盖（`imported_at` 另带今天日期戳）。
  施工方**没有照做**：改在仓库外 scratch 目录重跑取证（四个纯产物与 HEAD blob 去 CR 逐字节相等、新产物 CRLF 全 0），
  仓内两份 source JSON 只由 renormalize 做换行处理，并如实上报——判定正确，`seeds/README.md` 本就警告过覆盖风险。
  **性质**：卡把"四个纯产物（可覆盖）"与"两份含策展键的 source JSON（只能换行级）"混成一句指令，属**会诱导施工方
  破坏数据**的卡面错误，比措辞不准更重。已泛化为 `AGENTS.md §8`「重跑生成脚本的覆盖边界」。
  **本条不改变 P5-17 折入轮的白名单与要求**（施工方已按盘实况处理，无追加动作）。
- **状态：已合并（2026-11-20，PR#70 squash → main `2daa331`；原分支已删，`ls-remote` 复核为空）**。
  四个 commit：`f6d3de8` 生成侧 LF + 重跑产物 / `7aa3c51` `.gitattributes` + renormalize /
  `fed4dd0` 守卫 4 条 + 文档 / `f846bc2` 折入轮第 5 条守卫。审核方独立实跑：全量 **906 passed**
  （512.48s，= 基线 901 + 新 5）、守卫单跑 5 passed、`ruff check --no-cache .` 全仓绿；
  renormalize 前后 8 个受影响文件"去 CR 逐字节相等"+ `json.load` 全等；TSV blob sha `f4939df6…` 未变；
  合并后 main 上 CRLF 普查仅剩 TSV（1268）、`check-attr` 实测 TSV `text: unset` 其余 `text: auto`+`eol: lf`；
  合并 commit 恰好 16 个文件、全在白名单内、无 `app/**`/`migrations/**`/`requirements.txt`；
  CI 三绿（api/web/transcribe）、`mergeable=MERGEABLE`。
  自主变异：施工方三靶（退回 `write_text` / README 塞 CRLF 并 add / 删 TSV 例外行）+ **审核方三靶**
  （① `import_seed.py` 取值改 `\r\n` → 旧四条守卫全绿，坐实第 26 次缺陷；② `export_topics_junior.py`
  取值改 `\n` → 第 5 条守卫红；③ `import_seed.py` 另加一处 `\r\n` writer 并保留原 LF 行 → 红在
  `not in` 断言，补齐施工方披露的"两靶同落 107 行"取证边界）。全部还原 sha256 一致、工作区干净。
  前端 `tsc / 57 tests / build` 由施工方实跑，审核方本轮未复跑（如实标注）。
- **登记第 24 / 25 / 26 / 27 次卡面缺陷**（本票四笔，全部归审核方）：24 = TSV 例外行写成
  `text eol=crlf`（实测 `text` 一设、add 即把 blob 归一成 LF，正解 `-text`）；25 = 守卫规范自相矛盾
  （要求"只查 HEAD blob"同时要求"塞 CRLF 并 add 必红"，归一生效后不可能同时成立）；
  26 = 源码守卫只禁 `write_text(`、未钉换行**取值**；27 = 任务 1 把"可覆盖的纯产物"与"含人工策展键、
  只能换行级处理的 source JSON"混成一句指令，照做会毁策展数据。24/25/27 由施工方实测或上报发现，
  26 由审核方变异发现。27 已泛化为 `AGENTS.md §8`「重跑生成脚本的覆盖边界」。
- **本轮新增环境事实（审核方侧，写下防再踩）**：① 沙箱对 `wengu-api` 设访问控制会偶发
  `Failed to update ACL ... : 5`（连 `echo` 都跑不起），此时改走主机授权执行；② 会话环境里
  `GIT_CONFIG_KEY_0` / `GIT_CONFIG_VALUE_0` 因名字含 KEY 不持久化、而 `GIT_CONFIG_COUNT` 会——
  泄漏后主机上每次 git 都报 `missing config key GIT_CONFIG_KEY_0`，造成守卫假红（本轮我第一次跑
  守卫的 2 failed 就是这个原因，与施工方无关）；今后一律 `-c safe.directory=<repo>`，弃用 env 三件套；
  ③ 交付分支上游常被 `switch -c ... origin/main` 设成 `origin/main`，推分支必须显式 refspec。

### P5-18 K12-KGraph 只读对照审计脚本（零依赖、零联网、零写入；报告落仓库外）
- **背景（审核方 2026-11-20 实测；①–⑧ GitHub 侧，⑨–⑲ HuggingFace 全量侧，均可复现）**：
  ① GitHub 副本仓库外 `D:\MyProducts\StudyDesk\K12-KGraph`，`clone --depth 1`，HEAD
     `865bc3556768224d929825d7c258a5e77ac1aab0`（2026-09-28 22:59:02 +0800）；
     `LICENSE` 首行 = CC BY-NC-SA 4.0（sha 前缀 `6c16319398a96728`），`LICENSE-CODE` = MIT。
  ② GitHub **只发 demo**：`demo/kg/math_7a_rjb.json` 一本书（157 节点 / 285 边，sha 前缀
     `568582a7d4fc06e3`），`demo/manifest.json` 的 `schema_version = "0.1.0"`。
  ③ demo schema：节点 `id/label/name/properties`，**类型字段是 `label` 不是 `type`**；
     边两形态——`source/source_name/target/target_name/type`（`is_a`/`prerequisites_for`/`relates_to`
     带 `properties.evidence`）与 `source/source_stem/type/target_name_to_ids[]`（`tests_*`）；
     demo 带 evidence 边 90 / 285。
  ④ `books.yaml` 48 条 = 数学 23 / 生物学 9 / 物理 9 / 化学 7，含
     `book_prefix/subject/stage/grade/publisher`。
  ⑤ 我们侧真源：`seeds/data/topics.json` 3557 点、`seeds/data/dependencies.json` 5132 边
     （键 `topic_id/prerequisite_id/strength/reason`）。
  ⑥ 全仓 grep `cycle|topolog|成环|dag` 实测零命中 → 5132 条先修边从未做 DAG 体检。
  ⑦ 备份面实测：`app/services/backup.py:226-229` 只打包 DB 快照 + `data_dir/uploads` +
     `data_dir/seeds_local` + `inbox` + `app-config.json`，不 sweep 任意目录。
  ⑧ demo 对齐率：Concept+Skill 116 名 vs 我们 `grade=7` 数学 119 点精确同名 9（7.8%）、
     子串互含 46（39.7%）；45 条 `prerequisites_for` 两端名字都在我们点表内的仅 2 条。
  ⑨ **全量三层**（HF `lhpku20010120/K12-KGraph`，直连不通、`hf-mirror.com` 通）：
     `global_KG/` = **瘦图**（`nodes.json` 10685 条仅 `id/label/name`，label 分布
     Concept 6574 / Skill 1364 / Exercise 1174 / Experiment 652 / Section 609 / Chapter 264 /
     Book 48；`edges.json` 23278 条仅 `source/target/type`，9 类边，**带 evidence 0 条**）；
     `subject_specific_KG/{math,physics,chemistry,biology}.json` = **富图**（节点带
     `properties{definition,importance,pages?,examples?}`、边带 `properties{relations?,evidence?}`）；
     `afterclass_exercises/*.json` = 15 本分册习题。数据集根另有 K12-Bench / K12-Train / SFT-Baselines。
  ⑩ **四科富图实测规模**：math 2711/5273（evidence 1473 = 27.9%，prereq 817/853 = 95.8%）；
     physics 2025/4092（1430 = 34.9%，644/648 = 99.4%）；chemistry 3491/8141
     （3734 = 45.9%，1335/1344 = 99.3%）；biology 2458/4965（1919 = 38.7%，858/858 = **100.0%**）。
  ⑪ **边类型不得硬编码**：瘦图 9 类含 `verifies`；富图并集也 9 类，但**数学富图只有 8 类、无
     `verifies`**（物理/化学/生物各有）。按 9 类遍历会在数学上 KeyError。
  ⑫ **他们全局图实测有 2 个 2-节点环**（瘦图 prereq 3703 条、自环 0；数学子集无环）：
     `chemistry_xzxbx2_rjb_cpt100 极性分子 ↔ cpt108 相似相溶规律`、
     `chemistry_xzxbx1_rjb_skl2 根据键能估算反应热 ↔ cpt10 化学键能量变化与反应热`；
     与 README 声称的"Automatic DAG validation on `is_a` and `prerequisites_for` subgraphs"**不符**。
  ⑬ **同样这 2 个环在富图 `chemistry.json` 内独立复现**（prereq 1344 条 → 多节点环 2、自环 0），
     且四条边**全部带 `properties.evidence`**（极性分子/相似相溶两侧同一段教材文字；
     键能反应热两侧分别是 H₂+Cl₂ 微观讨论段与 436 kJ 键能计算段）。
     → **环检测与 evidence 取回都在富图一层完成，瘦图只作规模对照**。
  ⑭ 学段定位实测：节点**无 book 字段**；`id` 去掉最后一段即 `book_prefix`
     （`math_7a_rjb_cpt1` → `math_7a_rjb`；`chemistry_xzxbx2_rjb_cpt108` → `chemistry_xzxbx2_rjb`），
     切出 48 个与 `books.yaml` 一一对应；`appears_in` 的 target 是 Section（瘦图 9689）或
     Chapter（1082）；`books.yaml` 数学 = 小学 12 / 初中 6 / 高中 5。
  ⑮ **学科名逐字不等**：他们 subject = `数学/物理/化学/生物学`；我们 = `数学 870 / 英语 791 /
     语文 683 / 道德与法治 269 / 物理 269 / 科学 269 / 化学 147 / 历史 134 / 生物 66 / 地理 59`。
     判等结果：数学/物理/化学 True，**`生物学` vs `生物` = False**。对照面只有 4 科，
     **6 科无对照**（英语/语文/道德与法治/科学/历史/地理）。
  ⑯ **学段口径不同**：他们 grade 是中文册名（`七年级上册`…`选择性必修三`），我们是 int 1–16。
     册名→int 的对应**本票无实测依据**，只允许按 `stage` 三档对齐。
  ⑰ 全量规模对齐率复测：他们数学初中 555 名 vs 我们 `cnm_` grade7-9 的 315 点精确同名 44
     （**7.9%**）、vs 全 3557 点 53（9.5%）、子串互含 287（51.7%）；数学全量 1886 名 vs 全表 9.5%。
     独有名为符号化短名（`aas判定法`、`30直角三角形性质`、`x2pqxpq型因式分解`）。
  ⑱ 粒度差异实测坐实（定案三 ④ 类）：他们化学 Concept 2302 vs 我们化学 147 点；
     他们生物 Concept 1648 vs 我们生物 66 点；他们数学初中 555 vs 我们 grade7-9 315。
  ⑲ `importance`（掌握 672 / 重要 621 / 了解 173 / 理解 1 / 无 1244）与 `pages`（238 节点）
     **无消费方** → 不进清单、不进报告字段。
- **五条定案（不要重开）**：
  ① 零新依赖、脚本不联网、全量下载不进本票（决策人手动放件，脚本探测布局）；
  ② 只出**候选表 + 结构体检**，**禁止输出"覆盖率"结论**（7.9% / 9.5% 是实测底子）；
  ③ 报告一律落仓库外 `D:\MyProducts\StudyDesk\kg-audit\`；他们的 `definition/examples/stem/answer`
     一律不得复制进任何进仓库的文件（抄文本即构成 Adaptation、触发 SA）；本地报告可带 evidence 片段；
  ④ **主层是富图**：环检测与 evidence 都从 `subject_specific_KG/*.json` 取；瘦图仅用于规模对照与
     交叉验证，两层结论不一致时**以富图为准并如实报差异**；
  ⑤ **映射表写死**：学科 `{"数学":"数学","物理":"物理","化学":"化学","生物学":"生物"}`，
     学段只按 `stage` 三档（小学→grade 1–6 / 初中→7–9 / 高中→10–16）；
     **禁止用字符串包含或前缀猜学科与年级**（⑮ 就是陷阱本体）。
- **任务**：
  1. 新增 `wengu-api/scripts/audit_kg.py`，**照 `check_upstream.py` 三层写法**（纯解析/计算层不吃
     路径不联网不写盘 → 只读输入层 → 输出层）。CLI：`--kg-dir`（默认
     `D:/MyProducts/StudyDesk/K12-KGraph-hf`，须同时支持 GitHub demo 布局
     `D:/MyProducts/StudyDesk/K12-KGraph`，靠文件探测判布局；认不出 → 可读错误 + 非零退出）、
     `--out-dir`（默认 `D:/MyProducts/StudyDesk/kg-audit`）、`--json`、`--subject`（默认四科全跑）。
     **两个路径任一落在仓库内即拒绝运行**（判定写成纯函数、单测覆盖）。
  2. 解析层支持三种形态：瘦图（`nodes.json`/`edges.json`，无 properties）、学科富图
     （`nodes`/`edges`，节点 `properties.definition/importance`、边 `properties.relations/evidence`）、
     书级 demo（边另带 `source_name/target_name` 与 `tests_*` 的 `target_name_to_ids[]`）。
     边类型一律按**实测集合遍历**，不得硬编码 9 类（⑪）。
  3. 结构体检段：复现 ⑨ 的瘦图 label 分布与 23278 边 0 evidence、⑩ 的四科规模与 evidence 率、
     ⑪ 的数学缺 `verifies`；副本不完整/布局不认识/文件字节与 sha 锚点不符 → 明确报错非零退出，
     **不得静默出半份报告**。
  4. 环检测段（两侧都做，Kahn 判有无环 + Tarjan 取强连通分量，纯标准库）：
     我们侧 `dependencies.json` 5132 边 → **必须打印 `cycles=0` 并保留该节**（实测就是 0）；
     他们侧富图 chemistry → **必须复现 ⑬ 那两个 2-节点环并附四条边的 evidence 原文**；
     其余三科富图与瘦图全局 → 复现"0 环 / 全局 2 环"。任一复现不出即为脚本缺陷。
  5. 候选表段：两档（精确同名 / 归一化子串互含），每条带我们 id、他们 id、双方名字、
     他们 `appears_in`→Section/Chapter 定位、富图 evidence 前 80 字；数学初中规模实测
     **555 名 / 精确同名 44 / 子串互含 287**，报告数字必须对得上。
  6. gap 分类按定案三四类：① 整学科缺失（实测 6 科，见 ⑮）② 前置边缺失/方向相反/成环
     （本票实测产出即 ⑫⑬ 那两个环，处置走 B 提上游 issue）③ 知识点缺失
     ④ 粒度差异（实测数字见 ⑱，**单列、不计入缺失总数**）；反向 gap（我们有他们没有）
     标注"不算问题、不得据此删点"。**无 evidence 的 gap 不得进 ②③ 清单**。
  7. 新增 `wengu-api/tests/unit/test_audit_kg.py`：纯函数层单测覆盖三种形态解析、label 归类、
     evidence 抽取（含"瘦图无 evidence 不得进 ②③"）、两档候选匹配、布局探测失败报错、
     仓库内路径拒绝、学科映射表（**必须有一条断言：`生物学` 映射到 `生物` 且拒绝包含式匹配**）、
     Kahn/Tarjan（人造 3 环与 2-节点互环都必须检出）。
  8. 文档：`CHANGELOG.md` 一条；设计文档 §19-G-3 定案二/三 追加"三层 schema + 四科规模 +
     实测 2 个上游化学环（含 evidence）+ 6 科无对照 + 学科名逐字不等"；
     `docs/STATUS.md` 交付区新增本票条目（AGENTS §8 补严）。
- **DoD（逐项贴输出，全部可同时成立）**：
  - 对 HF 布局与 GitHub demo 布局各跑通一次，报告落 `kg-audit/`（JSON + Markdown 两件套）；
  - 实测复现：⑩ 四科规模与 evidence 率、⑪ 数学缺 `verifies`、⑬ 两个化学环 + 四条 evidence、
    我们侧 `cycles=0`、数学初中 555/44/287；
  - **零写入证明**：运行前后 `git status --porcelain` 为空；`seeds/data/*` 与
    `docs/templates/topics_junior.tsv` 逐个 sha256 不变；
  - **不进备份证明**：实跑一次备份导出，贴 zip 文件清单，断言不含 `kg-audit` 与任何 K12 路径；
  - **零依赖 / 零联网证明**：`requirements.txt` 零变化；源码 grep 无
    `requests|urllib|httpx|socket|sqlite3|datasets|huggingface|networkx`；
  - 全量 `pytest -q` 绿（基线以 `--collect-only` 实取，如实报新数）；`ruff check --no-cache .` 绿；
    既有 5 条行尾守卫仍绿；
  - 零迁移、不动 `app/**`、不改 loader / `seeds/**`、不建 `seeds_external` 装载。
- **白名单**：`wengu-api/scripts/audit_kg.py`（新）、`wengu-api/tests/unit/test_audit_kg.py`（新）、
  `CHANGELOG.md`、`docs/specs/architecture/StudyDesk-设计说明文档-v2.md`、`docs/STATUS.md`。
- **禁止**：引入依赖；脚本联网；把报告或他们的文本写进仓库任何位置（含被忽略的 `data/`）；
  输出"覆盖率 X%"；用 `importance`/`pages` 造字段（无消费方）；用字符串包含猜学科或年级；
  做逐册年级映射（本票无实测依据）；做可视化 / 导入 UI / 教材包机制 / `seeds_external` 装载；
  改 `seeds/data/*` 或 loader；`--skip`/`xfail`；把"四科富图"说成"全学科对照完成"。
- **运行期输入（已就位，不由本票产生）**：仓库外 `D:\MyProducts\StudyDesk\K12-KGraph-hf\` 六件，
  sha256 前缀 `global_KG/nodes.json 99d7d4b86e7c92f6`、`global_KG/edges.json b7b2bea4a16467b5`、
  `subject_specific_KG/math.json 00ed25179bb4ad09`、`physics.json 2108bcb685554ecb`、
  `chemistry.json 6441ec8e247f8535`、`biology.json c775d68709aaca2c`；
  GitHub demo 布局在 `D:\MyProducts\StudyDesk\K12-KGraph`。脚本必须在这两个目录任一缺失时
  给出可读错误，不得回退成"假装无差异"。
- **取证副次产物**：审核方干跑脚本 `D:\MyProducts\StudyDesk\_kg_probe.py` / `_kg_probe_global.py` /
  `_kg_probe_ss.py` / `_kg_probe_final.py`（仓库外，可复跑复核）。
- **状态：已合并（2026-11-20，PR#71 squash → main `2b8b033`；原分支已删，`ls-remote` 复核为空）**。
  两个 commit：`e555cfa` 脚本+单测（1052+360 行，23 条）/ `5aa6775` 文档三处
  （交付报告笔误写作 `5aa8775`，盘上实为 `5aa6775`，nit 已记入 PR body）。
  审核方独立复验：两种布局各实跑 exit 0，卡面锚点全部复现——瘦图 10685/23278/0 evidence；
  四科 2711/5273=27.9%、2025/4092=34.9%、3491/8141=45.9%、2458/4965=38.7%，prereq 带 evidence
  95.8/99.4/99.3/100.0%；数学缺 verifies；化学富图 2 个 2-节点环且四边 evidence 原文在报告；
  瘦图交叉 consistent；我们侧 cycles=0；555/44/287；gap ①6 ②17 ③5150 ④13、排除 922、反向 4；
  demo 157/285/90、精确 9 / 串含 61（全学段）/46（grade7 口径）。全量 **929 passed**
  （施工方 514.64s + 审核方 main 复跑 473.90s 同数）、ruff 全仓绿；零写入（git status 前后空、
  seeds 7 件 sha256 不变）；合并后 main 复跑守卫 28 passed、CRLF 普查仍仅 TSV。
  读盘纠正三笔经审核方实测确认属实：瘦图 tests_* 扁平形态；子串口径 = 同学科全学段（287，
  同学段限 223），精确档 44 不变；evidence 有字符串与 `{text,page}` 字典双形态
  （math 1396+77=1473、demo 77+13=90，卡面总数口径成立）。自主变异两靶（施工方未演示）：
  ① `map_subject` 退化包含式匹配 → `test_subject_map_literal_equality_only` 红；
  ② `edge_type_counts` 预种 9 类 → `test_label_and_edge_type_counts_iterate_measured_set` 红
  （红在 `"verifies" not in counts`）；还原 sha256 一致、23 passed、工作区干净。
  无 evidence 原文进仓库：diff 命中 3 处均为节点名与"××段"定位描述。
- **后续（另票）**：化学 2 环提上游 issue（定案三 B，人工决定时机）；册名→int 年级逐册映射
  如将来需要，必须先实测取证再写卡（本票无依据）。

### P3-4 英语默写闭环（卷面生成 + 页内回录 + 既有二档调度复用；听力线拆两票）
- **背景（审核方 2026-11-20 读盘实测）**：
  ① 权威口径：设计文档 §5.9 表——默写·听写 = ①客观 + 拍照批改 + 进（客观驱动）；
     听力 = 需音频+题 + 教材音频+TTS + 进（**依赖音频来源**）；口语 ASR **不做**。
     旧一句话卡（本文件「P3-4 听力+默写」行）写于 v2.5 前，本票修订其"走转录导入"为
     "页内勾选"（决策 D2=A），原句已加删除线注记保留追溯。
  ② 可复用链路实测在位：`recitation_items`（subject/prompt/answer/unit/status）+
     `recitation_reviews`（item_id/verdict/rung/reviewed_on，迁移 0020）；
     `services/recitation.py` 的 `decide(rung, verdict)` 二档调度（`VERDICTS=(remembered, forgot)`，
     remembered 进档/毕业、forgot 保持不倒退）；`POST /api/recitations/{item_id}/review`
     单条回录端点已存在（require_parent）；词表 1–3 列（prompt 必填 / answer、unit 可选）；
     `RecitationsPage` 与 `ReviewPage` 已挂背诵到期入口；打印先例 `PrintPaperPage`（`window.print()`）；
     **迁移下一号 = 0024**；schemas 内联在 `api/recitations.py`（ItemView/ReviewRequest/ReviewResponse）。
  ③ 架构口实测：`transcribe/` 契约只绑定 `doubao_transcribe_v1`，`transcribe/CONTRACT.md:76` 明说
     bank 通道"后续按同一模式补第二份契约，**不要混写**"——默写卷若走拍照转录 = 第三条通道
     （新模板 + 新契约 + `validate.py` 扩展 + 新草稿表），而卷面词单在生成时系统已知，
     家长批完只需标记错词（每卷约 30 秒）→ **本票不建转录通道**。
  ④ 红线实测：v2.5 后 wengu 内核零云推理 → 云 TTS 出局；`services/mistake_images.py:38` 的
     `ALLOWED_MIME` 只允许 JPEG/PNG/WEBP → 音频不是顺路可传；`app/services/backup.py:226` 把
     `data_dir/uploads` **整树**打进备份 zip → 第三方版权音频绝不进 uploads；
     设计文档既有定案"背诵自评保持二档不动" → 默写对错必须直映二档；
     P3-3a 边界"背诵条目不是错题" → 错词不进错题本。
- **五条定案（不要重开）**：
  ① 听力线**不进本票**，拆为两票递进：**P3-4b 听写**（音频→手写→勾选回录）、
     **P3-4c 听力理解题**（音频+题面，走现有题库录入/组卷/judgeAnswer 链路）。
     **触发条件已满足**：决策人 2026-11-20 确认所购课程听力部分可导出为普通本地音频文件（非 DRM）。
     P3-4b 前置取证要点已记录：音频落 `data_dir/audio/`（绝不进 uploads 树，理由见背景④）、
     挂接粒度只到"一张卷/一个单元"、不逐词对时间戳、不规避技术措施、目录内留来源记录、
     `PRIVATE-DO-NOT-SYNC.md` 须加"第三方课程音频不进备份/不外发"条目。口语 ASR 仍不做；TTS 仍出局。
  ② 结果回录 = **页内勾选**（卷由 `dictation_sheets` 表持久化，打印与回录可跨天/跨设备）；
     拍照转录通道留作后续可选票（触发 = 家长回录负担成为真实证据）；页内键入默写禁止；
  ③ 判分主体 = 家长卷面红笔（v2.5 外部批改口径），**系统零判分代码**，只做一致性检查与调度；
  ④ 错词只走 `recitation_reviews` 重默循环，不进错题本；对错直映二档，`decide()` 原样复用；
  ⑤ 卷面只做"看提示写"，**打印视图与孩子可达 API 一律不出现 answer**（单测 + 组件测试双断言）。
- **任务**：
  1. 迁移 `0024_dictation_sheets`（可逆）：`id PK / created_on Date / created_by Text / subject Text /
     unit Text? / item_ids Text(JSON 有序数组) / status Text('open'→'recorded') / recorded_on Date?`；
     FK/CHECK/UNIQUE 按迁移 0020 风格；含迁移测试（up/down/up）。
  2. `models/recitation.py` 加 `DictationSheet`；`api/recitations.py` 内联新增 schemas；新端点：
     `POST /api/recitations/sheets`（item_ids 非空、全部 active、词序按提交顺序固化，require_parent）、
     `GET /api/recitations/sheets` + `GET /api/recitations/sheets/{id}`（详情**响应不含 answer**）、
     `POST /api/recitations/sheets/{id}/results`（`results=[{item_id, verdict}]`，校验归属 + 二档，
     事务内逐条写 `recitation_reviews` 并调 `decide()`，返回每条新 rung 与下次到期；
     `open→recorded` 状态机，重复提交 409；缺失/停用条目跳过并在响应中报告）。
  3. 新 `services/dictation.py`（纯函数层 + 输入层）：生成快照、回录校验、与 `decide()` 的集成——
     **同一 fixture 同一输入下，批量回录每条的 rung/下次到期必须与现有单条 review 端点逐项相等**
     （复用性自证，测试断言）。
  4. 前端：`RecitationsPage` 加「生成默写卷」（勾选 active 条目 → POST → 跳打印）与 open 卷列表 +
     「回录」视图（按卷词序逐词 对/错 → 批量提交 → 显示每词新档位与下次到期）；
     新 `PrintDictationSheetPage`（卷号/日期/词序表/提示/空行，**不渲染 answer**，`window.print()`）；
     `App.tsx` 路由；`api/endpoints.ts`/`types.ts` 新端点。
  5. 测试：`tests/unit/test_dictation.py`（纯函数：生成快照/校验/状态机/缺失条目跳过/与 decide() 一致性）
     + `tests/integration/test_dictation_api.py`（全链：生成→回录→due 变化→毕业；重复提交 409；
     权限口径随现有 API 测试）。
  6. 文档：`CHANGELOG.md` 一条；设计文档 §5.9 表下加注（默写回录 = 页内勾选，2026-11-20 修订，
     原"走转录导入"保留删除线；拍照转录为后续可选票及触发条件；听力拆 P3-4b/P3-4c 及各自触发条件）；
     `docs/STATUS.md` 交付区新增本票条目（AGENTS §8 补严）。
- **DoD（逐项贴输出，全部可同时成立）**：
  - 迁移 0024 up/down/up 绿；`alembic head` 前后贴对照；
  - **answer 零泄漏**：打印视图 DOM 与 `GET /sheets/{id}` 响应均断言无 answer 字段/值；
  - 复用性自证：批量回录与单条 review 端点在同一输入下 rung/下次到期逐项相等；
  - 状态机：重复提交 409；缺失条目跳过并在响应中列明；
  - 全量 `pytest -q` 绿（基线以 `--collect-only` 实取，当前 **929**，如实报新数）；
    `ruff check --no-cache .` 绿；前端 `npm run lint / test / build` 绿；行尾守卫 5 条仍绿；
  - 零新依赖、零联网、不动 `app/judge/**`、不改 `decide()`/`VERDICTS`、不碰 `seeds/**` 与错题写入路径。
- **白名单**：`wengu-api/migrations/versions/0024_dictation_sheets.py`（新）、
  `wengu-api/app/models/recitation.py`、`wengu-api/app/services/dictation.py`（新）、
  `wengu-api/app/api/recitations.py`、`wengu-api/tests/unit/test_dictation.py`（新）、
  `wengu-api/tests/integration/test_dictation_api.py`（新）、`wengu-web/src/api/endpoints.ts`、
  `wengu-web/src/api/types.ts`、`wengu-web/src/pages/RecitationsPage.tsx`、
  `wengu-web/src/pages/PrintDictationSheetPage.tsx`（新）、`wengu-web/src/App.tsx`、
  `CHANGELOG.md`、`docs/specs/architecture/StudyDesk-设计说明文档-v2.md`、`docs/STATUS.md`。
- **禁止**：听力/音频/TTS/ASR 任何形式（P3-4b/c 的事）；拍照转录通道/新模板/契约扩展；
  页内键入默写；别名字段（`acceptable`）；第三档或改 `decide()` 调度语义；把错词写进错题本；
  打印视图或孩子可达 API 出现 answer；导出统计图表/电子表格（无消费方）；
  **为"将来好挂音频"给 `dictation_sheets` 或任何表预留 nullable 的 audio/时间戳字段**
  （P3-4b 需要时由它自己的迁移加列——无消费方就不加）；
  动 `app/judge/**`、`seeds/**`、错题写入路径；`--skip`/`xfail`。
- **后续票（2026-11-20 决策轮登记）**：**P3-4b 听写音频线**（前置 = P3-4 合并；触发条件已满足，
  紧随其后即可投）；**P3-4c 听力理解题**（触发 = 课程题目确实需要录入，届时先读盘取证
  `doubao_bank_transcribe_v1` 与组卷链路能否零改动承载"音频+题"）。
- **卡面补强（折入轮 2026-11-20；登记第 28 / 29 次卡面缺陷，均归审核方）**：
  **第 28 次 = 白名单反推漏项（我的第 5 次漏）**：DoD 写了"迁移 0024 up/down/up 绿"，却没反推出该断言
  落在 `wengu-api/tests/integration/test_migrations.py`（`EXPECTED_TABLES` 与 `== 22` 表数断言）——
  任何新表必炸它。施工方按盘上实况做了最小越界改动（+`dictation_sheets`、22→23，共 2 行）并主动上报，
  **审核方认可保留，不另开票**。
  **第 29 次 = 要求了本仓不存在的设施**：定案⑤写"单测 + 组件测试双断言"，而
  `wengu-web/package.json:11` 的测试命令是 `node --test tests/*.test.ts`，无 jsdom / testing-library /
  vitest。**接受其替代取证三层**（打印页源码 `answer` 出现 0 次 + `SheetItemView` 无该字段 +
  浏览器实测），今后卡面对前端只写可执行层级（tsc + node --test + 源码级守卫 + 浏览器实测），
  不再写"组件测试"。
  **审核方五靶变异结论**：M2 放开"一卷一学科"（`len(subjects) != 1` → `> 2`）→ 红；
  M3 `ensure_open` 改空函数 → 红；M4 模型+迁移同时预留 `audio_path` 列 → 红
  （`test_0024_dictation_sheets_up_down_up` 抓到，**"接口预留禁止"确有守卫**）；
  M5 响应模型加 `answer: str = ""` 字段 → 红（`test_sheet_projection_and_schemas_have_no_answer_field`）；
  **M1 把 `MAX_SHEET_ITEMS` 从 200 改成 200000 → 全绿 = 守卫缺口**（该上限是施工方自报的边界决策，
  无测试兜着）。另核实 `backup.py:42` 的 `COUNT_TABLES`（14 项，含 `recitation_items` /
  `recitation_reviews` / `pomodoro_sessions`）未含 `dictation_sheets` → manifest 少一项计数；
  施工方因该文件不在白名单而未动，处置正确。
- **折入两项与白名单扩充（本票追加授权）**：`wengu-api/app/services/backup.py`、
  `wengu-api/tests/integration/test_backup_api.py`（原白名单之外的两个文件，仅此折入用途）；
  其余仍限原白名单。折入以分支上一个普通追加 commit 交付（不 amend `98ba64c`），
  新 commit 的 `git diff --name-only` 恰好五个文件（两处测试 + `backup.py` + 备份测试 + `CHANGELOG.md`）。
- **状态：已合并（2026-11-21，PR#72 squash → main `8da6ddf`；原分支已删，`ls-remote` 复核为空）**。
  三个 commit：`19ff8f4` 代码 / `98ba64c` 文档 / `1f72f8d` 折入轮（普通追加、未 amend）。
  审核方独立复验：临时库迁移 up/down/up（24→23→24 张表、DDL 恰好 8 列无预留列、两条 CHECK
  各插非法行均被拒、DDL 列集合 == ORM 列集合）；合并后 main 上 head = `0024_dictation_sheets`、
  业务表 23 张、守卫+默写+备份 36 passed；全量 pytest **954 passed**（施工方 410.16s + 审核方
  595.74s 同数）；ruff 全仓绿；行尾守卫 5 passed；CRLF 普查仍仅 TSV；生产库 mtime 早于交付时间
  （"浏览器金路径走 scratch 数据目录、真实库零触碰"属实）。一处观察记一笔不算缺陷：
  `item_ids` 存非法 JSON 文本时 DB 层不拦，约束完全在服务层。
  审核方自主变异**八靶**（施工方自证之外的目标）：折入前——放开"一卷一学科"红、`ensure_open`
  空函数化红、模型+迁移同时预留 `audio_path` 列红（**"接口预留禁止"确有守卫**）、响应模型加
  `answer` 字段红、`MAX_SHEET_ITEMS` 调大**全绿（= 守卫缺口，触发折入）**；折入后——上限常量调大红、
  `>` 写成 `>=` 红、`COUNT_TABLES` 删新表红、`_table_counts` 保留键但值恒 0 红
  （证明 manifest 断言测的是计数值而非"键存在"）。全部还原 sha256 一致、工作区干净。
- **教训一条（非卡面编号，已泛化进 `AGENTS.md §8`）**：原上限测试用 `MAX_SHEET_ITEMS ± 1` 推导边界，
  常量一动测试跟着漂 → 变异全绿。§19-L 纪律①"断言右侧字面钉死、不从被测文件反算"此前只在
  **数据字面**场景执行过，本次在**边界常量**上复发；折入已改为手写字面值（`== 200` + 200/201 两侧）。

### P3-4b 听写音频线（卷级挂接 + 目录扫描 + index 化播放端点 + 听写卷面隐藏提示；零新依赖、零联网）
- **背景（审核方 2026-11-21 读盘实测，①–⑪ 均可复现）**：
  ① `data/` 现有 `ai-raw/ backups/ backups_tmp/ inbox/ uploads/`，**无 audio 目录**；
     原生形态 `wengu-api/data/` 另有 `ai-cache/`。
  ② `git check-ignore -v` 实测：`data/audio/*` 命中 `.gitignore:35 data/`，
     `wengu-api/data/audio/*` 命中 `.gitignore:38` → 两种运行形态天然不进 git，无需新增忽略规则。
  ③ `backup.py:227-232` 只打包 `data_dir/uploads`、`data_dir/seeds_local`、`inbox`、
     `app-config.json` + DB 快照 → `data_dir/audio/` **由构造不进备份**（但需守卫防漂移）。
  ④ 媒体服务唯一先例 = `GET /api/mistakes/{mistake_id}/images/{index}`（`api/mistakes.py:561-587`）：
     index 化 URL（不含文件名）、只解析 `uploads_dir` 内文件、bytes + 正确 Content-Type +
     `Cache-Control: no-store`；404（`MistakeNotFound`/`ImageNotFound`）与 422 `{message, code}`
     （`ImageError`）分层。
  ⑤ `main.py` **无 StaticFiles 挂载**、`vite.config.ts:13-18` 只代理 `/api` → 音频必须走 `/api`
     端点返回 bytes；引入 StaticFiles 会同时改变图片与上传面的暴露方式，属越界改动。
  ⑥ 校验先例 `services/mistake_images.py:30-70`：`MAX_IMAGE_BYTES`、`ALLOWED_MIME`、
     `_sniff()` 只看魔数不看扩展名/声明类型、`_resolve_within_uploads()` 用 `is_relative_to` 拦越界。
  ⑦ 配置先例 `core/config.py:53-60`：`inbox_path` / `uploads_dir` 均为 `data_dir / "<子目录>"` 的
     `@property` → 新增 `audio_dir` 同构，不引入新环境变量（`WENGU_DATA_DIR` 已能整体搬迁）。
  ⑧ `services/dictation.create_sheet(item_ids, unit, created_by, today)`；`dictation_sheets` 现有
     **8 列、无音频列**（审核方 M4 变异验过加列会红，确认 P3-4 未预留）；`unit` 缺省取条目公共单元、可空。
  ⑨ 上限常量先例：`runtime_config.py:31-41` `DEFAULT_*`/`MAX_*` 成对 + `SEED_GRADE_CEILINGS`；
     `dictation.py:34-35` `MAX_SHEET_ITEMS = 200` / `MAX_LIST_LIMIT = 200`。
  ⑩ 扫目录先例：`inbox.py:294-306` `sorted(inbox_dir.glob("*.json"))` + `_unique_target()` 防重名。
  ⑪ **产品要点（审核方自查发现）**：听写卷面若照旧印 prompt，练习退化成抄写——挂音频的卷必须隐藏提示，
     且该切换要能在**纯函数层**断言（本仓前端无 DOM 设施，见 P3-4 第 29 次卡面缺陷）。
- **六条定案（2026-11-21 决策人全按 A 拍板，不要重开）**：
  ① 音频由家长手动放入 `data/audio/`（Docker 形态即宿主机 `./data/audio/`），**本票不做上传端点**；
     触发条件 = 手动放文件确实成为负担，届时另票做上传（等于把 `mistake_images` 再写一遍）；
  ② 播放端点**孩子区可读**（与"孩子区读取原题图"同构；听写必须让孩子听）；
  ③ 格式白名单 `mp3 / m4a / wav`，**魔数嗅探**（`ID3`/帧同步、`ftyp`、`RIFF…WAVE`），
     扩展名与嗅探不一致即拒；
  ④ 挂接 = `dictation_sheets.audio_ref`（可空 TEXT，存文件名），一卷一音频，默写卷留空；
     不提供改挂端点、不做多音频、不逐词对时间戳；
  ⑤ `MAX_AUDIO_BYTES = 64MB`、`MAX_AUDIO_LIST = 500`（列表截断并报 `truncated`），
     硬常量，**不进 UI 配置**（无消费方）；
  ⑥ 有 `audio_ref` 的卷面**只印序号 + 空行、不印 prompt**。
- **任务**：
  1. `core/config.py` 加 `audio_dir` property（`data_dir / "audio"`），docstring 写明
     "第三方课程音频，绝不进 git、不进备份包（设计文档 §19-G-3 定案二同一条理由）"。
  2. 新 `services/dictation_audio.py`：纯函数层（文件名合法性、`_sniff_audio()` 魔数判定、
     列表排序与截断、`resolve_within_audio_dir()` 用 `is_relative_to`）+ 输入层（扫描 `audio_dir`）。
     **目录不存在 → 返回空列表，不是错误**（家长还没放文件是常态）。
  3. 迁移 `0025_dictation_sheet_audio_ref`（可逆）：`dictation_sheets` 加 `audio_ref TEXT NULL`；
     含 up/down/up 测试；**列集合断言写手写字面值**（9 列全名逐个列出，不许用"原列 + 1"推导——
     AGENTS §8「边界常量必须字面钉死」同源纪律）。
  4. 端点：`GET /api/recitations/audio`（列出合法音频：index + name + size + `truncated` 标志）；
     `GET /api/dictation/sheets/{id}/audio`（**孩子区可读**，bytes + 嗅探出的 media_type +
     `Cache-Control: no-store`；卷无 `audio_ref` → 404 稳定码；文件被移走 → 404 稳定码，
     **不得 500**）；`POST /api/recitations/sheets` 增可选 `audio_ref`，服务层校验文件在
     `audio_dir` 内且嗅探通过，否则 422 `{message, code}`。**不提供改挂端点**。
  5. 前端：生成卷弹窗加"听写音频（可选）"下拉（来自列表端点）；`PrintDictationSheetPage` 按
     `audio_ref` 切换卷面；卷详情（家长区与孩子区）加 `<audio controls>` 指向播放端点
     ——浏览器原生控件自带时长/进度，**不解析元数据、不引入 ffprobe/mutagen**。
  6. 打印数据准备抽纯函数（如 `build_print_rows(detail)`）：有 `audio_ref` 时行内**不含 prompt 字段**、
     无 `audio_ref` 时含——两侧都用手写字面断言。
  7. 备份面守卫：`tests/integration/test_backup_api.py` 加断言——在 `data_dir/audio/` 放一个假音频后
     导出备份，zip 清单**不得含 `audio/` 任何条目**（防将来把音频塞进 uploads 或改打包根）。
  8. 文档：`CHANGELOG.md` 一条；设计文档 §5.9 注记（听写线落地 = 卷级挂接 + 目录扫描 + index 化播放；
     不逐词时间戳、不做上传、不解析元数据；课程音频不进 git/备份）；
     `docs/STATUS.md` 交付区新增本票条目（AGENTS §8 补严）。
- **DoD（逐项贴输出，全部可同时成立）**：
  - 迁移 0025 up/down/up 绿；列集合手写字面断言（9 列）绿；
  - 嗅探三格式各造一个真字节头样本通过；**伪装样本必拒**（`.mp3` 实为 PNG 头 → 422）；
  - 听写卷面两侧断言：有 `audio_ref` 的行集合无 prompt、无 `audio_ref` 的行集合含 prompt；
  - 播放端点：无 `audio_ref` → 404 稳定码；文件缺失 → 404 稳定码（不得 500）；
    正常 → 200 + media_type + `Cache-Control: no-store`；孩子区可读（无 parent 门槛）实测；
  - 备份清单不含 `audio/`（实跑导出贴清单）；
  - `git check-ignore -v` 两形态实测贴出（确认无需新增忽略规则）；
  - 全量 `pytest -q` 绿（基线以 `--collect-only` 实取，当前 **954**，如实报新数）；
    `ruff check --no-cache .` 全仓绿；行尾守卫 5 条仍绿；前端 `tsc` + `node --test` + `build` 绿；
  - 零新依赖、零联网、不动 `app/judge/**`、不改 `decide()`/`VERDICTS`、不碰 `seeds/**` 与错题写入路径。
- **白名单**：`wengu-api/app/core/config.py`、`wengu-api/app/services/dictation_audio.py`（新）、
  `wengu-api/app/services/dictation.py`、`wengu-api/app/models/recitation.py`、
  `wengu-api/migrations/versions/0025_dictation_sheet_audio_ref.py`（新）、
  `wengu-api/app/api/recitations.py`、`wengu-api/tests/unit/test_dictation_audio.py`（新）、
  `wengu-api/tests/unit/test_dictation.py`、`wengu-api/tests/integration/test_dictation_api.py`、
  `wengu-api/tests/integration/test_backup_api.py`、`wengu-web/src/api/endpoints.ts`、
  `wengu-web/src/api/types.ts`、`wengu-web/src/pages/RecitationsPage.tsx`、
  `wengu-web/src/pages/PrintDictationSheetPage.tsx`、`CHANGELOG.md`、
  `docs/specs/architecture/StudyDesk-设计说明文档-v2.md`、`docs/STATUS.md`。
  （已核：本票加**列**不加**表**，`test_migrations.py` 的 `EXPECTED_TABLES` 与表数断言不受影响，
  故不在白名单——这是 P3-4 第 28 次缺陷的反向检查，不是遗漏。）
- **禁止**：上传端点 / multipart；引入 StaticFiles 挂载；改挂、多音频、逐词时间点；
  把音频放进 `uploads`（会被备份打包）或写进仓库任何位置；解析音频元数据或引入 ffprobe/mutagen；
  把 `MAX_AUDIO_*` 做成 UI 配置；预留其他列；引入 jsdom/testing-library；`--skip`/`xfail`；
  动 `decide()`/`VERDICTS`/错题写入路径。
- **审核方侧动作（不进施工方白名单）**：`PRIVATE-DO-NOT-SYNC.md`（仓库外）扩一条——第三方课程音频
  `<data_dir>/audio/` 不进备份、不外发，性质同 K12-KGraph（**是许可问题不是隐私问题**）。
- **状态：已合并（2026-11-21，PR#73 squash → main `c24fb8d`；原分支已删，`ls-remote` 复核为空）**。
  两个 commit：`7a98b8c` 代码（15 文件）/ `325bbf7` 文档（3 文件）。
  审核方独立复验：全量 `pytest -q` **976 passed / 647.70s / EXIT=0**（= 954 + unit 16 + integration 6）；
  `ruff check --no-cache .` 全仓绿；行尾守卫 5 passed（首跑 2 failed 为沙箱 git 访问抖动造成的假红，
  已用"本票 18 个改动文件逐个 `tr -dc '\r' | wc -c` 全为 0"独立证实真实状态）；迁移+音频子集 7 passed；
  新前端测试 `node --test` 直跑 4 pass / 0 fail；合并后 main 定向六文件复跑 **81 passed / 75.42s**。
  分发面三项自查：`git ls-files` 全仓零 `.mp3/.wav/.m4a` 样本；`git check-ignore -v` 两形态命中
  `.gitignore:35`/`:38`（零新增规则）；`print.css:283-285` 实测 `@media print { .print-toolbar {
  display: none !important } }` —— 播放器屏幕可见、落纸隐藏，与施工方第 6 条说法一致。
  生产库未被触碰：`data/wengu.db` mtime 18:45、`wengu-api/data/wengu.db` mtime 10-28，均早于交付
  00:57；演示件在仓外 `_p34b_demo/data/audio/`。
  审核方自主变异**五靶全红**：M1 `MAX_AUDIO_BYTES` 64MB→128MB（字面钉死生效）、M2 嗅探末尾兜底放行
  未知字节（伪装件必拒生效）、M3 播放端点不再映射 `AudioNotFound`→404（"不得 500"有牙）、
  **M4 备份打包根加 `audio/` → 红**（正是本票最担心的那条漂移，`test_backup_excludes_audio_dir` 兜住）、
  M5 前端 `listening` 恒 false → 红。四文件还原 sha256 逐个一致、工作区干净。
  CI `api / web / transcribe` 三绿、`MERGEABLE`；**web 作业补上了审核方本地跑不了的前端三件套**
  （沙箱内 `npm` 命中的是 WSL"未安装分发版"占位程序）。
- **第 30 次卡面缺陷（审核方，白名单反推第 6 次漏）**：任务 6 要求"打印数据准备抽纯函数 + node 测试"，
  白名单却没含新前端模块的落点（`wengu-web/src/pages/dictationPrint.ts`、
  `wengu-web/tests/dictationPrint.test.ts`）。施工方循 `mergeSelection.ts` 先例新建并主动上报，
  **追认保留**。教训并入既有纪律：反推白名单时必须把"新抽象层会落在哪个新文件"一并列出，
  不能只列被改的既有文件。
- **遗留（本票不处置）**：
  ① **ORM 逐字对照降级**——0025 是 `ALTER TABLE ADD COLUMN`，`sqlite_master` 文本与 `CreateTable`
     编译产物不再逐字相等，原 0024 的 ORM 对照被移除（理由成立），现由"9 列手写字面"承接，
     **只覆盖列名 + 可空性，类型与 `server_default` 无人对照**。审核方自查证实 `dictation_sheets`
     在"alembic 建库"与 `Base.metadata.create_all()` 两条路径下结构化完全一致，故一条**限定本表**的
     结构等价测试可行且当前即绿 —— 处置：写入 `STATUS.md §7` 第 19 条，**下一张碰到
     `dictation_sheets` 的票必须顺带补**；若长期无此类票，再单开一张纯测试小票。
  ② 播放路径前缀 `/api/dictation/...` 与 `/api/recitations` 不一致，统一属独立重构、无消费方不动。

### P3-5 语文客观并入（题池全收 + 转录侧"不进本"闸门 + 语文闭环证据测试；零新依赖、零迁移）
- **背景（审核方 2026-11-21 读盘实测，①–⑦ 均可复现）**：
  ① 语文题池已在仓库：`seeds/data/questions.json` 语文 **2732 题**，`topic_id` 命中 seed
     **2732/2732（0 孤儿）**，全部 `type=choice`、全部 4 选项、全部有 `answer` 与 `verify`、无配图；
     真实装载 `app/seed/bank.py load_bank()` 实测 **verified 2732 / 2732 = 100%**、`dropped == {}`。
  ② 题面形态：初中语文题 prompt **中位 16 字 / p90 26 字 / 最长 44 字**，`≥120 字` **0 题**，
     "阅读下面材料/文段"触发词 **0 命中** → domain 标"阅读理解/习作基础"的 480 道初中题实为
     独立短选题。**按 domain 设闭环闸门会误伤这 480 题**——决策轮原口径 A3 由此修订为 A3′
     （定案见设计文档 **§19-M 定案一**）。
  ③ 判分侧零缺口：`app/judge/normalize.py:272 _parse_choice()`、`:316-319` 单选比对、
     `:355-360` 支持 `unordered` 集合比对 → **本票不写任何判分代码**。
  ④ 转录侧闸门缺失：`docs/templates/doubao_transcribe_v1.md`（frontmatter `version: 2`）第 32 行
     只有"做对的题、空白没做的题、与题目无关的页眉页脚一律不转录"，**没有一句"作文/需整篇材料的题
     不转录"**；`subject` 枚举（第 36 行）已含语文。
  ⑤ 版本耦合由 CLI 探针守护而非 pytest：`transcribe/validate.py:382` 比对
     `fm_template.version == contract["template"].version`，不一致报 DRIFT；审核方 grep 证实
     **pytest 侧无模板版本断言** → DoD 必须实跑 `selfcheck` 贴输出。
  ⑥ UI 现状：`RecitationsPage.tsx:440` 标题「英语背诵」、`:84/:90` 默认 `subject="英语"`，
     但 `:59-66 IMPORT_SUBJECTS` 已含 语文/历史/道德与法治/道法/生物/地理；`:706` 「从错题抽词（英语）」；
     `services/recitation.py:51 CANDIDATE_SUBJECT = "英语"`。
  ⑦ 证据缺口：生产库 `data/wengu.db` 错题 3 条 `primary_topic_id` **全 NULL**、最近事件 2026-10-30；
     `wengu-api/data/wengu.db` 错题 2 条同样全 NULL → **语文闭环从未有过一条真实或测试证据**。
- **四条定案（不要重开；出处 = 设计文档 §19-M 定案一）**：
  ① **题池全收**：语文 choice 题与数学/英语走同一条检索与判分链路，**运行时不加任何按 domain
     或按学科的闭环白名单**；
  ② **"不进本"闸门落在转录模板指令**：作文/续写/仿写/看图写话/需整篇材料才能作答的阅读理解大题
     一律不转录 → 天然不进错题本、不排复习，只留外部讲解与成长记录；
  ③ 改模板语义**必须递增 `version`（2→3）并同步契约 `template.version`**，
     Skill 只引用不内嵌（`transcribe/skills/wengu-transcribe/SKILL.md:44` 既有纪律）；
  ④ 抽词线保持英语专用（`CANDIDATE_SUBJECT` 不动）：语文古诗文是整句/整篇默写，
     词形抽取不适用，§5.9 亦无此要求。
- **任务**：
  1. `docs/templates/doubao_transcribe_v1.md`：在「只转录这些题」段内新增"不进本"口径
     （作文/续写/仿写/看图写话/需整篇材料或整段语境才能作答的阅读理解大题 → 一律不转录；
     独立可判分的短小题——课文常识、字词、拼音、古诗文理解选择等——照旧转录），
     frontmatter `version: 2 → 3`，正文标题与"唯一真源"表述同步 v3。
  2. `transcribe/contract/ingestion_v1.json`：`template.version` 同步为 3，其余字段一律不动。
  3. `transcribe/README.md`：两处示例 `--template-version 2` → 3（第 44、63 行），
     并把第 113 行"模板 v2 / 契约 1 → DRIFT"示例表更新为 v3 口径（不得留过实文档）。
  4. 新集成测试 `wengu-api/tests/integration/test_yuwen_closed_loop.py`：夹具走**全链**——
     语文转录报文 → `POST /api/imports` → 草稿 → 核对页确认（挂 `cnc_` 语文主考点）→ 排期 →
     到期 → 组卷抽到语文 choice 题 → `judgeAnswer` 判分 → 事件与掌握度更新；断言
     **语文与数学走同一条代码路径、零学科分支**（同一夹具仅换 `subject`，行为等价），
     并断言"不进本"面**不产生任何 `mistakes` 行**（靠转录侧不产出，不靠代码过滤）。
  5. `wengu-web/src/pages/RecitationsPage.tsx`：标题「英语背诵」→「背诵与默写」；默认 `subject`
     保持"英语"；在抽词卡片补一句"语文古诗文请用手填 / 批量导入整句，抽词只适用于英语词形"；
     **不改 `IMPORT_SUBJECTS` 枚举、不改抽词逻辑**。
  6. 文档：`CHANGELOG.md` 一条；设计文档 §5.9 表下加注（"不进本"闸门实现位置 = 转录模板 v3；
     按 domain 切闸门已被实测否证，见 §19-M 定案一）；`docs/STATUS.md` 交付区新增本票条目。
- **DoD（逐项贴输出，全部可同时成立）**：
  - `python transcribe/validate.py selfcheck`（或既有等价入口）**18 OK / 0 DRIFT / 0 WARN**，
    其中模板-契约版本那条必须显示 **v3 == 3**；
  - 模板与 README 不再残留 `--template-version 2` / `version: 2`（grep 输出为证）；
  - 新集成测试绿，贴出"语文错题入本 → 排期 → 组卷 → 判分"四步的关键断言行；
  - 全量 `pytest -q` 绿（基线以 `--collect-only` 实取，当前 **976**，如实报新数）；
    `ruff check --no-cache .` 全仓绿；行尾守卫 5 条仍绿；前端 `tsc` + `node --test` + `build` 绿；
  - **零迁移、零新依赖、不动 `app/judge/**`、不动 `app/seed/**`、不加任何按 domain/学科的代码闸门**；
  - `seeds/data/*` 逐文件 sha256 不变（本票不重跑 import——§19-G-3 定案二与第 27 次卡面缺陷纪律）。
- **白名单**：`docs/templates/doubao_transcribe_v1.md`、`transcribe/contract/ingestion_v1.json`、
  `transcribe/README.md`、`wengu-api/tests/integration/test_yuwen_closed_loop.py`（新）、
  `wengu-web/src/pages/RecitationsPage.tsx`、`CHANGELOG.md`、
  `docs/specs/architecture/StudyDesk-设计说明文档-v2.md`、`docs/STATUS.md`。
  反推依据：模板与契约由 `validate.py:382` 硬耦合 → 两文件必须同改；README 两处示例 + 一处
  DRIFT 表引用版本号；pytest 侧无版本断言（已 grep 证实）故不列其它测试文件；
  Skill 文件只引用 `template_ref` 不内嵌版本号，**不改**（改了反而违反"不要内嵌"纪律）。
- **禁止**：在 `bank.py`/`quiz.py`/`review.py`/`subjects.py`/`ingestion.py` 里加按 domain 或按学科的
  闭环白名单；改 `CANDIDATE_SUBJECT`；重跑 import 或改 `seeds/data/*`；改判分器与 AST 沙箱；
  把模板正文内嵌进 Skill；只改模板不改契约版本号（必 DRIFT）；只改契约不改 README 示例；
  用 `--skip`/`xfail`；**把"语文题池 100% verified"表述成"语文闭环已验证"**——
  验证由本票第 4 项交付，交付前不得这样写。
- **后续（同批登记，暂不投）**：语文默写（古诗文背默）复用 P3-4/P3-4b 卷线，
  `create_sheet` 要求一卷一学科、学科取自条目 → 语文条目今天已可用，**本票不动那条线**；
  若试用后发现家长不会用，另开一张纯 UI 引导票。
- **卡面补强（折入轮 2026-11-21；登记第 31 / 32 次卡面缺陷，均归审核方）**：
  **第 31 次 = 卡面任务 1 只写了"新增不进本口径"，没要求给指令级约束配回退守卫**。
  审核方变异 M-C 证实：把模板那两条"不进本"bullet 整行删掉，`selfcheck` 与 pytest **全部仍绿**
  ——闸门是纯文本承诺，谁都能静默删掉。折入补一条字面守卫测试。
  **第 32 次 = 卡面把 v4 的靶子写小了**：原话是"模板 `suggested_topic_id` 未列 `cnc_`"，
  实读发现模板硬编码了**两张**过时清单——第 44 行前缀枚举只 3 个（`topics_junior.tsv` 实测 1267 行、
  覆盖 9 个学科 9 个前缀：`cnm_` 315 / `cne_` 257 / `cnc_` 189 / `cnh_` 134 / `cnd_` 110 /
  `cnp_` 92 / `cnb_` 66 / `cng_` 59 / `cnk_` 45），第 38 行 subject 枚举只 5 科
  （历史/道德与法治/生物/地理 不在内，而 seeds 已有 10 科）。只补 `cnc_` 治不了根，下次扩科照样腐化。
  后端 `ingestion.py:20 FIELD_LIMITS["subject"] = 20` 只做长度校验、**无枚举闸门**，
  故删除硬编码属零代码改动。v4 因此改为"两处硬编码清单删除、《知识点目录》为唯一真源"，
  并在示例 JSON 里新增一条语文条目（few-shot 才是模型实际模仿的对象）。
  **审核方四靶变异结论**：M-A 装载层加按 domain 的闭环闸门 → 红（定案①有守卫）；
  M-B 契约 `template.version` 3→2 → 红（selfcheck 16 OK / **2 DRIFT**，探针有牙）；
  M-C 删模板两条口径 → **绿（缺口，即第 31 次）**；M-D 前缀枚举加 `cnc_` → 绿（未被锚定，v4 零风险）。
- **折入白名单扩充（仅此折入用途）**：`wengu-web/src/lib/nav.ts`、
  `wengu-web/src/pages/PrintDictationSheetPage.tsx`、`wengu-api/tests/unit/test_template_gate_literals.py`（新）、
  `docs/specs/architecture/StudyDesk-设计说明文档-v2.md`、`docs/STATUS.md`。
  折入 = 分支上一个普通追加 commit（不 amend `896e6ed`），`git diff --name-only` 恰好 9 文件。
  现状表述同步只许改四处（设计文档第 152、1009 行与 STATUS 第 421、1357 行的"模板 v3"），
  **历史条目一律不得改写**（CHANGELOG 旧行、STATUS 第 1383 行 P5-8、模板"v2 内收口未升版"句）。
- **状态：已合并（2026-11-21，PR#74 squash → main `1478476`；原分支已删，`ls-remote` 复核为空）**。
  三个 commit：`19ee321` 功能 / `896e6ed` 文档 / `8d7c762` 折入轮（普通追加、未 amend）。
  审核方独立复验：`selfcheck --strict` **18 OK / 0 DRIFT / 0 WARN** 且两条版本项均为 **模板=4 契约=4**；
  `validate.py evals` **13/13**；全量 `pytest -q` **983 passed**（= 979 + 新字面守卫 4，施工方与审核方
  双实跑同数）；`ruff check --no-cache .` 全仓绿；合并后 main 上行尾 5 + 字面守卫 4 + 语文闭环 3 +
  转录回归 + 契约锚定 = **35 passed**；CRLF 普查仍仅 TSV。三条 grep 零命中：无 `version: 3` /
  `--template-version 3` 残留、`wengu-web/src` 无「英语背诵」、模板内两张硬编码清单字面值已消失。
  **后端零改动**：`git diff --name-only` 不含 `wengu-api/app/**`。
  示例挂点质量抽查：`cnc_j004` 回目录实读 = `语文/7/上/古代诗歌四首/古诗文积累/七年级上册 第1单元`，
  与示例题面《观沧海》"竦峙"**真实对应**——不是随手填的 id，说明施工方读了目录。
  审核方自主变异**六靶**：F1 删一条"不进本"口径 → 守卫①红；F2 写回多加了"历史"的学科枚举 → 守卫②红；
  F3 契约 `template.version` 4→3 → selfcheck **16 OK / 2 DRIFT** 非零退出；
  F4 示例 `cnc_j004` 换成 `cnm_042` → 守卫④红；F5 只改 frontmatter 为 5 → 守卫③红 + DRIFT；
  **F2b 写回"无空格排版"的学科枚举 → 绿（已知局限，见下）**。全部还原 sha256 一致、工作区干净。
- **已知局限（记录，不返工）**：守卫②是**字面串**断言，只拦"原格式写回/在原格式上追加"（F2 已证），
  拦不住换排版的变体（F2b）。要拦变体须用正则解析清单结构——等于给一条文档守卫加台机器，
  按反过度工程不做。替代防线：卡面纪律"新增学科/前缀清单必须走《知识点目录》"。
- **施工方四条需复核点的裁定**：① §19-M 改"v2→v3 引入、v4 沿用"——认可（历史与现状都在）；
  ② STATUS 交付条目仍写 979/新增 3——认可它不擅扩 scope，最终态由本留痕更新为 **983 + 4 条字面守卫**；
  ③ 守卫④判定宽度——认可；④ 守卫③出现 2 条 DRIFT——认可（卡面只要求出现 DRIFT 且非零退出）。
- **环境事实（审核方侧，第三次复发，固化）**：沙箱里跑 `test_repo_eol.py` 会因内部 `git` 子进程
  读不到 `safe.directory` 而**稳定假红**（本轮两次：首跑 2 failed，复跑 5 passed）。
  今后凡复跑该守卫必须带 `GIT_CONFIG_COUNT=1 GIT_CONFIG_KEY_0=safe.directory GIT_CONFIG_VALUE_0=<repo>`
  注入，且**不得只看包装器退出码**——后台任务的 exit 1 可能来自"归还文件属主"步骤而非测试本身；
  判定一律用第二种独立方法钉死（逐文件 `tr -dc '\r' | wc -c` 计数 + 复跑）。

### P5-19 迁移与 ORM 的结构等价测试（限定 `dictation_sheets`；纯测试、零生产改动）
- **背景（审核方 2026-11-21 实测，①–⑥ 均可复现）**：
  ① 欠账来历：P3-4b 的 0025 用 `ALTER TABLE ADD COLUMN` 加 `audio_ref` 后，`sqlite_master` 文本与
     ORM `CreateTable` 编译产物不再逐字相等，原 0024 的 ORM 逐字对照被移除，现由
     `test_0025_audio_ref_up_down_up`（列名 + 可空性手写字面）与
     `test_sheet_model_and_view_expose_audio_ref`（模型侧 9 列字面）承接——
     **类型与 `server_default` 已无人对照**（登记于 `docs/STATUS.md` §7 第 19 条）。
  ② 审核方自查（alembic `upgrade head` 建库 vs `Base.metadata.create_all()` 建库，结构化比对）：
     **`dictation_sheets` 两侧完全一致**——列集合
     `{id, created_on, created_by, subject, unit, item_ids, status, recorded_on, audio_ref}`，
     类型 INTEGER/DATE/TEXT 一致、可空性一致、`status` 默认值 `'open'` 一致、主键一致、
     CHECK 名 `{ck_dictation_sheets_status, ck_dictation_sheets_recorded_on}` 一致。
     → 本测试**今天即绿**，是补守卫不是修 bug。
  ③ **不可扩面**：同一脚本对 23 张表比对发现约 **30 处历史性差异**，形态是迁移 DDL 有
     `server_default`（`attempts.created_at` = CURRENT_TIMESTAMP、`bank_drafts.status` = 'draft'、
     `concepts.status` = 'suggested' 等）而 ORM 模型未声明。运行期只走 alembic，暂不影响正确性；
     **扩到全仓会把历史欠账一次性变红**，属另一件事（未立项）。
  ④ 两条技术约束（实测得出，卡面必须遵守）：`inspect().get_check_constraints()` 在 SQLite 下
     返回的 **sql_text 是空串**，只能比 CHECK **名字**；`sqlite_master` 文本两侧**必然不同**
     （ALTER 追加），**禁止比文本**。
  ⑤ 注册面实测：`import app.models` 即注册全部 23 张表（含 `dictation_sheets`，虽然
     `models/__init__.py` 只显式导入 `RecitationItem`/`RecitationReview`）；
     `Base` 在 `app/core/database.py:21`，审核方曾误用 `from app.models import Base` 得 0 表。
  ⑥ 现有工具函数在 `wengu-api/tests/integration/test_dictation_api.py`：`_alembic_config`(:52)、
     `_tables`(:614)、`_master_ddl`(:623)。**本票不 import 别的测试文件**，自带小工具。
- **三条定案（不要重开）**：
  ① **只比 `dictation_sheets` 一张表**，不得扩到全仓（理由见背景③）；
  ② 比较**结构化六项**：列名+类型+可空性+默认值 / 主键 / CHECK 名 / 外键 / 唯一约束 / 索引；
     禁止比 `sqlite_master` 文本、禁止只比列名（那是弱化既有覆盖）；
  ③ **禁止 skip 语义**：任一侧没建出 `dictation_sheets` 就必须失败并说明是哪一侧——
     防止"两边都空所以相等"的假绿。
- **任务**：
  1. 新文件 `wengu-api/tests/integration/test_schema_equivalence.py`：
     - 前置断言两侧都建出目标表（`create_all` 侧必须先 `import app.models`）；
     - 一个纯函数 `describe_table(inspection, name) -> dict`，返回六项结构化指纹；
     - 断言两库指纹相等，**不等时必须打印差集**（列名级），禁止裸 `assert a == b` 无信息失败；
     - 表名以常量 `TABLE = "dictation_sheets"` 写明范围，docstring 指向 STATUS §7 第 19 条。
  2. 文档：`CHANGELOG.md` 一条；`docs/STATUS.md` §7 第 19 条**更新处置状态**
     （从"下一张碰该表的票顺带补"改为"已由 P5-19 单独补齐；全仓 30 处历史差异仍未处置、未立项"）
     + 交付区新增本票条目。
- **DoD（逐项贴输出，全部可同时成立）**：
  - 新测试绿（今天即应绿，两侧结构本就一致）；
  - **变异自证两靶都必须 RED→GREEN，且失败信息要指到具体列**：
    ① 只给 ORM 模型加一列、不加迁移 → 本测试红；② 只给迁移加一列、不改 ORM → 本测试红；
    两靶各自还原后 sha256 一致，交付 diff 里不得出现模型或迁移的残留改动；
  - 全量 `pytest -q` 绿（基线以 `--collect-only` 实取，当前 **983**，如实报新数）；
    `ruff check --no-cache .` 全仓绿；行尾守卫 5 条仍绿；
  - **零生产代码改动**：`git diff --name-only` 不含 `wengu-api/app/**`、不含 `migrations/**`；
    零迁移、零新依赖、零联网。
- **白名单**：`wengu-api/tests/integration/test_schema_equivalence.py`（新）、`CHANGELOG.md`、
  `docs/STATUS.md`。**只有三个文件**——本票不碰模型、不碰迁移、不碰前端。
- **禁止**：扩到全仓 23 表；比 `sqlite_master` 文本；把六项指纹弱化成列名；
  用 `skip`/`xfail`/`try-except 跳过`处理"表不存在"；import 其它测试文件的私有工具函数；
  顺手去修背景③那 30 处历史差异（未立项，动了就是越界）；
  把 STATUS §7 第 19 条删除而不是更新为已补状态。
- **裁定记录**：本票源自审核方自查（`D:\MyProducts\StudyDesk\_p34b_schema_equiv_probe.py`，可复跑），
  不是施工方缺陷；它是当前队列上唯一"今天做比明天做便宜"的一张。
- **状态：已合并（2026-11-21，PR#75 squash → main `e951e80`；原分支已删，`ls-remote` 复核为空）**。
  单 commit `8e679a6`，3 文件恰等白名单，零生产代码改动。
  审核方独立复验：新守卫绿；`ruff check --no-cache .` All checks passed；全量 `pytest -q`
  **984 passed / 569.30s / EXIT=0**（= 983 + 1，双实跑同数）；行尾守卫 **5 passed**
  （首跑 2 failed 为沙箱 git 抖动假红，**第四次复发**，已用两种独立方法钉死真实状态：分支 3 文件
  逐个 CR=0 + HEAD blob 层 CRLF 普查仅 `topics_junior.tsv`）；合并后 main 上守卫+行尾+迁移回归
  25 passed、`selfcheck` 18 OK / 0 DRIFT / 0 WARN。
  审核方自主变异**四靶**：M2 ORM `audio_ref` `Text`→`Integer`（不动迁移）→ **红**，类型真在尺子上；
  M3 迁移 `status` 的 `server_default` `'open'`→`'OPEN'`（不动 ORM）→ **红**，默认值真在尺子上；
  M4 从指纹里删掉 `check_names` → 绿（元守卫不守自己，符合预期，不要求补）；
  M1 注释掉 `import app.models` → 绿——**根因是审核方靶子设计失误，非守卫缺陷**：
  `tests/conftest.py:33-35` 模块级 `from app.seed.state import …` / `from app.services.bank import …` /
  `from app.services.session import …` 已把 23 张表注册进 `Base.metadata`，
  所以"两边都空所以相等"这条假绿路径在本仓测试环境下**结构上不存在**，
  那条前置断言属**冗余保险而非失效防线**（实测 `Base` 单独导入时 metadata 0 表、
  `import app.models` 后 23 表；alembic 迁移脚本与 `env.py` 均不 import 模型）。
- **第 33 次卡面缺陷（审核方，白名单/必改清单反推第 6 次漏）**：施工方把 STATUS 第 462 行
  「当前待审」指针从"P3-5（已交付）"翻正为"P5-19"，超出卡面任务 2 的字面范围——但原句与头部
  "P3-5 已合并 PR#74"**自相矛盾**，属我上一轮留痕的残留。**追认该改动**，缺陷记我：
  卡只列了"§7 第 19 条 + 交付区条目"，没把 STATUS 内其它"当前待审/指针"类现状句列入必改清单。
  这是第 28 次（漏 `test_migrations.py`）、第 30 次（漏新前端模块落点）之后**同一类反推漏项的
  第三次复发**，已固化为 `AGENTS.md §8`「状态类票的必改清单」，本票留痕即按该规则执行
  （头部三行 + 交付区条目 + 队列指针三处同翻）。
- **裁定记录**：② 头部基线与全量数由本留痕收口（正确，不属施工方 scope）；③ isort 把 `app`
  归第三方块——认可，不改配置是对的（动配置会波及全仓排序）；④ 默认值取 inspector 原始串、
  两侧同尺——认可，与"对照库结构而非映射配置"的定位一致。

---

### P5-20 文档"当前态"自述与盘上事实对齐 + 字面守卫（纯文档订正 + 一条单测；零生产改动、零迁移）

- **状态**：**已合并（PR #77 → main `da2a718`，2026-11-26）**。三轮交付构成：`930febf` 主票
  （4 文件 +167/−9）+ `b31553e` 折入Ⅰ（§5.2 取句收窄到首行）+ `777efd9` 折入Ⅱ
  （表数判定收进前缀 + 括注伪造迁移名报警，1 文件 +42/−11）。
  本票未堵的两处豁免面已登 `docs/STATUS.md` §7 第 20 条，由下一张碰守卫文件的票顺手补两行。
- **背景（第 34 / 35 次卡面缺陷的根治票，审核方 2026-11-25 实测）**：
  "文档自述的 alembic head / 业务表数"与盘上事实不一致，已**第三次复发**——P3-4 翻过一次、
  P6-2 又翻一次（`目录结构.md` 0021→0026），但**全仓普查从未做过**：P6-2 卡面的必改清单
  只列了 `目录结构.md` 一处，实际盘上另有三处旧自述。止血不改根治 = 每票重新发现一遍。
  本票既翻正现存三处，又留一条会红的守卫，把"文档必须跟随迁移推进"变成 CI 事实。
- **盘上事实（审核方两种独立方法核对，施工方开工时须以当时 `origin/main` 复核）**：
  - 单一 head = `0026_recitation_source`（`alembic heads` 与按 `migrations/versions/*.py`
    解析 revision/down_revision 链推导，两法同数；26 个 revision 文件连成一条线无分叉）。
  - 业务表 23 张（`Base.metadata.tables` 23 项，与 `test_migrations.py` 的 `EXPECTED_TABLES`
    逐字同集）。22→23 的唯一原因是 `0024_dictation_sheets` 新建表；0025 / 0026 均加列不加表。
  - 仍是"当前事实"口吻却写旧值的三处（本票要改；**只认锚点子串、不给行号**——STATUS 每票留痕
    都会让 §1 之后的行号整体位移，实测同一条 §4.8 已从 626 → 644 → 670）：
    `wengu-api/README.md` 目录树的 `├─ migrations/` 行（`# Alembic（head = 0021_pomodoro_sessions）`）、
    `docs/STATUS.md` §4.8 基础设施（`- SQLite WAL + Alembic（head 0023）`）、`docs/STATUS.md` §5.2
    （`- Alembic head \`0023_learning_events_occurred_at\`；**22 张业务表**`）。
  - 已正确、本票要"钉住别退回"的一处：`目录结构.md` 的 `│  ├─ migrations/` 行
    （`# Alembic（head = 0026_recitation_source）`，P6-2 已翻正）。
- **三条定案（不要重开）**：
  ① **只改"当前态"文档**，历史留痕一律不动——`CHANGELOG.md` / `TICKETS.md` /
    `docs/tooling/qoder-build-plan.md` / `docs/deploy/*.md` / `docs/specs/**` 里的旧 head 串
    是**当时的事实记录**，翻正它等于篡改审计链；真需要口径说明走仓库既有括注先例
    （`README.md` 的 P3-8 / P5-10 尾部「本条为当时的事实记录」，实测该括注先例 2 处）。
  ② 守卫的 head 与表数**必须从盘上派生**（扫 `migrations/versions/` 求唯一 head、
    取 `len(Base.metadata.tables)`），**禁止在测试里写死 `0026_recitation_source` 或 `23`**——
    写死等于每加一条迁移就要改守卫，是把债换个地方欠。派生自证由另一条断言与
    `EXPECTED_TABLES` 交叉制约（两个真源相互制约）。
  ③ 守卫**只扫白名单锚点句、不扫全文**：`docs/STATUS.md` §7 等处含 `业务表 **19 张**`、
    `业务表 19 → **21**` 这类历史证据句，全文扫必假红。
- **任务**：
  1. 翻正三处当前态自述（head 一律写 revision 全名，不写裸 `0026`）；§5.2 那句的括号内
     照既有写法补 0024（新增 `dictation_sheets`，表数 22→23 的唯一来源）/
     0025（`audio_ref` 加列）/ 0026（`source` 加列）三条来历。
  2. 新文件 `wengu-api/tests/unit/test_docs_current_state.py`，风格逐字照
     `tests/unit/test_template_gate_literals.py`（`REPO_ROOT = Path(__file__).resolve().parents[3]`
     + 纯 `read_text(encoding="utf-8")`，**绝不调 subprocess 跑 git 或 alembic**——沙箱内
     `git ls-tree` 会以 dubious ownership 假红，本仓已复发四次）。四组断言见 DoD。
  3. 文档：`CHANGELOG.md` 一条；`docs/STATUS.md` 交付区新增本票 + 头部快照/基线 +
     **§1 内所有「当前待审」指针句一并翻转**（第 33 次纪律）。
- **DoD（逐项贴输出）**：
  - 全量 `pytest -q` 全绿，条数 = 开工基线 + 本票新增条数（基线用
    `venv/Scripts/python.exe -m pytest --collect-only -q` **实取**写进 PR，不照抄卡面数字）。
  - 变异自证四靶各 RED→GREEN、还原后 sha256 逐字节一致，且失败信息要指到具体文件与串：
    ① `目录结构.md` 的 head 改回 `0021_pomodoro_sessions` → 红；
    ② `wengu-api/README.md` 的 `├─ migrations/` 行改成裸数字 `0026` → 红；
    ③ §5.2 的 `23 张业务表` 改回 22 → 红；
    ④ 把 `CHANGELOG.md` 任一条 `head 仍 \`0020_recitation\`` "顺手更新成 0026" → 被反向
    历史留痕断言钉住红。
  - 派生有牙的负向验证：临时往 `migrations/versions/` 放一个 `revision="0027_probe"` /
    `down_revision="0026_recitation_source"` 的空迁移 → 守卫必须红（文档没跟上），
    删除后 → 绿。**临时文件当场删除并 `git status` 复核为空，严禁提交**。
  - 本票零 schema 影响：`alembic upgrade head` 前后 `recitation_items` 的 `sqlite_master`
    dump 一字不变（贴比对输出）。
  - `ruff check --no-cache .` 全仓绿；`tests/unit/test_repo_eol.py` 5 绿；新测试文件 LF + UTF-8 无 BOM。
- **必改清单**：`wengu-api/tests/unit/test_docs_current_state.py`（新增）/ `wengu-api/README.md` /
  `docs/STATUS.md`（§4.8、§5.2、§1 头部、交付区、所有「当前待审」指针句）/ `目录结构.md`
  （锚点措辞若变）/ `CHANGELOG.md`。
- **禁止**：不改任何迁移 / 模型 / 服务代码 / `seeds/**` / `wengu-web/**`；不动历史留痕文件的旧
  head 串；不引入新依赖；不调 git / alembic 子进程；不把 `TICKETS.md` 里已合并工单正文的
  "票内历史描述"（例：P2-2 条目 `**零迁移**（head 保持 0021_pomodoro_sessions）`）、
  build-plan 各票正文里的同类描述当缺陷去改；守卫里不得出现写死的当前 revision 串或表数。
- **交付与折入（2026-11-26 审核方复验）**：首轮交付 `930febf`（4 文件 +167/−9，恰为白名单，
  `目录结构.md` 未动），审核方实跑 unit+e2e 699 + integration 290 = **989 passed / 0 failed**、
  ruff 绿、新文件 LF 无 BOM；自主七靶 M1-M6 全红、M7 必须绿（证明没全文扫 STATUS）。
  **第 36 次卡面缺陷（归审核方）**：卡面 A 组"凡出现必须 == head"对空集恒真，
  而 DoD 变异二要求"裸数字必须红"——DoD 与断言规则没验蕴含关系；施工方自行补存在性断言并上报，
  追认。**折入轮已登记**（见 `docs/tooling/qoder-build-plan.md`「P5-20 卡面补强（折入轮）」）：
  `_status_52_sentence()` 取句范围实测 9 行 893 字、把 §5.2 历史来历纳入扫描面，
  在括注里用全名写 `0024_dictation_sheets` 会误红（审核方 M3 靶证实），收窄到单行。
  **第 37 次卡面缺陷（归审核方，第二轮折入已登记**，见同文件「P5-20 卡面补强 Ⅱ」）：
  上一轮折入卡的任务文字"取到该行行尾"与自己的 DoD2"括注里写全名必须绿"按字面互斥
  （靶串实测就在首行的括注内），施工方以"前缀 / 括注二分"消解并主动上报，追认。
  二分带来两个洞由审核方实测暴露、本轮补修：P2 靶（表数挪进括注、前缀只留「张业务表」字样）
  实测绿——存在性 assert 查整行而数值断言只扫前缀，两边一让谁都不管（对照 P1b 把 head
  挪进括注实测红，是不对称）；P1a 靶（括注内塞凭空伪造的 `9999_bogus_probe`）实测绿——
  豁免面没区分"合法历史 revision 名"与"不存在的名"。
  与第 36 次同族根因：**出卡/折入前没做一次"新 DoD 与既有条款能否同时为真"的检查**。
  **折入Ⅱ 交付 `777efd9`（1 文件 +42/−11）后新增两笔（均归审核方）**：
  **第 38 次**——折入Ⅱ卡面写"括注内每个 `00\d{2}_[a-z0-9_]+` 必须 ∈ `all_revisions()`"，
  而 DoD 目的靶二用 `9999_bogus_probe`，`00\d{2}` 要求字面 "00" 开头、正则根本匹配不上，
  按卡面规则那个靶必绿；施工方把括注口径放宽为 `\d{4}_`、A 组当前态口径保持不变并上报，
  追认（放宽比改靶好，顺带覆盖了非 `00` 前缀的伪造名）。
  **第 39 次**——折入Ⅱ卡面只写 `assert "张业务表" in prefix` + "数值断言从前缀取"，
  而目的靶一把数字挪进括注后，字样仍留在前缀、数值抓不到，两条字面同时成立却不响（又一次
  空集恒真）；施工方补"前缀必须抓到业务表数字"的存在性断言才对，追认。
  审核方对 `777efd9` 复验：`--collect-only` 990、unit+e2e 700 + integration 290 =
  **990 passed / 0 failed**、ruff 绿、新文件 LF 无 BOM；自主 16 靶中 `0099_bogus_probe`
  （不给它靠"99 开头"巧合）、真实非 head 名 `0023_learning_events_occurred_at`（必须绿）、
  前缀表数 23→24、head 挪进括注、续行伪造名等全部符合预期；其余四文件 sha256 与 `b31553e`
  逐字节一致。
  **本票未堵的两处残留（已实测、记 §7 类欠账，由下一张碰该文件的票顺手补）**：
  ① 守卫只取 §5.2 首行，伪造名写在续行不响（施工方自行申报）；
  ② E 组用宽口径 `\d{4}_` 而 A 组仍用窄口径 `00\d{2}_`，且 E 组在 `len(parts) < 2` 时
  静默 `return`——实测"删掉 §5.2 首行全角「（」+ 原位写非 00 开头伪造名"可绕过（R3b 绿）。
  仓库内真 revision 全是 `00NN_` 形态，写 `0099_…` 这类假名 A 组照样抓，故漏的只有
  "主动改排版来绕"这一种；补法各一行，为它单开一票不符合反过度工程，故记账不返工。
  上述四连复发的共同根因已固化为 `AGENTS.md §8`「DoD 与断言口径必须先做蕴含自检」
  （第 36 / 37 / 38 / 39 次一并入出处）。
- **残留风险（交付时如实报告）**：守卫只覆盖白名单锚点句，新写的"当前态"句子若不走这些锚点
  格式仍会漏网；将来加迁移时 `docs/STATUS.md` 头部与 §5.2 必须同改两处（守卫会红并指名文件），
  这是**刻意摩擦**、不是缺陷；多 head 分叉会让派生断言炸，属预期报警。

---

### P5-21 部署文档标签/发布现状对账到 v0.8.0 + 装软件步骤补全 + 文档当前态守卫加固（纯文档 + 一个测试文件；零生产改动、零迁移）

- **状态**：**已合并**（2026-12-01，PR #85 → main `d0e8330`，squash，交付单 commit `654c809`；
  2026-11-30 出卡，基线 `54a0b04`。四条口径由决策人 2026-11-30 拍板：**P1** 守卫用**形态断言**
  （不去比对 git 实取标签）；**P2** 装软件步骤以 `winget` 为主 + 官网兜底、虚拟化只给检查方法；
  **P3** STATUS 三处 v0.7.0 发布句的时间括注更新**纳入本票**；**豁免清单按本卡所列**。
  蕴含自检 11 条有牙靶 + 2 条 ③ 兜底不列靶，见下表与投单块）。
- **需求出处**：① P4-2 交付后我在普查部署文档时发现 `from-zero.md` 的"标签现状"段仍停在
  `v0.5.0` 时代（写着"等 `v0.6.0` 打出来再锁标签"，而 `v0.8.0` 已发布）；② **决策人 2026-11-29
  定案方案 B 后，v0.8.0 标签于 11-30 重打、GitHub Release 已发布，但 STATUS 里"首个 Release
  v0.7.0 已发布"三处自述未跟进——这笔滞后是审核方（我）发布动作缺的留痕，归审核方，不记施工方**；
  ③ STATUS §7 第 20 条既登记的守卫两处豁免面，约定"由下一张碰该文件的票顺手补，不单开一票"
  ——本票正是那张。
- **依赖**：P5-20（守卫文件与"当前态派生"口径）、P4-2（`deploy-local.ps1` 与形态 B 改写）。
  **本票性质**：只改 2 份部署文档 + 1 个守卫测试文件 + 4 份治理文档；**零生产代码、零迁移、
  零新依赖**。
- **盘上实读（2026-11-30 审核方实测，写断言时逐字以此为准）**：
  ① `git describe --tags` = **`v0.8.0`**，main = `afe4907`；Release 已发布
  （`gh api repos/beiyunanpeng/wengu/releases/tags/v0.8.0` 实返 `id=463275640`、
  `draft=false`、`published_at=2026-11-30T11:27:09Z`、正文 3007 字符）。
  ② `docs/deploy/from-zero.md` 三处过时自述：第 2 步行尾注释 `v0.5.0 仅 Docker 形态`、
  第 2 步引文"当前 `v0.5.0` 之后有 4 张票（……）尚未进标签"、文末「标签现状与升级」整段
  （`v0.5.0` 指向 `6cac3ab` + **"现在请跟 `main`**……等 `v0.6.0` 打出来再锁标签"）。
  ③ 第 1 步标题原文是「**装前置（只检查，不装就报错难看）**」，内容仅 `git/docker/python/node
  --version` 四条 + `netsh interface ipv4 show excludedportrange protocol=tcp` 保留段检查；
  **全仓 `winget` 出现 0 次**，`docs/deploy/docker.md` 只说"只需装 Docker Desktop"而无安装命令。
  ④ `docs/STATUS.md` 三处含"（首个）Release **v0.7.0 已发布**（2026-11-17，tag→`9bbcb6b`）"
  字样，分别位于 §1 P5-5 交付 bullet、§2 路线表 Phase 5 行、§10 工单清单 P5-5 行。
  ⑤ 普查结论（守卫作用面据此划定）：`README.md`、`wengu-api/README.md`、
  `docs/deploy/mobile-access.md`、`docs/deploy/backup-restore.md` **无版本-发布声称**
  （`wengu-api/README.md` 命中的"标签"是错题标签 API，非版本语义）。
  ⑥ 守卫文件 `wengu-api/tests/unit/test_docs_current_state.py` 现有 5 个测试函数
  （`test_current_state_anchors_match_disk` / `test_section_52_history_tokens_exist` /
  `test_derived_values_self_check` / `test_section_52_provenance_literals` /
  `test_history_literals_not_rewritten`），取数**纯文件读、不调 git、无 subprocess**；
  两处待补豁免面的字面锚点为 `_HEAD_TOKEN_RE = re.compile(r"00\d{2}_[a-z0-9_]+")`（窄口径）、
  `_HISTORY_TOKEN_RE = re.compile(r"\d{4}_[a-z0-9_]+")`（宽口径）与
  `if len(parts) < 2:` 后的静默 `return`。
  ⑦ 基线：后端全量 **1057 passed** / 前端 **75 tests**（`afe4907`；交付时以 `--collect-only`
  实取为准）；业务表 **23 张**、head `0026_recitation_source` 本票不变。

- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 守卫强度 = 形态断言三条**（P1 定案）：
     ① 被管文档的**当前指引段**里凡出现 `v\d+\.\d+\.\d+`，**同段必须含自查命令**
     `git describe --tags`；② **禁止未来式锁标签句**——正则 `等 \`v[0-9.]+\` 打出来`；
     ③ **禁止把旧标签当现行指引**——正则 `现在请跟 \`v0\.[1-7]`。
     **明确不写**"文档版本号 == git 实取最新标签"的断言：`actions/checkout` 默认不拉 tags
     （CI 必假红），本地跑 git 又踩 dubious ownership 假红族——值正确性由自查命令 + 审核方
     人工对账兜底。
  2. **R1 作用面与豁免清单**（决策人认可）：守卫只管 `docs/deploy/from-zero.md` 与
     `docs/deploy/docker.md` 的**当前指引**内容。**豁免清单（不得被守卫判红，也不得被施工方改写）**：
     `CHANGELOG.md`、`docs/deploy/upgrade-v0.5.0.md`、`docs/STATUS.md` 交付区历史 bullet 与
     §10 历史行、`TICKETS.md` 各票正文历史句。理由：历史条目按 §8 纪律只加括注/删除线留痕，
     若守卫逼它们"归零"，就会反向制造改写历史的压力。
  3. **R2 装软件步骤**（P2 定案）：第 1 步改为「检查 → 安装 → 验证」三段式，覆盖四项，
     每项给 `winget install --id <ID> -e --source winget` + 官网兜底链接 + 装完验证命令 +
     **"装完必须重开终端"**提示：Git（`Git.Git`）、Docker Desktop（`Docker.DockerDesktop`）、
     Python 3.12（`Python.Python.3.12`，勾 Add to PATH）、Node LTS（`OpenJS.NodeJS.LTS`）。
     Docker Desktop 额外写：WSL2 后端、**虚拟化检查方法**（任务管理器 → 性能 → CPU →
     "虚拟化：已启用"；**只给查法，BIOS 改法不写**）、daemon 就绪判断（`docker ps` 不报
     `dockerDesktopLinuxEngine`）。Node 标注**仅构建期需要**并给免 Node 路径（他机构建后拷
     `wengu-web\dist`）。`docker.md` 补一行与 from-zero **字面一致**的 Docker Desktop 安装命令。
     `netsh` 保留段检查保留原位不删。
  4. **R3 STATUS 发布句更新**（P3 定案）：三处 v0.7.0 句**只加时间性括注**，原句一字不动——
     括注内容含 `v0.8.0` + `afe4907` + 发布日期；本票同时把"发布/打标签这类审核方侧动作也要
     走留痕"写进交付区 bullet 作为流程教训。
  5. **R4 守卫既有断言一字不动**：只新增，不放宽、不重写原有 5 个测试的断言（防"顺手优化"）。

- **任务**：
  A) `docs/deploy/from-zero.md`：第 1 步按 R2 重写；第 2 步两处 `v0.5.0` 表述按 R1/新事实改写为
     "跟最新标签，自查命令实取"；文末「标签现状与升级」段重写为三行结构（现行标签 `v0.8.0` →
     `afe4907` + Release 已发布 + 自查命令；打 tag/发 Release 属审核方侧动作；升级前备份纪律与
     `upgrade-v0.5.0.md` 先例保留）。
  B) `docs/deploy/docker.md`：补 R2 那句安装命令（与 A 字面一致）。
  C) `wengu-api/tests/unit/test_docs_current_state.py`：按 R1 新增断言（含作用面与豁免清单常量），
     并按 §7 第 20 条补两处豁免面（A 组口径与 E 对齐、E 组 `return` 改 assert）。
  D) 文档：`CHANGELOG.md`；`docs/STATUS.md`（头部三行 + 交付区新增本票 + **§1「当前待审」指针句
     翻转** + §2 Phase 5 行 + **§7 第 20 条改为"已补"** + 三处 v0.7.0 括注）；`TICKETS.md` 状态行；
     本文件投单块与交付后补记。

- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；不写会漂的行号与计数）**：
  1. 零代码改动：`app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、`scripts/**`、
     `deploy-local.ps1`、`run-trial.ps1`、`README.md` diff 全空；零迁移（head 0026、业务表 23 张、
     `test_migrations.py` 未改仍绿）。
  2. `from-zero.md` 第 1 步含**四个**软件项的 `winget --id` 命令（`Git.Git` /
     `Docker.DockerDesktop` / `Python.Python.3.12` / `OpenJS.NodeJS.LTS` 逐字面）、验证命令、
     "重开终端"提示、虚拟化检查方法、daemon 就绪判断、免 Node 路径；`netsh` 保留段仍在。
  3. `from-zero.md` 三处 `v0.5.0` 时代表述已按新事实改写，且全文**不含**"等 `vX.Y.Z` 打出来"
     与"现在请跟 `v0.5.0`"两类句；现行标签句为 `v0.8.0` 且同段含 `git describe --tags`。
  4. `docker.md` 的 Docker Desktop 安装命令与 `from-zero.md` **字面完全一致**（不出现第二种写法）。
  5. STATUS 三处 v0.7.0 句各含新括注（`v0.8.0` + `afe4907` + 日期），且原句
     `9bbcb6b` 子串**逐处仍在**（历史未改写）。
  6. 守卫新增断言逐条附"能红"证据：删自查命令 → 红；塞未来式句 → 红；塞"现在请跟 `v0.5.0`" → 红；
     把 `Git.Git` 写成 `Git.git` → 红；删任一软件项 → 红。
  7. §7 第 20 条两处豁免面已补并各附一条红→绿证据：构造"续行伪造 revision"样例补前放行、
     补后抓得住；构造 `len(parts) < 2` 输入补前静默 `return`、补后必失败。
  8. 守卫原有 5 个测试的断言一字未动仍绿；**豁免清单内文件未被改写**（`CHANGELOG.md`、
     `upgrade-v0.5.0.md`、STATUS 历史 bullet、TICKETS 历史句 diff 为空或仅加括注）。
  9. 全量 `pytest -q` = 开工基线（`--collect-only` 实取，现值 1057）+ 本票新增条数；
     `ruff check --no-cache .` 全仓绿；EOL 守卫绿。
  10. 交付时贴**限定作用面**的普查命令实际输出（**第 43 次卡面缺陷就地修正**：原写法扫
       `docs README.md *.md` 全仓，会命中卡面正文与投单块自身对这些字符串的禁令引用，
       永远非 0，与 R1"只管两份受管文档"自相矛盾）：
       `grep -n "等 \`v[0-9.]\+\` 打出来\|现在请跟 \`v0\.[1-7]" docs/deploy/from-zero.md docs/deploy/docker.md`
       命中必须为 **0**；豁免文件（`CHANGELOG.md`、`upgrade-v0.5.0.md`、STATUS 历史句、
       TICKETS 卡面正文）不在普查范围内，其历史文本按 §8 纪律只加括注、不改写。
  11. 文档四件套（CHANGELOG / STATUS 上述各处 / TICKETS 状态行 / build-plan 补记）与实跑一致。
  - **【人工评审步骤】（交付要求，非断言——文档可读性无自动面）**：审核方通读 `from-zero.md`
     全文，对照本会话真跑过的命令逐步核（尤其 winget ID 是否可执行、免 Node 路径是否说清、
     形态 A/B 数据目录是否仍分明）。

- **蕴含自检（已按 §8 三条自检逐条纸面推演；推不出的立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | 把"等 `v0.9.0` 打出来再锁标签"塞回 from-zero | 红 | R1② | 未来式正则命中 |
  | 2 | 把"现在请跟 `v0.5.0`"塞回 from-zero | 红 | R1③ | 旧标签正则命中 |
  | 3 | 段落保留 `v0.8.0` 但删掉 `git describe --tags` | 红 | R1① | 存在性先断该段确有 `vX.Y.Z`，再断命令必在 |
  | 4 | 自查命令改写成 `git tag -l` | 红 | R1① 字面钉死 | 守卫按字面串断言 |
  | 5 | 第 1 步删掉 Python 安装项 | 红 | R2 + DoD 2 逐项存在性 | 四项各一条断言 |
  | 6 | `Git.Git` 写成 `Git.git` | 红 | R2 ID 字面集合 | 断言四个 ID 字面值 |
  | 7 | 免 Node 路径说明被删 | 红 | R2 + DoD 2 | 存在性断言 |
  | 8 | `docker.md` 与 from-zero 的安装命令写成两种 | 红 | R2 末段 + DoD 4 | 断言两处子串完全相等 |
  | 9 | 把 STATUS 的 v0.7.0 原句直接改成 v0.8.0（改写历史） | 红 | R3 + §8 历史条目纪律 | 断言 `9bbcb6b` 子串仍在 |
  | 10 | 只给三处中的两处加括注 | 红 | DoD 5 逐处 | 三处各一条断言（防空集） |
  | 11 | §7 第 20 条豁免面未补 | 红 | DoD 7 | 续行伪造名与 `len(parts) < 2` 两类构造样例必被抓住 |
  | 12 | 〔**不列靶**〕"文档版本号 == git 实取最新标签" | — | **§8 ③ 兜底 + CI 事实**：checkout 默认不拉 tags、本地 git 又踩 dubious ownership，写这条必假红或恒绿 | 明确不写；由自查命令 + 人工对账兜底 |
  | 13 | 〔**不列靶**〕"步骤是否好读/傻瓜级" | — | 无自动化面 | 进【人工评审步骤】，审核方通读 |

  空集自检：靶 3/4 前先断该段至少出现一个 `v\d+\.\d+\.\d+`；靶 5/6/7 逐项存在性；靶 10 三处位置
  逐一断言，防"只有一处存在导致另两处恒真"。

- **必改清单**（共 **7 个文件**）：`docs/deploy/from-zero.md` / `docs/deploy/docker.md` /
  `wengu-api/tests/unit/test_docs_current_state.py` / `CHANGELOG.md` / `docs/STATUS.md`（头部三行 +
  交付区新增本票 + **§1「当前待审」指针句翻转** + §2 Phase 5 行 + **§7 第 20 条状态改"已补"** +
  三处 v0.7.0 括注）/ `TICKETS.md`（本票状态行）/ `docs/tooling/qoder-build-plan.md`（投单块 + 补记）。
  **明确不改**：`app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、`scripts/**`、
  `deploy-local.ps1`、`run-trial.ps1`、`README.md`（普查无版本声称）、`目录结构.md`（无新增文件）、
  以及 R1 豁免清单内的历史文本。

- **禁止**：放宽或重写守卫原有 5 个测试的断言（R4）；把豁免清单内文件"为了指标归零"改写
  （CHANGELOG / `upgrade-v0.5.0.md` / STATUS 历史 bullet）；给守卫加 `subprocess` 跑 git
  （CI 与沙箱双重假红源）；新增第三种"版本号来源"写法（一律以 `git describe --tags` 自查为口径）；
  在本票动生产代码、加依赖、改迁移、改部署脚本；把文档可读性写成自动靶；`--skip` / `xfail`；
  测试里 subprocess 跑 git / alembic / npm。

- **残留风险（交付时如实报告）**：
  - 形态守卫只保证"写死值配了自查钩子"，**不保证值本身正确**——值由审核方人工对账 + CI 复核，
    这是 R1 的已知取舍，不得在文档里宣称守卫能防版本漂移。
  - `winget` 在极老 Windows 10 上可能不可用（本票面向 Win11 试用机）；文档已给官网兜底链接，
    不为 Win10 另开分支。
  - BIOS 虚拟化只给检查方法不给改法（厂商差异大），若试用中卡在这步再议专门文档。
  - 本票不改 `from-zero.md` 里"标签现状"的历史成因叙述（为何曾跟 main），只更新其现行结论。

- **投单纪律**：`git fetch origin; git switch -c feat/p5-21-deploy-docs-align origin/main`；一票一
  PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前 `git diff --name-only`
  核对并贴清单（越界即停，**白名单是 7 个文件**）；交付贴十一条 DoD 运行态输出、蕴含表 1–11 各
  RED→GREEN、第 12/13 条"不列靶"的理由复述、普查命令实际输出、【人工评审步骤】的审核方结论；
  单列「审核方需复核的点」；卡面与盘上不符时以盘上为准并上报，不要硬凑。

### P5-22 发布现状对账 v0.9.0 + 文档当前态守卫改为"从 CHANGELOG 派生现行版本"（纯文档 + 一个测试文件；零生产代码、零迁移、零新依赖）

- **状态**：**已合并**（2026-12-02 出卡、同日交付并合并：**PR #88 → main `0efacdfe`**，squash；
  交付 commit `6dbb5a2` + 审核方事实修正折入 `18c7756`；CI 三 job 全绿；合并树与分支树同为
  `8e423f0`，远端分支已删并 `ls-remote` 复核。五条口径由决策人拍板：**P1** 现行版本由守卫从 `CHANGELOG.md`
  自上而下第一个 `## [x.y.z] - YYYY-MM-DD` 小节派生；**P2** SHA/日期不派生，改格式断言 + 保留
  自查命令同段要求；**P3** 旧标签指引禁令扩面到"非派生现行版本一律算旧指引"；**P4** STATUS 三处
  历史发布句不追改、守卫去掉对 `v0.8.0`/`afe4907` 的硬编码，另加头部现状句断言；**P5** 元守卫
  禁止把派生改回写死。蕴含自检 12 条有牙靶 + 2 条 ③ 兜底不列靶，见下表与投单块。
  交付复验：施工方 12 靶全 RED→GREEN（每条靶各自见红，字节还原 SHA-256 一致）；审核方 5 探针换靶
  ——非现行段插旧指引 红、`current` 赋常量 红、小节夹位 红、合法但错误的提交号 **绿**（设计边界）、
  `agent-ops.md` 写旧指引 **绿**（**覆盖面外**，已登 `docs/STATUS.md` §7 第 30 条留账）；
  审核方实跑文档守卫 12 passed、静态守卫 8 + 英文 README 7 = 15 passed、`--collect-only` 1072、
  `ruff` 全仓绿、CHANGELOG 四个钉住串计数仍 `[4, 1, 1, 1]`、明确不改面 diff 全空。
  折入 `18c7756` 为审核方指出的事实修正（CHANGELOG `[0.9.0]` 定版说明的标签点原写重打前的
  `cc9437b`，改为 `94b9a45` 并把旧值以括注保留）。**另记第 45 次卡面缺陷（审核方，复发）**：
  本卡任务 C 未要求"STATUS 交付区新增本票条目"，留痕时无处可写、由审核方补——
  见 `docs/STATUS.md` §7 第 30 条与 §8 的 P5-15 补严条款。）
- **需求出处**：v0.9.0 发布动作本身暴露的两件事——① 发布后 `docs/deploy/from-zero.md` 与
  `docs/STATUS.md` 头部仍写"现行标签 `v0.8.0` → `afe4907`"，属**过实的现状句**；② 这两处被
  `wengu-api/tests/unit/test_docs_current_state.py` 用**字面量硬编码**钉住，导致"改文档必红守卫、
  改守卫要动测试"，即**每发布一次就得改一次守卫**。出处另有 `docs/STATUS.md` §7 第 29 条
  （2026-12-02 立的发布定版纪律）——本票是那条纪律的第二代病灶：写死值不随发布自更新。
- **依赖**：P5-21（PR #85 → `d0e8330`，本票改的就是它新增的那两处硬编码断言）；P4-7（PR #87 →
  `762f6fb`）；v0.9.0 已发布（annotated tag 对象 `d4f2dd8` → commit `94b9a45`；GitHub Release
  id `465662934`，`published_at = 2026-12-02T00:52:39Z`，资产 0 个，正文 4553 字符经服务端逐字比对）。
  **本票性质**：纯文档 + 一个测试文件；零生产代码、零迁移、零新依赖、零前端改动、零 API 契约改动。
- **盘上实读（2026-12-02 审核方 python 实取，写断言逐字以此为准；行号只作定位不作断言）**：
  ① `wengu-api/tests/unit/test_docs_current_state.py` 共 245 行、**9 个 `def test_`**。常量与规则：
  `MANAGED_DEPLOY_DOCS = ("docs/deploy/from-zero.md", "docs/deploy/docker.md")`；
  `HISTORY_EXEMPT_PATHS` 含 `CHANGELOG.md` / `docs/deploy/upgrade-v0.5.0.md` / `docs/STATUS.md` /
  `TICKETS.md`；`_VERSION_RE = r"v\d+\.\d+\.\d+"`；`_TAG_SELF_CHECK = "git describe --tags"`；
  `_FUTURE_LOCK_RE = r"等 \`v[0-9.]+\` 打出来"`；**`_OLD_TAG_GUIDANCE_RE = r"现在请跟 \`v0\.[1-7]"`
  ——覆盖面不含 `v0.8`/`v0.9`，即"现在请跟 `v0.8.0`"这类过时指引现在抓不到**（本票要修的洞）；
  `_RELEASE_ANCHOR_RE` 钉 `v0.7.0 已发布**（2026-11-17，tag→`9bbcb6b`）`。
  ② 两处硬编码：`test_managed_deploy_guidance_has_tag_self_check` 末尾
  `assert "`v0.8.0`" in current and "`afe4907`" in current`；
  `test_status_release_annotations_keep_history` 对三行历史句要求
  `for literal in ("v0.8.0", "afe4907", "2026-11-30")`。
  ③ `CHANGELOG.md` 小节序列：`## [Unreleased]` → **`## [0.9.0] - 2026-12-02`** → `## [0.6.0] -
  2026-11-05` → `0.5.0` → `0.4.0` → `0.3.0` → `0.2.0` → `0.1.0` → `0.0.0`；**没有 `[0.7.0]` 与
  `[0.8.0]` 小节**（历史漂移，其条目已归入 `[0.9.0]`，不追改拆分）。全文件版本串 11 处。
  ④ `docs/deploy/from-zero.md`「标签现状与升级」段现为三条：`- 现行标签：`v0.8.0` → `afe4907`；
  GitHub Release 已发布（2026-11-30）。`、`- 打 tag / 发 Release 属审核方侧动作……`、
  `- 自查：`git fetch --tags origin` 后跑 `git describe --tags`；升级前先做第 4 步备份（历史成因：
  `v0.5.0` 后曾有四张票未进标签而临时跟 main，现已由 `v0.8.0` 收口；`0019` DROP 表先例见
  `upgrade-v0.5.0.md`）`。该文件版本串共 2 处；**`docs/deploy/docker.md` 版本串 0 处**（本票不改它）。
  ⑤ `docs/STATUS.md` 版本串 14 处；其中匹配 `_RELEASE_ANCHOR_RE` 的**恰好 3 行**（交付区、
  §2 路线表 Phase 5 行、§3-5 工单表 P5-5 行），每行都带"（截至 2026-11-30：`v0.8.0` 已发布，
  tag→`afe4907`）"时间性括注；**头部基线行末句"现行已发布标签仍为 `v0.8.0` → `afe4907`"是现状句**，
  本票要翻正的唯一一处"现行"表述。
  ⑥ 基线（交付时一律实取为准）：后端 `--collect-only` **1069 collected** / 全量 **1069 passed**、
  前端 `node --test` **92 tests / 0 fail**、`ruff check --no-cache .` 全仓绿、
  `test_repo_eol.py` 6 passed、`test_deploy_scripts_static.py` 8 passed；
  Alembic head `0026_recitation_source`、业务表 **23 张**。
- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 派生而非写死**：守卫新增派生函数，从 `CHANGELOG.md` 取**自上而下第一个**匹配
     `^## \[(\d+\.\d+\.\d+)\] - (\d{4}-\d{2}-\d{2})$` 的小节，得到现行版本 `vX.Y.Z`；
     必须配**存在性断言**（一个都取不到即红，防"凡出现 X 必须 == Y"的空集恒真）。
     现行版本断言改为：`from-zero.md`「标签现状与升级」段必须含派生的 `` `vX.Y.Z` `` 反引号字面，
     且同段含 `_TAG_SELF_CHECK`。**守卫源码内不得再出现 `"v0.8.0"` / `"afe4907"` 作为现行标签断言**
     （R5 元守卫）。
  2. **R2 位置与格式**：① 派生小节必须**紧跟在 `## [Unreleased]` 之后**（顺序断言，防有人把新版本
     小节插到文件中间）；② 现行标签句里的提交号做**格式断言**——匹配 `` → `([0-9a-f]{7,40})` ``，
     不钉具体值（CHANGELOG 里没有 SHA，钉不了）；③ 日期同样不派生，由文档自述。
  3. **R3 旧指引禁令扩面**：`_OLD_TAG_GUIDANCE_RE` 改为"凡出现 `现在请跟 \`vX.Y.Z\``，其值必须等于
     派生现行版本，否则红"；`_FUTURE_LOCK_RE`（未来式锁标签句）保持原样继续生效。
  4. **R4 历史句不追改**：STATUS 三处 v0.7.0 发布句**一个字不改**；守卫对它们只保留两条断言——
     匹配行数**恰为 3**、每行含 `9bbcb6b`；**删除**对 `v0.8.0`/`afe4907`/`2026-11-30` 的硬编码要求。
     另加一条：STATUS 头部基线行的"现行已发布标签"句必须含派生现行版本（现状句对账）。
  5. **R5 元守卫**：新增断言读取守卫自身源码，禁止再出现"把现行版本写死"的形态——具体为源码中
     不得含 `` "`v0.8.0`" in current `` 这类字面断言，也不得含 `("v0.8.0", "afe4907", "2026-11-30")`
     这个三元组；派生函数必须被现行标签断言实际调用（调用点存在性）。
  6. **R6 文档同步范围**：只翻正"现行"表述——`from-zero.md` 标签现状段第一条改为现行 `v0.9.0`
     → `94b9a45`、GitHub Release 已发布（2026-12-02），历史成因句保留原样（不删 `v0.5.0`/`v0.8.0`
     那段来历）；STATUS 头部基线行末句同步；`CHANGELOG.md` 本票条目、`TICKETS.md` 本卡状态行、
     `docs/tooling/qoder-build-plan.md` 投单块与交付补记。**`DEPLOY.md` 不得引入任何版本号**
     （它通篇不写版本、靠 `git describe --tags` 自取，且不在 `MANAGED_DEPLOY_DOCS` 内，写了守卫也看不见）。
- **任务**：
  A) `wengu-api/tests/unit/test_docs_current_state.py`：加派生函数 + 位置断言 + 格式断言 +
     旧指引扩面 + STATUS 现状句断言 + 元守卫；按 R4 删两处硬编码；其余 7 个既有测试的断言
     一字不动（尤其 `test_history_literals_not_rewritten` 的四个计数、
     `test_from_zero_install_steps_cover_four_tools` 的四个 winget ID、
     `test_docker_install_command_matches_from_zero`、§4.8/§5.2 锚点与迁移 head 派生）。
  B) `docs/deploy/from-zero.md`：标签现状段"现行"行翻正（含自查命令同段），历史成因句保留。
  C) `docs/STATUS.md`：头部基线行"现行已发布标签"句翻正；§7 追加一条（发布纪律第二代病灶：
     写死值改为派生，今后发布不再需要改守卫）；交付区新增本票条目由合并留痕回填。
  D) `CHANGELOG.md` / `TICKETS.md` / `docs/tooling/qoder-build-plan.md`：本票条目、状态行、投单块与补记。
  E) 交付前自查：`git grep -n "v0\.8\.0\|afe4907" -- wengu-api/tests` 的剩余命中**必须只出现在
     历史句/元守卫的禁止清单字面里**，不得作为现行标签断言。
- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；不写会漂的行号与计数）**：
  1. 零生产改动：`wengu-api/app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、
     两份 `.ps1`、`scripts/**`、`docker-compose.yml`、`Dockerfile`、`README*.md`、`目录结构.md`、
     `DEPLOY.md`、`docs/deploy/docker.md`、`docs/deploy/backup-restore.md`、
     `docs/deploy/mobile-access.md`、`transcribe/**`、`docs/templates/**` diff 全空；
     零迁移（head `0026_recitation_source`、23 张表、`test_migrations.py` 未改仍绿）；
     后端条数 = 开工基线（实取）+ 本票新增，前端 `node --test` 条数不变。
  2. 派生生效：守卫从 CHANGELOG 取到的现行版本 == 文档现行标签句里的版本；且**存在性断言**
     在"CHANGELOG 无任何定版小节"时必红（附构造样例证据）。
  3. 位置断言生效：把新版本小节挪到 `[Unreleased]` 之前或文件中部 → 红。
  4. 格式断言生效：现行标签句的提交号写成非十六进制或长度越界（如 `xyz1234`、`abc`）→ 红；
     写成合法 7–40 位十六进制 → 绿。
  5. 旧指引扩面生效：文档出现"现在请跟 `v0.8.0`"（非现行）→ 红；出现"现在请跟"派生现行版本 → 绿；
     出现"等 `v0.10.0` 打出来"→ 红（`_FUTURE_LOCK_RE` 未被削弱）。
  6. STATUS 现状句生效：头部"现行已发布标签"句若仍写非派生版本 → 红；三处 v0.7.0 历史句
     删一行（变 2）或改写 `9bbcb6b` → 红；历史句其余部分一字未动。
  7. 元守卫生效：把派生改回写死 `"v0.8.0"`（或恢复三元组 `("v0.8.0", "afe4907", "2026-11-30")`）
     → 红；派生函数定义存在但未被调用 → 红（调用点存在性）。
  8. 既有断言零回归：`test_history_literals_not_rewritten` 四个钉住串计数仍 `[4, 1, 1, 1]`；
     四个 winget ID 命令、`_DOCKER_INSTALL_COMMAND` 两处子串相等、§4.8/§5.2 锚点句、
     迁移 head 与表数派生——**全部未改且仍绿**。
  9. 文档与实跑一致：`from-zero.md` 现行句、STATUS 头部、CHANGELOG 本票条目、TICKETS 状态行、
     build-plan 补记五处对 v0.9.0 的表述与 GitHub 服务端事实一致（Release id `465662934`、
     tag 对象 `d4f2dd8` → commit `94b9a45`）。
  10. 全量 `pytest -q` = 开工基线（实取 1069）+ 本票新增；`ruff check --no-cache .` 全仓绿；
      `test_repo_eol.py` 绿；`test_deploy_scripts_static.py` 8 passed 不受牵连。
  11. 改动文件 LF / UTF-8 / 无 BOM（`.ps1` 未动）；`git grep -n "v0\.8\.0\|afe4907" --
      wengu-api/tests` 剩余命中逐条解释（只许是历史句引用或元守卫禁止清单）。
  12. 交付贴十二条 DoD 运行态输出 + 蕴含表 1–12 各 RED→GREEN + 第 13/14 条不列靶理由复述 +
      单列「审核方需复核的点」；**不得只报"整套测试红"，每条靶要各自见红**（外部脚本法 +
      字节还原 SHA-256 一致）。
  - **【人工评审步骤】（交付要求，非断言）**：审核方通读 `from-zero.md` 标签现状段与 STATUS 头部，
    核三件事：现行版本/提交号/Release 日期与 GitHub 服务端一致；历史成因句未被顺手删除；
    派生逻辑读起来可维护（不是又一层写死）。
- **蕴含自检（已按 §8 三条自检逐条纸面推演；推不出就立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | CHANGELOG 最新小节改 `[0.9.1]`，文档不动 | 红 | R1 派生 + DoD 2 | 派生值与文档现行句不等 |
  | 2 | 文档现行句写 `v0.8.0`，CHANGELOG 仍 `[0.9.0]` | 红 | R1 + DoD 2 | 同上，反向 |
  | 3 | 现行段删 `git describe --tags` | 红 | R1 + P5-21 既有规则 | 自查命令同段断言失败 |
  | 4 | 提交号写 `xyz1234` | 红 | R2 格式断言 + DoD 4 | 十六进制/长度不匹配 |
  | 5 | 文档写"现在请跟 `v0.8.0`" | 红 | R3 扩面 + DoD 5 | 非派生现行版本即旧指引 |
  | 6 | 文档写"等 `v0.10.0` 打出来再锁标签" | 红 | `_FUTURE_LOCK_RE` 未削弱 + DoD 5 | 既有禁令直接命中 |
  | 7 | STATUS 头部现行句仍写 `v0.8.0` | 红 | R4 + DoD 6 | 现状句断言失败 |
  | 8 | STATUS 三处历史句删掉一处 | 红 | R4 行数恰 3 + DoD 6 | 计数断言失败 |
  | 9 | 历史句里 `9bbcb6b` 被改写 | 红 | R4 不追改 + DoD 6 | 既有断言失败 |
  | 10 | 派生改回写死 `"v0.8.0"` | 红 | R5 元守卫 + DoD 7 | 源码禁止清单命中 |
  | 11 | 派生函数定义留着但没被调用 | 红 | R5 调用点存在性 + DoD 7 | 存在性断言失败 |
  | 12 | 顺手把 `test_history_literals_not_rewritten` 或 winget 四 ID 改掉 | 红 | 禁止项 + DoD 8 | 既有断言失败（本票不许动它们） |
  | 13 | 〔**不列靶**〕"文档读起来是否清楚、历史成因该不该留" | — | **§8 ③ 兜底**：无可自动化面，写成断言即主观 | 进【人工评审步骤】 |
  | 14 | 〔**不列靶**〕"GitHub Release 页面/tag 指向是否正确" | — | **§8 ③ 兜底 + 外部系统事实**：测试不得联网/subprocess 跑 git；服务端复核由审核方执行（已复核） | 不写自动靶，DoD 9 只要求文档表述与之一致 |

  空集自检：靶 2 配"CHANGELOG 至少有一个定版小节"的存在性断言；靶 11 用调用点存在性；
  靶 8 用"恰为 3 行"而非"至少 1 行"。
  兜底自检：R1 的派生值来自 CHANGELOG，而 CHANGELOG 本身由人工维护——若有人只改文档不改
  CHANGELOG，靶 2 会红（不会静默）；若有人把 CHANGELOG 小节标题写错格式（如 `## [v0.9.0]`），
  派生取不到 → 存在性断言红，不会恒绿。
- **必改清单**（共 **6 个文件**）：`wengu-api/tests/unit/test_docs_current_state.py` /
  `docs/deploy/from-zero.md` / `docs/STATUS.md` / `CHANGELOG.md` / `TICKETS.md` /
  `docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、
  `deploy-local.ps1`、`run-trial.ps1`、`scripts/**`、`docker-compose.yml`、`Dockerfile`、
  `README.md`、`README-en.md`、`目录结构.md`、**`DEPLOY.md`**、`docs/deploy/docker.md`、
  `docs/deploy/backup-restore.md`、`docs/deploy/mobile-access.md`、`docs/deploy/agent-ops.md`、
  `docs/deploy/upgrade-v0.5.0.md`、`transcribe/**`、`docs/templates/**`、
  `test_repo_eol.py`、`test_deploy_scripts_static.py`、`test_migrations.py`。
- **禁止**：在守卫里把现行版本写死（R5）；改动 `test_history_literals_not_rewritten` 四个钉住串
  计数、四个 winget `--id` 命令、`_DOCKER_INSTALL_COMMAND` 两处子串相等、§4.8/§5.2 锚点句、
  迁移 head 派生；删除或改写 STATUS 三处 v0.7.0 历史发布句与 `from-zero.md` 历史成因句；
  在 `DEPLOY.md` 引入版本号（该文件纪律是通篇不写版本、靠自查命令自取）；
  给 `docs/deploy/docker.md` 新增版本段（现 0 处，加了就要另立自查同段规则，属扩面）；
  测试里 subprocess 跑 git / 联网读 GitHub API / 执行 alembic；把派生写成"取语义最大"
  却不加位置断言（两者都要，见 R2①）；`--skip` / `xfail`；动生产代码或加依赖。
- **残留风险（交付时如实报告）**：
  - **提交号与 Release 日期不派生**（CHANGELOG 里没有 SHA），守卫只能做格式断言；写错真实值仍会绿。
    兜底 = §7 第 29 条发布纪律 + 审核方每次发布后服务端复核（本次已复核：Release id `465662934`、
    tag `d4f2dd8` → `94b9a45`、正文 4553 字符逐字一致）。文档里不得宣称"守卫能防住发布事实写错"。
  - 派生取"自上而下第一个小节"，若有人把新小节插错位置，靠 R2① 位置断言兜；若 CHANGELOG 出现
    两个并列最新小节，取第一个——不做语义比较，避免又一层复杂度。
  - `v0.7.0`/`v0.8.0` 无定版小节的历史漂移保留在 `[0.9.0]` 内，不追改；派生只看最新小节，不受影响。
  - 本票不修 §7 第 25 条端口隐患、不做 Release 自动化、不改 `AGENTS.md`（第 29 条纪律是否进
    AGENTS 另议）。
- **投单纪律**：`git fetch origin; git switch -c feat/p5-22-release-state-derive origin/main`
  （**基线按 origin/main 实取，卡面与交付报告都不写死 main 的提交 SHA**，见 §7 第 29 条防自漂口径）；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对并贴清单（越界即停，**白名单 6 个文件**）；交付贴十二条 DoD 运行态
  输出、蕴含表 1–12 各 RED→GREEN（**每条靶各自见红，不接受"整包测试红"当证据**）、
  第 13/14 条不列靶理由复述、`git grep` 剩余命中逐条解释、字节还原 SHA-256 一致；
  单列「审核方需复核的点」；卡面与盘上不符时以盘上为准并上报，不要硬凑。

### P5-23 部署指引禁令扫描面扩到 agent-ops.md 与 DEPLOY.md（纯守卫；零生产代码、零迁移、零文档正文改动）

- **状态**：**已合并**（2026-12-02 出卡、同日交付并合并：**PR #89 → main `1890a4f`**，squash；
  交付 commit `89957c3` + 审核方 R2 空档自证折入 `84042e7`；基线实取 `origin/main` = `c47aac1`；
  CI 三 job 全绿（api 5m46s / web 19s / transcribe 7s）；合并树与分支树同为 `c4c9dd1`，
  远端分支已删并 `ls-remote` 复核。四条口径由决策人拍板：**P1** 扫描面取四份部署指引；
  **P2** 另立 `GUIDANCE_SCOPE_DOCS` 常量并把旧指引检查提为独立测试，不塞进 `MANAGED_DEPLOY_DOCS`；
  **P3** 新测试自带范围存在性 + 实际读取断言 + 反向对照；**P4** 未来式锁标签禁令一并并入同一循环。
  蕴含自检 7 条有牙靶 + 2 条 ③ 兜底不列靶，见下表与投单块。
  交付复验：施工方 7 靶各自 RED→GREEN（字节还原 SHA-256 一致）；审核方实跑守卫 **13 passed**、
  `--collect-only` **1073 collected**、静态 8 + 英文 README 7 = 15 passed、`ruff` 全仓绿、
  前端 `node --test` **92/0**、CHANGELOG 四个钉住串仍 `[4, 1, 1, 1]`、四份部署指引正文与其余
  12 个测试逐行证明未动；审核方 4 探针换靶——整段删两条禁令 红、只注释一条 红、缩进破坏 红、
  **把自证块本身删掉 绿**（源码级自证的固有天花板，非返工点）。
  **记审核方两笔**：第 46 次卡面缺陷（R2 有"不许两边都删"这句纪律却无可证伪断言，折入 `84042e7`
  补源码级自证）；第 47 次指示缺陷（审核方给的自证三行实测恒绿——切片到文件末尾把自证字面量
  也包了进去，由施工方跑破坏态发现并收窄）。新纪律出处见 `docs/STATUS.md` §7 第 31 条：
  凡自证 / 元断言，出卡或出指示时必须自带"在什么变异下必须红"，且审核方先自跑一遍。）
- **需求出处**：P5-22 交付时施工方在「审核方需复核的点」自报覆盖面边界，审核方以探针独立确认——
  在 `docs/deploy/agent-ops.md` 插入"现在请跟 `v0.8.0`"后，`test_docs_current_state.py` 全绿
  （**探针⑤ GREEN = 覆盖面外**）。该文件是给豆包 / 千问办公 / WorkBuddy / Codex 等 agent 的
  **运维真源**，其中若出现旧标签指引会被 agent 当指令照抄，后果比 `docker.md` 写错更直接。
  留账已登 `docs/STATUS.md` §7 第 30 条，本票即其结案票。
- **依赖**：P5-22（PR #88 → `0efacdfe`，本票把它的 `_OLD_GUIDANCE_RE` 检查从两份被管文档扩到四份）；
  P5-21（PR #85 → `d0e8330`，`MANAGED_DEPLOY_DOCS` 与自查同段规则的出处）。
  **本票性质**：只改一个测试文件 + 治理文档留痕；**不改任何部署指引正文**（四份文档现在都干净）。
- **盘上实读（2026-12-02 审核方 python 实取，写断言逐字以此为准）**：
  ① `wengu-api/tests/unit/test_docs_current_state.py` 现有 **12 个测试**、全量 collect
  **1072 tests**；常量 `MANAGED_DEPLOY_DOCS = ("docs/deploy/from-zero.md", "docs/deploy/docker.md")`；
  `_OLD_GUIDANCE_RE = r"现在请跟 \`v(\d+\.\d+\.\d+)\`"` 与 `_FUTURE_LOCK_RE` 的检查目前
  **嵌在** `test_managed_deploy_guidance_has_tag_self_check` 遍历 `MANAGED_DEPLOY_DOCS` 的循环里。
  ② 四份文档现状（禁令相关）：`agent-ops.md` 版本串 0、"现在请跟" 0、未来式 0、
  `git describe --tags` 2 处、**不含** `winget install --id Docker.DockerDesktop -e --source winget`；
  `DEPLOY.md` 版本串 0、"现在请跟" 0、未来式 0、`git describe --tags` 1 处、**含**该 Docker 安装命令；
  `from-zero.md` 版本串 5 处（现行标签句 + 历史成因句）、`docker.md` 版本串 0。
  ③ **为什么必须另立常量（实测）**：`test_docker_install_command_matches_from_zero` 遍历
  `MANAGED_DEPLOY_DOCS` 要求每份都含那条 Docker 安装命令；把 `agent-ops.md` 加进
  `MANAGED_DEPLOY_DOCS` 会让它立刻红（见 ② 的不含）。
  ④ `HISTORY_EXEMPT_PATHS` 含 `CHANGELOG.md` / `upgrade-v0.5.0.md` / `STATUS.md` / `TICKETS.md`；
  新常量与它必须无交集（沿用既有那条断言的同一手法）。
  ⑤ 基线（交付时一律实取）：后端 collect **1072**、`test_docs_current_state.py` **12 passed**、
  静态守卫 8 passed、EOL 6 passed、前端 `node --test` **92 tests / 0 fail**、
  Alembic head `0026_recitation_source`、业务表 23 张。
- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 新常量**：`GUIDANCE_SCOPE_DOCS = MANAGED_DEPLOY_DOCS + ("docs/deploy/agent-ops.md", "DEPLOY.md")`，
     顺序固定、元组类型；**禁止**改动 `MANAGED_DEPLOY_DOCS` 本身（动它会连带 Docker 安装命令相等
     与自查同段两条既有规则扩面，属另一件事）。
  2. **R2 检查搬家而非削弱**：把"旧指引值必须等于派生现行版本"与"未来式锁标签句禁令"从
     `test_managed_deploy_guidance_has_tag_self_check` 的循环中**移出**，放进新测试
     `test_tag_guidance_rules_hold_across_guidance_scope()`，遍历 `GUIDANCE_SCOPE_DOCS`；
     原测试保留其余内容（自查同段、`version_paragraphs > 0`、现行段派生值与提交号格式断言、
     `not set(MANAGED_DEPLOY_DOCS) & HISTORY_EXEMPT_PATHS`）一字不动——覆盖面由新测试的
     **超集**接管，不得出现"两边都不查"的空档。
  3. **R3 新测试自带防空集三件**：① 断 `len(GUIDANCE_SCOPE_DOCS) == 4` 且**逐字包含**
     `"docs/deploy/agent-ops.md"` 与 `"DEPLOY.md"`（防有人把新面缩回去）；
     ② 断 `not set(GUIDANCE_SCOPE_DOCS) & HISTORY_EXEMPT_PATHS`；
     ③ 循环里对每份文档先断"读到非空文本且长度 > 200 字符"再判禁令（防"定义了循环却什么都没读"）。
  4. **R4 反向对照必配**：断"把 `现在请跟` 写成派生现行版本"这一形态**不触发**红——
     用现网四份文档当前均无该句式作为基线，另在测试里用 `_OLD_GUIDANCE_RE` 对构造串
     `f"现在请跟 \`v{current}\`"` 做匹配断言（等于现行版本 → 允许），
     对 `f"现在请跟 \`v0.8.0\`"`（非现行）做拒绝断言，证明规则不是无脑禁句式。
  5. **R5 文档正文零改动**：四份部署指引本票**不许动一个字**；若交付时发现某份确有旧指引，
     停下上报、另开文档票，不在本票顺手改。
- **任务**：
  A) `wengu-api/tests/unit/test_docs_current_state.py`：按 R1–R4 加常量与新测试、把两条禁令搬家；
     其余 11 个测试一字不动。
  B) `docs/STATUS.md`：**交付区新增本票条目（含 PR→SHA 锚点，合并留痕时回填）**——
     本条按 §7 第 30 条登记的第 45 次卡面缺陷补严要求显式写入，不得再漏；
     §7 第 30 条的"覆盖面外留账"加结案括注（指向本票）；§7 追加第 31 条（本票做了什么、
     为什么另立常量而不是扩 `MANAGED_DEPLOY_DOCS`）；头部快照行与当前待审指针句同步。
  C) `CHANGELOG.md` 本票条目、`TICKETS.md` 本卡状态行、`docs/tooling/qoder-build-plan.md`
     投单块与交付补记。
- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；不写会漂的行号与计数）**：
  1. 零改动面 diff 全空：`wengu-api/app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、
     两份 `.ps1`、`scripts/**`、compose、Dockerfile、两份 README、`目录结构.md`、
     **四份部署指引正文**（`DEPLOY.md`、`from-zero.md`、`docker.md`、`agent-ops.md`）、
     `test_repo_eol.py`、`test_deploy_scripts_static.py`、`test_migrations.py`；
     零迁移（head `0026_recitation_source`、23 表、`test_migrations.py` 未改仍绿）；
     前端 `node --test` 条数不变。
  2. 新面有牙：在 `agent-ops.md` 插入 `现在请跟 \`v0.8.0\`` → 新测试红（还原后绿）；
     在 `DEPLOY.md` 插同句 → 新测试红。**这两条是本票存在的理由**，交付必须各贴一次红。
  3. 未来式同面生效：在 `agent-ops.md` 插入 `等 \`v0.10.0\` 打出来再锁标签` → 新测试红。
  4. 反向对照：`现在请跟` 写成派生现行版本 → 不红；构造串按 R4 通过。
  5. 缩面即红：把 `GUIDANCE_SCOPE_DOCS` 改回只剩 `MANAGED_DEPLOY_DOCS` → 范围包含断言红；
     把新测试循环体清空但仍读常量 → ">200 字符"断言红。
  6. 错误做法即红（证明 R1 的必要性）：把 `docs/deploy/agent-ops.md` 加进
     `MANAGED_DEPLOY_DOCS` 而非新常量 → `test_docker_install_command_matches_from_zero` 红。
  7. 搬家不留空档：新测试存在且原测试里不再出现旧指引/未来式两条检查（防重复也防漏）；
     其余 11 个测试断言一字未动（`git diff` 逐行核对并贴出）。
  8. 全量 `pytest -q` = 开工基线（实取 1072）+ 本票新增 1 条；`ruff check --no-cache .` 全仓绿；
     `test_docs_current_state.py` 由 12 passed 变 13 passed；静态守卫 8、EOL 6 不受牵连。
  9. 改动文件 LF / UTF-8 / 无 BOM；`git grep -n "现在请跟" -- docs DEPLOY.md` 剩余命中逐条解释
     （预期为 0 处真实句式，只有守卫源码里的构造串）。
  10. 交付贴十条 DoD 运行态输出 + 蕴含表 1–7 各 RED→GREEN（**每条靶各自见红，不接受"整包红"**）
      + 第 8/9 条不列靶理由复述 + 字节还原 SHA-256 一致 + 单列「审核方需复核的点」。
- **蕴含自检（已按 §8 三条自检逐条纸面推演；推不出就立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | `agent-ops.md` 插入 `现在请跟 \`v0.8.0\`` | 红 | R1 新面 + DoD 2 | 新测试遍历四份，命中非现行值 |
  | 2 | `DEPLOY.md` 插同句 | 红 | R1 + DoD 2 | 同上（第二道新增面） |
  | 3 | `agent-ops.md` 插入未来式锁标签句 | 红 | R2 并入 + DoD 3 | `_FUTURE_LOCK_RE` 在新面同样生效 |
  | 4 | `现在请跟` 写成派生现行版本 | 绿 | R4 反向对照 | 等于 current → 允许，证明非无脑禁 |
  | 5 | `GUIDANCE_SCOPE_DOCS` 缩回两份 | 红 | R3① 范围包含断言 + DoD 5 | 缺 agent-ops / DEPLOY 字面即失败 |
  | 6 | 新测试循环体清空（只读常量不读文件） | 红 | R3③ 实际读取断言 + DoD 5 | ">200 字符"断言失败，防恒绿 |
  | 7 | 把 `agent-ops.md` 塞进 `MANAGED_DEPLOY_DOCS` | 红 | R1 禁止项 + DoD 6 | 既有 `test_docker_install_command_matches_from_zero` 直接红 |
  | 8 | 〔**不列靶**〕四份指引正文是否好读、agent 会不会照做 | — | **§8 ③ 兜底**：无可自动化面，写成断言即主观 | 进【人工评审步骤】 |
  | 9 | 〔**不列靶**〕GitHub 网页渲染 / 外部文档站同步 | — | **③ 兜底 + 外部系统事实**：测试不得联网；服务端由审核方复核 | 不写自动靶 |

  空集自检：R3① 范围长度与逐字包含、R3③ 实际读取断言，两条合起来堵"扫描面为空/循环空转"；
  DoD 7 用"原测试不再出现这两条检查"堵搬家后的双查与漏查。
  兜底自检：本票只扩禁令扫描面，**不新增派生真源**——现行版本仍唯一来自 `current_release()`；
  若有人在新测试里另写死版本号，P5-22 的元守卫（形态①②③）会红，这条要顺带验一次。
- **必改清单**（共 **5 个文件**）：`wengu-api/tests/unit/test_docs_current_state.py` /
  `docs/STATUS.md` / `CHANGELOG.md` / `TICKETS.md` / `docs/tooling/qoder-build-plan.md`。
  **明确不改**：`DEPLOY.md`、`docs/deploy/from-zero.md`、`docs/deploy/docker.md`、
  `docs/deploy/agent-ops.md`（四份正文零字改动，见 R5）、`wengu-api/app/**`、`migrations/**`、
  `requirements.txt`、`wengu-web/**`、`deploy-local.ps1`、`run-trial.ps1`、`scripts/**`、
  `docker-compose.yml`、`Dockerfile`、`README.md`、`README-en.md`、`目录结构.md`、
  `docs/deploy/backup-restore.md`、`docs/deploy/mobile-access.md`、`docs/deploy/upgrade-v0.5.0.md`、
  `transcribe/**`、`docs/templates/**`、`test_repo_eol.py`、`test_deploy_scripts_static.py`、
  `test_migrations.py`。
- **禁止**：改动 `MANAGED_DEPLOY_DOCS`（R1，连带后果见靶 7）；改任何部署指引正文；
  把两条禁令在原测试与新测试里**同时**留（重复）或**两边都删**（空档）；在新测试里写死
  版本号或日期（P5-22 元守卫会红，且属违规）；测试里 subprocess 跑 git / 联网读 GitHub /
  执行 alembic；把 `HISTORY_EXEMPT_PATHS` 缩小来"让断言通过"；`--skip` / `xfail`；
  动生产代码或加依赖。
- **残留风险（交付时如实报告）**：
  - 扫描面是**清单式**的：将来新增第五份部署指引，仍需手工加进 `GUIDANCE_SCOPE_DOCS`；
    守卫能防"漏查现有四份"，防不了"新文档没进面"。文档里不得宣称"所有部署文档都被禁令覆盖"。
  - 只禁 `现在请跟 \`vX.Y.Z\`` 与 `等 \`vX.Y\` 打出来` 两种句式；用别的措辞写旧指引
    （如"请按 v0.8 部署"）不响。这是句式禁令的固有边界，不假装能语义识别。
  - 本票不修 §7 第 25 条端口隐患、不做 Release 自动化、不把纪律写进 `AGENTS.md`。
- **投单纪律**：`git fetch origin; git switch -c feat/p5-23-guidance-scope origin/main`
  （基线实取，卡面与报告都不写死 main 的 SHA）；一票一 PR 分支冻结；中文 commit 用
  `git commit -F <仓库外 UTF-8 文件>`；提交前 `git diff --name-only` 核对并贴清单
  （越界即停，**白名单 5 个文件**）；交付贴十条 DoD 运行态输出、蕴含表 1–7 各 RED→GREEN
  （每条靶各自见红）、第 8/9 条不列靶理由复述、`git diff` 证明其余 11 个测试未动、
  字节还原 SHA-256 一致；单列「审核方需复核的点」；卡面与盘上不符时以盘上为准并上报，不要硬凑。

## Phase 6 —— 背单词数据层（2026-11-25 决策轮登记；草稿源自工作区 `vocab-drafts/` 四份文档 + 联网核实）

> 本轮只覆盖**数据层**，不含背单词前端页。依赖图：`P6-1 ∥ P6-2 → P6-3(需 P6-1) → P6-4(需 P6-2+P6-3)`。
> ~~本次只把 P6-2 落成可投的完整卡；P6-1 / P6-3 / P6-4 落骨架 + 已定口径~~
> （2026-11-26 取证轮更新：**P6-2 已合并 PR#76 → `10f731b`；P6-1 已细化为可投完整卡**——
> 上游全部重新拉取并真实探测到 commit/sha256（见下方"取证轮实测"），前置条件已消除。
> P6-3 / P6-4 仍是骨架，等 P6-1 交付后按其产物形态细化。）

### 范围与来源定案（全部实测，别再走回头路）
- 范围源 = **官方课标三档**：小学二级 / 初中三级正文 + 附录3 补充块 / 高中 3066。
  **已实测否决**：engra glossaries（CEFR/CET/考研/托福/GRE，不对口 K-12）；
  社区中考词库（对官方三级正文只覆盖 **87.9%**，漏 197、多 561，且多美式拼写）——
  最多当"真题高频拓展包"并标 `unaudited`，**不能当 base**。
- 详情层 = **ECDICT**（skywind3000，MIT）：音标/释义/词性/变形 `exchange`/词频 `frq`/`tag`；
  词根助记层 = **engra**（bonaysoft，MIT）：`dict/roots/*.yml` 2233 棵递归树，节点 `mnemonic` 为中文词根拆解。
  join 键 = `word`。~~实测命中 99%+~~（2026-11-26 取证轮改为分桶实测：非 block **99.9347%**、
  block 专名 **85.3333%**、全集 **99.2528%**；`sw`(strip-word) 兜底只多救回 2 条 → 99.3151%）。
  **只需 `sw` 模糊键兜底，不需要英式/美式变体生成器**（ECDICT 已同时收录 colour/color，
  原"必须双轨"判断被实测推翻）。
- 小学二级档 = **vickysy/kebiao-english**（MIT © 2026 木妈AIdea）——2026-11-26 取证轮**新确认的第四家上游**：
  `data/vocab-level2.json` 的 `count` 与 `words` 实数均为 **501**，其 `note` 自述"官方 505 词，
  扫描识别 + 人工校对后恢复 501，另有 4 词识别丢失"；实测现网 `levels.json` 的小学档 501 条
  **全部**包含于该文件（levels 独有 0 条）→ 小学档从"不可重跑残留"升级为**可钉版、可重跑、MIT 可商用**。
- ⚠️ **许可分层**：ECDICT / engra / **vickysy** 三家均 **MIT 可商用**，与 `seeds/data/`(cn-math-taxonomy
  **CC BY-NC 4.0**) 的"限个人非商用"红线**性质不同**，须在 `LICENSE-data.md` / `THIRD-PARTY-NOTICES.md`
  显式分开，不得让 vocab 子集继承非商用限制（wengu 整体仍因 cn-math-taxonomy 不称 OSI 开源）。
  `THIRD-PARTY-NOTICES.md` 因此从三节变**四节**（ECDICT / engra / vickysy / 课标词表）。
- ⚠️ **engra 含 Windows 保留名文件**（`dict/roots/con.yml`），本机 `git checkout` 必失败——
  构建期取数一律 `git -C <repo> show HEAD:<path>` 或 Linux CI。
- 高中锁 **2017版2020修订（3066，官方 PDF 逐字抽取）**；2025修订(3122) 是纯扫描图抽不出，不采用。

### 五条口径裁定（2026-11-25，本地实测 + 联网交叉核实后定）
1. **`counts` 记三数、只断言一个**：`words`（实收）为唯一相等断言基准；
   `official_level2_claim: 505`（官方说明）、`transcription_level2_marked: 503`（转录版 meta 实测）
   只作署名，**不参与相等断言**。链路解释：官方声明 505 → 转录实际标出 503 → 归一去重后实收 501。
2. **`miss` / `Miss` 定性：官方表内确为两行，非转录错误、非数据脏**。
   独立转录源（逐词带官方编号）显示 `864. mirror / 865. miss / 866. Miss * / 867. mistake`——
   小写 `miss` 无星、大写 `Miss` **带二级星**，本地数据完全对应（相邻两行、`is_level2` 一 False 一 True）。
   官方编号末位为 **`1601. zoo`**，而官方说明写"共收录 **1600** 个单词"——差的这 1 即 miss/Miss 计一个词目。
   故 `_source_vocab.json` 须同时记 `rows: 1601` 与 `official_word_count: 1600` 并写明差因。
3. **删除"OCR 95.4% 印证"**：该数**复现不出**。实测两版交集 **1507** → 对正文 1600 为 **94.19%**、
   对 OCR 侧为 **97.41%**，无一种算法得 95.4%。改为可复现陈述：
   "两版交集 1507 / 正文 1600（94.19%），OCR 侧匹配率 97.41%；OCR 漏短词且二级 `*` 标记大量丢失
   （其 level2 计数仅 213），故 OCR 不作 verbatim 升级依据，仅作交叉印证"。
   （2026-11-26 取证轮把这句再精确一次，后续以本条为准：按**去重词集**算，转录 1600 词、
   OCR 1547 词、交集 1507 → 交集/转录 **94.1875%**、交集/OCR **97.4144%**；
   且 OCR 侧实测含**错字** `affter` / `doup` / `gif` / `gir` 与整批**短词漏读**
   （`a` `at` `am` `by` `bye` 都在"转录独有"的 93 词里）——OCR 质量比本条原描述更差。）
4. **初中正文 verbatim 等级降级**：`transcription+ocr-confirmed` → **`transcription+ocr-crosschecked`**。
   理由：转录源自身 meta 标 `verbatim: false` / `draft: true` / "落盘前须逐字比对官方PDF"，
   而我们**没做逐字比对**（官方 PDF 是 201 页扫描图）。宁可标注不足，不可宣称过度——
   与当年 `unaudited` 标签同一条纪律。升级到 verbatim 另票。
   （2026-11-26 取证轮再降一级：转录**原件本身已不可得**（随工作区 `_research` 清理丢失，
   `extract_junior.py` 读的是失效临时路径），故 verbatim 等级定为
   **`derived-from-transcription`** —— 见裁定 6。"升级到 verbatim 另票"这句不变。）
5. **大小写口径 = 保留官方原样（决策人选 A）**：seed 导入**不做 `lower()` 归一**，
   `miss` 与 `Miss` 作为两条独立词条并存。现网 `uq_recitation_items_subject_prompt` 是
   `(subject, prompt)` 上的 TEXT 唯一约束，SQLite 默认**区分大小写**，故两行天然共存、**无需改约束**。
   错题候选词路径继续 `strip().lower()` 不动（`recitation_import.py:281`）。
   ⚠️ 归一与去重是**两套并存规则**，出卡必须写明，别混：入库归一 `strip().lower()`（候选路径）
   vs 去重比对 `prompt.strip().casefold()`（`recitation.py:239`）。
   （2026-11-26 取证轮实测坐实：`prompt` 列 `PRAGMA table_info` = `TEXT NOT NULL`、
   全仓迁移与模型**无任何 `COLLATE NOCASE`**；临时库实跑 `miss` + `Miss` 两行插入成功，
   查回 `('Miss','miss')` 两行 → 裁定 A 在盘上成立，不是纸面推断。）

### 取证轮新增裁定（2026-11-26，决策人逐项拍板；与上方五条同属定案，不要重开）

6. **初中正文的可复现输入（决策人选 B 形态 + 2026-11-26 取证更正）**：
   ⚠️ 本条第一版写"转录原件不可得"——**该前提是错的**（第 40 次卡面缺陷：审核方从交接备忘
   推断、未实读路径就写进卡面，决策人据该假前提拍了 B）。实测原件仍在：
   `…/.harness/flash-cli/qwenwork/tool-output/tool_210a58bf70011YMed52Er8Sm7T`，
   62,885 B / sha256 `752a2ee2311c323a4c5ea9beeb7b41dc02fe4926b340cc9be5cadcfb51ee8395`，
   内含完整 `1. a/an` … `1601. zoo` 编号序列与二级星。
   **定案**：原件虽是转录源，但它是 web-search 抓取输出、夹带大量与词表无关的第三方网页正文
   （热搜标题等），**不 vendored 进公开仓库**；只在 `_source_vocab.json` 记来源 URL
   （知乎专栏 `p/1957531179063415195`）+ 上述 sha256 作溯源。
   vendored 输入仍是 **`kebiao-level3-1600.json` 本体**，但**必须先修 `extract_junior.py`
   再重发射**（修什么见裁定 8）；重发射后 sha256 变更，旧值 `c7da5e5e…` 在 `_source_vocab.json`
   里记为"重发射前"。verbatim 等级 = **`derived-from-transcription`**（未做逐字比对，官方 PDF 零文字层）。
7. **小学档改钉 MIT 上游（决策人选"只把小学档改钉 vickysy"）**：
   `vickysy/kebiao-english` @ `470117814a09d5bdd37a95ec22acc0ee9de1e9b5`（2026-09-20），
   `data/vocab-level2.json` 14,464 B / sha256 `4d0bb341ee06e0388a476c153f1824f40086427049fe4dbf30d7a67a55bc4b01`。
   **补充块不换源**——它与 vickysy"单独列出"段重叠 **143/150（95.3%）**，但组织类 6 条
   （CPC / PLA / PRC / UN / UNESCO / WTO）vickysy 完全没有，换源会丢数据；
   补充块维持 OCR 来源 + `unaudited: true`，并把那句复现不出的"95.4% 印证"
   换成本条这个可复现的 143/150 交叉验证数。
8. **三档统一保留官方标注形态 + 详情走"整串→拆子形"两级查找（决策人选 A）**：
   官方表用括号/斜杠并列标注等价形式（官方说明第 4 条：`child (pl. children)`、`be (am, is, are)`、
   `PE (=physical education)`；`a/an` 就是官方二级表原样第 1 条，**不是**畸形条目——
   审核方上一轮把它判成脏数据是误判，撤回）。
   现网 `extract_junior.py` 的 `forms()` 用 `re.sub(r"[^A-Za-z0-9 \-]", " ", …)` 清洗，
   把撇号/括号/斜杠**全部吃掉**，再取"最短子形"当 `word` → 产物里含撇号 0 条、含括号 0 条、
   含斜杠 0 条，`o'clock` 变成 `o clock`。
   ⚠️ 修的时候顺序必须照原脚本：**先去 `*` 再 `strip_glue`**——审核方 v11 试修时顺序写反，
   造出 `by C` / `cute D` 这种假粘连，v12 按对顺序重做后粘连残留 **0 条**。
   **定案口径**：`word` / `prompt` 保留官方原样；ECDICT 详情查找**先整串查、不中则拆等价子形逐形查**
   （去括号内容、按 `/` 与 `,` 切）。实测效果：小学 501 / 初中正文 1601 / 高中 3066 三档
   拆子形后**未命中 0 条、命中率 100%**；只整串查则初中会有 70 条假缺口
   → "保留原样"不牺牲详情质量，这个代价审核方上一轮高估过。
   重发射后初中正文与旧产物**文本不同 84 条**（`a`→`a/an`、`actor`→`actor / actress`、
   `be`→`be (am, is, are)`、`china`→`China`、`center`→`centre (AmE center)`、`o clock`→`o'clock` …）。
9. **~~`o clock` 走 ERRATA 勘误表~~ 撤销（被裁定 8 取代）**：转录源里 `o'clock` 出现 2 次、
   `o clock` 出现 **0 次** → 缺陷是**我们的抽取器**造的，不是上游带来的。
   打一张只修一条的补丁表会掩盖"撇号/括号/斜杠是一批受损"这个事实，故改为**修抽取器 + 重发射**，
   `_source_vocab.json` 不设 `errata` 段，改设 `regenerated_from_transcript` 段记这次重发射
   （含旧/新 sha256、受影响 84 条、修的两处：字符白名单 + 顺序）。
10. **ECDICT join 判据 = 集合相等，且①是"要求空集"（2026-11-26 实测重写；
    第一版写的 `== {"a/an"}` 在新口径下已不成立，作废）**：
    ① 非 block 三档（小学 / 初中正文 / 高中）按"整串 → 拆子形"两级查找后的未命中集合 **`== set()`**；
    ② 全库真缺口集合 `== _source_vocab.json.no_detail`，实测 **17 条、全部来自补充块**：
    `beijing opera` `beijing roast duck` `children's day` `double ninth festival` `mount huangshan`
    `mount qomolangma` `mount taishan` `pla day` `spring festival couplets` `the atlantic ocean`
    `the changjiang river` `the great wall` `the pacific ocean` `the palace museum`
    `the yellow river` `tian'anmen square` `women's day`。
    ⚠️ 草稿原写"22 个专有名词无详情"——拆子形后 5 条组织缩写能命中，真缺口是 **17** 条。
    不写 0.99 阈值（实测全集 99.2528%、余量仅 9 词，会漂）；① 要求空集，
    与第 36 / 39 次那个"空集恒真"方向相反，是安全侧。
11. **高中 verbatim 结论从"断言"升级为"已验证"**：官方 PDF 文字层实测可逐字复现全部 3066 条
    ——3056 个单词直接命中，另 **10 个多词短语**（`according to` `bean curd` `due to` `mobile phone`
    `ought to` `new zealand` `new zealander` `south africa` `south african` `viet nam`）
    在 PDF 词表区间**成串存在**（PyMuPDF 全文归一后逐条命中），且这 10 条 ECDICT 也全部命中。
    ⚠️ 由此得一条硬约束：**抽取器必须按行/条目解析、保留多词短语**，
    不得按单词正则切——否则条目数虚增、短语被拆散。
12. **第 40 次卡面缺陷（登记，归审核方）**：第 6 条划掉的那句"转录原件不可得"，
    是我从交接备忘推断、没实读路径就写成卡面事实，决策人据该假前提拍了 B。
    性质比第 36–39 次更重：那四次是"规则推不出 DoD"，这次是**把未核实的事实当决策依据**。
    根因同 `AGENTS.md §8`「卡面引用盘上现状必须实读」，但这次发生在**取证轮/决策草稿**上，
    说明该纪律的作用域要从"施工卡面"扩到"给决策人的选项文本"。

### 复用现网引擎的核实结论（逐条 grep 过，以本条为准、别按草稿旧描述）
- 盘上迁移 head = **`0026_recitation_source`**（P6-2 已合并 PR#76 → `10f731b`，
  `down_revision = 0025_dictation_sheet_audio_ref`）。
  ~~本条原写"head = 0025、`目录结构.md:88` 仍写 0021 待 P6-2 留痕翻正"~~
  ——2026-11-26 取证轮按盘上实况更新：`目录结构.md` 与 `wengu-api/README.md` 均已由
  P6-2 / **P5-20**（PR#77 → `da2a718`）翻正，并被 `tests/unit/test_docs_current_state.py`
  从盘上派生钉住，以后再加迁移时该守卫会红并指名文件。
- `recitation_items` 现有约束：`ck_recitation_items_status`（status IN active/retired）+
  `uq_recitation_items_subject_prompt`（subject, prompt）✅ 逐字对上；
  P6-2 已加 `ck_recitation_items_source`（seed/manual/candidate）。
- `recitation_reviews` 两条 FK：`fk_recitation_reviews_item_id` → `recitation_items` **ON DELETE CASCADE**；
  `fk_recitation_reviews_event_id` → `learning_events` **ON DELETE RESTRICT**。
  **重建表时两条都要保住**，不是一条（P6-2 迁移测试已逐字钉死，审核方 M3 靶另证）。
- 阶梯：`recitation.py:38` 直接 `from app.services.review_policy import MEMORY_LADDER`，
  值为 `(1, 3, 7, 14, 30)`；**不走** `SUBJECT_LADDERS` 分科字典 → 英语词表排期语义与现有背诵一致，
  **无分科坑**（审核方曾疑此，实测证伪）。
- 函数落点：`create_item` 在 **`recitation.py:335`**；`import_items` 与 `add_candidate_words`
  实际在 **`recitation_import.py:209 / :253`**（草稿多处写错文件）。
  `candidate_words`（只读视图）在 `recitation.py:255`。
- 内存索引样板：`app/seed/bank.py` 的 `load_bank(seeds_dir)` + frozen dataclass + `BankStats` ✅ 可仿。
- 作用域复用现成 `runtime_config.seed_grade_ceiling()`（`SEED_GRADE_CEILINGS = frozenset({6, 9, 16})`，
  默认 16），**不新造配置键**。band 映射：6→仅 primary、9→+junior、16→+senior。
  ✅ 2026-11-26 实读坐实：函数在 **`app/core/runtime_config.py:338`**（草稿曾写 `services/runtime_config.py`，
  文件不存在），docstring 明写"6=只小学 / 9=小学+初中 / 16=全部、缺失非法回退 16、
  只收窄能主动选什么、不管复习与诊断回溯" → **P6-3 的 band 映射与之一致，⚠️ 解除**。
- **P6-4 相关三条实测（2026-11-26，草稿留的 ⚠️ 全部落地）**：
  ① `create_item` 现签名 `(session, *, subject, prompt, answer=None, unit=None, created_by="parent", now=None)`
  ——**无 `source` 参数**，P6-4 必须加（默认 `'manual'` 向后兼容）；
  ② `due_items(session, today, *, limit=None, daily_limit=None)` **不含任何 source 过滤**
  → seed 词与候选词**天然共用同一到期队列**，P6-4 那条 DoD 不需要改代码、只需要测试证明；
  ③ `_normalize_text` 只做 `strip()`（不 lower），而候选路径 `recitation.py:217` 与
  `recitation_import.py:281` 都 `.strip().lower()` → **候选词永远小写、永远不含空格**；
  实测 seed 侧在新口径下有 **113 条首字母大写 + 124 条含空格**（分档：小学 11 大写；
  初中正文重发射后 17 大写 / 71 含空格 / 61 含括号 / 10 含斜杠；高中 0 大写 / 10 含空格短语；
  补充块 91 大写 / 43 含空格），其中**小写化后与自身不同的条目 133 条**——
  这才是与候选词路径可能撞轨的真实分母（旧产物上只有 3 条含空格、0 条大写，
  因为官方形态被抽取器拆掉了）。`China`(seed) 与 `china`(candidate) **会两行并存**，
  这条不再是"概率极低"的口头判断；含空格的短语条目只有 seed 一个来源，不会与 candidate 撞轨。
  P6-4 卡面必须给出可断言的边界（见该票"专名 casefold 边界"项）。
- P6 编号在 TICKETS 中此前未被占用 ✅（`grep -c 'P6-' = 0`）。
- ~~上游输入现状：本机 `_research/` 已清理、工作区无 ECDICT/engra/PDF 残留 →
  P6-1 开工第一件事是重新拉取并真实探测 sha256/commit~~
  ——2026-11-26 取证轮**已完成这件事**，全部实测值见下方"取证轮实测上游"。

### 取证轮实测上游（2026-11-26，全部本机实跑探测，禁止按日期猜 SHA；复现方法随附）

| 上游 | commit / sha256 / 规模 | 取数与复现方法 |
|---|---|---|
| skywind3000/ECDICT | commit `39cfb9672c0906b63569e0453c2e6abfb9ab182a`（2026-11-02）；`ecdict.csv` 66,009,548 B / sha256 `d1ecbdf9ee2b920afb6f430ca6b6bb9f559588cf0dff86e04bd255f9390843cc` / **770,611 条记录**（原始 770,612 行含表头）/ 13 列；`wordroot.txt` 370,702 B / sha256 `4b400dc5980e4a362fa12c7a49b326bb621c4e6bebd5f37146fbdcbe9db6bb6e` / **单一 JSON 对象、611 条** | `git clone --depth 1 --single-branch --branch master`；列名 `word,phonetic,definition,translation,pos,collins,oxford,tag,bnc,frq,exchange,detail,audio` |
| bonaysoft/engra | commit `798d54beb0deae476b856719cb8d5ad33d0baab2`（2023-05-14）；`dict/roots/*.yml` **2233** 棵；`dict/glossaries/*.json` 14 档（CEFR-A1…C2 / CET4 / CET6 / GMAT / GRE / IELTS / KaoYan / SAT / TOEFL）；LICENSE = MIT © 2023 Ambor | ⚠️ `dict/roots/con.yml` 实测存在（Windows 保留名）→ **必须** `git clone --depth 1 --single-branch --branch master --no-checkout` 后用 `git ls-tree -r --name-only HEAD` + `git show HEAD:<path>` 取数 |
| vickysy/kebiao-english | commit `470117814a09d5bdd37a95ec22acc0ee9de1e9b5`（2026-09-20，branch `main`）；`data/vocab-level2.json` 14,464 B / sha256 `4d0bb341ee06e0388a476c153f1824f40086427049fe4dbf30d7a67a55bc4b01`；`words` 501 + 单独列出段（numbers 30 / ordinals 28 / months 12 / weekdays 7 / countries 47 / festivals_culture 35 / irregular_verbs 109，去重 159）；LICENSE = **MIT © 2026 木妈AIdea (vickysy)** | `git clone --depth 1 --single-branch --branch main`；其 `note` 自述"官方 505 词，扫描识别 + 人工校对恢复 501，4 词识别丢失" |
| 义务教育英语课程标准 2022 PDF | 31,502,213 B / sha256 `59ec3971e0dbd6ca487c4e4972cbc80effaf2fd62418d07e5f62c6698fa222fb`；201 页、内嵌图像对象 201；**PyMuPDF 逐页 `get_text()` 全部 0 字符** | `http://www.moe.gov.cn/srcsite/A26/s8001/202204/W020220420582349487953.pdf`（HEAD Etag `"647d8336-1e0af85"` 与字节数一致）。⚠️ **不得**用"zlib 解压全部流再抓 ASCII 串"判可抽字符——实测那样会报出 81 万"词元"，全是 JPEG 字节与字体子集乱码 |
| 普通高中英语课程标准 2017版2020修订 PDF | 7,750,611 B / sha256 `8ebd6bb12e9eb1c58e422ee01b540a4a71d2e681a4c4a764a36ee3a34b21c1be`；220 页、内嵌图像 10；全文可抽 160,464 字符；词表区间（页 125-190）可抽 35,206 字符 | `https://www.pep.com.cn/xw/zt/rjwy/gzkb2020/202205/P020220517522153664167.pdf`（HEAD Content-Length 一致）。**3066 条逐字复现已验证**（裁定 11） |

- 转录源（**不入库**，只记溯源，见裁定 6）：
  `…/.harness/flash-cli/qwenwork/tool-output/tool_210a58bf70011YMed52Er8Sm7T` 62,885 B /
  sha256 `752a2ee2311c323a4c5ea9beeb7b41dc02fe4926b340cc9be5cadcfb51ee8395`，
  为知乎专栏 `p/1957531179063415195` 的 web-search 抓取输出，含完整 `1. a/an` … `1601. zoo`
  编号序列与二级星；因夹带大量与词表无关的第三方网页正文，不 vendored 进公开仓库。
- vendored 输入件（进仓，全部记 sha256）：`kebiao-level3-1600.json` **须按裁定 8 重发射**，
  重发射后记新 sha256、旧值 `c7da5e5e663f83176cc3101bf9ba4e0a16f3c3959f2ef286861a4d442e621db0`
  （196,595 B）记为"重发射前"；
  `kebiao-junior-supplement.json` 11,170 B / `ba72372a6ff6896c6153691e0bd2f5782b175c225a36a284cc729e8c8538c400`；
  `gsenior-2020-OFFICIAL.json` 335,838 B / `bf2bcfee927355b63451917d62f15212ebdd8d6e145abe27345c7a754d84d490`；
  `vocab-level2.json`（vickysy）14,464 B / `4d0bb341ee06e0388a476c153f1824f40086427049fe4dbf30d7a67a55bc4b01`。
  `kebiao-level3-OCR.json` 162,541 B / `089cd09181b0467d34376b1da75a976e5f594b7cd57c13a0a8a3515ec3070bc8`
  **只作交叉验证、不进仓、不作范围源**。
- 现网 `levels.json`（工作区草稿，**旧口径**）实测：并集 3212 条去重后仍 3212；`block` 非空 150；
  各档出现次数 primary 501 / junior 1750 / senior 3066；`senior_tier` 1581 + 495 + 990 + null 146。
  ⚠️ **裁定 8 重发射后这个数会长**：初中正文新增的括号/斜杠官方形态在旧产物里被拆成子形、
  与其它条目合并掉了。审核方按新口径把四档合并去重估得 **3318（+106）**——
  该数只作预期提示，**不得当断言基准**（P6-1 一律用"两数相等"判据，见 DoD 2）。
  ⚠️ 其 `meta.sources.junior` 那句里**仍留着"官方PDF-OCR 95.4%印证"**——P6-1 重发射时必须替换，
  否则过期口径会随产物一起进仓。

### 产物清单（统一口径，取消草稿间的冲突）
```
seeds/vocab/
├─ levels.json              # 范围 base（旧口径 union 3212，重发射后会长，见裁定 8；word/forms/stages[]/senior_tier/block）
├─ words.json               # ECDICT join 详情（音标/释义/词性/变形/徽章/frq）
├─ roots.json               # engra 词根家族 + 中文助记
├─ wordroot_meaning.json    # ECDICT wordroot.txt 转出的词根含义/语源/类别（611 条）
├─ _source_vocab.json       # 分源 verbatim 署名与取证（真实探测，禁猜 SHA）+ regenerated_from_transcript 段
└─ _upstream/               # vendored 输入件（裁定 6/7）：
   ├─ kebiao-level3-1600.json        # 初中三级正文（1601 条，转录的结构化产物）
   ├─ kebiao-junior-supplement.json  # 附录3 补充块（150 条，OCR，unaudited）
   ├─ gsenior-2020-OFFICIAL.json     # 高中 3066 条（官方 PDF 逐字）
   └─ vocab-level2.json              # 小学 501 条（vickysy，MIT，可钉 commit）
```
- ⚠️ ~~`_upstream/junior_body_transcript.txt`（三级正文转录文本，记 sha256）~~
  ——2026-11-26 裁定 6：**取消这一层**，改 vendored `kebiao-level3-1600.json` 本体。
  原因**不是**"转录原件不可得"（那是第 40 次卡面缺陷的错误前提，原件实测仍在、
  sha256 已记入裁定 6），而是该原件为 web-search 抓取输出、夹带大量与词表无关的第三方网页正文，
  不宜 vendored 进公开仓库；只记 URL + sha256 作溯源。
- ⚠️ **取消 `junior_supplement.json` 独立文件**（工单草稿列了它、落地清单文件树没有）——
  补充块 150 条已由 `levels.json` 的 `block` 字段承载（实测 block 非空恰 150：
  专有名词 67 / 数词 40 / 其他 19 / 月份 11 / 星期 7 …）。
- 官方 PDF（义务教育 31.5MB / 高中 7.7MB）**不进 git**，只在 `_source_vocab.json` 记 URL + sha256。
- ⚠️ ECDICT csv / engra clone / vickysy 整仓 clone 同样**不进 git**，只 vendored 上面四个小件。
- ~~补充块 22 个专有名词/文化词 ECDICT 无详情 → 详情字段留 null，不编造、不另找源。~~
  2026-11-26 实测更正：按裁定 8 的"整串 → 拆子形"两级查找后，真缺口是 **17 条**、全部来自补充块
  （清单见裁定 10）→ 这 17 条详情字段留 null，不编造、不另找源；
  原写"22 条"是只按整串查的结果，其中 5 条组织缩写拆子形后可命中。

### P6-2 recitation_items 加 source 列（迁移 0026 + 模型 + 迁移测试）【完整卡，已合并】
- **状态**：**已合并（PR #76 → main `10f731b`，2026-11-25）**。
- **交付后事实修正（审核方在 `c756f72` 上实读，两条卡面基线不实）**：
  ① 卡面 DoD 6 写"head 断言从 0025 推到 0026"——`tests/integration/test_migrations.py` 在父提交
  里**没有任何** head 字面断言（grep `version_num` / `0025` / `head ==` 零命中），本票是**新增**
  `assert head == "0026_recitation_source"`；② 卡面 DoD 7 写"照 0025 风格补一行"——
  `migrations/README.md` 的条目实际只到 0019（无 0020–0025 条目），施工方改照 0018/0019 风格补。
  两处施工方均主动上报、未硬凑，我核为真；记第 35 次卡面缺陷（归审核方）。
  ③ 卡面白名单只列 `目录结构.md` 一处过时 head 自述，漏 `wengu-api/README.md`、`docs/STATUS.md`
  §4.8 / §5.2 三处——记第 34 次卡面缺陷，欠账翻正另立 **P5-20**，本票不越票改。
- **依赖**：无（schema 独立，但必须先于 P6-4）。
- **背景（按盘上事实）**：见上"复用现网引擎的核实结论"四条约束项。本票是**加法式 schema 增量**，
  只动 `recitation_items` 一列一约束，不碰其它表、不碰判分/复习逻辑、不碰服务函数签名。
- **任务**：
  1. 新增 `wengu-api/migrations/versions/0026_recitation_source.py`：
     `revision = "0026_recitation_source"`、`down_revision = "0025_dictation_sheet_audio_ref"`；
     模块 docstring 记 Revision ID / Revises / Create Date / 用途 / 备份回退（照 0025、0018 风格）。
     SQLite 加 CHECK 必须重建表：`with op.batch_alter_table("recitation_items", recreate="always") as batch:`
     内 `batch.add_column(sa.Column("source", sa.Text(), nullable=False, server_default=sa.text("'manual'")))`
     + `batch.create_check_constraint("ck_recitation_items_source", "source IN ('seed','manual','candidate')")`。
     既有行经 `server_default` 自动回填 `'manual'`。
     **幂等**：先 `sa.inspect(op.get_bind())` 探测——无 `source` 列且无 `ck_recitation_items_source` 才执行；
     重复 upgrade 不报错。
     **downgrade**：batch recreate 删该列 + 删该约束；必须保住 `ck_recitation_items_status`、
     `uq_recitation_items_subject_prompt`、`fk_recitation_reviews_item_id`(CASCADE)、
     `fk_recitation_reviews_event_id`(RESTRICT)。
  2. `wengu-api/app/models/recitation.py`：`RecitationItem` 追加
     `source: Mapped[str] = mapped_column(Text, nullable=False, default="manual", server_default=text("'manual'"))`
     与 `CheckConstraint("source IN ('seed','manual','candidate')", name="ck_recitation_items_source")`，
     与迁移逐字一致。**只加字段+约束，不改 `create_item` 等"怎么用"的服务逻辑（那是 P6-4）。**
- **DoD（要运行态证据，逐项贴输出）**：
  1. `alembic upgrade head` 到 0026 成功；`downgrade -1` 回 0025 干净；再 upgrade 可重复不报错。
  2. **DDL before/after 逐字比对**（沿用 P0-3④ 模式）：升级前存 `recitation_items` 完整建表语句
     （含两个既有约束 + 索引），到 0026 后必须 = 原语句 + `source` 列 + 新 CHECK，
     **既有 CHECK/UNIQUE 一字不差仍在**；downgrade 后与升级前逐字相等。差异必须为空。
  3. **唯一约束未被改动**：断言 `uq_recitation_items_subject_prompt` 的列集合仍为
     `(subject, prompt)`、**`source` 不在任何唯一键里**（这是"不把 source 纳入键"的可红点）。
  4. **FK 完整性**：upgrade 后 `PRAGMA foreign_key_check` 为空；插一条 `recitation_reviews` 指向某
     item 成功、`ON DELETE CASCADE` 仍生效（删 item 带走 review）；`event_id` 那条 RESTRICT 未被降级。
  5. 最小单测：建 `source='seed'` 能读回；塞 `source='bogus'` → CHECK 红；不传 → 默认 `'manual'`。
  6. 既有 recitation 单测/集成测**全绿**（默认 manual 不破坏历史行为）。
  7. `test_migrations.py` head 断言从 `0025` 推到 `0026`（字面 revision 串），
     并加 `source` 列 + `ck_recitation_items_source` 存在断言。
  8. `migrations/README.md` 备份/回退段补一行（照 0025 风格）。
  9. 全量 `pytest -q` 绿（基线以 `--collect-only` 实取，当前 **984**，如实报新数）；
     `ruff check --no-cache .` 全仓绿；行尾守卫 5 条仍绿。
- **必改清单（状态类票纪律，AGENTS §8）**：`tests/integration/test_migrations.py`；
  `目录结构.md:88` 的 `head = 0021_pomodoro_sessions` 翻正为 **0026**；
  `docs/STATUS.md` 头部三行 + 交付区新增本票条目（含 PR→squash SHA 锚点，实查
  `git log` / `gh pr view --json number,mergeCommit`，**严禁凭记忆填 SHA**）+
  **所有「当前待审」指针句一并翻转**；`CHANGELOG.md`。
- **白名单**：`wengu-api/migrations/versions/0026_recitation_source.py`（新）、
  `wengu-api/app/models/recitation.py`、`wengu-api/tests/integration/test_migrations.py`、
  `wengu-api/migrations/README.md`、`目录结构.md`、`CHANGELOG.md`、`docs/STATUS.md`。
  （反推依据：新列必连带 `test_migrations.py` 的 head 与 DDL 断言——这是 P3-4 第 28 次缺陷的
  同类场景，本次**预先列入**而非等施工方越界。）
- **禁止**：新建 `vocab_reviews` 表（裁定③=复用背诵引擎）；把 `source` 纳入唯一键或让同词
  出现两行（破坏"一词一条记忆轨"）；用 id 前缀识别来源（判据**只读 `source` 列**，沿用 P5-15
  §19-G-3）；手改生产 SQLite；丢任一既有 CHECK/UNIQUE/FK；downgrade 静默改既有行内容；
  改 `create_item`/`decide`/`due_items` 等服务逻辑（P6-4 的事）；`--skip`/`xfail`。
- **残留风险（交付时如实报告）**：`batch_alter_table(recreate="always")` 靠反射重建约束/索引/FK，
  若某约束名未被反射保留，DoD 2 的逐字 diff 会暴露——**必须按 DoD 2/3/4 兜住，不能只断"列存在"**。
  若一次 recreate 对"加列+加 CHECK"有边界问题，可拆两步同迁移，但 DoD 2/3/4 不变。

### P6-1 背单词 seed 数据 + 构建期抽取器 + 授权署名【完整卡，已合并】

- **状态**：**已合并（PR #78 → main `118c7e8`，2026-11-26）**。交付 = `seeds/vocab/` 五件产物 +
  `_upstream/` 四个 vendored 件（初中正文按裁定 6/8 **重发射**，旧/新 sha256 双记）+
  `wengu-api/scripts/vocab_extract/` 五个抽取器 + `import_vocab.py` 编排器 + 12 条守卫 +
  授权四节（ECDICT / engra / **vickysy** / 课标）。实测 union 3318 / matched 3301 / no_detail 17 /
  roots 2233 家族 23,982 词节点 / wordroot 611；重发射受影响 84 条，正文 verbatim =
  `derived-from-transcription`，补充块全 unaudited。
- **依赖**：无（与 P6-2 平行；P6-3 需本票产物）。
- **本票性质**：**零运行时、零 schema**。数据文件随仓库分发、脚本只在开发期/构建期跑，
  不进 `requirements.txt`、不进镜像、不进 CI 主链的执行步骤。
- **交付**：
  1. 数据 `seeds/vocab/`：`levels.json`、`words.json`、`roots.json`、`wordroot_meaning.json`、
     `_source_vocab.json`，以及 `_upstream/` 四个 vendored 输入件（见产物清单）。
  2. 脚本（开发/构建期，**不进运行时**）：
     `wengu-api/scripts/vocab_extract/{build_levels,vocab_join,extract_gsenior,extract_junior_supp,extract_junior}.py`
     + `wengu-api/scripts/import_vocab.py`（编排，风格逐字对齐 `import_seed.py`：argparse +
     `upstream_commit()` 真实探测 + `_write_json` 写死 `newline="\n"` + `ensure_ascii=False, indent=1` +
     `SeedConvertError` + `main(argv)->int`）。
     ⚠️ **`extract_junior.py` 要带进本票并修两处**（裁定 8）：
     ① `forms()` 的字符白名单 `[^A-Za-z0-9 \-]` 吞掉了 `'`、`(`、`)`、`/`，
     导致官方并列形态整体丢失、`o'clock` 变 `o clock`；
     ② 取 `word` 用"最短子形"，把官方原样降级成子词。
     修后 `word` 必须是官方原样，且**顺序保持"先去 `*` 再 `strip_glue`"**（顺序写反会造出
     `by C` / `cute D` 假粘连，审核方 v11 就写反过）。
     ⚠️ 它的输入路径仍是本机 tool-output 缓存——本票**不 vendored 该缓存件**（裁定 6），
     所以 `extract_junior.py` 必须改成**读仓库内 `seeds/vocab/_upstream/` 的转录结构化产物**，
     并把"从缓存重抽"这条路径标注为**仅开发期、需人工提供转录源**，不得进 CI。
     重发射后 `_source_vocab.json` 记 `regenerated_from_transcript` 段
     （旧/新 sha256、受影响 84 条、修的这两处），**不设 `errata` 段**（裁定 9 已撤销）。
  3. 授权四节：`THIRD-PARTY-NOTICES.md` 新增 **ECDICT / engra / vickysy / 课标词表** 四节
     （节号顺延）；`LICENSE-data.md` 把三家 MIT 与 cn-math-taxonomy 的 CC BY-NC 非商用红线
     **明确分开**；`seeds/README.md` 新增 `vocab/` 目录节 + 重新生成命令。
- **DoD（每条都要有"因不 X 而红"的测试；边界常量右侧手写字面；不写会漂的计数）**：
  1. **LF**：`tests/unit/test_repo_eol.py` 的扫描面扩到 `seeds/vocab/`；塞一个 CRLF → 红。
  2. **计数用"两数相等"判据**：各 `counts` 与 `_source_vocab.json` 逐字一致；
     `levels.json` 实收条目数 == `_source_vocab.json.counts.union`；`block` 非空数 ==
     `counts.supplement`。**测试里不写死 3212 / 150 / 501 这类数字**（写判定规则）。
  3. **join 判据 = 集合相等，不写 0.99**（裁定 10，两级查找"整串 → 拆子形"）：
     ① 非 block 三档（小学 / 初中正文 / 高中）未命中集合 **`== set()`**；
     ② `words.json` 中详情全为 null 的条目集合 `== _source_vocab.json` 记录的 `no_detail` 集合
     （实测 17 条，全部来自补充块）。
  4. **抽取器修复有牙**（取代原"勘误表"靶）：
     ① 断言初中正文里 `o'clock` 存在且 `o clock` **不存在**；
     ② 断言初中正文含撇号条目数 ≥ 1、含括号/斜杠官方形态条目数 == 实测值
     （审核方 v12 实测：含斜杠 10、含括号 61，写判定规则不写死数字，用与转录源重算比对的方式）；
     ③ 把 `forms()` 的字符白名单改回原样（重新吞 `'`）→ 必须红。
  5. **vendored 件哈希自证**：`_source_vocab.json` 里每个 vendored 件的 sha256 必须与盘上文件实算一致，
     不一致 **fail-fast 抛 `SeedConvertError`**，不静默用错版。
  6. **verbatim 等级 = 裁定口径**：ecdict/engra/vickysy = `official-repo`、
     高中 = `official-pdf-verbatim`、初中正文 = `derived-from-transcription`、
     补充块 = `ocr` + `unaudited: true`；补充块 150 条**全部**带 `unaudited`。
  7. **CI 不运行 `import_vocab.py`**，且要有**两条字面守卫**把这句钉住（原卡只写在【禁止】里，
     没有任何断言能因违反而红——这是蕴含自检逼出来的两条新增，必须实装为任务）：
     ① `tests/unit/test_vocab_build_boundaries.py` 读 `.github/workflows/*.yml`，
     断言其中**不含** `import_vocab` 字面串（把 `import_vocab` 加进 CI → 红）；
     ② 同文件读 `wengu-api/requirements.txt`，断言其内容集合 == 手写字面依赖集合
     （新增 `rapidocr-onnxruntime` 或任何依赖 → 红）。
  8. **既有测试全绿**：全量 `pytest -q` 条数 = 开工基线 + 本票新增条数（基线 `--collect-only` 实取）；
     `ruff check --no-cache .` 全仓绿。
- **必改清单**：`seeds/vocab/**`（新增）、`wengu-api/scripts/vocab_extract/**` 与
  `wengu-api/scripts/import_vocab.py`（新增）、`wengu-api/tests/unit/test_repo_eol.py`（扩扫描面）、
  `wengu-api/tests/unit/test_vocab_build_boundaries.py`（新增）、`THIRD-PARTY-NOTICES.md`、
  `LICENSE-data.md`、`seeds/README.md`、`CHANGELOG.md`、
  `docs/STATUS.md`（交付区新增本票 + 头部快照/基线 + **§1 内所有「当前待审」指针句一并翻转** +
  §2 路线表 Phase 6 行）、`目录结构.md`（`seeds/` 节加 `vocab/`）。
- **禁止**：
  - ECDICT csv / engra clone / vickysy 整仓 / 官方 PDF / 转录缓存件进 git（只 vendored 那四个小件）。
  - `import_vocab.py` 或 `rapidocr-onnxruntime` 进 `requirements.txt` / 镜像 / 运行时（守 AGENTS §2.3）。
  - **重跑覆盖 `_source_vocab.json` 的人工策展取证键**（`commit_evidence` / `sha256` / `verbatim_note` /
    `regenerated_from_transcript` / `no_detail`）——换快照一律仓库外 scratch 重取证 +
    人工重新策展（第 27 次卡面缺陷形态）。
  - 硬编码词数当断言；写 0.99 这类会漂的阈值。
  - 把 `a/an` 当脏数据"清洗"掉（裁定 8：它是官方原样条目）。
  - 按**单词正则**切高中词表条目（裁定 11：10 个多词短语会被拆散，条目数虚增）。
  - 在本票碰 `wengu-api/app/**`、任何迁移、`recitation_items`（灌库是 P6-4）。
- **残留风险（交付时如实报告）**：
  - 初中正文是 `derived-from-transcription`，**永远不可能**由本票升级到 verbatim（官方 PDF 零文字层）；
    要升级只能重做 OCR 并人工复核 1600 条，另票人工决定。
  - 补充块维持 unaudited；按裁定 7 的两级查找后真缺口 **17 条**（草稿原写 22 条）ECDICT 无详情
    → 词卡详情留空，UI 须透传"专有名词、释义自明/待补"。
  - `roots.json` 依赖 engra 2233 棵树的展平口径，本票只保证 sha256 与条数一致，不保证词根家族
    与单词的映射质量（质量归 P6-3 的 join 断言与后续试用反馈）。

### P6-3 背单词内存索引 loader（`app/seed/vocab.py`，零 SQLite 写入）【完整卡，已合并】

- **状态**：**已合并（PR #79 → main `a46b4a8`，2026-11-27）**。交付 = `app/seed/vocab.py`（334 行，
  frozen `VocabWord` / `VocabExamBadges` / `VocabStats` / `VocabFormatError`，`VocabIndex` 用
  `MappingProxyType` 深层不可变，band 查询时过滤 501/1775/3318）+ `tests/unit/test_vocab_index.py`
  （14 条，蕴含表 13 靶 + 真仓互证）。实测 rootless 1041/3318（engra 自然覆盖）。
  口径三条定案（band 交集可见 / roots 聚合留在本票 / 不做服务接线）由决策人 2026-11-26 确认；
  蕴含自检 13 条全部推演通过（见投单块）。
- **依赖**：P6-1（产物已合并 PR#78 → `118c7e8`）。**本票性质**：**零 SQLite 写入、零新依赖、
  纯标准库**；`app/seed/vocab.py` 是本票唯一新增的 app 文件。
- **交付**：`load_vocab(seeds_dir=None)` → `VocabIndex`（frozen `VocabWord` / `VocabStats` /
  `VocabFormatError(ValueError)`），仿 `app/seed/bank.py`（`get_settings().seeds_dir` 默认路径）；
  band 过滤是索引上的查询方法 `visible(ceiling)`——**装载一次全量、不可变，过滤在查询时**
  （`runtime_config` 热生效语义，过滤进装载期会让热改配置失效，蕴含自检第 13 行）；
  band 语义 = **交集可见**：allowed = {6:{primary}, 9:{primary,junior}, 16:全}，
  可见 ⟺ `set(stages) ∩ allowed ≠ ∅`（收窄主动选择面，非隔离）；ceiling ∉ {6,9,16} → raise
  （回退是 `runtime_config` 的职责，loader 只校验）。
- **⚠️ 已解除（2026-11-26 实读）**：`seed_grade_ceiling()` 在 **`app/core/runtime_config.py:338`**，
  docstring 明写"6=只小学 / 9=小学+初中 / 16=全部，缺失/非法回退 16，只收窄能主动选什么、
  不管复习与诊断回溯" → band 映射与现网语义一致，不新造配置键。
- **跨源规则**：roots 倒排 `word → [(family.root, path, mnemonic)]` 聚合不覆盖（多根词合法）；
  `wordroot_meaning` key 不匹配 → ECDICT 段置 None、engra `mnemonic` 保留（不 fail-fast）；
  detail 字段**原样透传**（ECDICT 原文含 `\r\n` 与 `\\n`，不得改写——渲染清洗归前端票）。
- **DoD（每条都要有"因不 X 而红"的测试；合成 fixture，不依赖真数据；不写会漂的计数）**：
  1. band 三档行为：ceiling 6 / 9 / 16 各一测（蕴含表 4/5/6/7）。
  2. ceiling 非法值 7 → 红（不静默回退）。
  3. `stages` 未知值 → 红（fail-fast；值域白名单 `{"primary","junior","senior"}`）。
  4. 缺文件 → 空索引不阻塞（stats 记 missing）；坏顶层 → `VocabFormatError`。
  5. 多根词聚合、wordroot 缺 key 容忍、`\r\n` 与官方形态原样透传。
  6. 零 SQLite：`inspect.getsource(app.seed.vocab)` 不含 `sqlalchemy` / `sqlite3` / `Session`。
  7. 真仓互证：`levels.words` 与 `words.words` 的 word 集合相等；`words.json` 全 null 详情集合 ==
     `_source_vocab.json.no_detail`；stats 与 `_source_vocab.json.counts` 相等——两数相等判据，
     **测试不写死 3318 / 150 / 501 / 3066 / 17 等数字**。
  8. 全量 `pytest -q` = 开工基线 + 本票新增条数（基线 `--collect-only` 实取，现值 1002）；
     `ruff check --no-cache .` 全仓绿；`test_repo_eol.py` 全绿（新文件 LF / UTF-8 / 无 BOM）。
- **蕴含自检（13 条，审核方已纸面推演，你须复跑确认；有推不出的立刻停下上报，别硬凑）**：
  1 缺 levels.json → 绿（容忍）；2 顶层是数组 → 红（fail-fast）；3 stages 含 "gaokao" → 红（白名单）；
  4 ceiling 6 时 junior-only 词不可见 → 绿；5 ceiling 6 时 a/an 可见 → 绿；6 ceiling 9 时
  senior-only 不可见 → 绿；7 ceiling 16 全可见 → 绿；8 ceiling 7 → 红（非法）；9 loader 源码含
  sqlalchemy/sqlite3 → 红（零 DB 断言）；10 多根词聚合两根 → 绿；11 wordroot 缺 key → 绿（容忍）；
  12 fixture 的 translation 含 `\r\n` 被改写 → 红（原样透传）；13 band 过滤放进装载参数 → 红
  （查询时语义）。
- **必改清单**：`wengu-api/app/seed/vocab.py`（新增）/
  `wengu-api/tests/unit/test_vocab_index.py`（新增）/ `目录结构.md`（`app/seed/` 节加 `vocab.py`）/
  `CHANGELOG.md` / `docs/STATUS.md`（交付区新增本票 + 头部快照/基线/全量数 +
  **§1 内所有「当前待审」指针句一并翻转** + §2 路线表 Phase 6 行）。
- **禁止**：碰 `recitation_items`、任何迁移、`requirements.txt`（零新依赖，pymupdf 式懒加载本票
  也不需要）；建 `get_vocab()` 服务缓存或接线 `main.py`/`app/services/**`（消费方是 P6-4 与词卡页，
  接线随消费方的票走）；把词表灌进 SQLite；改写 ECDICT 原文（含 `\r\n`）；做 band 以外的
  过滤/排序；写死计数；测试里调 subprocess；在本票做 API 端点、灌库逻辑（P6-4）、词卡 UI（另票）。
- **残留风险（交付时如实报告）**：`root_family` 倒排覆盖率是 engra 树的自然覆盖（预计稀疏），
  本票只保证索引正确、不保证覆盖；detail 原文含 `\r\n` 与 `\\n`，渲染清洗归前端票；
  装载 roots.json 5.5MB 的常驻内存归消费方接线票；band 过滤查询时语义 = 同进程改配置后
  下一次 `visible()` 自动生效（设计目标不是缺陷）。

### P6-4 课标词表灌进 recitation_items（seed import，复用背诵引擎）【完整卡，已合并】

- **状态**：**已合并**（2026-11-27，PR #80 → main `cdf90fe`，squash；审核方合并后 main 复跑
  1028 passed / 0 failed、ruff 全仓绿。casefold 边界 (a)/(b) 由决策人 2026-11-27 拍板选
  **(b) 保留官方原样 + due 队列去重断言**；蕴含自检 12 条全部推演通过，见投单块）。
- **依赖**：P6-2 + P6-3（均已合并，产物就绪）。**本票性质**：只加 service 函数与
  `create_item` 的 `source` 参数；不碰 `recitation_import.py` / `add_candidate_words` /
  `mistakes` 表 / API 路由 / 前端 / 迁移 / `requirements.txt` / `app/seed/vocab.py`（P6-3 产物冻结）。
- **盘上实读（2026-11-27 实测，写断言时逐字以此为准）**：
  ① `create_item` 现签名 `(session, *, subject, prompt, answer=None, unit=None,
  created_by="parent", now=None)` **确无 `source` 参数**（本票必须加，默认 `"manual"` 向后兼容）；
  查重是 `subject + prompt` **精确匹配**（无 `COLLATE NOCASE`，临时库实测 miss/Miss 两行并存成功），
  命中即抛 `RecitationDuplicate`（:84 定义，:358/:374/:402 三处 raise），**不区分 active/retired、
  不区分 source**；
  ② `extract_word_candidates`（recitation.py:225 附近）的 `existing` 集用
  `prompt.strip().casefold()` 构造，docstring 明写"无论 active/retired 都视为已有条目
  （大小写不敏感）"→ **候选路径对 seed 大写变体已有保护**（seed `China` 存在时候选 `china`
  会被拦下，本票不改候选路径、只加回归守卫钉住）；
  ③ `due_items(session, today, *, limit=None, daily_limit=None)` **不含 source 过滤**，
  返回全部 active 条目（新条目无历史即到期）→ seed 词与候选词天然共用队列；
  ④ 候选/CSV 导入路径均 `.strip().lower()`（recitation.py:217、recitation_import.py:281/:110）
  → 候选词永远小写、永远不含空格。
- **交付**：
  1. `app/services/recitation.py`：`create_item` 加 `source: str = "manual"` 参数
     （仅签名与 `RecitationItem` 构造两处，其余零改动）。
  2. 新增 `app/services/recitation_seed.py`：
     `seed_vocab_items(session, *, vocab_index=None, ceiling=None, now=None) -> VocabSeedReport`
     （frozen dataclass：band / seen / created / duplicate_exact / duplicate_casefold /
     null_answer，全部派生计数）——按 `vocab_index.visible(ceiling)` 逐词走三级查重闸后
     `create_item(subject='英语', prompt=word, answer=translation, source='seed', now=now)`；
     10 个多词短语 prompt 原样（含空格）；`miss`/`Miss` 两行并存；
     17 条 no_detail 的 `answer=None`；`answer` 原样透传（含 `\r\n`）。
  3. 新增 `tests/integration/test_recitation_seed.py`：合成 `VocabIndex` fixture
     （直接构造 dataclass）+ 真仓 `seeds/vocab/` 互证（灌库后行数/来源/大小写/短语与
     `_source_vocab.json` 一致——两数相等判据）。
- **灌库查重闸（三级，灌库函数内实现，不改 create_item 查重语义）**：
  ① exact 命中任意现存行（无论 source/status，含 retired）→ `duplicate_exact` 报告跳过（现网语义）；
  ② casefold 命中**非 seed** 现存行（manual/candidate）→ `duplicate_casefold` 报告跳过
  （**一词一轨**：seed 不与非 seed 大小写变体并存——裁定 (b) 的核心）；
  ③ casefold 命中 **seed** 现存行 → 不拦（裁定 5：miss/Miss 两行并存）。
  实现提示：灌库开始时一次性查 `subject='英语'` 全部现存行的 `(prompt, source)` 建 casefold
  映射，逐词判级；**同批内先灌的行也要进映射**（防同批碰撞漏检——miss/Miss 除外）。
- **band**：service 签名含 `ceiling: int | None = None`，None → `seed_grade_ceiling()` 现值
  （热生效语义）；`vocab_index: VocabIndex | None = None`，None → `load_vocab()`
  （测试注入合成 fixture，不 monkeypatch）。
- **DoD（每条都要有"因不 X 而红"的测试；合成 fixture + 真仓互证；不写会漂的计数）**：
  1. `create_item` 加参数后**既有 recitation 全套测试绿**（默认值向后兼容实测）。
  2. 灌库幂等：二次调用 `created == 0`（全部 exact duplicate）。
  3. 裁定 5：`miss` 与 `Miss` **两行并存**、均 `source='seed'`、各排一轨（`due_items` 均含）。
  4. 查重闸②：预置 manual `china` → 灌 `China` → 报告 `duplicate_casefold`、库中仍一行、
     原行 `source='manual'` 不动；还原重测。
  5. 裁定 11：10 个多词短语 prompt 原样入库（含空格），`source='seed'`。
  6. `answer` 透传：抽查真仓灌库后 `translation` 与 `words.json` 原文逐字节一致（含 `\r\n`）；
     no_detail 条目的 `answer is None`（真仓实测 17 条，判定规则不写死数字）。
  7. 共用队列：灌库后 `due_items(today)` 含 seed 词（新条目到期语义实测）。
  8. 零 mistakes 写入：灌库前后 `mistakes` 表行数相等。
  9. band 过滤：注入合成 index + ceiling=6 → 只灌 primary 档（判定规则，不写死数字）。
  10. 全量 `pytest -q` = 开工基线 + 本票新增条数（基线 `--collect-only` 实取，现值 1016）；
      `ruff check --no-cache .` 全仓绿；新文件 LF / UTF-8 / 无 BOM。
- **蕴含自检（12 条，审核方已纸面推演，你须复跑确认；有推不出的立刻停下上报，别硬凑）**：
  1 预置 manual `china`，灌 `China` 仍创建第二行 → 红（查重闸② casefold 命中非 seed 行）；
  2 灌 `miss` + `Miss` 只落一行 → 红（闸③ seed-vs-seed 不拦，裁定 5）；
  3 二次调用 created > 0 → 红（① exact 全命中 → 跳过）；
  4 17 条 no_detail 的 answer 非 null → 红（定案 D 不编造）；
  5 灌库写 mistakes 表 → 红（零 mistakes 写入断言）；
  6 seed 词不在 due_items → 红（共用队列断言）；
  7 retired 行被复活 → 红（① exact 命中任意 status → 跳过不改行）；
  8 10 个多词短语被拆/丢弃 → 红（裁定 11 prompt 原样入库）；
  9 seed 行 source 落 manual → 红（任务 A source 参数 + 灌库传 'seed'）；
  10 answer 中 `\r\n` 被改写 → 红（定案 D 原样透传）；
  11 seed `China` 存在时候选 `china` 进候选 → 红（现网 casefold 集回归守卫，预期现在就绿，
  本票不得破坏）；
  12 既有调用方因 source 参数破坏 → 红（DoD 1 既有全套绿）。
- **必改清单**：`wengu-api/app/services/recitation.py`（`create_item` 加 `source` 参数）/
  `wengu-api/app/services/recitation_seed.py`（新增）/
  `wengu-api/tests/integration/test_recitation_seed.py`（新增）/ `CHANGELOG.md` /
  `docs/STATUS.md`（交付区新增本票 + 头部快照/基线/全量数 +
  **§1 内所有「当前待审」指针句一并翻转** + §2 路线表 Phase 6 行）/
  `目录结构.md`（`services/` 节加 `recitation_seed.py`）。
- **禁止**：把音标/词根家族/变形塞进 `answer`；做 API 端点/前端/词卡 UI（各另票）；
  无家长确认的自动入库（本票只交付 service 函数，不接线任何自动触发）；
  把 `source` 纳入唯一键；改写 `answer` 原文（含 `\r\n`）；
  对 seed-vs-seed 做 casefold 拦截（裁定 5）；复活 retired；写死计数；
  碰 `recitation_import.py` / `add_candidate_words` / `mistakes` 表 / 迁移 /
  `requirements.txt` / `app/seed/vocab.py`；做进度条/分页/批量上限（词表自身即边界，
  反过度工程）；在测试里调 subprocess 跑 git/alembic（沙箱内 dubious ownership 会假红，
  本仓已复发四次）。
- **残留风险（交付时如实报告）**：
  - 家长 CSV 导入路径（`import_items`）一律 `.strip().lower()`——seed `China` 落库后，
    家长再导入含 `China` 的 CSV 会生成小写变体第二行（P3-3b 现网行为，本票不修）；
    登 `docs/STATUS.md` §7 欠账，试用出现时另票处理。
  - 10 个多词短语与 91 条大写专名作为 prompt 的词卡展示效果归前端票。
  - 灌库 3318 行逐词 `create_item`（每词一次 SELECT + INSERT）的单次耗时——
    SQLite 单事务实测后如实报告；如超常再议批量优化（另票，不预设）。
  - 本票交付后背单词**可用**：家长触发 `seed_vocab_items` 即灌入当前 band 全部词；
    词卡 UI 与触发端点另票（先用集成测试证明服务可用）。

### P6-5 家长灌库触发端点（`POST /api/recitations/seed-vocab`；Phase 6 接线票；零迁移零新依赖）

- **状态**：**已合并**（2026-11-28，PR #81 → main `c23480c`，squash，交付单 commit `f164fda`；
  零迁移、零新依赖）。四条口径由决策人 2026-11-28 拍板：**P1** 只收 POST、
  不做只读概览端点；**P2** 首灌长事务顶穿 `busy_timeout` 只登 §7 欠账、本票不改代码；
  **P3** 前置闸门一律 **409**；**P4** 不写源码字面守卫，`to_thread` 一类的实现要求改由审核方
  读码复核。蕴含自检 12 条已复跑 RED→GREEN（第 8 条卡面推演与 P6-4 冲突兜底不符，见交付补记）。
- **依赖**：P6-4（`seed_vocab_items` / `VocabSeedReport` 已合并 `cdf90fe`，注入面 `vocab_index=`
  就是为本票留的）。**本票性质**：只在 API 层加一个家长专属写端点 + 前置闸门；零迁移、零新表、
  零新依赖、零 service 改动、零前端。需求出处 = 本段下方「延后」清单既登记项「seed 导入的
  parent API 端点」，非新造。
- **盘上实读（2026-11-28 审核方实测，写断言时逐字以此为准）**：
  ① `app/main.py::_lifespan` 只做 `load_seed` + inbox watcher，**启动不跑 alembic**——所以
  "服务起着但库还没升到头"是真实可达状态（审核方本地 `data/wengu.db` 实测既无 `source` 列、
  `recitation_items` 也 0 行）。
  ② 未升到 0026 的库调 `seed_vocab_items`，在**第一句查重 SELECT 就抛**
  `sqlite3.OperationalError: no such column: recitation_items.source`（不是 INSERT 阶段；审核方
  临时库 `command.upgrade(cfg,"0025")` 实测）——裸包成端点即家长只见裸 500、无法自助。
  ③ `select version_num from alembic_version` 单值可读，head 实测 `0026_recitation_source`；
  从未迁移过的空库**连这张表都没有**（SELECT 直接抛），闸门必须一并兜住。
  ④ `load_vocab` **缺文件是容忍的**：`app/seed/vocab.py:171 _read_json` 把 `FileNotFoundError`
  转 `None`，`_rows(None)` 返回 `[]` → 整个 `seeds/vocab/` 不在时得到**空索引且毫不抛错** →
  裸端点会回 `created=0` 的**假成功**（P6-3 定案"缺文件容忍、坏结构 fail-fast"的必然后果）。
  ⑤ 耗时实测（临时库 / `ceiling=16` / 3318 词）：首次 **15.993s**、幂等重跑 **0.698s**
  （`created=0 duplicate_exact=3318`）；施工方 P6-4 真仓自报 8.629s，同量级。
  ⑥ `app/core/database.py` 写死 `busy_timeout=5000` + `journal_mode=WAL` → 首灌事务时长**顶穿** 5s。
  ⑦ `create_item`（`app/services/recitation.py:361` 附近）只构造 `RecitationItem`，
  **不写 `learning_events` / `mistakes` / `recitation_reviews`**。
  ⑧ `app/api/seed.py` docstring 自述"seed **只读**查询…零写入" → 写端点落它即毁该文件契约。
  ⑨ 本文件写端点惯例（实读三处：`POST /api/recitations/sheets`、`/candidates/batch`、`/import`）：
  `dependencies=[Depends(require_parent)]` + handler 内 `async with session.begin():` +
  service 异常转 `HTTPException(422, detail=str | {message, code})`；`require_parent`
  （`app/api/session.py:74`）未解锁必 **403**。
  ⑩ `get_settings` 是 `@lru_cache`（`app/core/config.py:79`），而 `load_vocab()` 内部直读
  `get_settings().seeds_dir` → 测试改 `WENGU_SEEDS_DIR` 后**必须** `get_settings.cache_clear()`
  并在用例结束恢复，否则假绿；`seed_grade_ceiling()` 则每次调用重读配置文件（热生效，
  P6-4 `test_default_ceiling_uses_hot_runtime_config` 已钉住，测试用 `WENGU_APP_CONFIG` 指路）。
  ⑪ `app/api/recitations.py` 现有 import **无** `asyncio`、**无** `sqlalchemy.text`、**无**
  `app.seed.vocab`、**无** `app.services.recitation_seed`（`fastapi` 侧 `Query`/`Request`/
  `Response` 与 `get_settings` 已在）——本票需补那四者；`VOCAB_FILES` 五件，但最小 fixture
  只需 `levels.json` + `words.json`（其余三份缺失只影响 roots/detail 聚合与 `missing` 记录，不抛）。
  ⑫ 全量基线：审核方在合并后 main `cdf90fe` 复跑 **1028 passed / 0 failed**（本票开工基线，
  交付时以 `--collect-only` 实取为准）；业务表 **23 张**、head `0026_recitation_source` 本票不变。

- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 落点**：新路由一律加在 `app/api/recitations.py`（写的是 `recitation_items`、鉴权与
     事务惯例同文件）；**不放 `app/api/seed.py`**。
  2. **R2 band 调用时取**：端点**不收** `ceiling` 参数（要改档走既有 `PUT /api/config`），
     把闸门读到的 index **注入** service（`seed_vocab_items(session, vocab_index=index)`），
     使"空索引判据"与"实际灌库用同一份索引"；不传 `ceiling=` → 由 service 自取热配置。
  3. **R3 前置闸门 = 本票真正增量**，一律 **409** + `detail={"message", "code"}`：
     ① head 闸门：`alembic_version.version_num != "0026_recitation_source"`（**含表不存在**）
     → `code="db_not_migrated"`；② 词表闸门：`index.stats.total == 0` → `code="vocab_not_installed"`，
     **绝不回 200 `created=0` 的假成功**；③ 同族收口：`load_vocab` 抛 `VocabFormatError`（坏结构
     fail-fast）→ `code="vocab_invalid"`，不得逃逸成裸 500。
  4. **R4 响应面**：只回 `VocabSeedReport` 六个计数（band / seen / created / duplicate_exact /
     duplicate_casefold / null_answer）；**不回** created 的 id 列表（3318 个 id 无消费方）。
  5. **R5 反过度工程（P1 定案）**：无请求体；不加 `dry_run` / `Idempotency-Key` / 进度 / 分页 /
     批量上限 / 后台任务 / 应用层锁——幂等已使误点无害（实测重跑 0.698s、`created=0`）。
  6. **R6 实现要求（P4 定案：本票**不写**源码字面守卫，由审核方读码复核）**：三道闸门与
     `load_vocab()` 一律在 `async with session.begin()` **之前**完成（head 只读、词表是文件 IO，
     不该占写事务）；装载必须走 `await asyncio.to_thread(load_vocab)`（实测装载 0.25s，
     出处 = P4-4 把 `save_config` 改 `to_thread` 的同一条纪律）。

- **任务**：
  A) `wengu-api/app/api/recitations.py`：新增 `POST /api/recitations/seed-vocab`
  （`response_model=SeedVocabResponse`、`dependencies=[Depends(require_parent)]`、无请求体），
  按 R3 建三道 409 闸门，再 `async with session.begin()` 调
  `seed_vocab_items(session, vocab_index=index)`；新增 `SeedVocabResponse`（六计数）与顶部
  docstring 一段 P6-5 说明；补 R/实读 ⑪ 那四个 import。
  B) **零 service 改动**：`app/services/recitation_seed.py`、`app/services/recitation.py`、
  `app/seed/vocab.py` 一个字节都不改（P6-4 / P6-3 产物冻结）。
  C) 新增 `wengu-api/tests/integration/test_recitation_seed_api.py`：自带 5 词最小 fixture
  词表构造器（参照 `tests/unit/test_vocab_index.py:29 _write_json` 的盘上写法，**不跨文件 import
  私有 helper**），客户端与鉴权沿用 `tests/integration/test_recitations_api.py` 惯例
  （`create_app()` + `httpx.ASGITransport` + `PIN = "2468"`）；旧库场景用进程内
  `command.upgrade(config, "0025")` 构造，**不用 subprocess**。
  D) `CHANGELOG.md` 新条目；`docs/STATUS.md` 六处翻新（见必改清单）；本票状态行翻转。

- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；不写会漂的计数）**：
  1. 白名单四项改动 + `app/services/**`、`app/seed/**`、`app/models/**` diff 为空 +
     `requirements.txt` 零变化 + 零迁移（head 仍 `0026_recitation_source`、业务表仍 **23 张**、
     `test_migrations.py` 未改仍绿）。
  2. 未解锁家长 POST → **403**；背诵既有读端点与既有背诵全套测试不受影响。
  3. head 闸门：`command.upgrade(cfg,"0025")` 造旧库 → POST → **409** `code="db_not_migrated"`
     且 `recitation_items` 行数 0；从未迁移的空库同样 **409**（不得 500）。
  4. 词表闸门：`WENGU_SEEDS_DIR` 指向无 `vocab/` 的目录 → POST → **409**
     `code="vocab_not_installed"`（断言状态码不是 200），库零写入。
  5. 结构闸门：把 `words.json` 写成非法结构（如顶层数组）→ POST → **409**
     `code="vocab_invalid"`，库零写入。
  6. 正常灌：5 词 fixture + band=6 → **200** 六计数 == 手写字面值 `seen=3 / created=3 /
     duplicate_exact=0 / duplicate_casefold=0 / null_answer=1 / band=6` == 库内实况
     （含存在性断言 `created > 0`，防空索引恒真）。
  7. 幂等复证：同库连点两次 → 第二次 `created=0`、`duplicate_exact=3`、总行数仍 3。
  8. band 热生效：`PUT /api/config` 把 `seed_grade_ceiling` 6→9 后再 POST → `seen=4 / created=1`，
     已灌三行逐字不动（改档走配置、端点不接 `ceiling` 参数，由本靶反证）。
  9. 事实源不变量：同一测试内先 `assert created == 3`，再断言 `learning_events` / `mistakes` /
     `recitation_reviews` / `review_schedules` 四表 count 恒 0。
  10. 闸②不覆盖既有：先手填 `china`（`source='manual'`）→ band=16 灌 →
     `duplicate_casefold=1`、原行 `answer` 与 `source` 逐字不变、不产生第二行。
  11. 全量 `pytest -q` = 开工基线（`--collect-only` 实取，现值 1028）+ 本票新增条数；
     `ruff check --no-cache .` 全仓绿；新文件 LF / UTF-8 / 无 BOM。
  - **交付要求（非断言，别当靶）**：上报真仓 `band=9` 首灌与幂等重跑的实测耗时各一次。

- **蕴含自检（审核方已纸面推演，你须复跑确认；推不出的立刻停下上报，别硬凑）**：

  | # | DoD 靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | 摘掉 `Depends(require_parent)` | 红 | R1 + 实读 ⑨ | 现网 `require_parent` 未解锁必 403；摘掉即 200 |
  | 2 | 删 head 闸门（0025 库直接灌） | 红 | R3① | 实读 ②：service 首句 SELECT 抛 `OperationalError` → 裸 500，断言 409+code 必红 |
  | 3 | 闸门只比 `version_num`、不兜"表不存在" | 红 | R3① 含空库 | 实读 ③：空库 SELECT 抛错 → 500 而非 409 |
  | 4 | 词表缺失时回 200 `created=0` | 红 | R3② | 实读 ④：缺文件容忍 → 空索引 → 不判 `stats.total` 就是假成功 |
  | 5 | `VocabFormatError` 逃逸成 500 | 红 | R3③ | 坏结构 fail-fast 现网已实测；不捕获即 500 |
  | 6 | 六计数与库内行数不等 / fixture 空 | 红 | 任务 A 注入同一 index + DoD 6 存在性断言 | 手写字面 3/3/1；若无 `created>0`，空索引下全部相等恒真 |
  | 7 | seed 行 `source` 落 `manual` | 红 | R2 注入 + P6-4 定案 | `group by source` 必 == {('seed',3)} 且 `subject=='英语'` |
  | 8 | 连点两次仍新建 | 红 | DoD 7（承 P6-4 闸①） | **原推演有误，2026-11-28 修正并记第 41 次卡面缺陷（归审核方）**：单删 service 的显式 exact 闸**不会红**——`create_item`（:359）已按 subject+prompt 抛 `RecitationDuplicate`、`recitation_seed.py` 的 `except` 已计入 `duplicate_exact`，报告仍正确；须同时破坏冲突计数（`except` 分支不再 `+= 1`）才由幂等断言证伪 |
  | 9 | band 在导入期求值（缓存成常量） | 红 | R2 调用时取 | 实读 ⑩ 热生效每次重读文件 → 改档后 `seen` 必变；缓存则恒 3 |
  | 10 | 灌库写 `learning_events` 等四表 | 红 | 禁止项 + 实读 ⑦ | `create_item` 只 INSERT 条目；任一表 >0 即红（存在性由 `created==3` 兜住） |
  | 11 | 闸②降级成只比 exact | 红 | DoD 10（承 P6-4 裁定） | `China` 会新建第二行 → `created` 多 1、原行被视作未拦 |
  | 12 | 越界改动 / 加迁移 / 多回字段 | 红 | 白名单 + R4 + R5 | `git diff --name-only` 恰四项；响应体键集合 == 六计数名集合；加表则 `test_migrations.py` 23 张断言红 |

- **必改清单**：`wengu-api/app/api/recitations.py`（新路由 + `SeedVocabResponse` + docstring +
  四个 import）/ `wengu-api/tests/integration/test_recitation_seed_api.py`（新增）/
  `CHANGELOG.md` / `TICKETS.md`（本票状态行）/ `docs/STATUS.md`（头部三行快照·基线·全量数 +
  交付区新增本票 + **§1 内所有「当前待审」指针句一并翻转** + §2 路线表 Phase 6 行追加 P6-5 +
  §4.20 状态词 + §7 新增第 23 条欠账）/ `docs/tooling/qoder-build-plan.md`（投单块 + 交付后补记）。
  **明确不改**：`README.md`（现无 P6 系列条目；本票交付后家长界面上仍无按钮，写了即过实——
  第 34 / 35 次卡面纪律同族，普查结论入卡）、`目录结构.md`（本票零新 app 文件，且该文件不逐个
  列测试文件名）、`wengu-web/**`、`app/services/**`、`app/seed/**`、`migrations/**`、
  `requirements.txt`。

- **禁止**：加迁移 / 新表 / 新依赖 / 新索引；改 service 或 seed 层任何字节；端点收 `ceiling` /
  `subject` 等参数；加 `dry_run` / `Idempotency-Key` / 进度 / 分页 / 批量上限 / 后台任务 /
  应用层锁；回 created 的 id 列表；在本票做词卡 UI 或只读概览端点（P1 定案）；把 `created_by`
  写进响应或唯一键；`--skip` / `xfail`；测试里 subprocess 调 git / alembic（本仓已复发四次
  沙箱 dubious ownership 假红，旧库一律进程内 `command.upgrade`）。

- **残留风险（交付时如实报告）**：
  - 首灌写事务 8.6–16s（实测）**> `busy_timeout=5000`** → 灌库期间的并发写（孩子自评、家长
    手填）可能 `database is locked`。按 **P2 定案本票不改**，留痕时登 `docs/STATUS.md` §7
    第 23 条；按钮态防抖与"预计耗时"提示归词卡 UI 票。
  - 本票交付后家长**界面上仍无入口**（只能 curl / 脚本调用），真正可用要等词卡 UI 票。
  - band 改档前"本档可灌多少词"无只读预览（实读确认现无该端点，同归 UI 票）。
  - head 闸门用的是**字面** `0026_recitation_source`：将来任何加迁移的票必须把
    `app/api/recitations.py` 列入必改清单，否则本端点会把正常库判为未迁移（第 28 / 30 次
    纪律的延伸，出那张票时一并钉死）。

- **投单纪律**：`git fetch origin; git switch -c feat/p6-5-seed-vocab-endpoint origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对并贴清单（越界即停）；交付贴十一条 DoD 的运行态输出、蕴含表 12 条靶
  各 RED→GREEN、三道 409 的响应体原文、全量 pytest / ruff / 行尾守卫尾部统计；单列
  「审核方需复核的点」（R6 的 `to_thread` 与"闸门在事务前"属读码项，本票按 P4 定案不写字面守卫）；
  卡面与盘上不符时以盘上为准并上报，不要硬凑。

### P6-6 背诵页灌库入口（家长区按钮 + 只读预览；Phase 6 UI 接线票；零迁移零新依赖）

- **状态**：**已合并**（2026-11-28，PR #82 → main `848cb3d`，squash，交付单 commit `cd35d10`；
  **界面人工验收欠账转 12-01 试用首日**，决策人照合拍板，欠账登 STATUS §7 第 23 条）。四条口径由决策人 2026-11-28 拍板：**A** 本票含只读预览
  端点；**B** 富词卡（音标/释义原文/变形/词根家族/中文助记/语源）**不并入、另开 P6-7**；
  **C** 前端拆新文件；**D** 不给 `ItemView` 加 `source` 字段。蕴含自检 12 条有牙靶 + 2 条
  ③ 兜底注记，见下表与投单块。实际开工基线为 `origin/main` `6d9efd9`（P6-6 完整卡落盘提交），
  不是实读⑪所写的 `fa6e244`；以盘上为准。
- **标题改名说明**：本票原登记名"词卡 UI"（见下方「延后」清单既登记项）；因 B 定案把富词卡押给
  P6-7，本票实际交付物是**灌库入口 + 只读预览**，卡名按实交付命名，「延后」清单的历史原句只加
  指针括注、不改写。
- **需求出处**：下方「延后」清单既登记项「背单词前端页」与「首次批量导入向导」；P6-5 卡面裁定
  P1 时写明"预览的消费者是 UI，归 UI 票"——本票即该笔的兑现，非新造需求。
- **依赖**：P6-5（`POST /api/recitations/seed-vocab` + 三道 409 闸门已合并 `c23480c`）。
  **本票性质**：后端只加**一个只读预览端点**，前端加一个家长区区块 + 三个纯函数；零迁移、
  零新表、零新依赖、零 service 改动、零 `client.ts` 改动。
- **盘上实读（2026-11-28 审核方实测，写断言时逐字以此为准）**：
  ① 后端 `ItemView` 字段为 `id / subject / prompt / answer / unit / status / created_by /
  created_at`——**没有 `source`**；`RecitationFilters` 只有 `subject / status / limit / offset`，
  无来源过滤。故前端无法区分 seed 与手填条目（与裁定 D 一致，本票不开这个口）。
  ② 全仓 `load_vocab` 仅被 P6-5 端点调用一处（`recitations.py:744`）——音标/词根家族/助记/语源
  在 HTTP 面上**完全不存在**，`recitation_items` 只有 `prompt` 与 `answer` 两列承载内容。
  ③ 无"本档可灌多少 / 已灌多少"的预览口（P6-5 当时判给 UI 票）。
  ④ 前端体量：`src/pages/RecitationsPage.tsx` **1229 行**（P3-3a/b/c + 默写 + 听写同页），
  `src/api/endpoints.ts` 1107 行、`src/api/types.ts` 1023 行。
  ⑤ 家长门是**页面内联**的：`{!unlocked && <Alert title="条目维护属于家长操作">}`（:568）+
  `{unlocked && <Card>家长维护…</Card>}`（:575）；`/recitations` 在 `src/lib/nav.ts` 属**孩子组**、
  非 `parentOnly`。新区块必须沿用这种内联门，**不得改 nav 分组**。
  ⑥ 防抖惯例：`busyId` state（:80）+ `loading={busyId === …}` + `disabled={busyId !== null}`
  （:546 / :555）。回执惯例：`Alert title={`导入完成：成功 ${n} 条`}` + "重复 M 条（未覆盖已有
  条目）" + 列表 >5 截断加"等"（:674 / :814）。
  ⑦ 请求层：`DEFAULT_TIMEOUT_MS = 30_000`（`src/api/client.ts:1`，`AbortController` 实现），
  `requestJson<T>(path, method, body?, timeoutMs = DEFAULT_TIMEOUT_MS)`（:119-123）**第四参已支持
  覆写**——本票零改 `client.ts`。
  ⑧ `src/setup/gradeScope.ts` 有 `GRADE_SCOPE_OPTIONS = [{6,小学},{9,初中},{16,高中}]`
  （`as const`）与 `parseGradeScope`，其注释明写"收窄发生在服务端，**前端绝不按它过滤列表**"——
  本票只把它用作**档位标签展示**，不得据它做任何本地过滤。
  ⑨ 前端测试面只有纯函数：`package.json` scripts `test = node --test "tests/*.test.ts"`、
  `lint = tsc --noEmit`、`build = tsc --noEmit && vite build`；现 `tests/` 十个文件
  **61 tests / 0 fail**（审核方 host 实跑，node v24.14.1）；**无组件测试框架、无 jsdom**。
  ⑩ 耗时实测（审核方临时库）：band=9 首灌 **6.779s**、band=16 首灌 **15.993s**、幂等重跑
  **0.486s**；`busy_timeout=5000`（`app/core/database.py`）；默认档位 **16 = 全量 3318 条**，
  初中家庭需先调 9。
  ⑪ 基线：后端全量 **1037 passed**（main `fa6e244`，交付时以 `--collect-only` 实取为准）；
  前端 **61 tests**（交付时以 `node --test` 实取为准）；业务表 **23 张**、head
  `0026_recitation_source` 本票不变。
  ⑫ `目录结构.md` 是**目录级 + 举例粒度**（`components/` 行写"PomodoroTimer 等"、`lib/` 行只列
  `dates.ts` 而实际六个、`tests/` 行仍写"mergeSelection 单测"而实际十个文件）→ 本票新增文件
  **不改该文件**，已核实关闭。

- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **A（含预览）** 新增 `GET /api/recitations/seed-vocab/preview`，挂 `require_parent`，只读，
     返回 `{band, visible_total, seeded_total, not_installed}`；`band` 取 `seed_grade_ceiling()`
     **调用时值**（与 P6-4/P6-5 同口径）；`visible_total = len(index.visible(band))`；
     `seeded_total` = `COUNT(*) WHERE subject='英语' AND source='seed'`。
  2. **A 的差异点**：预览是只读查询，词表缺失或坏结构一律 **200 + `not_installed=true` +
     `visible_total=0`**，**不得沿用 POST 侧的 409**——按钮置灰靠它判定，返回 409 会让前端把
     "没装词表"渲染成错误弹窗。
  3. **B（不并）** 富词卡押给 P6-7：本票**不新增任何词表详情端点**、不展示音标/词根/助记/语源，
     也不为此预留字段。
  4. **C（拆文件）** 纯函数落 `wengu-web/src/lib/seedVocab.ts`（与 `nav.ts` / `dashboard.ts` /
     `pomodoro.ts` 同类），区块落 `wengu-web/src/components/SeedVocabPanel.tsx`（与 `AppLayout` /
     `QuizQuestionCard` 同类）；`RecitationsPage.tsx` **只加一处挂载**，不得在该页继续堆新逻辑。
     两者均落既有目录，不新建子目录（理由见实读 ⑫）。
  5. **D（不加 source）** `ItemView` 与前端 `RecitationItem` 接口字段集合**一字不改**；"已灌 M 条"
     由裁定 1 的后端 COUNT 提供。凡"顺手给响应加字段"即越票。
  6. **前端超时口径**：seed 的 POST 调用必须显式传 `timeoutMs`，常量落在 `seedVocab.ts` 名为
     `SEED_REQUEST_TIMEOUT_MS`、字面值 **120_000**（> 默认 30_000；band=16 实测 16.0s，留余量）。
     预览请求用默认超时。
  7. **可验证性边界（本票如实承认，不许假装）**：渲染层无测试框架，故 UI 呈现类要求写进
     【人工验收步骤】（交付要求、非断言）；只有纯函数与后端端点进 DoD 断言。

- **任务**：
  A) `wengu-api/app/api/recitations.py`：新增 `SeedVocabPreviewResponse` +
     `GET /api/recitations/seed-vocab/preview`（`dependencies=[Depends(require_parent)]`、只读、
     装载走 `asyncio.to_thread`、缺文件/坏结构 → 200 + `not_installed=true`）。
     **不改** P6-5 的 POST 端点与三道闸门。
  B) `wengu-web/src/lib/seedVocab.ts`（新）：`SEED_REQUEST_TIMEOUT_MS` +
     `describeSeedReport(report): string` + `parseSeedVocabError(err): string` +
     `seedButtonState({unlocked, busy, not_installed}): {disabled: boolean, hint: string}`。
  C) `wengu-web/src/components/SeedVocabPanel.tsx`（新）：档位标签（复用 `GRADE_SCOPE_OPTIONS`
     仅作展示）+ 可灌/已灌计数 + 灌库按钮（确认框 + 防抖 + loading）+ 六计数回执 Alert +
     三种 409 的差异化文案 + 超时文案。
  D) `wengu-web/src/api/{endpoints,types}.ts`：`getSeedVocabPreview()` 与
     `seedVocab(timeoutMs = SEED_REQUEST_TIMEOUT_MS)` 两函数、两个接口；`RecitationsPage.tsx`
     在家长维护卡之后挂 `<SeedVocabPanel />` 一处。
  E) 测试：`wengu-api/tests/integration/test_recitation_seed_preview.py`（新）+
     `wengu-web/tests/seedVocab.test.ts`（新）。
  F) 文档：`CHANGELOG.md` 新条目；`docs/STATUS.md` 六处翻新（见必改清单）；本票状态行翻转；
     「延后」清单的历史原句已加指针括注（本卡落盘时一并写，施工方不必再改）。

- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；合成 fixture；不写会漂的计数）**：
  1. 零改面：`app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、
     `requirements.txt`、`wengu-web/src/api/client.ts`、`wengu-web/package.json` diff 全空；
     零迁移（head 仍 0026、业务表仍 **23 张**、`test_migrations.py` 未改仍绿）。
  2. 预览端点未解锁 → **403**。
  3. `seeded_total` 严格等于"英语 + seed"行数：fixture 置 `1 条英语 manual + 3 条英语 seed +
     1 条数学 seed` → 断言手写字面 **3**。
  4. `band` 调用时取：默认档断言一次，`PUT /api/config` 改 16→9 再断言 `band` 与 `visible_total`
     同步变小（**两次数值必须不同**，防空集恒真）。
  5. 词表缺失（删 `levels.json` + `words.json`）→ **200** 且 `not_installed=true` 且
     `visible_total=0`；坏结构（`words.json` 写成数组）→ 同样 **200**；两者均**不得** 409。
  6. `describeSeedReport` 返回串同时含 `created / duplicate_exact / duplicate_casefold /
     null_answer` 四个数值与中文说明，缺一即红。
  7. `parseSeedVocabError` 对 `db_not_migrated / vocab_not_installed / vocab_invalid` 三种 code
     各出**互不相同**且各含关键词的文案；合并成通用文案即红。
  8. `seedButtonState` 三个置灰条件逐条有效：`{unlocked:false}`、`{busy:true}`、
     `{not_installed:true}` 各断言 `disabled === true`；去掉任一条件即红。
  9. `GET /api/recitations` 响应项的键集合**不含 `source`**（同测试先断言原七键全在，防空集恒真）。
  10. `SEED_REQUEST_TIMEOUT_MS` 字面 **120_000** 且 `> 30_000`；改成 20_000 即红。
  11. 后端全量 `pytest -q` = 开工基线（`--collect-only` 实取，现值 1037）+ 本票新增条数；
     `ruff check --no-cache .` 全仓绿。
  12. 前端 `node --test` = 基线（实取，现值 61）+ 本票新增、**0 fail**；`npm run lint` 绿、
     `npm run build` 绿；新增文件 LF / UTF-8 / 无 BOM。
  - **【人工验收步骤】（交付要求，非断言——渲染层无测试框架，本票不假装）**：贴出实际界面回执
    文本，逐项确认：解锁后看到档位与两计数 → 点一次出现六计数回执 → 灌库中按钮 loading 且重复
    点击不叠加 → 未解锁 / 未装词表时按钮置灰且文案分别正确 → 三种 409 的提示语各不相同；
    另报真仓 band=9 首灌与重跑的实测耗时各一次。

- **蕴含自检（审核方已按 §8 三条自检逐条纸面推演；推不出的立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | 摘掉预览端点的 `Depends(require_parent)` | 红 | 裁定 1 | 现网 `require_parent` 未解锁必 403，摘掉即 200 |
  | 2 | `seeded_total` 去掉 `source='seed'` | 红 | 裁定 1 的 COUNT 字面条件 | fixture 有 1 条英语 manual → 数全表得 4，断言 3 红 |
  | 3 | `seeded_total` 去掉 `subject='英语'` | 红 | 同上 | 数学 seed 1 条混入 → 得 4 红 |
  | 4 | `band` 写死 16（不读热配置） | 红 | 裁定 1"调用时取" | DoD 4 要求改档前后两次数值不同，写死则相同 → 红 |
  | 5 | 词表缺失沿用 POST 侧 409 | 红 | 裁定 2（本票差异点） | DoD 5 断言 200 + `not_installed`；返回 409 即红 |
  | 6 | `describeSeedReport` 漏一个计数 | 红 | 裁定 6 / 任务 B 签名 | DoD 6 逐数断言，缺串即红 |
  | 7 | `parseSeedVocabError` 三码合一 | 红 | DoD 7 互不相同 | 合并后三断言至少两条相等 → 红 |
  | 8 | `seedButtonState` 去 `busy` | 红 | 实读 ⑥ 防抖惯例 | `{busy:true}` 断言 disabled |
  | 9 | 去 `!unlocked` | 红 | 实读 ⑤ 内联门 | 同上 |
  | 10 | 去 `not_installed` | 红 | 裁定 2 | 同上 |
  | 11 | 给 `ItemView` 加 `source` | 红 | 裁定 D | DoD 9 键集合不含 source；七键存在性防空集恒真 |
  | 12 | `SEED_REQUEST_TIMEOUT_MS` 改 20_000 | 红 | 裁定 6 字面钉死 | DoD 10 双断言（== 120_000 且 > 30_000） |
  | 13 | 〔**不列靶**〕"再点不会重复入库" | — | **§8 ③ 兜底** | 该行为由 P6-4 三级闸与 P6-5 幂等测试钉死，**删本票前端任何一处都不会红**——属恒绿靶，故不写进 DoD，仅在按钮文案引用其结论 |
  | 14 | 〔**不列靶**〕"灌库不写 mistakes / learning_events" | — | **§8 ③ 兜底** | 已由 P6-5 DoD 9 在服务层断言；本票是调用方，重列即交出假绿守卫 |

- **必改清单**（共 **12 个文件**）：`wengu-api/app/api/recitations.py` /
  `wengu-api/tests/integration/test_recitation_seed_preview.py`（新增）/
  `wengu-web/src/lib/seedVocab.ts`（新增）/ `wengu-web/src/components/SeedVocabPanel.tsx`（新增）/
  `wengu-web/src/pages/RecitationsPage.tsx`（仅挂载一处）/ `wengu-web/src/api/endpoints.ts` /
  `wengu-web/src/api/types.ts` / `wengu-web/tests/seedVocab.test.ts`（新增）/ `CHANGELOG.md` /
  `TICKETS.md`（本票状态行）/ `docs/STATUS.md`（头部三行 + 交付区新增本票 +
  **§1 内所有「当前待审」指针句一并翻转** + §2 路线表 Phase 6 行 + §4.20 状态词 +
  §7 第 23 条补注）/ `docs/tooling/qoder-build-plan.md`（本投单块 + 交付后补记）。
  **明确不改**：`app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、
  `requirements.txt`、`wengu-web/src/api/client.ts`（`requestJson` 第四参已够用）、
  `wengu-web/package.json`（零新依赖）、`README.md`（用户可见特性段等 P6-7 一并写，避免两次改
  口径）、`目录结构.md`（实读 ⑫ 已核实：目录级 + 举例粒度，新增文件不使其失真）。

- **禁止**：给 `ItemView` / `RecitationItem` 加 `source` 或任何字段；新建词表详情端点或富词卡
  （B 定案押 P6-7）；改 P6-5 的 POST 端点与三道闸门；改 `client.ts` 默认超时；按
  `GRADE_SCOPE_OPTIONS` 在本地过滤列表（它自己的注释禁止）；把预览端点写成 409；给按钮加轮询 /
  自动触发 / 进度条 / 后台任务；在 `RecitationsPage.tsx` 里堆新逻辑而不拆文件（C 定案）；
  把渲染层表现写成"变异必红"的自动靶（无框架，写了就是假绿守卫）；`--skip` / `xfail`；
  测试里 subprocess 跑 git / alembic / npm。

- **残留风险（交付时如实报告）**：
  - 慢机首灌可能逼近甚至超过放宽后的 120s——以实测为准上报；`AbortController` 中断**只中断前端
    等待、服务端事务照常完成**，故超时文案必须写"再点一次是安全的（幂等）"，不得写"失败请勿重试"。
  - 预览端点每次请求都 `load_vocab()`（实测装载 0.25s）——本票不做缓存与常驻；若试用中该区块
    刷新频繁导致可感知延迟，另票议（不预设）。
  - 富词卡、`source` 徽标、「首次批量导入向导」是否需要，全部等 12-01 试用反馈后定（裁定 B）。
  - 本票交付后**孩子侧无变化**，入口仅在家长区解锁时出现。

- **投单纪律**：`git fetch origin; git switch -c feat/p6-6-seed-vocab-ui origin/main`；一票一 PR
  分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前 `git diff --name-only`
  核对并贴清单（越界即停，**白名单是 12 个文件**）；交付贴十二条 DoD 的运行态输出、蕴含表
  1–12 各 RED→GREEN、第 13/14 两条"不列靶"的理由复述、【人工验收步骤】的界面回执原文、
  后端 pytest / ruff / EOL 与前端 `node --test` / tsc / build 的尾部统计；单列「审核方需复核的点」；
  卡面与盘上不符时以盘上为准并上报，不要硬凑。

### P6-7 词卡富化（只读词表详情端点 + 背诵页展开卡；零迁移零新依赖）

- **状态**：**已合并**（2026-11-30，PR #84 → main `69af37f`，squash，交付单 commit `f044041`，
  基线 `034307d`）。四条口径由决策人 2026-11-29 拍板：**P1** 详情端点**孩子可访问**
  （不挂 `require_parent`）；**P2** 词表缺失走 **200 降级**（非 409）；**P3** 批量上限 **20**；
  **P4** 英文释义**默认折叠**。范围由 2026-11-29 实测字段覆盖率当场定死，不以"等试用反馈"搪塞——
  试用只决定优先级，不决定范围。蕴含自检 10 条有牙靶 + 2 条 ③ 兜底注记，均已复跑（审核方另加
  5 条换靶探针全红，见 STATUS 交付区复验条）。
- **需求出处**：本段下方「延后」清单既登记项「背单词前端页」；P6-6 交付时把富词卡押给本票。
- **依赖**：P6-3（`VocabIndex` / `load_vocab` / `by_word`）+ P6-4（seed 条目已在池子里）+
  P6-6（背诵页已有灌库区块与挂载点）。**本票性质**：后端加**一个只读详情端点**，前端加一个展开词卡
  区块 + 一个纯函数模块；零迁移、零新依赖、零 service / seed 改动、详情数据**不落 SQLite**
  （AGENTS §5 外部数据分发纪律：seed 随仓库 JSON 分发、运行时读内存索引）。
- **盘上实读（2026-11-29 审核方实测，写断言时逐字以此为准）**：
  ① 字段覆盖率（`load_vocab('../seeds')` 实跑，总数 3318）：`phonetic` **3256（98%）**、
  `definition` **3260（98%）**、`translation` 3301（99%，即现有 answer）、`exchange` **2594（78%）**、
  `exam_badges.tags` 非空 **3124（91%）**、`collins` 3022、`oxford` 2425、`bnc`/`frq` 3301、
  `senior_tier` 3066、`unaudited=True` **150**、`forms` 长度>1 仅 **199**、
  **`pos` 非空 = 0**、**`root_meaning` 非空 = 133（4%）**。
  ② 分档覆盖：`visible(6)=501` 有 `root_family` 356（71%）；`visible(9)=1775` 有 **1212（68%）**、
  有 `root_meaning` 仅 **56（3%）**；`visible(16)=3318` 有 root_family 2277（68%）、root_meaning 133（4%）。
  ③ `root_family` 元素结构（`_build_roots` 返回）：`(root, path_tuple, mnemonic)` 三元组，
  `mnemonic` 即 `root_meaning` 同族数据（4%）；`VocabExamBadges` = `collins: str|None` /
  `oxford: str|None` / `tags: tuple[str, ...]`。
  ④ 多词短语：全量含空格 **124** 条，其中 `visible(9)` 内 114 条、**高中新增 10 条**——与 P6-4
  卡面"高中词表含 10 个多词短语"自洽（口径 = 含空格，不含 `a/an` 这类斜杠形）。
  ⑤ 长度常量：`CreateItemRequest.prompt` / `UpdateItemRequest.prompt` 均为 `max_length=500`
  （:101 / :107）；CSV 导入侧是另一套 `prompt ≤200`（P3-3b）。**本票不新设第三个长度常量**——
  详情是查索引，查不到即 `found=false`，加长度闸等于造无消费者的第二套上限。
  ⑥ `MAX_DAILY_RECITATION_LIMIT = 20`、`DEFAULT_DAILY_RECITATION_LIMIT = 5`
  （`runtime_config.py:36-37`）→ 到期页最多 20 条，故批量上限取 **20** 与之对齐。
  ⑦ 前端：到期卡片 prompt 渲染在 `RecitationsPage.tsx:520`、answer 在 :522/:538；`Badge` 已有
  先例（:503/:505/:509/:880/:1046），`Tooltip` 先例在 `components/ColorSchemeToggle.tsx:57`；
  页面无 `Collapse`/`Accordion` 先例。P6-6 挂载点在 :905-906。
  ⑧ `load_vocab()` 装载实测 **0.25s**（P6-3 复验记录）；P6-6 预览端点每次请求重新装载、不缓存。
  ⑨ 基线：后端 **1049 passed** / 前端 **69 tests**（main 以 `git log -1` 实取为准；
  `v0.8.0` 标签已于 2026-11-29 撤下，待本票合并后重打，使该版本含词卡富化。交付时以
  `--collect-only` 与 `node --test` 实取为准）；业务表 **23 张**、head `0026_recitation_source`。

- **范围（由 ① ② 覆盖率当场定死，不得重开）**：
  - **露**：`phonetic`（98%）· `definition`（98%，默认折叠）· `exchange`（78%）·
    `exam_badges.tags` + `collins` + `oxford`（91%/91%/73%）· `word_roots`（root + path 链，68%）·
    `unaudited` 标注（150 条，AGENTS §2.6 硬要求 UI 提示，**与试用无关**）· `senior_tier`。
  - **不露**：`pos`（**0 条有值**）· 中文助记 `root_meaning`（**4%**，visible(9) 仅 56 条——
    露了就是"看起来有其实空转"）· 卡片级语源（署名义务已由 `LICENSE-data.md` /
    `THIRD-PARTY-NOTICES.md` 承担）。

- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 详情端点**：`GET /api/recitations/vocab-detail?prompts=<逗号分隔>`；
     **只做 `by_word` 精确匹配**，**禁止 casefold 兜底**（P6-4 裁定 5 让 `miss`/`Miss` 并存，
     兜底必然错配）；批量上限 **20**（对齐实读 ⑥，两侧手写字面断言）；`prompts` 为空 →
     **200 + 空 items**（不是 422）；单项空串 → 该项 `found=false` + `reason="empty"`，
     **不整批拒**（与 CSV 导入"坏行只报告不阻断好行"的现网哲学一致）；重复项**不去重**
     （`requested` = 提交条数）；不新增长度常量（见实读 ⑤）。
  2. **R2 鉴权与降级**：**不挂 `require_parent`**（词卡是给孩子看的，与 `/api/recitations/due`
     同侧只读；响应只含词表静态字段，**不含任何用户数据**）；词表缺失或坏结构 →
     **200 + `vocab_available=false` + 全部 `found=false`**，孩子区不得弹错误页（P2 定案）。
  3. **R3 响应契约（键集合恒定，便于精确相等断言）**：顶层 4 键
     `{requested, found_count, vocab_available, items}`；单项固定 **12 键**
     `{prompt, found, reason, phonetic, definition, exchange, collins, oxford, exam_tags,
     word_roots, unaudited, senior_tier}`——未命中时后 9 个取 `null` / `[]`、`reason` 非空；
     `word_roots` 元素为 `{root, path}`（**不含 mnemonic**）。
  4. **R4 装载方式**：`await asyncio.to_thread(load_vocab)`，与 P6-5/P6-6 同纪律；
     **不落 SQLite、不加缓存、不常驻**（超阈值另票）。
  5. **R5 前端消费形态**：进入今日卡片列表**不预取**；**首次展开任一词卡时一次批量取回本页全部
     prompts**（≤20），后续展开本地渲染——这是批量上限的真实消费者，不是预留能力。
  6. **R6 展示规则**：`buildCardSections(detail)` 决定区块，**字段为空则该区块整块不出现**
     （不堆"—"占位）；`unaudited=true` 必含"数据未审核"提示（Badge + Tooltip）；
     英文释义**默认折叠一行、点击看全**（P4 定案）。落点：纯函数 `src/lib/vocabCard.ts`、
     区块组件 `src/components/VocabCard.tsx`、页面只加挂载与展开态（承 P6-6 C 定案，
     不在 `RecitationsPage.tsx` 堆新逻辑）。

- **任务**：
  A) `wengu-api/app/api/recitations.py`：`VocabDetailItem` / `VocabDetailResponse` +
     `GET /api/recitations/vocab-detail`（按 R1/R2/R3/R4；顶部 docstring 增一段 P6-7 说明）。
     **不改** P6-5 POST、P6-6 预览端点与三道闸门。
  B) `wengu-web/src/lib/vocabCard.ts`（新）：`MAX_DETAIL_PROMPTS = 20` +
     `buildCardSections(detail)` + `collectPagePrompts(dueItems)`。
  C) `wengu-web/src/components/VocabCard.tsx`（新）：按 R6 渲染区块（折叠释义、unaudited 提示）。
  D) `wengu-web/src/api/{endpoints,types}.ts`：`getVocabDetail(prompts)` + 两个接口；
     `RecitationsPage.tsx` 到期卡片加"看词卡"展开态（首次展开触发一次批量请求）。
  E) 测试：`wengu-api/tests/integration/test_vocab_detail_api.py`（新，自带最小词表 fixture，
     含 `miss`/`Miss` 并存、`unaudited` 词、空字段词、root 链）+ `wengu-web/tests/vocabCard.test.ts`（新）。
  F) 文档：`CHANGELOG.md`；`docs/STATUS.md` 六处翻新（见必改清单）；`TICKETS.md` 本票状态行 +
     「延后」清单再加一条时间性括注（旧括注不改写）；本文件投单块与交付后补记。

- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；合成 fixture 词表；不写会漂的计数）**：
  1. 白名单 12 文件 + `app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、
     `requirements.txt`、`wengu-web/src/api/client.ts`、`package.json`、`run-trial.ps1`、
     `deploy-local.ps1` diff 全空；零迁移（head 仍 0026、业务表仍 **23 张**、
     `test_migrations.py` 未改仍绿）。
  2. 精确匹配：fixture 同时有 `miss`（漏掉）与 `Miss`（小姐），请求 `prompts=miss` →
     只命中 `miss`、`Miss` 不得出现（禁 casefold 兜底）。
  3. 批量上限两侧字面：**20** 条 → 200；**21** 条 → **422**；`prompts` 为空 → **200** 且
     `requested == 0`、`items == []`。
  4. 混批非法项：`prompts=,apple,cat`（首项空串）→ **200**，空串项 `found=false` +
     `reason=="empty"`，`apple`/`cat` 正常命中；`requested==3`、`found_count==2`。
  5. 响应契约：顶层键集合 == `{requested, found_count, vocab_available, items}`；单项键集合
     == R3 的 12 键，**不含 `pos` 与 `root_meaning`**；同测试先断言命中项 `phonetic` ==
     fixture 手写字面值（防空 items 恒真）。
  6. 字段值逐项 == fixture 手写字面：`definition` / `exchange` / `collins` / `oxford` /
     `exam_tags` 顺序 / `word_roots[0].root` 与 `.path` 链 / `unaudited` / `senior_tier`。
  7. 词表缺失（`WENGU_SEEDS_DIR` 指向无 `vocab/` 的目录）→ **200** + `vocab_available=false` +
     全部 `found=false`；**未解锁家长区请求该端点 → 200**（孩子可访问，P1 定案）。
  8. 前端纯函数：`unaudited=true` → 区块列表必含提示项；字段全空 → 区块列表为空；
     `word_roots` 存在 → 含 root+path 区块；`collectPagePrompts` 去重后 ≤20。
  9. 后端全量 `pytest -q` = 开工基线（`--collect-only` 实取，现值 1049）+ 本票新增条数；
     `ruff check --no-cache .` 全仓绿；EOL 守卫绿。
  10. 前端 `node --test` = 基线（实取，现值 69）+ 本票新增、0 fail；`npm run lint` 绿、
      `npm run build` 绿；新文件 LF / UTF-8 / 无 BOM；文档四处（CHANGELOG / STATUS 六处 /
      TICKETS 状态行 + 延后括注 / 本文件补记）与实跑一致。
  - **【人工验收步骤】（交付要求，非断言——渲染层无测试框架，本票不假装）**：真机展开一张 seed
    词卡，逐项确认：音标 / 英文释义默认折叠且可展开 / 变形 / 考试标签与 collins / oxford /
    词根链（root + path）显示正常；**空字段区块整块不出现**；`unaudited` 词有"数据未审核"提示；
    反复展开不重复发请求（一次批量后本地渲染）；词表未装时页面文案可读；另报单次详情请求实测耗时
    （对照装载 0.25s）。

- **蕴含自检（审核方已按 §8 三条自检逐条纸面推演；推不出的立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | 批量上限从 20 改大或删校验 | 红 | R1 + DoD 3 两侧字面 | 21 条应 422；改大则 200 → 红 |
  | 2 | 空 `prompts` 返回 422 | 红 | R1 空批语义 | DoD 3 断 200 + `requested==0` |
  | 3 | 加 casefold 兜底（`miss` 命中 `Miss`） | 红 | R1 精确匹配（承 P6-4 裁定 5） | DoD 2 断言结果集不含 `Miss`；兜底必错配 → 红 |
  | 4 | 响应多出 `pos` 或 `root_meaning` | 红 | 范围裁定 + R3 键集合精确相等 | DoD 5 键集合断言 → 红 |
  | 5 | 词表缺失返回 409 | 红 | R2（P2 定案 200 降级） | DoD 7 断 200 + `vocab_available=false` |
  | 6 | 端点挂上 `require_parent` | 红 | R2（P1 定案孩子可访问） | DoD 7 断未解锁 200；挂依赖 → 403 → 红 |
  | 7 | 单项空串让整批 422 | 红 | R1 单项非法只标记 | DoD 4 断好项仍命中、坏项 `reason=="empty"` |
  | 8 | `buildCardSections` 对 `unaudited` 不产提示区块 | 红 | R6（AGENTS §2.6 硬要求） | DoD 8 逐条存在性断言 |
  | 9 | 字段全空仍输出占位区块 | 红 | R6 空字段整块不出现 | DoD 8 断言区块列表为空 |
  | 10 | `word_roots` 里塞回 `mnemonic` | 红 | R3（`{root, path}`，助记 4% 不露） | DoD 6/5 键与值断言 → 红 |
  | 11 | 〔**不列靶**〕展开交互与请求去重（"不重复发请求"） | — | **§8 ③ 兜底**：渲染层无测试框架，写自动靶即假绿守卫 | 进【人工验收步骤】；可测部分由靶 8/9 承担 |
  | 12 | 〔**不列靶**〕详情 GET 不写 `learning_events` / `recitation_reviews` | — | **§8 ③ 兜底**：只读端点无写入语句（P6-6 预览同性质已按此处理），重列即交出假绿守卫 | 代码审查 + 无 `session.begin()` 写路径兜底 |

  空集自检：靶 4/6 的键集合与状态断言前，必须先断"fixture 命中项确实返回了手写字面 `phonetic`"
  （防"items 为空也恒真"）；靶 8 靠 fixture 里 `unaudited` 词存在性；靶 1 两侧都断。

- **必改清单**（共 **12 个文件**）：`wengu-api/app/api/recitations.py` /
  `wengu-api/tests/integration/test_vocab_detail_api.py`（新增）/ `wengu-web/src/lib/vocabCard.ts`（新增）/
  `wengu-web/src/components/VocabCard.tsx`（新增）/ `wengu-web/src/pages/RecitationsPage.tsx`（展开态 + 挂载）/
  `wengu-web/src/api/endpoints.ts` / `wengu-web/src/api/types.ts` / `wengu-web/tests/vocabCard.test.ts`（新增）/
  `CHANGELOG.md` / `TICKETS.md`（本票状态行 + 「延后」清单时间性括注）/ `docs/STATUS.md`（头部三行 +
  交付区新增本票 + **§1 内所有「当前待审」指针句一并翻转** + §2 路线表 Phase 6 行 + §4.20 状态词 +
  §7 视残留增补）/ `docs/tooling/qoder-build-plan.md`（本投单块 + 交付后补记）。
  **明确不改**：`app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、
  `requirements.txt`、`wengu-web/src/api/client.ts`、`package.json`、`run-trial.ps1`、
  `deploy-local.ps1`、`README.md`（用户可见特性段等试用稳定后统一补，避免两次改口径）、
  `目录结构.md`（落点均为既有目录，粒度不逐个列前端文件，P6-6 已实读确认）。

- **禁止**：加 `pos` / 中文助记 / 卡片级语源展示；给详情端点挂 `require_parent`；词表缺失返回
  409 或抛错；加 casefold 兜底匹配；新设第三个 prompt 长度常量；把详情落进 SQLite 或加缓存/常驻；
  改 P6-5 POST、P6-6 预览与三道闸门；改现有 `due` / 列表响应契约；在 `RecitationsPage.tsx` 堆
  新逻辑而不拆文件（R6）；做发音 TTS、词表搜索翻页、默写卷复用；把渲染层表现写成自动靶；
  `--skip` / `xfail`；测试里 subprocess 跑 git / alembic / npm。

- **残留风险（交付时如实报告）**：
  - 单次请求含 `load_vocab()` 装载（实测 0.25s）——本票不缓存；若试用中展开有可感知延迟，
    另票议缓存/常驻（不预设）。
  - `exchange` 22%、`word_roots` 32% 的词无值，靠"空区块不出现"消化；若孩子反馈"想看却没内容"
    属数据面事实，不做占位也不编造。
  - 词卡信息密度与"自评间隔重复"的轻量定位存在张力：人工验收步骤需如实记录孩子侧观感，
    作为 P6-7 之后是否继续富化的依据。
  - P6-6 界面验收与 P4-2 脚本验收两项欠账仍在（STATUS §7 第 24 条），本票不吞并。

- **投单纪律**：`git fetch origin; git switch -c feat/p6-7-vocab-card origin/main`；一票一 PR
  分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前 `git diff --name-only`
  核对并贴清单（越界即停，**白名单是 12 个文件**）；交付贴十条 DoD 运行态输出、蕴含表 1–10 各
  RED→GREEN、第 11/12 条"不列靶"的理由复述、【人工验收步骤】真机原文与单次耗时、后端
  pytest / ruff / EOL 与前端 `node --test` / tsc / build 尾部统计；单列「审核方需复核的点」；
  卡面与盘上不符时以盘上为准并上报，不要硬凑。

- **交付补记（2026-11-30，交付时待审；其后已合并 PR #84 → main `69af37f`）**：
  - 实现逐条符合 R1–R6：后端只读详情端点 + 固定响应模型；前端纯函数、独立词卡组件与页面挂载；
    `app/services/**` / `app/seed/**` / `app/models/**` / `migrations/**` 与依赖、写端点均未改。
  - 后端新增 8 条集成测试，全量 **1057 passed in 491.32s**（基线 1049 + 8）；Ruff 全绿；
    迁移/EOL/文档守卫全绿；零迁移，head `0026_recitation_source`、业务表 23 张。
    前端新增 6 条纯函数测试，**75 tests / 0 fail**；lint 绿、build **5.24s / 810 modules**。
  - 十个变异靶均实跑 RED→GREEN，逐靶恢复原字节并核 SHA-256；其中 casefold 靶按反序索引查找，
    避免 `miss` 插入在前造成"变异仍绿"的假阴性。第 11 项展开/请求去重、第 12 项只读零写入
    按 ③ 兜底不列自动靶，理由分别为无组件测试框架、只读端点写码审查 + 降级验证。
  - 【人工验收原文】真实 seed + 临时合成条目 Friday / apple / not-a-word（未用真实学生数据）：
    Friday 显示 `'fraidi`、`n. the sixth day of the week; the fifth working day`、`s:fridays`、
    `zk · gk · ielts`、Collins `4`、Oxford `1`、`day → day → day → Friday`，Badge「数据未审核」
    与 Tooltip「该词条来自未审核课标数据，请结合教材核对。」可见；释义折叠一行、点击后展开，
    按钮变「收起释义」。apple 无词根时不出现词根区块；not-a-word 显示「词表中没有这个词的更多信息。」
    缺词表显示「课标词表未安装或无法读取，暂时没有更多词卡信息。」
    首次展开仅发一次 `prompts=Friday%2Capple%2Cnot-a-word` 详情请求；三次展开、收起再展开后仍为
    **1 次请求**，单次 **402.5ms**，控制台 error/warn **0**。P6-6 与 P4-2 既有欠账不勾销。
  - 审核方需复核：12 键契约与大小写敏感、坏词表降级、首次批量请求守卫、空区块/未审核提示、
    文档头部与四处交付记录；缓存与词表覆盖率均按残留风险留待试用反馈，不在本票扩面。

### 延后（各另票，不在数据层内）
背单词前端页（词卡展示音标/释义/变形/词根家族/中文助记/语源）（**2026-11-28 拆分：灌库入口 +
只读预览已出 P6-6 完整卡；富词卡与词表详情端点押 P6-7，等 12-01 试用反馈再定范围**）
（**2026-11-29 更正：范围已按字段覆盖率当场定死并出 P6-7 完整卡——`pos` 覆盖 0 条、中文助记仅 4%，
故不露；试用只决定优先级，不决定范围**）；
（**2026-11-30 交付补记：P6-7 只读详情端点与背诵页展开卡已交付待审；首字母/专名经大小写敏感精确匹配，
`pos` 与中文助记按裁定不露，卡片级语源由第三方署名文档承担**）
（**2026-11-30 已合并：PR #84 → main `69af37f`，词卡富化落地，背单词数据→引擎→端点→页面→词卡全链闭合**）；
`dictation_sheets` 对 seed 词的复用；
~~seed 导入的 parent API 端点~~（**已细化为上方 P6-5 完整卡，2026-11-28**）+ 首次批量导入向导
（归词卡 UI 票）；OCR 逐字比对把初中正文升级到 verbatim。

---

## Phase 7 —— 界面呈现适配（2026-12-01 试用首日反馈登记；受众 = 全体自托管家庭，非维护者单机）

### P7-1 界面呈现适配（配色三档含护眼暖白 + 字号两档 + 大屏断点与宽屏多列；零迁移零新依赖）

- **状态**：**已合并**（2026-12-01 出卡、同日交付并合并：**PR #86 → main `c69e6be`**，squash；
  交付 commit `9bc23fa` + 审核方漏口折入 `ee95859`；基线 `0f7657e`；PR #86 CI 三 job 全绿
  （api 5m41s / web 15s / transcribe 11s）；合并树与分支树同为 `98499ea`，远端分支已删并 `ls-remote` 复核。
  四条口径由决策人 2026-12-01 拍板：**P1** 暖白档色值
  `--mantine-color-body: #f7f2e7` + `--mantine-color-text: #26211a`；**P2** 大字档倍率 **1.15**；
  **P3** 断点表按四档（`<768 sm / 768–1279 md / 1280–1599 lg / ≥1600 xl`）；**P4** 顶栏用
  **三态分段按钮**。蕴含自检 12 条有牙靶 + 2 条 ③ 兜底不列靶，见下表与投单块。
  交付复验：施工方 13 探针全 RED→GREEN；审核方 5 探针换靶——4 红、**1 绿**（`toPresentationMode`
  优先级翻转恒绿 = 漏口），已折入 `ee95859` 补两条断言并复跑变红；合并后 main 实跑前端
  **92 tests / 0 fail**、后端 `--collect-only` 实取 1061 collected 不变。**真机人工验收 13 项未结**、
  审核方**第 44 次卡面缺陷**（`size=` 计数代理指标与意图不同构）与两条产品级发现（2560 留白仅
  1140→1320、暖档下卡片内部仍纯白）登 `docs/STATUS.md` §7 第 27 条——**合并不等于验收通过**。）
- **需求出处**：2026-12-01 试用首日决策人实屏反馈两条——"大片空白、字体太小"（大屏适配从未做过），
  以及"只有深色/浅色，能否加一个护眼底色"。**范围按盘上实测数据当场定**（`size=` 分布、
  Container 档位、Mantine 变量名与 scale 机制），不以"等更多反馈"搪塞；反馈只用于后续调表。
- **依赖**：P2-14（light/dark 主题与 `colorScheme.ts` 纯函数层、防闪白脚本）、P2-8（窄屏 drawer
  与 `NAVBAR_BREAKPOINT`）、P2-13（看板 `Table.ScrollContainer minWidth` 挤压兜底先例）。
  **本票性质**：纯呈现层，**零迁移、零新依赖、零后端改动、零 API 契约改动**；呈现偏好只存
  localStorage，**绝不进 `app-config.json` 与数据库**（沿用 `colorScheme.ts` 既有纪律）。
- **盘上实读（2026-12-01 审核方 python 实取，写断言逐字以此为准）**：
  ① `size="…"` 声明共 **332 处**：`sm` 134、`xs` 125、`compact-sm` 41、`compact-xs` 17、
  `lg` 10、`md` 3、`compact-md` 1、`xl` 1 → **sm+xs 占 78%**，即"字太小"的量化根因。
  ② `Container` 全站**仅 1 处**：`src/components/AppLayout.tsx:156 <Container size="lg" py="md">`。
  ③ Mantine Container 各档字面（`@mantine/core/styles.css`）：`xs 33.75rem / sm 45rem /
  md 60rem / lg 71.25rem / xl 82.5rem`，**全部乘 `var(--mantine-scale)`**；lg 实测 = 1140px、
  xl = 1320px。Mantine 存在全局 `--mantine-scale` 旋钮，故字号档不必改 332 处声明。
  ④ 底色变量：`--mantine-color-body` light = `#fff`、dark = `var(--mantine-color-dark-7)`；
  `--mantine-color-text` light = `#000`、dark = `var(--mantine-color-dark-0)`；
  **Mantine 无 `--mantine-color-bg`、无任何 warm 命名**（不冲突）。
  ⑤ `SimpleGrid cols={{…}}` 共 **7 处、分布在 4 个文件**（`components/ScheduleBrief.tsx` ×1、
  `pages/DashboardPage.tsx` ×4、`pages/RecitationsPage.tsx` ×1、`pages/SetupPage.tsx` ×1），
  写法**最高只到 `md` 档**，无 `lg/xl` → 宽屏不增列，留白进一步放大。
  ⑥ 全站响应式构造仅 1 处：`AppLayout.tsx:94 hiddenFrom={NAVBAR_BREAKPOINT}`。
  ⑦ `theme.ts` 只设 `primaryColor: "blue"`，无 `fontSizes` / scale / 密度设定；`src` 下 CSS 仅
  `print.css` 一个（注释里提到的 `styles.css` 指 `@mantine/core/styles.css` 第三方包，
  **仓库内不存在 styles.css**，两处注释易被误读，本票顺带在 `print.css` 注释里点明）。
  ⑧ 防闪白：`wengu-web/index.html` 内联脚本读 localStorage `mantine-color-scheme-value`、
  **只接受合法枚举**、预设 `<html data-mantine-color-scheme>`，非法/缺失交给
  `main.tsx` 的 `defaultColorScheme="light"`。暖档必须挂进同一机制否则刷新闪白。
  ⑨ `src/lib/colorScheme.ts` 是纯函数层（不 import @mantine、不碰 DOM），已有测试钉住
  存储键字面、`nextColorScheme` 对合性、label 描述"要点下去的目标模式"、`chartTokens`
  走语义变量随 light/dark 自适应。
  ⑩ 打印豁免：`print.css` 已把"含打印壳的根"强制回 light（打印永远白纸深字），并注明
  body 底色/`color-scheme` 会漏成深色——暖档必须同样豁免。
  ⑪ 基线：前端 `node --test` **75 tests / 0 fail**、后端 **1061 passed**（main `d097d28`；
  交付时以实取为准）；本票不动任何 API/契约，后端测试应零变化。

- **口径裁定（决策人已拍板，不要重开、不要"顺手改好"）**：
  1. **R1 配色三档（浅色 / 护眼暖白 / 深色）与 Mantine 正交**：Mantine 只认 light/dark，
     故暖档**不新增第三种 scheme**——`colorScheme` 仍取 `light`，另以属性
     `data-wengu-warm="true"` 叠加覆盖层。新文件 `src/warm.css`，在 `main.tsx` 中
     **必须排在 `@mantine/core/styles.css` 之后导入**。覆盖**只允许三个变量**：
     `--mantine-color-body: #f7f2e7`、`--mantine-color-text: #26211a`、
     `--mantine-color-default-border`（暖化，值由施工方定但须与 P1 两值同色系）；
     **禁止覆盖任何语义色板**（blue/teal 等），`chartTokens` 与卷面红绿语义逐字不变。
  2. **R1 纯函数与存储**（在 `lib/colorScheme.ts` 内扩，不新建模块）：
     `PresentationMode = "light" | "warm" | "dark"`、`toMantineScheme(mode)`（warm→light）、
     `toWarmFlag(mode)`、`nextPresentationMode(mode)`（三态循环，切三次回原点）、
     `presentationModeLabel(mode)`（沿用"描述目标模式"纪律）。存储两键正交：Mantine 内置键
     `mantine-color-scheme-value` 仍只写 `light|dark`；新增 `wengu-warm-value` 存暖档。
     **两键均只进 localStorage，绝不进 app-config/数据库**。
  3. **R2 字号两档**：默认档"正常"**逐字等于现状**（不设 scale、不改 fontSizes——不替全体
     用户决定字号）；大字档走 `--mantine-scale`，字面值 **1.15**，纯函数
     `resolveFontScale(pref)` 返回该字面值，存储键 `wengu-font-scale-value`。
     **禁止**为放大字号去改 332 处 `size=` 声明。
  4. **R3 断点表**：新增纯函数 `resolveContainerSize(viewportWidth)`，
     `<768 → "sm"`、`768–1279 → "md"`、`1280–1599 → "lg"`、`≥1600 → "xl"`；
     `AppLayout` 的 Container 按该函数取值（全站唯一改动点）。7 处 `SimpleGrid cols`
     （4 个文件）补 `lg/xl` 档。断点数值属**可调口径**：改动必须同步改断言，
     且卡面不引用任何"用户屏幕分布"数据（我们没测过，不编）。
  5. **R4 顶栏控件（P4 定案）**：`ColorSchemeToggle` 由单按钮循环改为**三态分段按钮**
     （浅色 / 护眼 / 深色），aria-label 与 title 描述当前档；`presentationModeLabel` 仍供
     tooltip 文案；分段控件不引入新依赖（Mantine `SegmentedControl`）。
  6. **R5 打印豁免**：暖档在 `print.css` 同样豁免（打印永远白纸深字），且**不得**改动既有
     hex、`@media print` 白底规则与卷面红绿语义；顺带在 `print.css` 注释里点明
     "styles.css 指 `@mantine/core/styles.css`，仓库内无此文件"。

- **任务**：
  A) `wengu-web/src/lib/colorScheme.ts`：R1/R2/R3 的纯函数（三档、scale、断点表）与存储键常量。
  B) `wengu-web/src/warm.css`（新增）：三变量覆盖层；`main.tsx` 按 R1 顺序导入。
  C) `wengu-web/index.html`：防闪脚本扩一段，同批预设 `data-wengu-warm`（沿用"只接受合法枚举"
     写法，非法不设置）。
  D) `wengu-web/src/theme.ts` + `main.tsx`：字号两档接入（`--mantine-scale` 驱动，默认档零改动）。
  E) `wengu-web/src/components/AppLayout.tsx`：Container 取断点函数值；`ColorSchemeToggle.tsx`
     改三态分段（R4）。
  F) 4 个文件的 7 处 `SimpleGrid cols` 补 `lg/xl` 档；`print.css` 加暖档豁免与注释澄清。
  G) 测试：`tests/colorScheme.test.ts` 扩三档/两键/label 断言；新增 `tests/presentation.test.ts`
     覆盖 `resolveFontScale` 与 `resolveContainerSize`（含相邻边界两侧）。
  H) 文档：`CHANGELOG.md`；`docs/STATUS.md` 六处翻新（含 §2 新增 Phase 7 行）；`TICKETS.md`
     状态行；本文件投单块与交付后补记。

- **DoD（要运行态证据；每条都要有"因不 X 而红"的测试；不写会漂的计数）**：
  1. 零后端改动：`wengu-api/**`、`migrations/**`、`requirements.txt`、`docker-compose.yml`、
     `deploy-local.ps1`、`run-trial.ps1`、`docs/deploy/*` diff 全空；后端全量仍 **1061 passed**
     （`--collect-only` 实取，条数不变）。
  2. 三态循环：`nextPresentationMode` 断言 light→warm→dark→light，且对每个档"切三次回原点"。
  3. 与 Mantine 正交：`toMantineScheme("warm") === "light"`、`toWarmFlag("warm") === true`；
     两存储键字面不同且暖值不写入 Mantine 内置键。
  4. `warm.css` 覆盖变量集合**恰为** `{--mantine-color-body, --mantine-color-text,
     --mantine-color-default-border}`，前两值逐字 `#f7f2e7` / `#26211a`；
     同文件不得出现任何语义色板覆盖（blue/teal/red/green）。
  5. 导入顺序：`main.tsx` 中暖档 CSS 的 import 位置在 `@mantine/core/styles.css` 之后（断言顺序）。
  6. 字号两档：`resolveFontScale("normal")` 与现状逐字等价（不产生覆盖）、
     `resolveFontScale("large") === 1.15`（字面，非反算式）；全站 `size=` 声明处数不变（332）。
  7. 断点表：`resolveContainerSize` 四档各断言，且**相邻两侧都断**（767/768、1279/1280、
     1599/1600），字面钉死不写 `BREAK - 1` 反算式。
  8. 7 处 `SimpleGrid cols` **逐处**断言含 `lg` 与 `xl` 档（4 个文件各查，防空集：
     只断"存在某文件含 lg"不算）。
  9. 打印豁免：`print.css` 含暖档豁免规则，且既有 hex / `@media print` 白底 / 红绿语义
     逐字未改（断言原串仍在）。
  10. 呈现偏好不进配置与库：`save_config` 与 `app-config` 键集合不含三档/字号/暖档键；
      `GET /api/config` 响应键集合不变。
  11. 前端 `node --test` = 开工基线（实取 75）+ 本票新增、0 fail；`npm run lint` 绿、
      `npm run build` 绿；新文件 LF / UTF-8 / 无 BOM；既有 `colorScheme.test.ts` 原断言一字未动仍绿。
  12. 文档四处（CHANGELOG / STATUS 六处含 §2 Phase 7 行 / TICKETS 状态行 / build-plan 补记）
      与实跑一致。
  - **【人工验收步骤】（交付要求，非断言——渲染层无测试框架，本票不假装）**：真机截图对照，
    逐项确认：三档各一张（暖白档下正文不发蓝、图表与红绿语义不变）；大字档下背诵页/看板/
    打印预览各一张（紧凑控件不挤压、表格横向滚动仍可用）；1600px 与 2560px 宽度下留白明显
    收敛且 `SimpleGrid` 增列；刷新页面不闪白（暖档下亦不闪）；分段按钮当前档高亮正确。

- **蕴含自检（已按 §8 三条自检逐条纸面推演；推不出的立刻停下上报，别硬凑）**：

  | # | 变异靶 | 期望 | 由哪条规则推出 | 纸面推演 |
  |---|---|---|---|---|
  | 1 | `nextPresentationMode` 丢 warm 退成两态 | 红 | R1 三档 + DoD 2 | "切三次回原点"断言失败 |
  | 2 | `toMantineScheme("warm")` 返回 `"warm"` | 红 | R1 与 Mantine 正交 | Mantine 不认该值；DoD 3 断 light |
  | 3 | 暖档写进 Mantine 内置键（同键覆盖） | 红 | R1 两键正交 + DoD 3 | 键集合与枚举合法性断言失败 |
  | 4 | `warm.css` 顺手覆盖 `--mantine-color-blue-filled` | 红 | R1 只三变量 + DoD 4 | 覆盖集合恰等断言失败；且违反"语义色不变" |
  | 5 | 暖档 CSS 排在 Mantine 之前导入 | 红 | R1 覆盖顺序 + DoD 5 | 顺序断言失败（实际覆盖也不生效） |
  | 6 | 大字档倍率写成 1.0 或 `1 + 0.15` 反算 | 红 | R2 字面钉死 + DoD 6 | 字面值断言失败 |
  | 7 | 默认档偷偷设 scale=1.1 | 红 | R2 "不替全体用户决定" | DoD 6 等价现状断言失败 |
  | 8 | 为放大字号去改 `size=` 声明 | 红 | R2 禁止项 + DoD 6 | 声明处数 332 断言失败 |
  | 9 | `resolveContainerSize(1600)` 返回 `"lg"` | 红 | R3 断点表 + DoD 7 | 1599/1600 相邻两侧断言失败 |
  | 10 | 7 处 cols 只补了部分文件 | 红 | R3 + DoD 8 逐处 | 逐处断言失败（存在性防空集） |
  | 11 | 打印豁免漏暖档 | 红 | R5 + DoD 9 | 暖档豁免规则断言失败 |
  | 12 | 把三档偏好写进 `app-config.json` | 红 | R1 既有纪律 + DoD 10 | 键集合断言失败（`GET /api/config` 响应变宽） |
  | 13 | 〔**不列靶**〕"暖白看着舒不舒服 / 大字档是否挤压 / 宽屏留白是否消失 / 刷新是否闪白" | — | **§8 ③ 兜底**：渲染层无测试框架，写自动靶即假绿守卫 | 全部进【人工验收步骤】，截图为准 |
  | 14 | 〔**不列靶**〕"既有 light/dark 行为不变" | — | **§8 ③ 兜底**：由 `colorScheme.test.ts` 既有断言一字未动 + 前端全套绿兜住（DoD 11） | 不重列，避免假绿 |

  空集自检：靶 4 先断"三个目标变量各出现一次"再断集合恰等；靶 10 逐处断言；靶 9 相邻两侧都断；
  靶 12 先断 `GET /api/config` 原键集合仍在。

- **必改清单**（共 **18 个文件**）：`wengu-web/src/lib/colorScheme.ts` /
  `wengu-web/src/warm.css`（新增）/ `wengu-web/src/main.tsx` / `wengu-web/index.html` /
  `wengu-web/src/theme.ts` / `wengu-web/src/print.css` /
  `wengu-web/src/components/AppLayout.tsx` / `wengu-web/src/components/ColorSchemeToggle.tsx` /
  `wengu-web/src/components/ScheduleBrief.tsx` / `wengu-web/src/pages/DashboardPage.tsx` /
  `wengu-web/src/pages/RecitationsPage.tsx` / `wengu-web/src/pages/SetupPage.tsx` /
  `wengu-web/tests/colorScheme.test.ts` / `wengu-web/tests/presentation.test.ts`（新增）/
  `CHANGELOG.md` / `docs/STATUS.md` / `TICKETS.md` / `docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`（含 `app/services`、`app/api`、`migrations`、`requirements.txt`）、
  `docker-compose.yml`、`Dockerfile`、`deploy-local.ps1`、`run-trial.ps1`、`docs/deploy/*`、
  `README.md`（呈现层变更待试用稳定后统一补口径）、`目录结构.md`（新增两文件均在既有目录，
  粒度为目录级 + 举例，不逐个列前端源文件——P6-6 已实读确认）。

- **禁止**：为放大字号去改 332 处 `size=` 声明；覆盖任何语义色板变量；把呈现偏好写进
  `app-config.json` / 数据库 / 日志；新增第三种 Mantine scheme 值或改 Mantine 内置键语义；
  暖档 CSS 排在 Mantine 之前导入；改动 `print.css` 既有 hex 与红绿语义；引入新前端依赖
  （分段控件用 Mantine `SegmentedControl`）；动后端与 API 契约；把渲染层表现写成自动靶；
  虚构"用户屏幕分布"作为断点依据；`--skip` / `xfail`；测试里 subprocess 跑 git / alembic / npm。

- **残留风险（交付时如实报告）**：
  - 断点表数值是**可调口径**，不是实测分布结论——我们没测过任何用户屏幕数据；试用后按真实
    反馈调表，调表须同步改断言（靶 9 保证不一致会红）。
  - `--mantine-scale` 等比放大会同时影响间距与圆角，紧凑控件（`compact-sm` 41 处、
    `compact-xs` 17 处）在大字档下的实际观感只能真机判；不预先承诺"大字档零副作用"。
  - 暖白档对**深色模式下不生效**（暖档只叠加在 light 上），这是与 Mantine 正交的必然代价；
    若试用中出现"深色也想暖一点"的需求，属另一票，不在本票扩面。
  - 打印档豁免后，暖档用户在打印预览看到白纸深字，与屏幕不一致是**有意设计**，别当 bug 修。

- **投单纪律**：`git fetch origin; git switch -c feat/p7-1-presentation-adaptive origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对并贴清单（越界即停，**白名单是 18 个文件**）；交付贴十二条 DoD
  运行态输出、蕴含表 1–12 各 RED→GREEN、第 13/14 条"不列靶"的理由复述、【人工验收步骤】
  全部截图与结论、前端 `node --test` / tsc / build 与后端全量条数不变的证据；
  单列「审核方需复核的点」；卡面与盘上不符时以盘上为准并上报，不要硬凑。

## Phase 8 —— 试用整改批次（2026-12-03 决策轮登记；D01–D28 已确认；同日追加 P8-27/28/29 与 P8-26 扩面；真源 = 工作区 `12-03-整改规划与待确认清单.md`）

> 登记纪律：本 Phase 只登记**目标与口径锚点**；完整卡逐批出（一批一过目一落盘），
> 未出完整卡的票**不得投单**。票组→工单映射与依赖见规划文档 §2/§3。
> 含迁移的票（P8-16/19/22/24）各自独立 PR，开工前必须有 2026-12-03 备份（P8-13/14 系 UI 搬迁票、门禁已在、无新迁移文件，票表迁移列「零」为准，2026-12-05 P8-13 出卡纠正——第 63 次审核方缺陷，合并留痕登 §7 第 46 条）
> （`wengu-backup-20261203T014403943583Z.zip`，sha256 `0467fadb…3345`）。

| 工单 | 目标 | 口径锚点（已确认） | 依赖 | 迁移 | 批次 |
|---|---|---|---|---|---|
| P8-1 | 学科清单单一真源·后端读接口 + 契约 + 守卫 | D01=A 只读派生不动历史行 | 无 | 零 | 1 |
| P8-2 | 前端 7 处学科收编 + TSV 补第 10 科 | D01=A、D02=A（保持 CRLF 豁免） | P8-1 | 零 | 1 |
| P8-3 | CategoryPicker 传 subject + 分页 + 副标题消歧 | D03=A（学科·年级/册·名称；10–16 按"册"） | P8-1 | 零 | 1 |
| P8-4 | 排版规范表 + 基准字号 + 档位 1.25 + 绝对 px 清零 + 守卫 | D21=A 全收 | 无 | 零 | 1 |
| P8-5 | 破坏性端点门禁：三 DELETE 挂 require_parent；删 /api/attempts 清空端点 + 守卫 | D04=A（取证已完成：删明细五组快照不变） | 无 | 零 | 1 |
| P8-6 | 导航命名三改 + 家长组加「设置」+ 新增独立家长页路由壳 | D05 三改、D06=A、D09=A（路由一次定稿） | 无 | 零 | 1 |
| P8-7 | 日历硬事件投影 + 计划行学科/题干 + /review?date= 参数面 | D25=B、R4 第一步 | P8-1 | 零 | 1 |
| P8-8 | 列表规范设计票（列头/行高/操作列/空态/分页/已选/未判态） | D07=A、D08=C（20/页 + 三页全量导出带 PII 提醒） | P8-4 | 零 | 2 |
| P8-9…12 | 六页列表落地（题库/核对/错题本/背诵/默写卷/练习记录；核对页补 subject/q 后端参数） | D07/D08、S2 学科口径 D18=A | P8-1/4/8 | 零 | 2 |
| P8-13 | 家长维护归位（背诵手填/灌库/组卷入家长新页） | D09=A、P4/P6/O3(a) | P8-6 | 零 | 2 |
| P8-14 | 悬浮操作区 + 番茄钟全局浮层 | D10=A 只操作区、D11=A 全局 | P8-4 | 零 | 2 |
| P8-15 | ~~作废（2026-12-07 决策人确认第 5 批方案）~~：范围整体收编入 P8-35（模板/提示词从"可达"升级为"产品内展示"，导入页同时 tab 化） | L3、P9 | — | 零 | — |
| P8-16 | ~~英语词形反查索引 + 抽词归一 + 词卡 exchange/词根展示~~ **已由 P8-37 收编作废**（词形归一改运行时纯函数、不建反查索引；词卡 exchange/词根展示已在 P6-7 `VocabDetailView` 落地，P8-37 复用不重建） | D14=A 归一到原形 | 无 | 零 | 3 |
| P8-17 | 学科筛选控件落地（**纯前端·5 页**：BankPage 手填主考点纯筛选下拉 / MistakesPage 页面级学科筛选 / SchedulePage 课表 / ReviewCalendarPage 复习日历 / ReviewPage 复习队列；纯筛选不写库，D29/B4） | D29/B4（2026-12-04 拍板） | P8-1 | 零 | 2 |
| P8-18 | 背诵到期队列单元优先排序（收窄·回填砍·灌库写unit已实现） | D12=B（仓内无展开·采审核方默认键序） | 无 | **零** | 1 |
| P8-19 | 课表按学期日期区间制（加 date_start/end）+ 节次上限 16 + copy 端点（整学期/周复制）+ 两消费点（展示+备份）+ 迁移测试三断言同轮 | D15=B/D16=B/D17=16 | 无 | **有**（0028） | 3 |
| P8-20 | 练习记录学科过滤 + 搜索（学科**三路派生**：attempts `mistake→primary_topic_id→seed.subject` / practice_records `topic_id→seed.subject` / 两表 `problem_bank_id→ProblemBankItem.subject`，取先命中；q 题干关键词搜索；三路全空→「未分科」徽标禁止丢弃；含后端、零迁移） | D18=A | P8-1 | 零 | 3 |
| P8-21 | 练习效果聚合（**每知识点 + 每学科**两维；D19=A 已答正确率+反虚假精确注记、卷面完成度随套卷归 P8-22；D27=A 客观判分与自评正确率分两列不混算；D20=B 覆盖率分母=`seed_grade_ceiling` 作用域内可见集、与 P8-26 同口径；「每套卷」维度等 P8-22；含后端、零迁移） | D19=A、D20=B、D27=A | P8-20 | 零 | 3 |
| P8-22 | 套卷持久实体（七字段·不存题面·seed重放·完成写事件）+ 孩子按学科选套 + 家长组卷入口 | D23=B/D33=A/D18/G6 | P8-6/1 | **有**（0027） | 3 |
| P8-23 | 日历整天顺延窄版（写事件、可重算） | D22=C | P8-7 | 零 | 3 |
| P8-24 | 番茄钟中断事件+tick可配+到点解耦+时长现算/服务端校验+分档配色（D30=B 降零迁移·不加 ended_at 列） | D26=A/D28=A/D30=B/D31=A/D32=B | P8-14 | **零** | 2 |
| P8-25 | 看板总—分（**一张可展开学科表**，D24=B；展开行=**仅该科知识点掌握度明细·复用现有 concepts 按 subject 过滤·纯前端零后端**；K3 三窗口=今日/本周/近30天沿用现有不新增；禁硬编码学科清单、消费 P8-30 真源；零后端改动、零迁移） | D24=B、K3 沿用三窗口 | P8-1 | 零 | 3 |
| P8-26 | 知识点覆盖浏览页（学科→年级→册→章；与覆盖率同分母）+ **I4 更新版本可见**（数据版本/上游 commit 展示，2026-12-03 并入） | D20=B、A2/I2、I4 | P8-1 | 零 | 2/3 |
| P8-27 | **U4 申诉改判入口**：端点调既有 `append_user_decision(action="appealed")` + 错题详情按钮 + 不重复计数断言（机制/枚举/看板计数已在，只缺入口；盘上实读：全仓无 API 传 `appealed`） | 2026-12-03 决策人确认随批；§6"申诉改判不重复计数" | P8-21 同口径族（自评分列） | 零 | 3 |
| P8-28 | **U2 掌握度归因**（2026-12-07 复验改判）：**B 已结案、无需施工**——代码契约正确，`test_recompute.py:64` 已证「ATTEMPT payload 带非空 concept_ids → mastery 非 0」；生产 mastery 恒 0.0 系试用数据未挂考点/概念（数据态非缺陷）。**A（上游挂考点/概念引导）拆出为 P8-39** | 2026-12-07 运行态实证（7 ATTEMPT 事件 0 带非空 concept_ids、看板 31 mastery 全 0.0、mistakes primary_topic_id 非空=0）；决策人「先B再A」 | — | 零 | — |
| P8-39 | **U2-A 上游考点/概念关联引导**：转正确认**强制主考点**（primary_topic_id 空→DraftGateError，仅约束新确认、列仍 nullable、老行不回填）+ 细概念**默认预选引导** + 转录 suggested_topic 预填；mastery 才脱离恒 0.0 | 2026-12-08 决策人三口径（强制/预选引导/老数据留空） | P8-1/2/3、P8-27 同错题详情面 | **零** | 3 |
| P8-29 | **U12 便宜半**：备份包只读校验 + 恢复步骤链接化 + J1 文案（写清不含 PIN/音频/退役缓存）；**热恢复/加密云备份仍缓做** | 2026-12-03 决策人确认随批；原另线 J1/J2 转正占号 | 无 | 零 | 2 |
| P8-30 | **白名单入 API**：`/api/subjects` SubjectItem 加 `local_seed_eligible` / `vocab_import_eligible` 标记，**从 `derive_subject_manifest` 动态派生**（决策人确认，不维护硬清单）；收编 LocalSeedPage `SUBJECTS`（["语文","化学"]）与 **ParentPage** `IMPORT_SUBJECTS`（票表原写 RecitationsPage 已过时，P8-13 迁家长区）两处前端镜像 + 后端 `MEMORY_SUBJECTS` 改派生（道法归并道德与法治、科学纳入）；含后端、零迁移 | P8-2 裁定②派生；eligible 规则决策人确认 manifest 派生 | P8-1/2 | 零 | 2 |
| P8-31 | 大字档字号随 scale 放大修复（P8-4 回归 T5）+ 运行时测量守卫 | 台账 T5（12-04 六单并一实测）；§7 第 39 条（第 57 次缺陷） | P8-4 | 零 | 2 |
| P8-32 | 背诵 due 分科参数（后端 `/api/recitations/due` 补 subject 查询参数 + 孩子页到期复习学科筛选；自 P8-17 拆出含后端部分；纯筛选不改排期） | D29/B4 纯筛选模式 | P8-12 | 零 | 3 |
| P8-33 | 复习考核队列学科筛选（后端 `/api/reviews/due` 复用 `_resolve_subject` 派生 subject + DueReviewItem 补 subject + 端点加 subject 过滤 + 前端 ReviewPage 学科筛选；自 P8-17 R5 收窄登记；**含后端**、零迁移、纯筛选不改排期、due_total 与筛后 items 一致） | D29/B4 纯筛选模式 | P8-1 | 零 | 2 |
| P8-34 | **错题入库 list**：/import + /intake 菜单合并为一项「错题入库」；进去是草稿 list 页，筛选：学科 / 时间范围 / 途径（导入、录入）/ 状态（未核对=draft、已核对=promoted）+ 题干模糊查询；顶部「批量导入」「家长手填」两入口进 tab（内容=P8-35）；**迁移 0029**：`import_batches` 加 nullable `entry_kind`（'agent'|'manual'，NULL 旧行视为 agent；手填端点写 'manual'，监听目录/粘贴/文件写 'agent'）——今日手填与批量共用 `agent_transcribe_v1`，途径筛选无现成字段（2026-12-07 实测 endpoints.ts:446）；**转正闸门红线**：草稿行保留显式核对入口、promote 流程零改动、错题本 /mistakes 不动；页面标题统一「错题入库」；孩子/家长可见性维持现状（本轮不拍归属变更） | L/M 板块 + 2026-12-07 决策人拍板 N1/N4（错题本独立、导入+核对合一） | 无 | **有**（0029） | 3 |
| P8-35 | **导入/录入 tab 化 + 说明提示词进产品**：同入口页内 2 tab——①批量导入 = 粘贴 JSON + 监听目录 + **产品内直接展示可复制「使用说明 + 提示词」**（真源 `docs/templates/doubao_transcribe_v1.md` v4，UI 标注版本；守卫测试防漂移）+ data/audio 首启创建 + 空态文案；②家长手填 = 现有表单。**收编作废票 P8-15 全部剩余范围**（L3、P9：禁把 audio 加进备份包） | L3、P9 + 2026-12-07 决策人拍板 N2/N3 | P8-34 | 零 | 2 |
| P8-36 | **背诵分科数据模型 + tab 骨架 + 数理化通用形态**：迁移 0030 给 `recitation_items` 加 `kind`（word/phrase/passage/formula/concept，应用层校验非法值 422，NULL=未分类）+ `context`（可选例句 TEXT NULL）；**加列不新增表（表数仍 24）**；背诵页（孩子到期复习 + 家长维护）按 subject 分 tab、tab 内按 kind 驱动差异化形态；数理化 formula/concept 通用形态（prompt=公式用途/概念名、answer=公式/定义）先落地，默写卷 formula/concept **都默**；head 锚点五处 + seed-vocab 闸门 + test_migrations 同步 0030 | 2026-12-07 决策人拍板 Q1/Q3/Q4 | 无 | **有**（0030） | 3 |
| P8-37 | **英语双向互译 + 词形归一（收编 P8-16）+ 例句展示**：依赖 P8-36 kind/context；① 词形归一 = `english_word_tokens`/`extract_word_candidates`/`candidate_words` 加**纯标准库规则**（复数 s/es/ing/ed/'s/ies 等）+ 手工例外表（ran→run/went→go），**不引 nltk/离线词库**（requirements diff=0 红线）；② 双向默写 = 英语 tab 出「看英默中 / 看中默英」两方向（一词一条、answer 分隔符并列多义、自评二档不判分）；③ context 例句展示；④ **词卡 exchange/词根展示已在 P6-7 VocabDetailView 落地，本票复用不重建**（P8-16 原卡「词卡展示」部分作废）；含后端 | 2026-12-07 决策人拍板 Q2/Q5 + P8-16 收编 | P8-36 | 零（归一运行时算、不建反查表；kind/context 已在 0030） | 3 |
| P8-38 | **语文挖空默写**：依赖 P8-36 kind=passage；语文条目 prompt=上句/提示、answer=要默下句/原文；默写卷对 passage 类出**挖空版**（印上句留空下句）；自评二档不变 | 2026-12-07 决策人拍板 Q3（全做） | P8-36 | 零 | 2 |
| P8-40 | **U1 前置回溯诊断**：错题详情/复习页「回溯前置」按钮 + 掌握度低时自动提示（两触发都要）；沿 `prerequisite_edges` 递归整条前置链、过长逐步展开（懒加载）；每前置展示掌握度 + `diagnostic_question` 诊断小题；零件在（loader.py:82 `prerequisites_of`、:359 parents/children 图、:299 diagnostic_question），缺诊断服务+端点+前端 | 2026-12-08 决策人拍板（两触发/整链渐进展开/掌握度+诊断题都要） | P8-1/3、P8-21 掌握度 | 零（复用 edges 表） | 3 |
| P8-41 | **U5 考试日临近→相关复习置顶（窄版）**：`due_queue` 排序中，考试日（calendar_events 硬事件，P8-19）临近 N 天内、考察知识点对应的到期复习**简单置顶**（不加权、不插队改到期日）；作业 deadline 单独录入 = **后续另票**（本票只做考试日窄版） | 2026-12-08 决策人拍板（单独录入/简单置顶/先窄版） | P8-7/19、P8-20 | 零 | 3 |
| P8-42 | **U6 消息盒子（左下角）**：AppLayout 左下角常驻消息盒子，聚合①复习逾期②今日任务③设定的其他提醒为条目列表；**不做打断式弹窗**；家长低频周报**暂缓**（另票/agent） | 2026-12-08 决策人拍板（消息盒子非弹窗/周报暂缓） | P8-20/21（逾期/今日数据） | 零 | 2 |
| P8-43 | **U3 毕业/复活复习周期**：已毕业错题再次「做错」时**重开新周期**（复活）——打破现终态（review.py:475/865「毕业后不允许再出现事件」）；复活从 **rung=0** 起、毕业判据（尾部连对≥3）重置；触发=系统考核判错 **或** 孩子自评不会（都算）；可整体重算 | 2026-12-08 决策人拍板（复活重开/rung=0/两类都触发） | P8-23 同 review.py 重放面 | 待定 | 3 |
| P9-1 | **毕业复活 UI 触发入口**（P8-43 拆出）：库内暂无「给已毕业错题追加错答」的端点/UI——`complete_attempt`（review.py:898）必须 `schedule_id`（:924），毕业态无排期→无法提交；本票补复活写路径端点 + 错题详情页/复习页触发入口；自评不会与系统判错两类触发都接；语义仍由 P8-43 replay/decide 承担，本票只做写入面 | 2026-12-08 决策人拍板（四项进第 9 批，本票首位） | P8-43 | 零 | 3 |
| P9-2 | **作业 deadline 录入 + 临近置顶**（U5 收尾，P8-41 拆出）：`CalendarEvent.kind` CHECK 加 `'deadline'`（models/schedule.py:64 四值→五值，SQLite 重建表 = **迁移 0031**）；排程页 SchedulePage 录入（date/title/subject/note）；行为=**同考试日置顶**——复用 P8-41 临近窗口机制（review.py:1098 `_upcoming_exam_subjects` 扩 kind 集合），仍简单置顶、不改 due_date；**不放宽上限**（`exam_day_limit_factor` 仍 exam 专属） | 2026-12-08 决策人拍板（SchedulePage 落点/同考试日置顶） | P8-41、P8-19 | **有**（0031） | 3 |
| P9-3 | **家长周报叙述（家长区只读展示区）**（U6 收尾，P8-42 暂缓项转正）：设计定案「叙述性周报不在内核生成；外部 agent 产出、以来源=ai 入库、绝不进判分/排期」（设计文档 §340、STATUS:1600）；wengu 侧 = **迁移 0032 新表 `parent_reports`** + ParentPage 新「周报」区（只读展示 + unlocked 门控下家长**手动粘贴** agent 产出的叙述文本、来源固定 `ai`）；零模型、不进判分/排期/掌握度 | 2026-12-08 决策人拍板（家长区只读展示区形态） | P8-13（ParentPage 三区骨架） | **有**（0032） | 2 |
| P9-4 | **U1 诊断题题库检索补位**（U1 收尾）：P8-40 已交付 seed `diagnostic_question` 透出（空则 None 不猜题）；本票补 **题库检索补位**——seed 无诊断题的知识点，按 `topic_id` 从 `problem_bank`（status='active'）确定性检索 1 条现成题当诊断题，带来源标记 + `unaudited`/`blind_verified` 标签透传；**不 AI 生成、不凭空造题**（AGENTS §2 红线），答案字段绝不外泄 | 2026-12-08 决策人拍板（题库检索补位，不 AI 生成） | P8-40 | 零 | 3 |

另线小票（不占 P8 号，随批插队）：I3 自建知识点批量导入。
J3 退役缓存清理属**运维动作**（只读清单→批准→可回收删除），不出工单卡。
（2026-12-03 追加登记留痕：J1/J2 转正为 P8-29、I4 并入 P8-26，故另线只剩 I3；
U4→P8-27、U2→P8-28 为决策人当日确认"随这批做"的未完成功能，完整卡仍逐批出。）
（2026-12-03 P8-2 折入追加：③ J3 运维动作已结案——只读清单 + 三目录 104 文件
`host_safe_delete` 进回收站（deletionId 见工作区台账 J3 结案补记），处置③的文档登记
随本折入写入 `docs/deploy/backup-restore.md` 与 §7 第 32 条；④ 新增 P8-30（白名单入 API），
行已排入上表 P8-29 之后。）

### P8-1 学科清单单一真源·后端（读接口 + 受控校验 + 守卫；零迁移零新依赖）

- **状态**：**已合并**（2026-12-03 出卡落盘、同日投单并合并：**PR #90 → main `89db54f`**，squash；
  交付 `46c4fdd`；基线 `4c97890`；CI 三 job 全绿（api 3m59s / web 26s / transcribe 9s）；远端分支
  真删并 `ls-remote` 复核。审核方独立复验：全量 1079 = 1073 + 6 算术闭合、ruff 绿、前端 92/0、
  EOL 6；换靶三枚新靶（只删日历校验 / 只删词表并入 / 作用域尺去 cast）各自见红、字节还原。
  四条偏差处置与**第 48 / 49 / 50 次审核方卡面缺陷**、AskUserQuestion 裁定渠道纪律、本机配置
  污染留账见 `docs/STATUS.md` §7 第 32 条与交付区条目。）
- **需求出处**：12-02 试用 G3/G6/I1/L5/L4 + Q附1 + P7：学科清单在 7 处各自写死或自由文本
  （ImportPage / SetupPage / LocalSeedPage / BankPage / 背诵页手填 / 课表 / 日历事件），
  且 `docs/templates/topics_junior.tsv` 9 科 vs `knowledge_seed` 10 科。
  口径 **D01=A 已确认**：真源 = `knowledge_seed` 实际学科 ∪ `seeds_local` ∪ 词表覆盖，
  **只读派生、不动历史行**；脏值等真实出现再归一。**不用考虑老家庭**。
- **依赖**：无（本票是整批第一块前置）。P8-2/3/7/17/20/25/26 都消费本票契约。
- **盘上实读（出卡前审核方实取，写断言逐字以此为准；投单时施工方须复取）**：
  ① `knowledge_seed` 学科现值 10 科（C6：语文/数学/英语/科学/道德与法治/历史/物理/生物/地理/化学）。
  ② 现有读接口 `GET /api/seed/summary` 只给计数、`GET /api/seed/topics` 支持
  `subject/q/limit/offset` 但**无"学科清单"端点**（`app/api/seed.py` 实读）。
  ③ 自由文本入口实读：`api/schedule.py` `SubjectText`（1..40 无受控值，课表与日历事件共用）；
  背诵侧 `api/recitations.py:103`（CreateRecitationRequest.subject，1..80）与 `:151`
  （批量导入 payload.subject）→ 校验落点在这两个请求模型 + `services/recitation.py`
  `create_item` 兜底（服务层直调也须受控）。
  ④ 词表覆盖 = `app/seed/vocab.py` 只覆盖英语（`CANDIDATE_SUBJECT = "英语"` 同族事实）。
  ⑤ 基线：后端全量 **1073 passed**（P5-23 合并后实取）、前端 **92 tests / 0 fail**、
  head `0026_recitation_source`、业务表 23。
- **口径裁定（已确认，不要重开）**：
  1. **R1** 新增 `GET /api/subjects`（孩子可读、免 PIN）：返回
     `{subjects: [{name, topic_count, in_scope_count, sources: [...]}], derived_at}`；
     `name` 排序稳定（按 name 字典序）；`sources ⊆ {seed, local, vocab}`；
     **只读派生、不写库、不落缓存列**。学段作用域计数复用 `api/seed.py` 既有
     `cast(grade, Integer) <= seed_grade_ceiling()` 同一把尺（含 NULL 保留）。
  2. **R2** 受控校验：`create_item`（背诵）与课表/日历事件的 `subject` 写入时校验
     ∈ 真源集合，否则 422（稳定错误码 `subject_not_in_source`）；**历史行不回填、不归一**。
     校验集合与 R1 同一函数派生（禁止第二份清单）。
  3. **R3** 守卫（新测试文件 `tests/unit/test_subject_source.py`）：
     a. 真源集合 == `knowledge_seed` distinct ∪ local ∪ vocab 覆盖（用夹具构造三源各一科，
        断言并集；**存在性断言**：三源各至少贡献 1 科，防"空集恒真"）；
     b. 往夹具 `knowledge_seed` 插一个第 11 科 → 端点与校验集合**立即**包含它（证明无硬编码）；
     c. 前端写死清单普查守卫：`git grep` 式断言 `wengu-web/src` 内不得再出现
        学科字面数组（白名单豁免：测试夹具与 i18n 文案表；**本票只立守卫不修前端**，
        故守卫初版允许现有 7 处命中但必须**逐处列名登记**，P8-2 合并后守卫翻转为零命中——
        翻转断言写在 P8-2 卡里，本票不预支）。
     d. 边界字面两侧手写：作用域计数断言用字面 9/16 与夹具 grade 值，不写 `CONST±1`。
  4. **R4** 零迁移、零新依赖、零前端改动；`requirements.txt` / `migrations/**` /
     `wengu-web/**` diff 全空。
- **任务**：A) 实现 R1/R2；B) 新守卫 R3；C) 治理留痕五件
  （`docs/STATUS.md` 交付区**新增本票条目含 PR→SHA 锚点** + 头部快照行 + 指针句、
  `CHANGELOG.md` 条目、`TICKETS.md` 状态行、`docs/tooling/qoder-build-plan.md` 投单块与交付补记）。
- **DoD（运行态证据；每条都要有"因不 X 而红"的靶）**：
  1. 零改动面 diff 全空（R4 清单）；head 与表数不变。
  2. `GET /api/subjects` 实取 == 夹具三源并集；插第 11 科后立即出现（靶：把端点改成
     硬编码 10 科列表 → 红）。
  3. 背诵/课表/事件写入第 11 科 → 201；写入"英文"→ 422 `subject_not_in_source`
     （靶：删校验 → 红；靶：校验集合改硬编码 → 第 11 科 422 红）。
  4. 历史自由文本行**不被改动**：夹具预置一条 subject="英文" 旧行，跑校验路径后该行逐字不变
     （靶：顺手归一 → 红）。
  5. 守卫空集三件：三源存在性断言删任一源 → 红；并集断言改交集 → 红。
  6. 全量 `pytest -q` = 基线 + 新增数（实取）；`ruff check --no-cache .` 全仓绿；
     前端 `node --test` 条数不变（92）。
  7. 改动文件 LF/UTF-8/无 BOM；`test_repo_eol.py` 6 passed 不受牵连。
  8. 交付贴 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原 SHA-256 一致 + 「审核方需复核的点」。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 端点硬编码 10 科 | 红 | R1 派生 + DoD2 |
  | 2 | 插第 11 科不出现 | 红 | R1 + DoD2 |
  | 3 | 删写入校验 | 红 | R2 + DoD3 |
  | 4 | 校验集合硬编码 | 红 | R2 同一函数 + DoD3 |
  | 5 | 顺手归一历史行 | 红 | D01=A + DoD4 |
  | 6 | 三源存在性断言删除 | 红 | R3a 空集纪律 + DoD5 |
  | 7 | 〔不列靶〕前端 7 处何时清零 | — | ③ 兜底：P8-2 翻转断言 + 人工评审 |
- **必改清单**：`app/api/subjects.py`（新）、`app/api/seed.py`（复用尺，仅抽取不改动语义）、
  `app/services/recitation.py`、`app/api/schedule.py`、`app/api/recitations.py`（事件学科校验入口）、
  `tests/unit/test_subject_source.py`（新）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、
  `docs/tooling/qoder-build-plan.md`。**明确不改**：`wengu-web/**`、`migrations/**`、
  `requirements.txt`、`docs/templates/**`（TSV 归 P8-2）、四份部署指引、其余测试文件。
- **禁止**：第二份学科清单；历史行归一；前端改动；迁移；新依赖；守卫里 subprocess 跑 git
  （普查守卫用 pathlib 读文件，不跑 git）；`--skip`/`xfail`。
- **残留风险（交付如实报）**：真源含 vocab 覆盖=英语恒在，即使某家庭 seed 无英语点——
  这是 D01 并集口径的必然结果，记录不修；`sources` 字段供 UI 标注"自建/词表"来源。
- **投单纪律**：`git fetch origin; git switch -c feat/p8-1-subject-source origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对贴清单（越界即停）；卡面与盘上不符以盘上为准并上报。

### P8-2 前端学科收编 5 处通用清单（消费 P8-1 契约；零迁移；2026-12-03 审核方折入修订）

- **状态**：**已合并**（2026-12-03 出卡落盘、同日投单、交付后审核方折入并合并：**PR #91 → main `a6c8106`**，squash；交付 `aa9198f` + 折入 `a3d7427`；基线 `e340d69`；CI 三 job 全绿 api 5m49s / web 19s / transcribe 9s；远端分支经 API 删除并 `ls-remote` 复核；推送/合并期间 DevSidecar 对 git-over-HTTPS 持续 TLS 故障，分支推送与 main 同步改走 SSH 别名 `github-beiyunanpeng`，API/PR 通道正常，提交内容不受影响。**审核方独立复验**：全量 1079 宿主机复跑闭合、换靶两枚新靶（SetupPage 注入通用数组 / 删豁免条目）各自见红后字节还原、TSV 直读 1268 CRLF/0 LF-only、CR 普查 377 文件违规 0、前端 94/0、守卫 6/6、docs_current_state 13 passed。**DoD5 真机截图未跑，转人工验收与 P7-1 十三项并单**。**两处口径裁定经审核方复核追认**：① R2「TSV 补第 10 科（科学）」作废——科学 269 点盘上逐科统计证实**全部 grade 1–6、无初中 7–9**，`topics_junior.tsv` 是纯初中转录目录，保持 9 科不补，「9 vs 10」作作用域差异记录不修；② R1「7 处一律 /api/subjects」收窄为「5 处通用清单」，LocalSeedPage（前端 `SUBJECTS = ["语文","化学"]`，镜像后端 `LOCAL_SUBJECTS`）与 RecitationsPage `IMPORT_SUBJECTS`（镜像后端 `MEMORY_SUBJECTS`）两处后端白名单镜像本票不动、留待 P8-30 统一收编。两处裁定由决策人经施工方 AskUserQuestion 做出、审核方验收时确认入留痕（§7 第 32 条渠道纪律首例实践）。**第 51 次审核方卡面缺陷**：原卡 R1「7 处一律」把"通用清单/后端白名单镜像"两种语义混写、并把本就动态的 BankPage 计入写死点（实为 5 文件 7 处、其中 2 处白名单）——第 44/50 次"代理指标与意图不同构"同族第三次复发，缺陷记审核方，卡体按裁定就地修订如下）。
- **需求出处**：G3/L5/I1（前端写死）、L4（TSV 9 vs 10——裁定后作作用域差异结案）、D02=A（被裁定①取代，原文不删）。
- **依赖**：**P8-1 已合并**（契约 `GET /api/subjects` 存在）。
- **盘上实读（审核方 2026-12-03 折入时复取）**：通用清单 5 处 = `ImportPage.tsx` 数组、
  `SetupPage.tsx` 数组、`RecitationsPage.tsx` 手填学科 TextInput、`SchedulePage.tsx` 科目
  TextInput 与日历事件学科 TextInput（同文件两处）；白名单镜像 2 处 = `LocalSeedPage.tsx:35`
  与 `RecitationsPage.tsx:65`（`IMPORT_SUBJECTS`），**BankPage 本就动态展示 draft/item 学科，
  不属写死点**；`docs/templates/topics_junior.tsv` 保持 9 科、1268 行全 CRLF、0 行 LF-only
  （审核方直读证实零改动）。
- **口径裁定（折入后定稿）**：
  1. **R1（修订）** 5 处通用清单一律消费 `GET /api/subjects`（经 `lib/subjects.ts`
     `toSubjectOptions()` 纯函数 + `lib/useSubjects.ts` hook），手填/科目/事件 TextInput 改
     Select（受控值）；**两处后端白名单镜像保持原语义不动**——把它们改成通用清单会让下拉
     出现后端必 422 的选项，属 UX 退化（裁定①②的技术依据均经盘上验证）。
  2. **R2（作废）** TSV 不补第 10 科；科学为小学内容，初中转录目录塞入即错域。
     「9 科 = seed 全部初中学科」由守卫逐科统计断言钉住。
  3. **R3** 普查守卫翻转为「**通用学科字面数组零命中 + 2 处白名单豁免**
     （`BACKEND_WHITELIST_ARRAYS`）」；豁免表本身有牙：删豁免条目→红、白名单点被改成
     `/api/subjects` 消费→登记项对不上→红。
  4. **R4** 学科下拉显示名与副标题口径归 P8-3，本票只做"源收编"，不预支副标题。
- **任务**：A) 5 处收编；B) ~~TSV 补行~~（裁定作废，改为 TSV 零改动断言）；C) 守卫翻转；
  D) 治理留痕五件（同 P8-1 格式，STATUS 交付区新增条目含 PR→SHA）。
- **DoD（修订）**：
  1. 通用学科字面数组零命中、豁免恰 2 处（靶：SetupPage 重新注入 `const SUBJECTS` → 红，
     审核方换靶实测；删豁免条目 → 红，审核方换靶实测）。
  2. TSV 逐字未动（`git diff docs/templates/` 空）；行尾 1268 CRLF / 0 LF-only 直读复核。
  3. 前端 `node --test` 新增 `tests/subjects.test.ts`：`toSubjectOptions` 从 mock 响应派生
     且空响应返回空数组（不注入硬编码兜底）；94/0（92 + 2）。
  4. 后端零改动：`wengu-api/app/**` diff 空（审核方实取 0 行）；全量 `pytest -q` **1079**
     （审核方宿主机复跑）；守卫 6/6；docs_current_state 13 passed。
  5. 真机/CDP 截图 5 处下拉出现"科学"（10 科全量，`/api/subjects` 含小学段学科）——
     **headless 未跑，转人工验收**（与 P7-1 十三项并单执行）。
  6. 治理留痕五件齐；改动文件 LF/UTF-8/无 BOM；全仓 CR 普查 377 文件违规 0（审核方替代取证）。
- **蕴含自检（修订）**：靶 1（注入通用数组/删豁免，双亚型各红——审核方换靶两枚新靶实测）、
  靶 3（改回硬编码→红）各 RED→GREEN；靶 2/4 为"零改动面"不列靶（③ 兜底 diff 证明）；
  靶 5 人工不列靶（③ 兜底）。
- **必改清单（修订）**：前端 8 文件（4 页 + `api/endpoints.ts` + `api/types.ts` +
  `lib/subjects.ts` 新 + `lib/useSubjects.ts` 新）+ `tests/subjects.test.ts`（新）+
  `tests/unit/test_subject_source.py`（翻转）+ 治理五件。**明确不改**：`wengu-api/app/**`、
  `migrations/**`、`docs/templates/**`（裁定后零触碰）、`CategoryPicker.tsx`（归 P8-3）、
  两处白名单镜像文件中的白名单常量本身。
- **禁止**：顺手改 CategoryPicker；顺手加副标题；把两处白名单镜像改成 `/api/subjects` 消费；
  重跑覆盖含策展键文件。
- **残留（审核方登记）**：`useSubjects` 加载失败静默空列表（无错误 UI，单家庭低风险，
  后补）；白名单镜像与后端常量同名性靠注释维系（P8-30 根治）；前端 10 科 vs TSV 9 科
  并存属作用域差异，显示口径归 P8-3。
- **投单纪律**：同 P8-1（分支 `feat/p8-2-subject-frontend`）。

### P8-7 日历硬事件投影 + 计划行学科/题干 + /review?date= 参数面（消费 P8-1 口径；零迁移）

- **状态**：**已合并**（2026-12-03 出卡落盘、同日投单、交付后审核方折入并合并：**PR #92 → main `65b3157`**，squash；交付 `d847bed` + 折入 `5cd8295`；基线 `cc14eb1`；CI 三 job 全绿 api 6m04s / web 24s / transcribe 6s；远端分支经 API 删除并 ls-remote 复核。**审核方独立复验**：全量 1084 分块实跑闭合（3 红均定性：2 eol 环境 + 1 harness 已知，覆盖外补跑绿）、CR 普查 branch tree 380/0、ruff 绿、前端 99/0、守卫 5/5、docs 13；换靶三枚新靶（删 UNASSIGNED→None 转换 / 去截断标记 / 空日 events 缺失）各自见红后字节还原；note 隐私断言强于卡面（全响应 JSON 扫描）。**第 52 次审核方卡面缺陷**（必改清单漏连带 types.ts / presentation.test.ts、白列 endpoints.ts）与两处口径追认（截断标记 59+U+2026=60 / 未挂考点-未分科并存）登 §7 第 34 条，卡面必改清单已折入修订；**留账**：fontSize:10 第三处绝对 px 加 P8-4 清零清单；人工验收欠账三单并一（P7-1 十三项 + P8-2 DoD5 + 本票四张 + 窄屏）。投单块见 `docs/tooling/qoder-build-plan.md`。）
- **需求出处**：R4（考试日实际放宽复习上限却在日历上不可见——"看不见的因果"）、
  R2（计划行只有"错题 #id"，跳转前看不出是什么）、D25=B（"去复习"应到那天的队列）。
- **依赖**：P8-1 已合并（学科口径）。**明确不含**：日历/复习页的学科筛选控件（归 P8-17）、
  计划行整行改表格（归 P8-9…12 列表化）、整天顺延（归 P8-23）。
- **盘上实读（2026-12-03 审核方实取；投单时施工方须复取）**：
  ① `GET /api/reviews/calendar` 响应 `CalendarDayView = {date, planned[], done[]}`，
     `CalendarPlannedItem = {mistake_id, due_date, kind, overdue, completed}` —— **无学科、无题干**
     （`api/reviews.py:215-275`）。
  ② `build_calendar` 的 planned 查询已 JOIN `Mistake`（`services/calendar.py:131-155`），
     但**不取题面、不映射学科**；题面真源 = `MistakeVersion.problem_text` 且须
     `version == Mistake.current_version`（与 `due_queue` 同口径）。
  ③ 学科唯一口径已有现成函数：`services/subjects.subject_for_topic(primary_topic_id, topics)`
     （`api/mistakes.py:51,256-263` 在用，注释原话"前端禁止另建映射"）；
     `primary_topic_id` 为 NULL 的错题 → 返回 None → 显示"未分科"（D18=A 口径）。
  ④ 硬事件源：`calendar_events`（`models/schedule.py:42-58`，`kind IN ('exam','competition',
     'leave','other')`，含可空 `subject`）；`GET /api/calendar/events` 已支持 from/to。
     考试日放宽在 `services/review.py:950-968`：今天有 `kind='exam'` → 上限 ×
     `exam_day_limit_factor`（默认 1.5，仍受 200 收口）并标 `exam_today`。
  ⑤ `GET /api/reviews/due` **已接受 `today` 参数**（`api/reviews.py:160-166`）——R3 后端零改动。
  ⑥ 前端：`ReviewCalendarPage.tsx` 计划行仅 `Badge(kind)+逾期+已完成+错题#id+到期日`（`:299-333`），
     "去复习"是裸 `navigate("/review")`（`:285-290`）；`ReviewPage.tsx` 全文 grep
     `useSearchParams|searchParams|location.search` **0 命中**——不读任何 URL 参数。
  ⑦ 基线：后端全量 **1079 passed**、守卫 `test_subject_source.py` 6、docs 守卫 13、
     前端 `node --test` **94/0**、EOL 6；head `0026_recitation_source`、23 表。
- **口径裁定（已确认，不要重开）**：
  1. **R1 硬事件投影（后端）**：`build_calendar` 增查 `calendar_events`（区间内、逐日归属），
     `CalendarDay` 增 `events: tuple[CalendarEventItem, ...]`（`{title, kind, subject}`，
     **不含 note**——备注可含个人信息，日历格不需要）；`CalendarDayView` 同步增 `events` 字段。
     只读投影，不改任何放宽逻辑；`exam_today` 语义一字不动。
  2. **R2 计划行学科 + 题干（后端）**：`CalendarPlannedItem` 增 `subject: str | None` 与
     `problem_text: str | None`（题干取当前版本、**服务端截断 ≤60 字符**再下发，控制响应体）；
     学科映射**必须复用 `subject_for_topic` + `load_topics`**（③ 的现成函数），
     映射不到 → `subject=None`，前端显示"未分科"徽标（D18=A，禁止静默丢弃）。
  3. **R3 前端呈现**：日历格加事件徽标（exam=红 / competition=黄 / leave=灰 / other=中性），
     有 leave 的日期把"N 道"徽标标灰（提示不强、事实呈现）；选中日详情卡列当日事件
     （标题+学科，无 note）；计划行显示 学科徽标 + 题干截断（保留"错题 #id"链接）。
  4. **R4 /review?date= 参数面（D25=B）**：`ReviewPage` 经 `useSearchParams` 读 `date`
     （**新增纯函数 `lib/reviewDate.ts`：解析+校验 ISO 日期，非法/缺省回今天**，供 node 测试），
     把合法值传给 `getDueRecitations`/`/api/reviews/due?today=`（后端已支持，⑤）；
     非今日时在页头显示"正在查看 <日期> 的队列（投影日期，非今天）"；
     日历"去复习"改 `navigate(/review?date=<选中日>)`。日期上限沿用后端既有校验，前端不复制区间逻辑。
  5. **R5 空集与边界三件**：守卫必须含存在性断言（夹具至少造 1 个 exam 事件、1 个无主考点错题、
     1 个超 60 字题干）；截断断言两侧字面（60 与 61 字符各一条）；`events` 为空数组时字段必须存在。
  6. **R6 零改动面**：`migrations/**`、`requirements.txt`、`docs/templates/**`、四份部署指引、
     `CategoryPicker`、课表页 diff 全空；`/api/reviews/due` 与 `/api/calendar/events` 契约不动。
- **任务**：A) 实现 R1/R2（后端）；B) 实现 R3/R4（前端 + 纯函数）；C) 守卫与测试 R5；
  D) 治理留痕五件（`docs/STATUS.md` 交付区**新增本票条目含 PR→SHA 锚点** + 头部快照行 + 指针句、
  `CHANGELOG.md` 条目、`TICKETS.md` 状态行、`docs/tooling/qoder-build-plan.md` 投单块与交付补记）。
- **DoD（运行态证据；每条都要有"因不 X 而红"的靶；不写会漂的行号与计数）**：
  1. 零改动面 diff 全空（R6 清单）；head `0026_recitation_source`、23 表不变。
  2. 夹具造 exam 事件 → `/api/reviews/calendar` 该日 `events` 含之（靶：删投影 → 红）；
     事件 note 内容**不得出现**在响应任何字段（靶：把 note 塞进 title → 红）。
  3. 计划行：无主考点错题 → `subject=None` 且响应含"未分科"渲染路径测试（靶：映射不到就丢行 → 红）；
     61 字题干 → 下发恰 60 字 + 截断标记，60 字题干原样（靶：把 60 改 59 → 红）。
  4. 学科映射来源唯一：守卫断言 `calendar.py` 内 import 的是 `services.subjects` 的
     `subject_for_topic`（靶：calendar 里新写一份映射 dict → 红）。
  5. `reviewDate.ts` 纯函数：合法 ISO → 原值；非法串/空/越界年 → 今天；日历"去复习"URL 含
     `date=<选中日>`（node 测试各靶：改回裸 navigate → 红）。
  6. `ReviewPage` 带 `?date=` 打开时实调 `today=<该日>`（集成断言：mock 响应可辨；
     靶：参数被忽略恒传今天 → 红）；页头投影提示仅非今日出现（靶：删条件 → 红）。
  7. 全量 `pytest -q` = 基线 1079 + 新增数（实取）；`ruff check --no-cache .` 全仓绿；
     前端 `node --test` = 94 + 新增数；EOL 6、docs 守卫 13 不受牵连。
  8. 改动文件 LF/UTF-8/无 BOM；交付贴十条 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原
     SHA-256 一致 + 「审核方需复核的点」+ 真机/CDP 截图（日历格考试徽标、未分科行、
     ?date= 投影提示、leave 标灰；窄屏 360/412 各一张）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 删事件投影 | 红 | R1 + DoD2 |
  | 2 | note 泄漏进响应 | 红 | R1 + DoD2 |
  | 3 | 映射不到丢行 | 红 | R2/D18=A + DoD3 |
  | 4 | 截断阈值单侧断言 | 红 | R5 两侧字面 + DoD3 |
  | 5 | calendar 另建学科映射 | 红 | R2 唯一口径 + DoD4 |
  | 6 | ?date= 被忽略 | 红 | R4 + DoD6 |
  | 7 | "去复习"回裸 navigate | 红 | R4 + DoD5 |
  | 8 | 〔不列靶〕徽标颜色语义、留假语义 | — | ③ 兜底：截图人工验收 |
  | 9 | 〔不列靶〕真机窄屏 | — | ③ 兜底：CDP/真机截图人工判 |
- **必改清单（2026-12-03 审核方折入修订——第 52 次卡面缺陷）**：`wengu-api/app/services/calendar.py`、`wengu-api/app/api/reviews.py`（响应模型）、
  `wengu-api/tests/unit/test_calendar_projection.py`（新）、`wengu-web/src/lib/reviewDate.ts`（新）、
  `wengu-web/tests/reviewDate.test.ts`（新）、`wengu-web/src/pages/ReviewCalendarPage.tsx`、
  `wengu-web/src/pages/ReviewPage.tsx`、**`wengu-web/src/api/types.ts`（响应模型新增
  subject/problem_text/events 的连带同步）、`wengu-web/tests/presentation.test.ts`
  （新增 size= 声明使 P7-1 计数 332→341 的连带漂移）**——原清单把 `endpoints.ts`
  列为必改（实取 diff 0 行、该项作废），却漏列上述两处连带项：第 28/33/48 次"必改清单
  漏连带项"第四次复发（本票三处连带全部由施工方如实上报，记审核方）、
  `docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`、`requirements.txt`、`CategoryPicker.tsx`、课表页、
  `services/review.py`（放宽逻辑）、`services/subjects.py`、四份部署指引、其余测试文件。
- **禁止**：另建学科映射；把 note 带上日历响应；顺手做学科筛选（P8-17）；顺手改列表形态
  （P8-9…12）；前端复制后端日期区间校验；`--skip`/`xfail`；迁移；新依赖。
- **残留风险（交付如实报）**：done 侧仍是全量扫 9 类事件（R1 台账记录的慢点，本票不修）；
  历史日期的 `exam_today` 反映的是"该日有无 exam"而非当年实际放宽结果（放宽只作用于当日真实队列，
  投影不重放）——记录不修；`?date=` 越界值由后端 422 兜底，前端只做形状校验。
- **投单纪律**：`git fetch origin; git switch -c feat/p8-7-calendar-events origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对贴清单（越界即停，白名单 12 文件）；卡面与盘上不符**以盘上为准并上报**，
  不要硬凑；**凡需改变卡面口径/白名单/DoD 的裁定，回到审核方确认，不得只在施工方窗口裁定后落地**
  （§7 第 32 条）。

### P8-3 CategoryPicker 一次修全站：subject 透传 + 副标题消歧 + 收窄默认集（纯前端；零迁移零后端改动）

- **状态**：**已合并**（2026-12-03 出卡落盘、同日投单、交付后审核方折入并合并：**PR #93 → main `03c3ffac`**，squash；交付 `88c836f` + 折入 `66f73ab`；基线 `36ea40d`；CI 三 job 全绿 api 6m07s / web 22s / transcribe 9s；远端分支经 API 删除并 ls-remote 复核。**审核方独立复验**：前端 109/0、tsc 0、ruff 绿、后端 diff 0、CR 普查 branch tree 383/0、接线分布 8 实例 5 传 3 不传与自报一致；换靶两枚新靶（formatGrade 文本分支返 null / 删 MistakesPage P8-17 注释）各自见红后字节还原。**第 53 次审核方卡面缺陷**（接线分布 7/8 未实读 BankPage 四实例语义差异——手填 subject 由后端按考点回填、无绑定约束）与 5/3 裁定追认、semester/grade 0-17 两条口径批准登 §7 第 35 条；**留账**：DoD8 五张截图并入人工验收四单并一；BankPage 手填/筛选学科约束缺口归 P8-17/P8-30。验收过程原文：**验收结论：通过**。审核方独立复验：前端 `node --test` **109/0**（99+10）、`tsc --noEmit` 0 错误、ruff 全仓绿、后端 diff 实取 **0 行**（1084 基线不变的零改动面证据）、CR 普查 branch tree 383 文件违规 0、两处白名单镜像 diff 0；接线分布实取 **5 传 + 3 不传**与自报一致（BankPage 筛选/编辑、Intake、MistakeDetail×2 传；BankPage 手填/详情、MistakesPage 不传）。**换靶两枚新靶**各自见红后字节还原（formatGrade 文本分支改返回 null→「七年级透传」红；删 MistakesPage P8-17 注释→断言红）。**第 53 次审核方卡面缺陷**：卡面接线分布「7/8」未实读 BankPage 四实例语义差异——手填的 subject 由后端按所选考点回填（`bank_import.py:218` 原话「用 knowledge_seed 中的学科回填」），表单学科与考点搜索无绑定约束，手填/详情两处传 subject 反而造成假收窄；第 34/35/49 次「引用盘上现状必须实读」同族复发，记审核方。**两处口径追认**：接线裁定「7/1 收窄为 5/3」（决策人经施工方 AskUserQuestion 做出、审核方验收追认，渠道纪律第 32 条第二例合规实践）；semester 直接拼接与 grade 0/17+ 原文透传均批准。**留账**：DoD8 五张截图并入人工验收**四单并一**（P7-1 十三项 + P8-2 五张 + P8-7 四张 + 本票五张 + 窄屏）；BankPage 手填/筛选学科约束缺口归 P8-17/P8-30。投单块见 `docs/tooling/qoder-build-plan.md`。）
- **需求出处**：B1（核对页主考点不按草稿学科过滤、空输入全化学）、B2（下拉项信息不足无分页）、
  N2（知识点下拉内容不全）、N3（级联全站核查：修一个组件多处受益）、D03=A（副标题消歧）。
- **依赖**：P8-1/P8-2 已合并（`/api/subjects` 契约与 G6 真源在位；`searchTopics` 前端封装
  **已支持 `subject` 参数**）。**明确不含**：QuizTopicPicker（组卷选考点，独立组件，
  subject 过滤归 P8-17）；MistakesPage 页面级学科筛选（归 P8-17）；完整分页/通览（归 P8-26）；
  显示名口径（归 P8-3 后续与 P8-26 对齐，见 R4）。
- **盘上实读（2026-12-03 审核方实取；投单时施工方须复取）**：
  ① `components/CategoryPicker.tsx:53` 调 `searchTopics(query, 20)`——不传 subject、
     limit 固定 20、无 offset；label 格式 `${name} · ${subject}`；空输入时后端按
     `(subject, id)` 排序返回**化学**开头一批（B1 实测根因）。
  ② 前端 `searchTopics(q, limit, subject?)` **已支持第三参**（`api/endpoints.ts:231-239`）——
     组件只需加 prop 透传，封装层零改动。
  ③ `TopicInfo` 已带 `grade / semester / chapter / domain`（`api/types.ts:60-70`）——
     副标题数据零后端改动；`KnowledgeSeed.grade` 是 Text 列，盘上既有 `"9"` 也有 `"七年级"`
     两种形态（test_calendar_projection 夹具与生产库 C6 双证）。
  ④ 调用面实取 **4 文件 8 组件实例**：`BankPage.tsx` 4 处（筛选/手填/编辑/详情）、
     `IntakePage.tsx` 1 处（核对主考点）、`MistakeDetailPage.tsx` 2 处（主考点/细标签）、
     `MistakesPage.tsx` 1 处（筛选）——台账 N3 的"6 调用面"按功能点计，以实例数为准；
     `MistakesPage` **无页面级学科筛选状态可传**（N3：筛选区漏接 subject，归 P8-17），
     其 CategoryPicker 本票保持不传。
  ⑤ 基线：后端全量 **1084**、前端 `node --test` **99/0**、ruff 绿、docs 守卫 13、EOL 6；
     head `65b3157`、23 表。
- **口径裁定（已确认，不要重开）**：
  1. **R1 subject 透传**：`CategoryPicker` 增可选 `subject?: string` prop——传入则
     `searchTopics(query, limit, subject)`；未传保持现状。**8 实例中 7 处接线**：
     BankPage 4 处传（筛选传当前筛选学科、手填/编辑传表单所选学科）、IntakePage 传草稿学科、
     MistakeDetailPage 2 处传错题当前学科；MistakesPage 1 处**显式不传**（页面无学科筛选，
     归 P8-17，代码处加一行注释指回）。
  2. **R2 副标题消歧（D03=A）**：label 改为 `名称 · 学科 · 年级/册`；grade 显示规则走
     新纯函数 `lib/topicLabel.ts`：grade 原文透传（`"七年级"` 原样），**10–16 纯数字加"册"字
     后缀**（`"10"` → `册10`，对应设计文档 §14 "grade 10–16 表示册"的已知语义坑），
     1–9 纯数字显示 `N 年级`，空/None 省略段；semester 有值时附于 grade 后。
     纯函数供 node 测试（不含 Mantine）。
  3. **R3 收窄默认集**：`limit` prop 默认 20 → 50（空输入时前 50 条按后端排序，
     副标题让"化学开头"可辨识）；关键词搜索命中不足时用户继续输入收窄——搜索型选择器
     这是合理模式；**完整分页/通览归 P8-26**，本票不做"加载更多"。
  4. **R4 空态与无匹配文案**：`nothingFoundMessage` 按"有无输入关键词"区分
     （无输入+某学科下无点 → "该学科暂无知识点"；有关键词无命中 → "没有匹配的知识点"）。
  5. **R5 零改动面**：`wengu-api/**`、`migrations/**`、`requirements.txt`、四份部署指引、
     `QuizTopicPicker.tsx`、两处白名单镜像文件 diff 全空；后端全量条数 1084 不变。
- **任务**：A) 实现 R1–R4（组件 + 纯函数 + 7 处接线）；B) node 测试（纯函数 + prop 透传 mock）；
  C) 治理留痕五件（`docs/STATUS.md` 交付区**新增本票条目含 PR→SHA 锚点** + 头部快照行 + 指针句、
  `CHANGELOG.md` 条目、`TICKETS.md` 状态行、`docs/tooling/qoder-build-plan.md` 投单块与交付补记）。
- **DoD（运行态证据；每条都要有"因不 X 而红"的靶）**：
  1. 零改动面 diff 全空（R5 清单）；后端全量条数 1084 不变；head/表数不变。
  2. 纯函数 `topicLabel`：`{name:"一元一次方程",subject:"数学",grade:"9"}` →
     `一元一次方程 · 数学 · 9 年级`；`grade:"10"` → `… · 册10`；`grade:"七年级"` → 原样；
     `grade:null` 省略段；`semester:"上册"` 附于 grade 后（靶：删 10–16 册后缀分支 → 红；
     靶：grade 原样透传改为解释性文字 → 红）。
  3. `subject` prop 透传：mock `searchTopics` 断言第三参收到组件 prop 值；未传 prop 时
     第三参为 undefined（靶：组件忽略 prop 恒传 undefined → 红）。
  4. 接线普查：4 文件 8 实例中恰 7 处调用带 `subject=`，`MistakesPage` 1 处**不带**且带
     注释指回 P8-17（静态守卫：grep 断言 7/1 分布；靶：MistakesPage 也传了 → 红；
     靶：某处漏传 → 红）。
  5. limit 默认 50：组件默认调用 `searchTopics(query, 50, subject?)`（靶：仍 20 → 红）。
  6. 空态文案双态（靶：删区分逻辑 → 红）。
  7. 全量 `pytest -q` = **1084 不变**（后端零改动）；`ruff check --no-cache .` 全仓绿；
     前端 `node --test` = 99 + 新增数（实取）；EOL 6、docs 守卫 13 不受牵连。
  8. 改动文件 LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原
     SHA-256 一致 + 「审核方需复核的点」+ 真机/CDP 截图（核对页选数学草稿→下拉只出数学点；
     BankPage 手填选英语→下拉只出英语点；副标题含"册10"样例；MistakesPage 未分科行为不变；
     窄屏 360/412 各一张——并入人工验收三单并一清单）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 组件忽略 subject prop | 红 | R1 + DoD3 |
  | 2 | 接线漏传/误传 | 红 | R1 + DoD4 |
  | 3 | 副标题丢 grade 或 10–16 无册后缀 | 红 | R2 + DoD2 |
  | 4 | limit 回 20 | 红 | R3 + DoD5 |
  | 5 | 空态双态退化 | 红 | R4 + DoD6 |
  | 6 | 顺手改 QuizTopicPicker / MistakesPage 加筛选 | 红 | 明确不含 + DoD4/零改动面 |
  | 7 | 〔不列靶〕搜索型选择器是否够用（无分页） | — | ③ 兜底：P8-26 通览页另票 + 人工评审 |
  | 8 | 〔不列靶〕副标题文案观感 | — | ③ 兜底：截图人工验收 |
- **必改清单**：`wengu-web/src/components/CategoryPicker.tsx`、`wengu-web/src/lib/topicLabel.ts`（新）、
  `wengu-web/tests/topicLabel.test.ts`（新）、`wengu-web/tests/categoryPicker.test.ts`（新）、
  `wengu-web/src/pages/BankPage.tsx`、`wengu-web/src/pages/IntakePage.tsx`、
  `wengu-web/src/pages/MistakeDetailPage.tsx`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、
  `docs/tooling/qoder-build-plan.md`。**明确不改**：`wengu-api/**`、`migrations/**`、
  `requirements.txt`、`docs/templates/**`、`QuizTopicPicker.tsx`、`MistakesPage.tsx`（除 CategoryPicker
  调用处注释外零改动）、`MistakesPage` 页面级筛选（归 P8-17）、四份部署指引、其余测试文件。
- **禁止**：另建学科映射或前端学科字面数组（守卫已有普查，违者红）；顺手改 QuizTopicPicker；
  顺手给 MistakesPage 加学科筛选；"加载更多"分页（P8-26）；迁移；新依赖；`--skip`/`xfail`。
- **残留风险（交付如实报）**：空输入默认集仍按后端 `(subject,id)` 排序——"化学开头"被副标题
  可视化但顺序未改（通览归 P8-26）；搜索型选择器无分页，极端同名/大集场景靠关键词收窄
  （③ 兜底人工评审）；BankPage 4 处的"当前筛选学科"在筛选清空时回退全学科（预期行为，记录）。
- **投单纪律**：`git fetch origin; git switch -c feat/p8-3-category-picker origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对贴清单（越界即停，白名单 11 文件）；卡面与盘上不符**以盘上为准并上报**；
  **凡需改变卡面口径/白名单/DoD 的裁定，回到审核方确认并写入留痕**（§7 第 32 条）。

### P8-4 排版规范表 + 基准字号 + 大字档 1.25 + 绝对 px 清零 + 普查守卫改版（纯前端；零迁移零后端改动）

- **状态**：**已合并**（2026-12-03 出卡落盘、通道故障后补推并投单、交付后审核方折入并合并：**PR #94 → main `366da20c`**，squash；交付 `956e2c5`；基线 `666f17c`；CI 三 job 全绿 api 5m0s / web 26s / transcribe 8s；远端分支经 API 删除并 ls-remote 复核。**审核方独立复验**：前端 112/0、tsc 0、ruff 绿、后端 diff 0、CR 普查 branch tree 385/0、零改动面 diff 0；换靶两枚新靶（theme xs 13→12 / VocabCard sub→sm 分布漂移）各自见红后字节还原；R6 波及行抽验均为 size/compact/题干包裹行、无逻辑改动。**第 54 次审核方卡面缺陷**（R6 波及约 24 文件超必改清单枚举——第五次复发）与 compact-xs 审计 16 改 2 保留、sub 档 Mantine 依赖追认登 §7 第 35 条；**留账**：DoD9 六张截图并入人工验收五单并一；`frontend-typography.md` 为全站字号唯一真源。投单块见 `docs/tooling/qoder-build-plan.md`。）
- **需求出处**：T1（全站无基准字号）、T2（题干 14px vs 背诵条目 18px 的跨页不一致）、
  T3（大字档 1.15 不足 + 绝对 px 不随档缩放 + 开关本身 compact-xs）、D21=A 全收（六条口径）、
  P8-7 折入新增第三处绝对 px。
- **依赖**：无硬依赖（P8-4 早于列表化落地是排期约束，非代码依赖）。
- **盘上实读（2026-12-03 审核方实取；投单时施工方须复取）**：
  ① `theme.ts` 仅 `createTheme({ primaryColor: "blue" })`，无 fontSizes——全站 Mantine 默认
     xs12/sm14/md16/lg18/xl20，`Text` 默认 sm=14（T1 根因）。
  ② `size=` 分布最新普查（P8-3 合并后）：**sm 139 / xs 130 / compact-sm 41 / compact-xs 18 /
     lg 8 / md 3 / compact-md 1 / xl 1 = 341**（presentation.test 钉 341 总数断言）。
  ③ 绝对 px 屏显 3 处：`ImportPage.tsx` 粘贴框 `fontSize: 12`、`ReviewCalendarPage.tsx` ✓N
     `fontSize: 10` ×2（P8-7 新增其一）；打印域 1 处（`PrintMistakesPage.tsx:189` fontSize 16，
     随 print.css 打印域豁免）。
  ④ 大字档 `resolveFontScale` 两档（normal=null / large=字面 1.15）。
  ⑤ 基线：后端全量 **1084**、前端 `node --test` **109/0**、ruff 绿、docs 守卫 13、EOL 6；
     head `03c3ffac`、23 表。
- **口径裁定（D21=A 已确认，不要重开）**：
  1. **R1 基准档位（theme.fontSizes 一处生效全站）**：
     `xs: 13`（元信息）、`sm: 16`（正文基准）、`md: 18`（题干）、`lg: 20`、`xl: 24`，
     并新增自定义档 **`sub: 14`**（说明专用，Mantine 自动生成 `--mantine-font-size-sub`）。
     题干 18 = 相关题干渲染处显式 `size="md"`（ReviewPage 原题重做、QuizQuestionCard、
     RecitationsPage 现为 lg=20 保持、ExplanationSlot、RecordsPage）；PrintMistakesPage 归打印域豁免。
  2. **R2 大字档**：`resolveFontScale` 的 large 档 **1.15 → 1.25**（字面两侧钉断言）。
  3. **R3 绝对 px 清零（屏显）**：3 处改 rem（随 `--mantine-scale` 缩放）——ImportPage 粘贴框
     `fontSize: 12` → `0.75rem`；ReviewCalendarPage 两处 `fontSize: 10` → `0.65rem`；
     PrintMistakesPage 与 print.css 打印域**豁免不动**（D21⑥）。
  4. **R4 普查守卫改版（连带必改）**：`presentation.test.ts` 的「341 处数相等」断言改为
     **各档分布字面表**（每档 count == 两侧字面，如 `sm: 139 - 本票调整数`）；新增
     「屏显 fontSize 绝对 px 普查 == 0」守卫（print 域豁免）；compact-xs 普查钉审计后字面数。
  5. **R5 compact-xs 审计（18 处逐处）**：主操作（触发动作的 CTA：看答案/看词卡/开始默写等）
     → `compact-sm`；非交互/次要切换可保留 compact-xs；**逐处清单写进交付报告**，
     审计后剩余 compact-xs 数以字面钉进守卫。
  6. **R6 关键提示禁 xs（D21③）**：承载关键信息的 `size="xs"` 文本（到期/任务说明/提示等）
     改 `sub`（14px）；纯装饰元信息（时间戳、分隔注释）可保持 xs(13)。逐处清单进交付报告。
  7. **R7 排版规范表**：新文档 `docs/frontend-typography.md` 七档表
     （题干 md18 / 正文 sm16 / 说明 sub14 / 元信息 xs13 / 徽标 xs / 按钮 compact-sm、主操作禁
     compact-xs / 标题 order 层级）+ 打印域豁免声明 + "新增绝对 px 必须走 rem"条款。
- **任务**：A) 实现 R1–R3/R5/R6；B) R4 守卫改版 + R7 文档；C) 治理留痕五件
  （`docs/STATUS.md` 交付区**新增本票条目含 PR→SHA 锚点** + 头部快照行 + 指针句、
  `CHANGELOG.md` 条目、`TICKETS.md` 状态行、`docs/tooling/qoder-build-plan.md` 投单块与交付补记）。
- **DoD（运行态证据；每条都要有"因不 X 而红"的靶）**：
  1. 零改动面 diff 全空（`wengu-api/**`、`migrations/**`、`requirements.txt`、`docs/templates/**`、
     `print.css`、PrintMistakesPage 打印域、四份部署指引、两处白名单镜像）；后端全量 **1084 不变**；
     head/表数不变。
  2. theme 档位钉守卫：`fontSizes` 含 `xs: 13 / sm: 16 / md: 18 / sub: 14` 字面
     （靶：sm 回 14 → 红；删 sub → 红）。
  3. 大字档 1.25：`resolveFontScale("large") === 1.25`（靶：回 1.15 → 红）。
  4. 绝对 px 普查 == 0：屏显 src 内 `fontSize:\s*\d+` 零命中（靶：任一处还原 `fontSize: 12` → 红；
     新增一处 → 红）。
  5. 分布断言改版：341 总数断言**不复存在**，分布字面表存在且逐档相等
     （靶：总数断言残留 → 红；某档计数漂移 → 红）。
  6. compact-xs：审计后剩余数钉字面 + 交付报告含 18 处逐处处置清单
     （靶：审计后主 CTA 仍 compact-xs 且无清单 → 红转人工判；以清单完整性人工验收）。
  7. 题干抽查：ReviewPage 原题重做与 QuizQuestionCard 题干为 md（靶：回默认 sm → 红）。
  8. 全量 `pytest -q` = **1084 不变**；`ruff check --no-cache .` 全仓绿；
     前端 `node --test` = 109 + 新增数（实取）；`tsc --noEmit` 0；EOL 6、docs 守卫 13 不受牵连。
  9. 改动文件 LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原 SHA-256 一致 +
     「审核方需复核的点」+ 真机/CDP 截图（浅色/护眼/深色三档各一张正文页、大字档前后对比、
     粘贴框与日历格 rem 缩放、compact-xs 审计前后对比；窄屏 360/412）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | sm 回 14 / 删 sub 档 | 红 | R1 + DoD2 |
  | 2 | 大字档回 1.15 | 红 | R2 + DoD3 |
  | 3 | 绝对 px 复活/新增 | 红 | R3 + DoD4 |
  | 4 | 341 总数断言残留 | 红 | R4 + DoD5 |
  | 5 | 题干回 sm | 红 | R1 + DoD7 |
  | 6 | 打印域被误改 | 红 | R3/D21⑥ 豁免 + 零改动面 |
  | 7 | 〔不列靶〕各页观感、暖档下可读性 | — | ③ 兜底：三档截图人工验收 |
  | 8 | 〔不列靶〕compact-xs 主操作判定边界 | — | ③ 兜底：逐处清单人工评审 |
- **必改清单（含连带，吸取第 48/52 次教训）**：`wengu-web/src/theme.ts`、
  `wengu-web/src/lib/colorScheme.ts`（1.25）、`wengu-web/tests/presentation.test.ts`（分布断言改版 +
  1.25 同步）、`wengu-web/tests/typography.test.ts`（新守卫）、`wengu-web/src/pages/ImportPage.tsx`、
  `wengu-web/src/pages/ReviewCalendarPage.tsx`、`wengu-web/src/pages/ReviewPage.tsx`、
  `wengu-web/src/components/QuizQuestionCard.tsx`、`wengu-web/src/components/ExplanationSlot.tsx`、
  `wengu-web/src/pages/RecordsPage.tsx`、**compact-xs 审计触发的页面（实际清单以 diff 为准，
  仅限 size/compact 变更行）**、`docs/frontend-typography.md`（新）、`docs/STATUS.md`、
  `CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`、`migrations/**`、`requirements.txt`、`docs/templates/**`、
  `print.css`、`PrintMistakesPage.tsx`、两处白名单镜像文件、四份部署指引、`warm.css`（恰三变量
  纪律不动）、`lib/nav.ts`。
- **禁止**：改 print.css / 打印域；覆盖语义色板；改 warm.css 变量；把 341 总数断言简单删除
  （必须改版为分布断言）；迁移；新依赖；`--skip`/`xfail`；为凑分布数把关键提示留 xs。
- **残留风险（交付如实报）**：theme fontSizes 全局抬升会让部分固定布局（SimpleGrid 列数、
  ScrollContainer 宽度）观感变化——真机三档截图人工验收兜底；`sub` 为自定义档，
  Mantine 升级时需确认 `--mantine-font-size-sub` 变量生成行为；暖档/深色下新字号可读性靠截图判。
- **投单纪律**：`git fetch origin; git switch -c feat/p8-4-typography origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对贴清单（越界即停，白名单以 11 个指定文件 + compact-xs 审计页面为准）；
  卡面与盘上不符**以盘上为准并上报**；**凡需改变卡面口径/白名单/DoD 的裁定，回到审核方确认并
  写入留痕**（§7 第 32 条）。

### P8-5 破坏性端点门禁：三 DELETE 挂 require_parent + 删 /api/attempts 清空端点 + 守卫（后端为主；零迁移）

- **状态**：**已合并**（2026-12-03 决策人授权「投」；交付分支 `feat/p8-5-gates` **PR #95 → main `b385a8a`**（squash；mergedAt 2026-12-03T23:02:18Z；CI 三 job 全绿 api 5m59s / web 21s / transcribe 8s；远端分支 API 删除 + ls-remote 复核；本地同步经零差异证明后无损 reset）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾。**连带/盘上修正两处**：① `/api/attempts` 删端点后实际 405（非卡面 404，因 GET /api/attempts 仍在）；② 卡面「三测试文件解锁夹具连带」实为 test_mistakes_api 已默认解锁、test_practice_api 需补解锁、test_reviews_api 端点测试删除，详见交付补记）。。**验收结论：通过（审核方 2026-12-03 折入）**：全量 1086 分块实跑闭合（3 红均已知定性，覆盖外补跑绿）、ruff 绿、前端 113/0、tsc 0、CR 普查 387/0、attempts 表与数据 diff 0；换靶四枚——摘门禁双红 / 405→404 红 / 白名单去 image 红 / **门控反转发现断言漏口**（`indexOf(a) < indexOf(b)` 在 a 缺失时恒真），审核方已折入补强 recordsPage.test.ts（存在性 + 反反转断言，补强后反转→红）。**第 55 次审核方卡面缺陷**（§7 第 36 条）：R4c「调它 → 404」未实读 FastAPI 方法不在的 405 行为；卡面⑤连带判定失准（test_mistakes_api 实为零改动、漏列 recordsPage.test.ts 新增）。**image 删除端点裁定：批准留孩子区不挂家长门禁**（实读语义：孩子移除本票自传图、uploads 内路径断言先行、版本追加可追溯——符合 §6 孩子管自己派生内容）。别名端点保留与 test_reviews_api 用例删除均接受（replayed 行为由 formula_fallback 6 处断言覆盖）。
- **需求出处**：S1（三个 DELETE 无 `require_parent`、清空按钮不受 `unlocked` 门控、
  `/api/attempts` 清空"有端点没入口"）、D04=A 全收（破坏性端点统一收家长区 + 删端点 + 守卫）。
- **依赖**：无（P8-6 家长页是"按钮移家长区"的完整落位，本票先做门禁与前端门控，见 R3）。
- **盘上实读（2026-12-03 审核方实取；投单时施工方须复取）**：
  ① 三个破坏性端点全部**无 `require_parent`**（`api/practice.py` 与 `api/attempts.py` 全文
     `require_parent` 计数 **0**）：`DELETE /api/practice`（practice.py:371）、
     `DELETE /api/practice-records`（practice.py:246，前端零调用的别名）、
     `DELETE /api/attempts`（attempts.py:186，前端零调用，docstring"被复习排期引用的行保留"）。
  ② `require_parent` 机制在 `api/session.py:74`（签名 cookie 无效/过期即 403），三个路由均可
     按现有模式挂（路由级 `dependencies=[Depends(require_parent)]` 或端点级，与 recitations.py
     六写端点同型）。
  ③ 前端 `RecordsPage.tsx`：无 `useParentSession`/`unlocked`（grep 0 命中）；
     "清空练习记录"按钮（:301-309）+ 确认弹窗（:406-427）→ `clearPractice()` → `DELETE /api/practice`；
     `endpoints.ts:782` 唯一前端 DELETE 调用。
  ④ **取证欠账已结**：D04 的"清空 attempts 后掌握度不变"由审核方在隔离副本实测
     （deleted=4/kept=1、learning_events 20→20、看板/日历/掌握度/毕业/统计五组快照逐字不变），
     已随 P8-1 合并留痕登 §7 第 32 条——删 attempts 明细不影响任何派生结论。
  ⑤ 测试连带实取：既有集成测试**直接调**三个 DELETE——
     `test_mistakes_api.py`（/api/practice-records）、`test_practice_api.py`（/api/practice）、
     `test_reviews_api.py`（/api/attempts）——挂门禁后这些调用需带家长解锁夹具（连带必改，
     吸取第 48/52 次教训提前列入）。
  ⑥ 基线：后端全量 **1084**、前端 `node --test` **109/0**、ruff 绿、docs 守卫 13、EOL 6；
     head `44f294f`、23 表。
- **口径裁定（D04=A 已确认，不要重开）**：
  1. **R1 三 DELETE 挂 `require_parent`**：`DELETE /api/practice`、`DELETE /api/practice-records`、
     `DELETE /api/attempts` 三端点挂门禁；未解锁 403（detail 与现有家长区文案同型）。
  2. **R2 删 `DELETE /api/attempts` 端点**（D04=A 子问裁定"删端点"）：删除路由 + `AttemptClearResponse`
     模型 + `clear_attempts` 函数；**不删** `attempts` 表与任何数据；连带删除/调整引用它的测试
     （⑤ 实取：test_reviews_api 中对该端点的调用用例）。**"被复习排期引用的行保留"逻辑随端点
     退役一并消失**——排期外键约束本身仍由 DB 层保护。
  3. **R3 前端门控（"移家长区"的过渡态）**：RecordsPage 引入 `useParentSession`，
     "清空练习记录"按钮与确认弹窗**仅家长解锁后渲染**（未解锁不渲染按钮，与 RecitationsPage
     维护区同型）；完整"移家长区"落位归 P8-6，本票卡面写明过渡态。
  4. **R4 守卫（新文件 `tests/unit/test_destructive_endpoints.py`）**：
     a. **破坏性端点普查**：`wengu-api/app/api/**` 内所有 `@router.delete` 端点必须挂
        `require_parent` 或在白名单内逐个列名（白名单 = 归孩子区的 DELETE，如有），
        新增未挂门禁的 DELETE → 红（AGENTS §8「状态类票必改清单」的反向守卫）；
     b. 三端点 403 断言：未解锁调三个 DELETE → 403（存在性断言防空集）；
     c. `/api/attempts` DELETE 端点不存在断言（调它 → 404；防"只删前端不删后端"）。
  5. **R5 零改动面**：`migrations/**`、`requirements.txt`、`docs/templates/**`、四份部署指引、
     两处白名单镜像、`wengu-web/src` 除 RecordsPage 外 diff 全空；**不放行任何新的破坏性端点**。
- **任务**：A) 实现 R1/R2（后端）；B) R3（前端门控）；C) R4 守卫 + 既有测试连带修正
  （解锁夹具，仅 setup 改动不改断言）；D) 治理留痕五件（`docs/STATUS.md` 交付区**新增本票条目
  含 PR→SHA 锚点** + 头部快照行 + 指针句、`CHANGELOG.md` 条目、`TICKETS.md` 状态行、
  `docs/tooling/qoder-build-plan.md` 投单块与交付补记）。
- **DoD（运行态证据；每条都要有"因不 X 而红"的靶）**：
  1. 零改动面 diff 全空（R5 清单）；后端全量 `pytest -q` = 基线 1084 ± 连带调整数（实取并解释）；
     head/表数不变；ruff 全仓绿；EOL 6、docs 守卫 13 不受牵连。
  2. 三端点未解锁 → 403；解锁后 → 原 200/行为不变（靶：删任一端点的门禁 → 红）。
  3. `/api/attempts` DELETE → 404（靶：端点残留 → 红）。
  4. 前端：未解锁时 RecordsPage 无"清空练习记录"按钮（node 断言 RecordsPage 含
     `unlocked` 门控渲染；靶：门控删除 → 红）。
  5. 守卫普查：`@router.delete` 全量清单 == 挂门禁清单 ∪ 白名单（靶：伪造一个无门禁新
     DELETE → 红）。
  6. 既有集成测试连带：三文件的 DELETE 调用改走解锁夹具后全绿
     （靶：夹具缺失 → 403 红——即挂门禁生效的反证）。
  7. 前端 `node --test` = 109 + 新增数；`tsc --noEmit` 0；CR 普查 branch tree 违规 0。
  8. 改动文件 LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原 SHA-256 一致 +
     「审核方需复核的点」+ 真机/CDP 截图（未解锁无按钮、解锁后有按钮且可用、403 报错文案；
     并入人工验收五单并一清单）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 删任一 DELETE 门禁 | 红 | R1 + DoD2 |
  | 2 | /api/attempts 端点残留 | 红 | R2 + DoD3 |
  | 3 | 前端门控删除 | 红 | R3 + DoD4 |
  | 4 | 伪造无门禁新 DELETE | 红 | R4a + DoD5 |
  | 5 | 既有测试不补解锁夹具 | 红 | R1 + DoD6 |
  | 6 | 静默保留 attempts 表/数据 | 红 | R2"不删表"+ 零改动面（diff 证明） |
  | 7 | 〔不列靶〕清空按钮是否该进 P8-6 家长页 | — | ③ 兜底：P8-6 落位人工评审 |
  | 8 | 〔不列靶〕403 文案观感 | — | ③ 兜底：截图人工验收 |
- **必改清单（含连带，吸取第 48/52/54 次教训）**：`wengu-api/app/api/practice.py`、
  `wengu-api/app/api/attempts.py`（删端点）、`wengu-api/tests/integration/test_practice_api.py`、
  `wengu-api/tests/integration/test_mistakes_api.py`、
  `wengu-api/tests/integration/test_reviews_api.py`（解锁夹具连带）、
  `wengu-api/tests/unit/test_destructive_endpoints.py`（新守卫）、
  `wengu-web/src/pages/RecordsPage.tsx`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、
  `docs/tooling/qoder-build-plan.md`。**明确不改**：`migrations/**`、`requirements.txt`、
  `docs/templates/**`、四份部署指引、两处白名单镜像、`attempts` 表与数据、`QuizTopicPicker`、
  其余测试文件。
- **禁止**：删 `attempts` 表/数据（端点退役 ≠ 数据清理）；给端点挂"可选门禁"或新开关；
  顺手做 P8-6 家长页；顺手收编 MEMORY_SUBJECTS 欠账（归 P8-30）；迁移；新依赖；`--skip`/`xfail`。
- **残留风险（交付如实报）**：`DELETE /api/practice-records` 是前端零调用的别名端点，
  挂门禁保留（防外部直接调用）；"清空练习记录"进家长页完整落位归 P8-6；未列白名单的
  孩子区 DELETE 若盘上存在，守卫白名单按实取补——先上报再定，不得自行放行。
- **投单纪律**：`git fetch origin; git switch -c feat/p8-5-gates origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对贴清单（越界即停，白名单 11 文件）；卡面与盘上不符**以盘上为准并上报**；
  **凡需改变卡面口径/白名单/DoD 的裁定，回到审核方确认并写入留痕**（§7 第 32 条）。

### P8-6 导航命名三改 + 家长组加「设置」+ 家长区页壳与清空按钮落位（纯前端；零迁移）

- **状态**：**已合并**（2026-12-04 出卡落盘、同日投单、交付后审核方折入并合并：**PR #96 → main `0ab9e8d`**（squash；交付 `2602e6e` + 审核方折入 `1e2e4ca`；CI 三 job 全绿 api 5m41s / web 22s / transcribe 7s，日志实取 1086 passed / 前端 116 tests 0 fail；远端分支已删并 ls-remote 复核）。**审核方独立复验**：前端 116/0、tsc 0、ruff 绿、守卫 25、分布表独立重算吻合（仅 sm+2 零删 UI）、换靶 5 枚新靶各自见红后字节还原、截图目检 3/5 + 生产库只读核对（scratch 隔离属实）、折入末行换行；**验收结论：通过**。**第 56 次审核方卡面缺陷**（⑥ head 静态 SHA 未随落盘更新、③路由计数含 `<Routes>` 包裹口径）与施工方交付报告数字精度缺陷三处登 §7 第 38 条；「清空入口不显示当前记录数」缺口归 P8-13。投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**盘上备注一处**：卡面⑥ head `1d6f85f` 系治理提交前 SHA，盘上 `origin/main` = `2250df2`（以盘上为准）。实跑：后端全量 1086 不变、前端 node --test 116/0、tsc 0、ruff 绿、EOL 6 + docs 守卫 13；蕴含表靶 1/2/3/4a/4b/5 各 RED→GREEN、靶 6 零改动面 diff 证明；DoD8 五张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一）。
- **需求出处**：D05 三改（错题导入/错题入库核对/自建知识点）、D06=A（家长组加设置）、
  D09=A（新增独立家长页，路由一次定稿）、D04=A 的"按钮移家长区"完整落位（P8-5 为过渡态）。
- **依赖**：P8-5 已合并（清空按钮现为 RecordsPage 内 `unlocked` 门控过渡态）。
  **明确不含**：背诵手填/灌库/组卷 UI 搬迁（= P8-13，紧随本票）；IntakePage/ReviewPage 里
  "右上角家长区输入 PIN 解锁"类**解锁交互文案**（页面名对齐在 P8-13 一并处理，本票不动）。
- **盘上实读（2026-12-04 审核方实取；投单时施工方须复取）**：
  ① `lib/nav.ts` NAV 现 **12 项**（9 孩子 + 3 parentOnly：/bank /local-seed /backup）；
     三个旧名"导入/核对/学科 seed"**全前端仅 nav.ts 一处引用**（审核方全仓 grep 证实）。
  ② `tests/nav.test.ts` 钉死：`NAV.length == 12`、孩子 9/家长 3、家长组 to 列表
     `["/bank","/local-seed","/backup"]`——本票必改连带（14 项 / 9+5 / 列表补两项）。
  ③ `App.tsx` 22 条路由，`/setup` 已存在（A1 缺的是入口不是路由）；`/parent` 不存在。
  ④ RecordsPage 清空链路（P8-5 过渡态）：`{unlocked && (` 门控的按钮（:301-309）+
     确认弹窗（:406-427）+ `clearOpen/busy` 等状态与 `clearPractice()` 调用（:176）。
  ⑤ `tests/presentation.test.ts` 现钉 size= **分布字面表**（P8-4 改版）：ParentPage 新增
     size= 声明 + RecordsPage 移除清空按钮/弹窗 → **分布双向变动，表必须重算**
     （第 54 次教训预列必改，不许为凑表削 UI）。
  ⑥ 基线：后端全量 **1086**、前端 `node --test` **113/0**、tsc 0、ruff 绿、docs 守卫 13、
     CR 普查 387/0；head `1d6f85f`、23 表。
- **口径裁定（已确认，不要重开）**：
  1. **R1 nav.ts**：label 三改——"导入"→**错题导入**、"核对"→**错题入库核对**、
     "学科 seed"→**自建知识点**；家长组追加两项：`{ to: "/setup", label: "设置", parentOnly: true }`
     与 `{ to: "/parent", label: "家长区", parentOnly: true }`；孩子组顺序与其余项不动。
  2. **R2 家长区页壳**：新路由 `/parent` + 新页 `pages/ParentPage.tsx`——标题"家长区"、
     说明文案（维护功能集中于此；背诵维护/组卷等将随后续票迁入=P8-13 占位空态）、
     **首个落位功能 = 清空练习记录**：RecordsPage 的按钮、确认弹窗、`clearPractice` 调用链
     **整体迁移**至 ParentPage（ParentPage 自身挂 `unlocked` 门控：未解锁显示"需家长解锁"提示，
     不渲染操作区）。RecordsPage 回归纯展示（P8-5 过渡态撤销）。
  3. **R3 设置入口**：仅加 NAV 项，AppLayout 的 `completed === false` 横幅逻辑**一字不动**。
  4. **R4 守卫与连带**：`nav.test.ts` 更新为 14/9/5 + 家长组 to 列表五项；
     `presentation.test.ts` 分布表按实现后**实取数字**重钉（两侧字面，禁止反向凑数）；
     `recordsPage.test.ts` 的 P8-5 门控断言随迁移改写为 ParentPage 断言（门控存在性 +
     反反转 + "清空练习记录"字样位置）——三件均已列入必改清单。
- **任务**：A) 实现 R1–R3；B) R4 三件测试更新；C) 治理留痕五件（`docs/STATUS.md` 交付区
  **新增本票条目含 PR→SHA 锚点** + 头部快照行 + 指针句、`CHANGELOG.md` 条目、`TICKETS.md`
  状态行、`docs/tooling/qoder-build-plan.md` 投单块与交付补记）。
- **DoD（运行态证据；每条都要有"因不 X 而红"的靶）**：
  1. 零改动面 diff 全空（`wengu-api/**`、`migrations/**`、`requirements.txt`、
     `docs/templates/**`、四份部署指引、两处白名单镜像、`print.css`）；后端全量 **1086 不变**。
  2. nav.test：14 项/9+5/家长组 to 列表五项（靶：漏加 setup 或 parent → 红；
     家长组计数错 → 红）。
  3. 三改 label 生效：`git grep` 断言 nav.ts 不再含旧名 `"导入"|"核对"|"学科 seed"`
     作独立 label（靶：任一处未改 → 红）。
  4. RecordsPage 无清空链路：`clearPractice|清空练习记录|clearOpen` 在 RecordsPage.tsx
     **零命中**（靶：残留任一环 → 红）；ParentPage 三者齐 + `unlocked` 门控 + 反反转断言
     （沿用 P8-5 折入补强后的断言形态）。
  5. presentation 分布表实取重钉（靶：表与实际不符 → 红；为凑表删 UI → 由靶 4 反证）。
  6. `/parent` 路由可达 + 未解锁显示提示不渲染操作区（node 静态断言 + 截图）。
  7. 前端 `node --test` = 113 ± 连带调整数（实取并逐条解释）；`tsc --noEmit` 0；
     `ruff check --no-cache .` 全仓绿；EOL 6、docs 守卫 13 不受牵连。
  8. 改动文件 LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原 SHA-256 一致 +
     「审核方需复核的点」+ 真机/CDP 截图（解锁后家长组出现"设置/家长区"两项、练习记录页无
     清空按钮、家长区页清空按钮+确认弹窗可用、三处新命名导航；并入人工验收六单并一）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | NAV 漏加 /setup 或 /parent | 红 | R1 + DoD2 |
  | 2 | 任一处旧 label 未改 | 红 | R1 + DoD3 |
  | 3 | RecordsPage 清空链路残留 | 红 | R2 + DoD4 |
  | 4 | ParentPage 门控反转/删除 | 红 | R2 + DoD4（P8-5 补强断言形态） |
  | 5 | 分布表未重算 | 红 | R4 + DoD5 |
  | 6 | 动了 setup 横幅逻辑/IntakePage 文案 | 红 | R3/明确不含 + 零改动面 diff |
  | 7 | 〔不列靶〕家长区页文案观感 | — | ③ 兜底：截图人工验收 |
  | 8 | 〔不列靶〕P8-13 迁移边界 | — | ③ 兜底：本票只做壳，内容迁移人工评审 |
- **必改清单（含连带，第 48/52/54/55 次教训全量预列）**：`wengu-web/src/lib/nav.ts`、
  `wengu-web/src/App.tsx`（/parent 路由）、`wengu-web/src/pages/ParentPage.tsx`（新）、
  `wengu-web/src/pages/RecordsPage.tsx`（清空链路移除）、`wengu-web/tests/nav.test.ts`、
  `wengu-web/tests/presentation.test.ts`（分布表重钉）、`wengu-web/tests/recordsPage.test.ts`
  （改写为 ParentPage 断言，或改名 parentPage.test.ts 并保留 RecordsPage 零清空断言）、
  `docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`、`migrations/**`、`requirements.txt`、`docs/templates/**`、
  四份部署指引、两处白名单镜像、`print.css`、`warm.css`、`lib/nav.ts` 的孩子组顺序、
  IntakePage/ReviewPage 解锁文案（P8-13）、`endpoints.ts` 的 clearPractice 封装（ParentPage 复用）。
- **禁止**：顺手迁移背诵手填/灌库/组卷（=P8-13）；为凑分布表删 UI 元素；改 setup 横幅逻辑；
  动后端；迁移；新依赖；`--skip`/`xfail`。
- **残留风险（交付如实报）**：家长区页在 P8-13 前内容单薄（壳+清空落位），占位空态文案
  需人工判是否够用；`recordsPage.test.ts` 改名与否影响覆盖率统计口径——按实取报告。
- **投单纪律**：`git fetch origin; git switch -c feat/p8-6-parent-shell origin/main`；
  一票一 PR 分支冻结；中文 commit 用 `git commit -F <仓库外 UTF-8 文件>`；提交前
  `git diff --name-only` 核对贴清单（越界即停，白名单 11 文件）；卡面与盘上不符**以盘上为准并上报**；
  **凡需改变卡面口径/白名单/DoD 的裁定，回到审核方确认并写入留痕**（§7 第 32 条）。

### P8-31 大字档字号随 scale 放大修复（P8-4 回归 T5；纯前端；零迁移零后端改动）

- **状态**：**已合并**（2026-12-04 出卡落盘、同日投单、交付后审核方独立验收通过并合并：**PR #97 → main `852e689`**（squash；交付 `ebccb79`；基线 `e29d8a6`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**盘上备注**：任务 D 所列「§7 第 39 条」盘上已存在（`e29d8a6` 落盘），未重复添加。实跑：后端全量 1086 不变、前端 node --test 116/0、tsc 0、ruff 绿、EOL 6 + docs 守卫 13；蕴含表靶 1/2 静态各 RED→GREEN、靶 3/4 运行时红演示、靶 5 零改动面 diff 证明；DoD8 探针前后截图并入人工验收六单并一）。
- **需求出处**：台账 T5（`12-02-试用问题清单.md:962`，2026-12-04 六单并一无头验收实测抓到）；§7 第 39 条（第 57 次审核方缺陷：验收守卫与意图不同构）。
- **依赖**：P8-4（引入回归的原票）。
- **盘上实读（2026-12-04 审核方实取；投单时施工方须复取）**：
  ① `theme.ts:16-23` fontSizes 全裸 px：`xs:"13px"/sm:"16px"/md:"18px"/sub:"14px"/lg:"20px"/xl:"24px"`。
  ② `colorScheme.ts:99` `resolveFontScale` large=字面 1.25；`theme.ts:30-37` applyFontScale 在 `<html>` 设 `--mantine-scale`——scale 机制正常，唯 fontSizes 不吃它（Mantine 对自定义档按字面输出）。
  ③ 代理指标守卫：`typography.test.ts:13-19` 正则钉 px 字面；`presentation.test.ts:42-62` 数 size= 声明处数——两者对「字号不随 scale」这一回归恒绿（第 57 次根因）。
  ④ 三处自述与盘不符：`theme.ts:27` 注释「字号…等比放大」、`docs/frontend-typography.md`（§一列 px 值、§四未点破 fontSizes 不吃 scale）、`CHANGELOG.md` P8-4 条目「大字档 1.25」语境。
  ⑤ 基线：后端全量 1086、前端 node --test 116/0、tsc 0、ruff 绿。
- **口径裁定（目标态判据，不锁死写法）**：
  R1 让 fontSizes 随 `--mantine-scale` 放大——改 rem（Mantine 自动包 calc）或显式 `calc(px * var(--mantine-scale))` 二选一，由施工方按 Mantine 实际行为定，**验收只看运行时字号是否随 scale 放大**。
  R2 正常档计算字号逐项不变（13/16/18/14/20/24），防 rem 换算因根字号漂移。
  R3 大字档计算字号 = 正常档 × 1.25（每档逐项）。
  R4 守卫双层：静态守卫（node --test）禁裸 px 字面 + 运行时测量（CDP 探针，DoD 证据）验同构。
  R5 三处自述改到与盘一致。
- **DoD（运行态证据；每条附「因不 X 而红」的靶）**：
  1. 零改动面 diff 全空（`wengu-api/**`、`migrations/**`、`requirements.txt`、`print.css`、`PrintMistakesPage.tsx`、`warm.css`、两处白名单镜像、四份部署指引）；后端全量 **1086 不变**。
  2. 静态守卫改版：`typography.test.ts` 断言 fontSizes 每档值**非裸 px**、为 rem 或含 `var(--mantine-scale)` 的 calc 形态（靶：回退 `sm:"16px"` → 红；calc 不含 scale 如 `calc(16px*1)` → 红）。
  3. **运行时测量（CDP 探针，人工验收并入，对齐 P8-6 DoD8 静态+截图模式）**：正常档 vs 大字档 `getComputedStyle` 的 Text 字号比值 = 1.25 每档逐项；正常档逐项 = 13/16/18/14/20/24（靶：字号不随 scale → 探针红；换算漂移 → 正常档断言红）。
  4. 绝对 px 普查守卫（`typography.test.ts:21-41`）不受牵连仍绿（改 rem/calc 不新增 `fontSize:数字` 内联）。
  5. presentation 分布字面表不受牵连（本票不改 size= 声明处，只改 theme 值形态；实测确认，若受牵连须解释）。
  6. 前端 node --test = 116 ± 连带调整数（实取）；`tsc --noEmit` 0；`ruff` 全仓绿；EOL 6、docs 13 不受牵连。
  7. 三处自述（theme.ts 注释 / frontend-typography.md / CHANGELOG）与盘一致（靶：残留「字号等比放大」式不实表述 → 人工判红）。
  8. 改动文件 LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表各 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP 探针前后计算字号截图。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | fontSizes 回退裸 px | 红 | R1 + DoD2 |
  | 2 | calc 不乘 scale | 红 | R1 + DoD2（含 var(--mantine-scale) 形态断言） |
  | 3 | 字号不随 scale（运行时） | 红 | R3 + DoD3（独立于静态守卫） |
  | 4 | 正常档字号换算漂移 | 红 | R2 + DoD3 |
  | 5 | 动 resolveFontScale 倍率 | 红 | 禁止 + 零改动面 |
  | 6 | 〔不列靶〕三处自述与盘一致 | — | ③ 兜底：人工评审 DoD7 |
- **必改清单（含连带）**：`wengu-web/src/theme.ts`（fontSizes 值 + 注释）、`wengu-web/tests/typography.test.ts`（守卫改版）、`docs/frontend-typography.md`（§一/§四）、`CHANGELOG.md`、`docs/STATUS.md`（交付区新增 P8-31 + 快照/基线/指针句 + **§7 第 39 条**）、`TICKETS.md`（票表行 + 本详卡）、`docs/tooling/qoder-build-plan.md`（投单块）。
  **明确不改**：`wengu-api/**`、`migrations/**`、`requirements.txt`、`print.css`、`PrintMistakesPage.tsx`、`warm.css`、`lib/colorScheme.ts` 的 resolveFontScale（1.25 倍率机制不动）、`presentation.test.ts` 分布表（除非实测受牵连）。
- **禁止**：改倍率 1.25（本票只修字号不吃 scale，不动倍率数值）；为过静态守卫写成不验运行时的 rem/calc（正是第 57 次教训——运行时测量必须兜底）；动后端；迁移；新依赖；`--skip`/`xfail`。


### P8-8 列表规范设计票（G5 规范票；纯文档；零代码零迁移零后端改动）

- **状态**：**已合并**（2026-12-04 出卡落盘、同日投单、交付后审核方独立验收通过并合并：**PR #98 → main `c8438c2`**（squash；交付 `b4fa84d`；基线 `790cc6c`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**盘上备注两处**：① H1 题库后端缺 `q` 关键词参数（落地票 P8-9 补）；② M2 核对缺 `subject`/`q`（落地票 P8-10 补，票表已列）。实跑：零代码改动、后端全量 1086、前端 116/0、tsc 0、ruff 绿、EOL 6 + docs 守卫 13）。
- **需求出处**：规划 §G5（`12-03-整改规划与待确认清单.md:143`）；D07=A（§4:409）、D08=C（§4:413）；票表 P8-8。
- **依赖**：P8-4（行高绑字号档，frontend-typography.md 已定七档）。
- **盘上实读（2026-12-04 审核方实取；投单时施工方须复取）**：
  ① 六页文件：BankPage(H1)/IntakePage(M2)/MistakesPage(N1)/RecitationsPage(P1)/PrintDictationSheetPage+dictationPrint(P8)/RecordsPage(S3)。
  ② 分页现状不统一：IntakePage `PAGE_SIZE=50`、MistakesPage=20、PrintMistakesPage=200、RecordsPage=20；背诵列表上限 200、BankPage limit 200/100。
  ③ 列表形态不统一：BackupPage/DashboardPage 用 Mantine `<Table>`（Thead/Th/ScrollContainer），BankPage 用 `<Group>` 卡片式——无统一规范（G5 痛点）。
  ④ 未判态先例：`PracticePage.tsx:292`「公式题系统未判定，请在上面自评后提交」（is_correct NULL 现成表达）。
  ⑤ D08 导出 PII 提醒同口径锚：`BackupPage.tsx:125`「备份含全部错题，请勿上传到任何外部服务」。
  ⑥ 基线：后端 1086、前端 116/0、tsc 0、ruff 绿、main `c9c7a3c`。
- **口径裁定（D07=A/D08=C 已确认，不要重开）**：
  R1 一次定统一规范文档 `docs/frontend-list-spec.md`（与 frontend-typography.md 并列的呈现真源），非逐页六套。
  R2 七维度各给「应然值 + 现状差异 + 落地票验法」：列头（命名/对齐/排序）、行高（绑 P8-4 字号档、大字档随 scale）、操作列（sticky 只操作区 D10=A、主操作 compact-sm）、空态（统一文案+位置）、分页（D08 统一 20/页、Pagination 组件统一）、已选反馈（批量选中显式态）、未判态（is_correct NULL 显式「未判」，不摆空列不默认判对）。
  R3 两坑写进规范：组卷行 `answer_text` 恒 NULL 别摆空列；`is_correct` 可 NULL 表未判。
  R4 D08 三页（错题本/题库/练习记录）加「导出当前筛选全部」，导出含题目全文属 PII，提醒文案与 `BackupPage.tsx:125` 同口径。
  R5 覆盖六页清单 + 每页落地归后续 6 张票（本票不落地）。
- **任务**：A) 产出 `docs/frontend-list-spec.md`（七维度+两坑+D07/D08+六页清单+落地票拆分建议）；B) 治理留痕（STATUS 交付区新增 + 快照/基线/指针句、CHANGELOG、TICKETS 详卡状态行、build-plan 投单块）。
- **DoD（设计票；靶多为人工评审规范完整性）**：
  1. 零代码改动面 diff 全空（`src/**`、`wengu-api/**`、`migrations/**`、`requirements.txt`、`print.css`、`frontend-typography.md`）；后端 1086、前端 116/0、tsc 0、ruff 绿、守卫 25 不受牵连。
  2. 规范文档存在，七维度各有可执行判据（每维度含应然值+现状差异+落地票验法）。
  3. 两坑显式（answer_text 空列、is_correct 未判）。
  4. D07=A/D08=C 落地：统一规范、20/页、三页导出 PII 提醒与 BackupPage 同口径。
  5. 六页覆盖清单页名实读正确（含 H1/M2/N1/P1/P8/S3 标识）。
  6. 行高口径引 frontend-typography.md 真源，不另立字号。
  7. 落地票拆分建议（6 张）写入，与票表 P8-13 等对应。
  8. LF/UTF-8/无 BOM；交付贴规范文档全文 + 「审核方需复核的点」。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 规范缺某维度（如未判态） | 红 | R2 + DoD2（人工评审） |
  | 2 | 两坑未写进 | 红 | R3 + DoD3（人工评审） |
  | 3 | 分页未统一 20 / 导出无 PII 提醒 | 红 | R4 + DoD4 |
  | 4 | 另立字号/行高真源 | 红 | R2 + DoD6（违 P8-4 单一真源） |
  | 5 | 〔不列靶〕规范可执行性/落地票切分合理性 | — | ③ 兜底：人工评审 DoD7 |
- **必改清单（含连带）**：`docs/frontend-list-spec.md`（新）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`src/**`、`wengu-api/**`、`migrations/**`、`requirements.txt`、`print.css`、`frontend-typography.md`、其余页面。
- **禁止**：本票落地任何页面代码（落地归 6 张后续票）；另立字号/行高真源（绑 P8-4）；改后端参数（核对页 subject/q 补参数归落地票）；迁移；新依赖。


### P8-9 题库列表（H1/BankPage）落地 + 后端补 q 关键词（含后端改动；零迁移；批次 2）

- **状态**：**已合并**（2026-12-04 出卡落盘、同日投单、交付后审核方独立验收通过并合并：**PR #99 → main `7434396`**（squash；交付 `ccb633b`；基线 `21191cc`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**白名单 9→10 裁定**：`presentation.test.ts` 分布表机械连带（sm141→145/sub106→103/xs24→27/compact-sm57→60，零删显示），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。实跑：后端全量 1087（1086+1）、前端 121/0、tsc 0、ruff 绿、守卫 25；靶 1–7 各自见红；DoD9 四张 headless CDP 截图并入人工验收六单并一）。
- **需求出处**：票表 `P8-9…12`（六页列表落地）第一张；规范 `docs/frontend-list-spec.md` §六 P8-9 行 + §2.1/2.4/2.5/§四；§五 H1 现状（缺 q）。
- **依赖**：P8-1（学科真源）、P8-4（字号/行高）、P8-8（列表规范）。**迁移：零**（加查询参数）。
- **盘上实读（2026-12-04 审核方实取；投单时施工方须复取）**：
  ① 后端 `list_bank_items`（`wengu-api/app/api/bank.py:571`）参数 status/topic_id/subject/limit/offset，**无 q**；题目全文字段 = `ProblemBankItem.problem_text`（`models/grading.py:43`，Text NOT NULL）。
  ② 后端测试落点 = `wengu-api/tests/integration/test_bank_api.py`（现无 q 用例）。
  ③ 前端 `BankItemFilters`（`api/endpoints.ts:632`）有 status/limit/offset/topic_id/subject，**无 q**；`listBankItems`（640）params 不含 q。
  ④ `BankPage.tsx` `BankItemsBoard`（802）：limit 200 取数（824）、`BankItemCard` 卡片流（934）、状态 Select、`CategoryPicker` 按考点筛选（topic_id，非题目 q）、空态 Alert「当前筛选下没有已入库题目」（929）、**无 Pagination、无导出、无题目全文搜索**。
  ⑤ 导出先例：`MistakesPage`/`BackupPage`/`RecitationsPage` 已有 Blob/download；PII 提醒句式锚 `BackupPage.tsx:125`「备份含全部错题，请勿上传到任何外部服务」。
  ⑥ 前端 BankPage 无专测（仅 `categoryPicker.test.ts` 间接）。基线：后端 1086、前端 116/0、tsc 0、ruff 绿、守卫 25、main `e693f3b`。
- **口径裁定（按规范 §六，不重开 D07/D08）**：
  R1 后端 `list_bank_items` 加 `q: str | None`，对 `problem_text` 做大小写不敏感包含匹配（ilike），与 status/topic_id/subject 过滤 **AND 并存**；零迁移。
  R2 前端 `BankItemFilters` 加 `q?`，`listBankItems` 非空时 `params.set("q", ...)`；BankPage 加**题目关键词搜索框**（TextInput），与 CategoryPicker 考点筛选并存、互不替换。
  R3 列表形态按规范 §2.1：`BankItemCard` 卡片流 → 表格行 + 列头（`LIST_COLUMNS` 字面集合 + 排序键声明，默认 id 倒序）。
  R4 分页按 §2.5：`PAGE_SIZE = 20` 字面（禁从常量反算）+ `Pagination` + limit/offset；移除 limit 200 一次性取数。
  R5 导出按 §四：加「导出当前筛选全部」按钮，导出内容与当前筛选(含 q)一致、CSV(UTF-8 BOM/CRLF)，旁置 PII 提醒 Alert 复用 `BackupPage.tsx:125` 句式。
  R6 空态按 §2.4 双态：有筛选/搜索 →「没有匹配的题目」；无 →「还没有题目」。
  R7 操作列（编辑/作废）置于行尾；**sticky 仅操作区归 P8-14**，本票不做 sticky。
- **任务**：A) 后端 R1 + test_bank_api q 用例；B) 前端 R2–R6（endpoints + BankPage 列表化/分页/搜索/导出/空态）；C) 治理留痕（STATUS 交付区新增 + 快照/基线/指针句、CHANGELOG、TICKETS 状态行、build-plan 投单块）。
- **DoD（运行态证据；每条附「因不 X 而红」靶）**：
  1. 零改动面：`wengu-api/**` 仅 `app/api/bank.py` + `tests/integration/test_bank_api.py` 变，`migrations/**`/`requirements.txt`/其余后端零碰；`print.css`/`frontend-typography.md`/`frontend-list-spec.md` 零碰；后端全量 = 1086 + 新增 q 用例数（实取）。
  2. 后端 q：`list_bank_items` 含 `q` 参数 + `problem_text` ilike；test 覆盖 q 命中、q 不命中返空、q 与 status/topic_id 组合（靶：删 q 参数 → 用例红；q 未进 conditions → 不命中用例红）。
  3. 前端 q 贯通：`BankItemFilters.q` + `listBankItems` 传 q + BankPage 搜索框绑定 q（靶：前端不传 q → 搜索断言红；后端不接 q → 集成红）。
  4. 分页 20：`PAGE_SIZE = 20` 字面 + `Pagination` 存在 + offset 翻页（靶：改回 200 → 断言红；删 Pagination → 红）。
  5. 列头：`LIST_COLUMNS` 字面集合存在且与渲染列一致 + 排序键注释（靶：列头集合缺项/与渲染不符 → 红）。
  6. 导出+PII：导出按钮存在 + PII Alert 文案含「请勿上传到任何外部服务」（靶：删 PII 提醒 → 红）。
  7. 空态双态：有/无筛选两文案分支存在（靶：合并成单态 → 红）。
  8. 前端 node --test = 116 + 新增数（实取逐条解释）、tsc 0、ruff 全仓绿、守卫 docs+EOL+subject 25 不受牵连。
  9. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP/真机截图（表格列头/分页/搜索命中/导出PII提醒/空态双态）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 删后端 q 参数 | 红 | R1 + DoD2 |
  | 2 | q 不进 conditions | 红 | R1 + DoD2（不命中用例） |
  | 3 | 前端不传 q | 红 | R2 + DoD3 |
  | 4 | PAGE_SIZE 改 200 | 红 | R4 + DoD4 |
  | 5 | 删 Pagination | 红 | R4 + DoD4 |
  | 6 | 删 PII 提醒 | 红 | R5 + DoD6 |
  | 7 | 列头集合与渲染不符 | 红 | R3 + DoD5 |
  | 8 | 〔不列靶〕表格观感/大字档叠加 | — | ③ 兜底：截图人工验收 |
- **必改清单（含连带）**：`wengu-api/app/api/bank.py`、`wengu-api/tests/integration/test_bank_api.py`、`wengu-web/src/api/endpoints.ts`、`wengu-web/src/pages/BankPage.tsx`、`wengu-web/tests/bankPage.test.ts`（新）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`、`requirements.txt`、`print.css`、`frontend-typography.md`、`frontend-list-spec.md`、`CategoryPicker` 考点筛选语义、subject 筛选（归 P8-17）、`sticky` 操作区（归 P8-14）。
- **禁止**：用 q 替换考点筛选（二者并存）；limit 200 一次性取数残留；PAGE_SIZE 从常量反算；导出无 PII 提醒；把 sticky/学科筛选塞进本票（越界 P8-14/P8-17）；迁移；新依赖；skip/xfail。


### P8-10 核对列表（M2/IntakePage）落地 + 后端补 subject/q（含后端改动；零迁移；批次 2）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #100 → main `7aa15c8`**（squash；交付 `5630e53`；基线 `2da5610`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**白名单 11→12 裁定**：presentation.test 分布表机械连带（sm145→148/xs27→28/compact-sm60→63，零删显示），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。**盘上备注**：卡面⑤「无 *intake* 测试文件」失实——既有 `tests/integration/test_intake_api.py`（新用例并入）。实跑：后端全量 1088（1087+1）、前端 126/0、tsc 0、ruff 绿、守卫 25；靶 1–7 各自见红；DoD9 五张 headless CDP 截图并入人工验收六单并一）。
- **需求出处**：票表 `P8-9…12` 第二张；规范 `docs/frontend-list-spec.md` §六 P8-10 + §2.1/2.4/2.5；§五 M2 现状（缺 subject/q）。形态经决策人裁定 = **A 双层**（表格队列 + 展开三列并排回显）。
- **依赖**：P8-1/P8-4/P8-8/P8-9（q 转义范式）。**迁移：零**。
- **盘上实读（2026-12-04 审核方实取；投单时施工方须复取）**：
  ① 后端 `list_intake_drafts`（`wengu-api/app/api/imports.py:179`）参数 status/limit/offset，**无 subject/q**；service `list_drafts`（`services/intake.py:159`）同缺；subject/problem_text 存于 `normalized` dict（imports.py:202/203），补 q 需对 normalized 字段过滤（service 层，禁改存储结构）。
  ② 前端 `IntakeDraftFilters`（`api/endpoints.ts:518`）status/limit/offset，**无 subject/q**；`listIntakeDrafts`（524）→ `/api/imports/drafts`。
  ③ `IntakePage.tsx`：`PAGE_SIZE = 50`（38）、`listIntakeDrafts({status:"draft", limit:PAGE_SIZE})`（411）、**实无 Pagination 组件**（仅 total「待确认 N 条」）、卡片流每条 Grid 三列并排回显 题目｜错答｜正答（196-207）+ Badge（草稿#id/subject/占位符/残缺）+ CategoryPicker 考点筛选（241）。
  ④ **规范 §2.5 现状表失实**：写「IntakePage PAGE_SIZE=50，有 Pagination」——实读**无 Pagination**（审核方 P8-8 验收只核 PAGE_SIZE 数值、漏核 Pagination 有无列，记第 60 次缺陷，P8-10 合并留痕登 §7 第 42 条）。
  ⑤ 后端 intake/imports 端点测试落点：find 无 *intake*/*import* 命名测试文件，施工方须实读定位既有 list_intake_drafts 行为测试并入，或新建。基线：后端 1087、前端 121/0、tsc 0、ruff 绿、守卫 25、main `c2a3f73`。
- **口径裁定（A 双层，不重开 D07/D08）**：
  R1 后端 `list_intake_drafts` + `list_drafts` service 加 `subject`（normalized.subject 等值）与 `q`（normalized.problem_text 大小写不敏感包含、`%`/`_` 转义按字面，沿用 P8-9 范式），与 status AND 并存；零迁移、不改 normalized 存储。
  R2 前端 `IntakeDraftFilters` 加 `subject?`/`q?`，`listIntakeDrafts` 非空传参；IntakePage 加学科筛选 + 题目关键词搜索框（与 CategoryPicker 考点筛选并存）。
  R3 列表形态 A 双层：顶部草稿队列改**表格行 + 列头**（`LIST_COLUMNS` 字面集合 + 排序键声明），点行**展开保留三列并排回显**（题目｜错答｜正答，核对功能不得毁）。
  R4 分页：`PAGE_SIZE = 20` 字面 + **补 Pagination 组件**（现状无）+ limit/offset 翻页。
  R5 空态双态（§2.4）：有筛选/搜索 →「没有匹配的草稿」；无 →「还没有待核对草稿」。
  R6 不做导出（M2 不在 D08 三页范围：错题本/题库/练习记录）。
  R7 顺带纠正规范 §2.5 现状表 IntakePage「有 Pagination」失实（落地补 Pagination 后现状=有，规范表更新）。
- **任务**：A) 后端 R1 + intake 测试 subject/q 用例；B) 前端 R2–R5（endpoints + IntakePage 双层列表化/分页/筛选/空态）；C) R7 规范 §2.5 纠正；D) 治理留痕四件。
- **DoD（运行态证据；每条附「因不 X 而红」靶）**：
  1. 零改动面：`wengu-api/**` 仅 `app/api/imports.py` + `services/intake.py` + intake 测试变，`migrations/**`/`requirements.txt`/其余后端零碰；`print.css`/`frontend-typography.md` 零碰；后端全量 = 1087 + 新增用例数（实取）。
  2. 后端 subject/q：service 对 normalized.subject 等值 + problem_text ilike（转义）；test 覆盖 subject 命中、q 命中/不命中、subject+q+status 组合、`%`/`_` 字面（靶：删 subject/q 参数 → 用例红；q 未转义 → 通配符用例红）。
  3. 前端 subject/q 贯通：`IntakeDraftFilters` 加字段 + `listIntakeDrafts` 函数体内 params.set + IntakePage 筛选框绑定（靶：不传 → 断言红）。
  4. 双层展开回显存在性：表格行 + `LIST_COLUMNS` 列头 + 展开区仍渲染 题目/错答/正答 三列（靶：删三列并排回显 → 红；列头集合与渲染不符 → 红）——**核对功能不得丢**。
  5. 分页 20：`PAGE_SIZE = 20` 字面 + `Pagination` 存在（现状无、本票补）+ offset 翻页（靶：留 50 → 红；无 Pagination → 红）。
  6. 空态双态：有/无筛选两文案分支（靶：单态 → 红）。
  7. 规范 §2.5 IntakePage 现状表更新为「有 Pagination」（靶：规范仍写错 → 人工判红）。
  8. 前端 node --test = 121 + 新增数（实取）、tsc 0、ruff 全仓绿、守卫 docs+EOL+subject 25 不受牵连；presentation 分布表若因列表化连带，按 P8-9 扩面裁定流程回审核方确认。
  9. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP/真机截图（表格队列/展开三列回显/分页/subject+q筛选命中/空态双态）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 删后端 subject/q | 红 | R1 + DoD2 |
  | 2 | q 不转义通配符 | 红 | R1 + DoD2 |
  | 3 | 前端不传 subject/q | 红 | R2 + DoD3 |
  | 4 | 删三列并排回显 | 红 | R3 + DoD4（核对功能存在性） |
  | 5 | PAGE_SIZE 留 50 | 红 | R4 + DoD5 |
  | 6 | 无 Pagination | 红 | R4 + DoD5 |
  | 7 | 列头集合与渲染不符 | 红 | R3 + DoD4 |
  | 8 | 〔不列靶〕展开回显观感/大字档叠加 | — | ③ 兜底：截图人工验收 |
- **必改清单（含连带）**：`wengu-api/app/api/imports.py`、`wengu-api/app/services/intake.py`、intake 后端测试（施工方实读定位/新建）、`wengu-web/src/api/endpoints.ts`、`wengu-web/src/pages/IntakePage.tsx`、`wengu-web/tests/intakePage.test.ts`（新）、`docs/frontend-list-spec.md`（§2.5 纠正）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。presentation.test.ts 若列表化连带，按 P8-9 扩面裁定追加。
  **明确不改**：`migrations/**`、`requirements.txt`、`print.css`、`frontend-typography.md`、normalized 存储结构、CategoryPicker 考点筛选语义、导出（M2 不在三页）。
- **禁止**：表格化毁掉三列并排回显（核对功能必须保留，A 形态核心）；q 替换考点筛选；limit 50 残留；PAGE_SIZE 反算；改 normalized 存储/加迁移；越界导出；迁移；新依赖；skip/xfail。


### P8-11 错题本（N1/MistakesPage）+ 练习记录（S3/RecordsPage）列表化落地（纯前端；零后端改动；零迁移；批次 2）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #101 → main `61c3cab`**（squash；交付 `af41cc1`；基线 `7780081`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**白名单 8→9 裁定**：presentation.test 分布表机械连带（sm148→155/sub103→100/compact-sm63→66/md7→9，零删显示），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。实跑：后端全量 1088（零后端改动）、前端 136/0、tsc 0、ruff 绿、守卫 25；靶 1–6 各自见红、靶 7 零后端 diff 证明；DoD9 七张 headless CDP 截图并入人工验收六单并一）。
- **需求出处**：票表 `P8-9…12` 第三张；规范 `docs/frontend-list-spec.md` §六 P8-11 + §2.1/2.4/2.5/§四/§三；§五 N1/S3 现状。
- **依赖**：P8-1/P8-4/P8-8/P8-9（CSV 导出范式）。**迁移：零；后端：零改动**。
- **盘上实读（2026-12-05 审核方实取；投单时施工方须复取）**：
  ① 后端 `list_mistakes_endpoint`（`wengu-api/app/api/mistakes.py:295`）参数 status/category_id/concept_id/error_cause/subject/q/mastery_state/limit/offset —— **全（含 subject/q），N1 无需补后端参数**。
  ② 后端 `list_attempts`（`attempts.py:63` source/mistake_id/limit/offset）+ `list_practice`（`practice.py:353`）—— S3 后端参数在。
  ③ `MistakesPage.tsx`：PAGE_SIZE=20（35）、Pagination（10）、offset（52）、subject/q/CategoryPicker 筛选在（136-140/299）、卡片流 Group（219/244/288，无 Table）、「导出打印」= `navigate(/print/mistakes)` PDF 打印跳转（261，**非 CSV 导出**）。
  ④ `RecordsPage.tsx`：PAGE_SIZE=20（23）、**双列表** attempts（listAttempts）+ practice（listPractice）各 Pagination（246/356）、`CorrectnessBadge correct:boolean|null`「未判」（59/63/204/326）、answer_text 条件渲染（226-227）、卡片流、**无 CSV 导出**。
  ⑤ 测试落点：前端 `recordsPage.test.ts` 存在、`mistakesPage.test.ts` 无（新建）；后端 P8-11 零改动不补测。基线：后端 1088、前端 126/0、tsc 0、ruff 绿、守卫 25、main `4514681`。
- **口径裁定（按规范 §六，不重开 D07/D08；决策人 2026-12-05 按推荐裁定）**：
  R1 N1 MistakesPage 卡片→表格行 + 列头（`LIST_COLUMNS` 字面 + 排序键声明），PAGE_SIZE=20/Pagination 保持。
  R2 N1 新增「导出当前筛选全部」CSV（客户端分页拉全量 limit≤200 循环、UTF-8 BOM/CRLF）+ PII Alert 复用 `BackupPage.tsx:125` 句式；**保留「导出打印」PDF 跳转**（用途不同，两按钮并存）。
  R3 S3 RecordsPage attempts + practice **双列表各**改表格行 + 列头 + 各新增「导出当前筛选全部」CSV + PII Alert（同 R2 范式）。
  R4 未判态回归：`CorrectnessBadge` is_correct null→「未判」保留并加断言；answer_text null 不摆空列（§三坑1）回归。
  R5 空态双态（§2.4）：N1/S3 各「没有匹配的…」/「还没有…」。
  R6 零后端改动、零迁移、零新端点（导出全在客户端）。
- **任务**：A) 前端 N1/S3 表格化 + CSV 导出+PII + 未判态/空态；B) 新建 mistakesPage.test.ts + 扩展 recordsPage.test.ts；C) 治理留痕四件（presentation 若连带按裁定追加）。
- **DoD（运行态证据；每条附「因不 X 而红」靶）**：
  1. **零后端改动面**：`wengu-api/**` diff 全空、`migrations/**`/`requirements.txt` 零碰；后端全量 **1088 不变**；前端 126 + 新增数（实取）、tsc 0、ruff 全仓绿、守卫 25 不受牵连。
  2. N1 列头：`LIST_COLUMNS` 字面集合 + `<Table.Td>` 数==列头数 + 排序键（靶：列头缺项/不符 → 红）。
  3. N1 导出：CSV Blob+BOM+CRLF + PII Alert 含「请勿上传到任何外部服务」+ 保留「导出打印」（靶：删 PII/删打印跳转 → 红）。
  4. S3 双列表列头 + CSV 导出+PII（attempt 与 practice 各断言）。
  5. 未判态回归：`CorrectnessBadge` null→「未判」断言 + answer_text null 不摆空列（靶：null 默认判对/摆空列 → 红）。
  6. PAGE_SIZE=20 字面 + Pagination 存在（现状有、保持；靶：改值/删 → 红）。
  7. 空态双态（N1/S3）。
  8. presentation 分布表若因两页表格化连带，按 P8-9/P8-10 扩面裁定流程回审核方确认。
  9. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP/真机截图（N1/S3 表格列头/导出PII/未判态/空态双态）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 删 N1 列头集合 | 红 | R1 + DoD2 |
  | 2 | 删 N1 PII 提醒 | 红 | R2 + DoD3 |
  | 3 | 删 N1 导出打印跳转 | 红 | R2 + DoD3 |
  | 4 | 删 S3 导出/PII | 红 | R3 + DoD4 |
  | 5 | is_correct null 判对/摆空列 | 红 | R4 + DoD5 |
  | 6 | PAGE_SIZE 改值/删 Pagination | 红 | R5 + DoD6 |
  | 7 | 误改后端 | 红 | R6 + DoD1（wengu-api diff 须空） |
  | 8 | 〔不列靶〕表格观感/大字档叠加 | — | ③ 兜底：截图人工验收 |
- **必改清单（含连带）**：`wengu-web/src/pages/MistakesPage.tsx`、`wengu-web/src/pages/RecordsPage.tsx`、`wengu-web/tests/mistakesPage.test.ts`（新）、`wengu-web/tests/recordsPage.test.ts`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。presentation.test.ts 若连带按裁定追加。
  **明确不改**：`wengu-api/**`（零后端）、`migrations/**`、`requirements.txt`、`print.css`、`PrintMistakesPage.tsx`（打印域）、`frontend-typography.md`、`frontend-list-spec.md`、CategoryPicker 语义。
- **禁止**：改后端（本票零后端，参数已全）；删「导出打印」PDF 跳转；导出无 PII 提醒；is_correct null 默认判对/answer_text null 摆空列；误改打印域；迁移；新依赖；skip/xfail。


### P8-12 背诵列表（P1/RecitationsPage）+ 默写卷按学科（P8）落地（含后端改动；零迁移；批次 2）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #102 → main `cbeebbc`**（squash；交付 `0fdf181`；基线 `b3b5ac4`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。**白名单 12+1 裁定**：`test_subject_source.py` 行号机械连带 65→66（数组内容未变），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）；presentation 预先纳入但零变动。实跑：后端全量 1090（1088+2）、前端 142/0、tsc 0、ruff 绿、守卫 25；靶 1–7 各自见红；DoD10 十张 headless CDP 截图并入人工验收六单并一）。
- **需求出处**：票表 `P8-9…12` 第四张；规范 `docs/frontend-list-spec.md` §六 P8-12 + §2.4/2.5/2.6；§五 P1/P8 现状。形态经决策人裁定 = **A：交互页（到期复习自评）保留卡片流，仅浏览型表加列头/分页**（同 P8-10 核对页不毁功能原则）。
- **依赖**：P8-1/P8-4/P8-8/P8-9/P8-11。**迁移：零**。
- **盘上实读（2026-12-05 审核方实取；投单时施工方须复取）**：
  ① P1/P8 均在 `RecitationsPage.tsx`（1284 行）四区块：到期复习列表 `due?.items.map` Card（521，带记得/没记住自评）、背诵条目管理表 `<Table>`（913，已有「学科」列）、候选词勾选入库表（784，selectedWords 已选态先例）、默写卷 sheets 表（1086，已有「学科」列，`listDictationSheets("open")` 367 无 subject）。
  ② `listRecitations({limit:200})`（139）**无 offset、无 Pagination**；RecitationFilters（endpoints 831）subject/status/limit/offset 全。
  ③ 后端 `get_recitations`（recitations.py:408）subject/status/limit/offset 全；`list_dictation_sheets`（520）status/limit/offset、**无 subject**；service `list_sheets`（dictation.py:223）同缺；sheet 有 subject 字段（PrintDictationSheetPage:101 `detail.sheet.subject` 印证；1067 同科约束已在）。
  ④ 后端测试落点（ls 实确认存在）：`test_recitations_api.py`、`test_dictation_api.py`；前端无 recitationsPage.test.ts（新建）。
  ⑤ 基线：后端 1088、前端 136/0、tsc 0、ruff 绿、守卫 25、main `71d6bfd`。
- **口径裁定（A 形态，不重开 D07/D08）**：
  R1 P8 默写卷按学科：后端 `list_dictation_sheets` + service `list_sheets` 加 `subject`（对 sheet.subject 等值过滤），与 status AND 并存；前端 `listDictationSheets` 加 subject 参数 + sheets 区加学科筛选下拉（复用 useSubjects）。零迁移。
  R2 P1 背诵条目管理表（913）：加 `PAGE_SIZE = 20` 字面 + Pagination + limit/offset（现 limit200 一次取）；学科筛选复用 useSubjects + 后端 subject（已在）。
  R3 P1 到期复习列表（521）：**保留卡片流**（选 A，自评交互页不表格化），登记为规范 §2.1 浏览表格化的适用例外。
  R4 已选态沿用：候选词区 selectedWords「入库选中的 N 个词」「清空勾选」保留（规范 §2.6 先例源），不重写。
  R5 空态双态（§2.4）：背诵条目表/sheets 表各「没有匹配的…」/「还没有…」。
  R6 presentation.test.ts 因 RecitationsPage 改动机械连带，**预先纳入白名单**（按显示内容零删核实）。
- **任务**：A) 后端 R1 + test_dictation_api subject 用例 + test_recitations_api 分页/学科用例；B) 前端 R1–R5（RecitationsPage 分页/学科复用/sheets 学科筛选/已选态沿用/空态）+ endpoints listDictationSheets 加 subject；C) 新建 recitationsPage.test.ts；D) 治理留痕四件。
- **DoD（运行态证据；每条附「因不 X 而红」靶）**：
  1. 后端改动面：仅 `recitations.py`+`services/dictation.py`+`test_recitations_api.py`+`test_dictation_api.py` 变，`migrations/**`/`requirements.txt` 零碰；后端全量 = 1088 + 新增用例数（实取）。
  2. P8 sheets 按学科：`list_dictation_sheets`+`list_sheets` 含 subject 等值过滤；test 覆盖 subject 命中/不命中/subject+status 组合（靶：删 subject → 红；subject 未进过滤 → 不命中用例红）。
  3. P1 背诵表分页：`PAGE_SIZE = 20` 字面 + Pagination + offset（靶：留 limit200 无分页 → 红；删 Pagination → 红）。
  4. P1 到期复习保留卡片流：`due?.items.map` Card 渲染 + 记得/没记住按钮存在（靶：被改成表格/删自评按钮 → 红，A 形态护栏）。
  5. 已选态沿用：selectedWords +「入库选中的 N 个词」+「清空勾选」保留（靶：删清空 → 红）。
  6. 学科筛选复用：sheets 区 + 背诵表用 useSubjects（禁另建学科清单，§G6/I1 红线）。
  7. 空态双态（背诵表/sheets 表）。
  8. presentation 分布表连带更新，核实显示内容零删（RecitationsPage 卡片/表未删条目渲染）。
  9. 前端 recitationsPage.test.ts 新建覆盖分页/学科/已选态/sheets学科；node --test 136 + 新增数、tsc 0、ruff 全仓绿、守卫 25。
  10. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP/真机截图（背诵表分页/sheets 学科筛选/到期复习卡片流保留/已选态/空态双态）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 删后端 sheets subject | 红 | R1 + DoD2 |
  | 2 | subject 未进 list_sheets 过滤 | 红 | R1 + DoD2 |
  | 3 | 背诵表留 limit200 无分页 | 红 | R2 + DoD3 |
  | 4 | 删 Pagination | 红 | R2 + DoD3 |
  | 5 | 到期复习改表格/删自评按钮 | 红 | R3 + DoD4（A 形态护栏） |
  | 6 | 删已选态「清空」 | 红 | R4 + DoD5 |
  | 7 | sheets/背诵表另建学科清单 | 红 | R6 + DoD6（违 §G6 单一真源） |
  | 8 | 〔不列靶〕卡片流观感/大字档叠加 | — | ③ 兜底：截图人工验收 |
- **必改清单（含连带，presentation 预先纳入）**：`wengu-api/app/api/recitations.py`、`wengu-api/app/services/dictation.py`、`wengu-api/tests/integration/test_recitations_api.py`、`wengu-api/tests/integration/test_dictation_api.py`、`wengu-web/src/api/endpoints.ts`、`wengu-web/src/pages/RecitationsPage.tsx`、`wengu-web/tests/recitationsPage.test.ts`（新）、`wengu-web/tests/presentation.test.ts`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`（白名单 12 文件）。
  **明确不改**：`migrations/**`、`requirements.txt`、`print.css`、`PrintDictationSheetPage.tsx`（默写卷打印页，打印域豁免）、`dictationPrint.ts`、`frontend-typography.md`、`frontend-list-spec.md`、到期复习卡片流（A 形态保留）。
- **禁止**：把 P1 到期复习自评列表表格化（选 A 保留卡片流，毁自评交互）；另建学科清单（复用 useSubjects）；limit200 一次性取数残留；PAGE_SIZE 反算；删已选态「清空」；误改默写卷打印页/打印域；迁移；新依赖；skip/xfail。


### P8-13 家长维护归位（背诵手填/灌库/组卷迁 ParentPage；纯前端 UI 搬迁；零迁移；批次 2）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #103 → main `d8b19ae`**（squash；交付 `0702e48`；基线 `d5d400f`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。R7 4866 已于出卡提交 `d5d400f` 纠正（含迁移列表仅 P8-16/19/22/24；P8-13/14 标注 UI 搬迁票零迁移、票表为准）。**白名单 9→10 裁定**：`test_subject_source.py` 数组映射随迁（RecitationsPage:[66]→ParentPage:[56]，内容未变），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。实跑：后端全量 1090（零后端门禁改动）、前端 143/0、tsc 0、ruff 绿、守卫 25；靶 1–4 各自见红、靶 5/6 零 diff 证明；DoD9 五张 headless CDP 截图并入人工验收六单并一）。
- **需求出处**：票表 P8-13；D09=A（新增独立家长页承载维护类）；P4/P6/O3(a)；规范 §六 P8-13。形态经决策人裁定 = **A 分区承载**。
- **依赖**：P8-6（ParentPage 壳 + 清空已落）。**迁移：零**（见 ⑤ 纠正）。
- **盘上实读（2026-12-05 审核方实取；投单时施工方须复取）**：
  ① RecitationsPage（1284 行）维护类函数：addItem(256 手填)、pickImportFile/runImport(284/297 导入)、loadCandidates/addSelectedCandidates/undoBatch(322/340/365 候选灌库)、toggleStatus(386)、generateSheet/openRecording/submitRecording/loadSheets/loadAudio(404/416/426/454/466 默写卷组卷回录)；复习类：mark(234 自评)、toggleCard(220)、load(139 到期)。
  ② ParentPage（110 行）现状：仅「清空练习记录」区 + 锁定提示 + 占位文案「背诵维护、组卷等将随后续票迁入」。
  ③ 后端 recitations.py：create_recitation(903)/import_recitations(713)/组卷(483)/回录(605/642)等 POST **全已挂 `require_parent`**；读接口（列表/到期）对孩子开放。
  ④ 迁移文件最新 `0026_recitation_source`，P8-13 无新数据模型变更 → **零迁移**。
  ⑤ **纠正 TICKETS 4866 内部矛盾**：4866「含迁移的票（P8-13/14/…）」与票表 4880/4881 迁移列「零」冲突——P8-13/14 系 UI 搬迁票、门禁已在、无新迁移文件，**票表「零」为准**，4866 误列（第 63 次审核方缺陷，合并留痕登 §7 第 46 条）。故 P8-13 **不需 2026-12-03 备份前置**。
  ⑥ 基线：后端 1090、前端 142/0、tsc 0、ruff 绿、守卫 25、main `777a259`。
- **口径裁定（A 三区承载，不重开 D09）**：
  R1 ParentPage 扩为**三区**：① 背诵维护区（手填条目 + 批量导入 + 候选词勾选入库 + 条目状态切换）② 默写卷区（组卷生成 + 回录）③ 练习记录清空区（保留现状）。各区在 `unlocked` 门控内渲染（require_parent 后端门禁已在，前端解锁门控沿用 P8-6 三元式，禁取反）。
  R2 RecitationsPage **移除**全部维护类 UI 与函数（R1 迁出的），**仅保留**到期复习自评卡片流（mark/toggleCard/load）——孩子页只剩复习，维护全归家长页。
  R3 迁移完整性：维护功能**不得两处重复、不得两处皆无**——迁出后 RecitationsPage 不再含 addItem/runImport/addSelectedCandidates/generateSheet 等；ParentPage 承接。
  R4 后端**不改**（门禁已在 require_parent）；读接口仍对孩子开放；零迁移。
  R5 迁入后列表按 frontend-list-spec（操作列/已选态/空态双态）。
  R6 presentation.test.ts 因 UI 搬迁机械连带，**预先纳入白名单**（核实显示内容零删）。
  R7 顺带纠正 TICKETS 4866 汇总行（P8-13/14 移出含迁移列表，注明票表迁移列为准）。
- **任务**：A) ParentPage 三区承载（迁入维护 UI + 函数 + 门控）；B) RecitationsPage 移除维护类、保留复习自评；C) R5 列表规范 + R7 纠正4866；D) 测试 + 治理留痕。
- **DoD（运行态证据；每条附「因不 X 而红」靶）**：
  1. **零迁移**：`migrations/versions/` 无新增（最新仍 0026）；后端改动面 `wengu-api/**` 应**零改动**（门禁已在）——若后端有 diff 须回审核方解释。后端全量 1090 不变。
  2. 迁移完整性-不重复：RecitationsPage **不含** addItem/runImport/addSelectedCandidates/generateSheet/submitRecording 等维护函数（grep 断言零命中）；ParentPage 含之（靶：两处都有 → 红；两处都无 → 红）。
  3. 复习自评留孩子页：RecitationsPage 保留 `due?.items.map` Card + mark 记得/没记住（靶：自评被误迁家长页/删 → 红，孩子不能复习=回归）。
  4. ParentPage 三区 + unlocked 门控：背诵维护/默写卷/清空三区在 `unlocked &&` 内渲染（沿用 P8-6 三元式门控字面，禁取反）。
  5. 后端门禁不变：recitations.py POST 仍挂 require_parent（本票不改后端）。
  6. 迁入后列表规范：操作列/已选态「N 项+清空」/空态双态按 frontend-list-spec。
  7. 纠正 4866：TICKETS 4866 不再含 P8-13/14（或注明 UI 票零迁移、票表为准）（靶：未纠正 → 人工判红）。
  8. presentation 连带预先纳入核实零删；node --test 142 + 新增数、tsc 0、ruff 全仓绿、守卫 25。
  9. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP/真机截图（家长页三区、孩子页仅复习、维护功能不重复不丢失）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 维护函数两处重复 | 红 | R3 + DoD2 |
  | 2 | 维护函数两处皆无（功能丢失） | 红 | R3 + DoD2 |
  | 3 | 复习自评被迁走/删（孩子不能复习） | 红 | R2 + DoD3 |
  | 4 | 家长页维护区无 unlocked 门控 | 红 | R1 + DoD4 |
  | 5 | 擅自改后端门禁 | 红 | R4 + DoD5（后端须零改动） |
  | 6 | 新增迁移文件 | 红 | R4 + DoD1（零迁移） |
  | 7 | 4866 未纠正 | 红 | R7 + DoD7 |
  | 8 | 〔不列靶〕家长页三区观感/大字档叠加 | — | ③ 兜底：截图人工验收 |
- **必改清单（含连带，presentation 预先纳入）**：`wengu-web/src/pages/ParentPage.tsx`、`wengu-web/src/pages/RecitationsPage.tsx`、`wengu-web/tests/parentPage.test.ts`（新或扩展）、`wengu-web/tests/recitationsPage.test.ts`、`wengu-web/tests/presentation.test.ts`、`TICKETS.md`（含 4866 纠正 + 状态行）、`docs/STATUS.md`、`CHANGELOG.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`（后端门禁已在，本票零后端改动）、`migrations/**`（零迁移）、`requirements.txt`、`print.css`、`endpoints.ts`（除非迁移需调封装，须回审核方）、`lib/nav.ts`、`frontend-list-spec.md`。
- **禁止**：改后端门禁/加迁移（本票零后端零迁移，4866 误列已纠正）；维护功能两处重复或两处皆无；把到期复习自评迁到家长页（孩子须能复习）；家长页维护区无解锁门控；另建学科清单；误改打印域；新依赖；skip/xfail。


### P8-14 悬浮操作区（操作列 sticky）+ 番茄钟全局浮层（纯前端；零后端改动；零迁移；批次 2）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #104 → main `97cea32`**（squash；交付 `3f37f3b`；基线 `53e548b`；无审核方折入）；投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段。实跑：后端全量 1090（零后端改动）、前端 146/0、tsc 0、ruff 绿、守卫 25；靶 2–5 各自见红、靶 1/6 零 diff 证明；presentation 与四个列头测试机械连带（预先纳入）；大字档×sticky 并入人工验收六单并一）。
- **需求出处**：票表 P8-14；D10=A（只操作区 sticky）、D11=A（番茄钟挂 AppLayout 全局）；规范 §六 P8-14 + §2.3。
- **依赖**：P8-4、P8-8（§2.3 操作列）、P8-9~13（已表格化列表页）、P8-24（番茄钟端点）。**迁移：零；后端：零改动**。
- **盘上实读（2026-12-05 审核方实取；投单时施工方须复取）**：
  ① sticky 全站无先例（grep `position.*sticky` 零命中）。
  ② 番茄钟：`components/PomodoroTimer.tsx` 已存在，读 `getActivePomodoro`（75/145）；**全站唯一挂载点 = ReviewPage:433**（只复习页能开）。后端 pomodoro 端点全在（start/active/complete/abandon，active 跨页查进行中轮次、服务端推导剩余秒）→ 全局化不需改后端。
  ③ 已表格化列表页（操作列 sticky 目标）：BankPage / MistakesPage / RecordsPage（attempts+practice）/ IntakePage / RecitationsPage 条目表 / ParentPage 三区。
  ④ **第 64 次固化教训**：test_subject_source.py BACKEND_WHITELIST_ARRAYS 现况 `{LocalSeedPage:[35], ParentPage:[56]}`——P8-14 若改 ParentPage 操作列致含数组行号漂移会连带该守卫，**预先纳入白名单**；presentation.test.ts 若 sticky 触动 size= 亦预先纳入。
  ⑤ 基线：后端 1090、前端 143/0、tsc 0、ruff 绿、守卫 25、main `b139d0e`。
- **口径裁定（D10=A/D11=A，不重开）**：
  R1 操作列 sticky（D10=A 只操作区）：已表格化列表页的操作列加 `position: sticky`（行尾固定，标题与其余列随滚动走），窄屏高度可控；不整条头部 sticky。
  R2 番茄钟全局浮层（D11=A）：PomodoroTimer 从 ReviewPage 局部挂载改为挂 AppLayout（或等价全局壳，施工方实读定位）全局浮层（Portal/悬浮，任何页可开、跨页读 active 保持进行中轮次）；ReviewPage 移除局部挂载。后端零改动（active 端点已跨页）。
  R3 大字档叠加：sticky 操作区 × 大字档（1.25）挤压属**人工验收项**（D10=A 明示不能只看截图）。
  R4 零后端改动、零迁移、零新端点。
- **任务**：A) 各列表页操作列 sticky（R1）；B) PomodoroTimer 迁 AppLayout 全局浮层 + ReviewPage 移除局部挂载（R2）；C) 测试 + 治理留痕（test_subject_source/presentation 若连带按预先纳入处理）。
- **DoD（运行态证据；每条附「因不 X 而红」靶）**：
  1. **零后端改动**：`wengu-api/**` diff 全空（active 端点已跨页，全局化纯前端）；`migrations/**` 无新增（零迁移）；后端全量 1090 不变。
  2. 操作列 sticky：目标列表页操作列含 `position: sticky`（grep 静态断言，至少覆盖已表格化页）；标题/其余列不整条 sticky（靶：整条头部 sticky 或无 sticky → 红）。
  3. 番茄钟全局：AppLayout 挂载 PomodoroTimer（grep 断言 AppLayout 含 PomodoroTimer）；ReviewPage 不再局部挂载（靶：两处都挂/都没挂 → 红）；跨页 active 保持（getActivePomodoro 仍调用）。
  4. 大字档叠加人工验收项写入规范/交付（D10=A 明示）。
  5. test_subject_source/presentation 若连带，核实显示内容/数组内容零删后按预先纳入处理（不判越界）。
  6. node --test 143 + 新增数、tsc 0、ruff 全仓绿、守卫 25。
  7. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 「审核方需复核的点」+ CDP/真机截图（操作列 sticky 滚动、番茄钟跨页浮层、大字档叠加观感）。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 误改后端 | 红 | R4 + DoD1（wengu-api diff 须空） |
  | 2 | 操作列无 sticky | 红 | R1 + DoD2 |
  | 3 | 整条头部 sticky（违 D10=A） | 红 | R1 + DoD2 |
  | 4 | 番茄钟两处都挂/都没挂 | 红 | R2 + DoD3 |
  | 5 | ReviewPage 仍局部挂载未移除 | 红 | R2 + DoD3 |
  | 6 | 新增迁移 | 红 | R4 + DoD1（零迁移） |
  | 7 | 〔不列靶〕sticky×大字档挤压观感 | — | ③ 兜底：人工验收（D10=A 明示） |
- **必改清单（含连带，test_subject_source + presentation 预先纳入）**：`wengu-web/src/AppLayout.tsx`（或等价全局壳）、`wengu-web/src/components/PomodoroTimer.tsx`、`wengu-web/src/pages/ReviewPage.tsx`、各列表页（BankPage/MistakesPage/RecordsPage/IntakePage/RecitationsPage/ParentPage 操作列 sticky）、`wengu-web/tests/`（sticky/全局番茄钟断言，新建或扩展）、`wengu-web/tests/presentation.test.ts`、`wengu-api/tests/unit/test_subject_source.py`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`（后端零改动）、`migrations/**`（零迁移）、`requirements.txt`、`print.css`、`PrintMistakesPage.tsx`、`frontend-typography.md`、`frontend-list-spec.md`。
- **禁止**：改后端（active 端点已跨页，全局化纯前端）；整条头部 sticky（D10=A 只操作区）；番茄钟两处都挂或都没挂；加迁移；另建学科清单；误改打印域；新依赖；skip/xfail。

### P8-17 学科筛选控件落地（纯前端·5 页；零后端改动；零迁移；批次 3）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #105 → main `2f67133`**（squash；交付 `9294890`；基线 `68dcf1b`；无审核方折入）。**R5 按盘上收窄**：`DueReviewItem` 无 subject 字段（卡面引用的 types.ts:184 实为 `QuizQuestionView.subject`），经决策人 AskUserQuestion 裁定本票不做复习队列筛选、另登记 **P8-33**（含后端 subject）；`ReviewCalendarDone` 无 subject，done 照实不筛。R1–R4 已落地；P8-3 接线普查机械连带（8 实例、透传 7）。实跑：后端 1090 不变、前端 150/0、tsc 0、ruff 绿、守卫 25；靶 1/1b/2/3/4/5 各自见红。投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-17；D29（规划 583 行，2026-12-04 决策人 AskUserQuestion 选「加纯筛选学科下拉（推荐）」）+ 台账 B4（54 行，2026-12-04 11:42 复观截图、审核方盘上实取）。
- **决策口径（D29/B4 钉死，勿改）**：
  - 「纯筛选」= 只收窄考点候选 / 列表显示范围，**不把学科写进任何入库 payload、不写库**；入库学科仍由后端按最终所选考点回填（`bank_import.py:218`）——第 53 次裁定的合规延伸，不与之打架。
  - 默认列表偏科（空搜索恒化学+历史，`order_by(subject, id)+limit 50` 截断）的**根治归 P8-26 通览页**，本票不做（本票只加筛选控件，用户选学科即绕开偏科默认列表）。
  - 复用与 P8-13 背诵手填/组卷同一「纯筛选」模式：筛选控件不写库、值随事实派生。
- **任务（5 页同构·纯前端·零后端）**：
  - R1 **BankPage 手填「主考点」纯筛选下拉**：手填区 Grid（`BankPage.tsx:368`）加一列学科 `Select`（data=`useSubjects`、clearable、placeholder「全部学科」），新增本地 state（如 `handSubjectFilter`），值传入主考点 `CategoryPicker` 的 `subject` prop（组件已支持，`CategoryPicker.tsx:58` `searchTopics(query, limit, subject)`）收窄考点候选；**不进 `createBankItem` payload、不改 topic_id 入库链路**。删除现 375 行「不传 subject」注释。
  - R2 **MistakesPage 页面级学科筛选**：补 `import { useSubjects }`（当前未引入）；筛选区（`MistakesPage.tsx:409` 错因 Select 旁）加「按学科筛选」`Select`（data=subjects、value=`subject`（URL 真源 `searchParams.get("subject")`）、onChange 新增 `writeSubject` 写 URL + `setOffset(0)`，照 `writeErrorCause` 模式）；主考点 `CategoryPicker`（398）同步传 `subject` 收窄考点候选。与现有「学科：{subject} Badge + 清除」（437-448）并存（Select 设值、Badge 反映态）。
  - R3 **SchedulePage 课表/事件学科筛选**：视图筛选区加学科 `Select`（data=`useSubjects` 已引入、clearable），前端 filter `slots`（按 `slot.subject`）与 `events`（按 `event.subject`）；仅影响展示，不改课表/事件数据，且勿与「添加事件」表单的学科 Select 混淆。
  - R4 **ReviewCalendarPage 复习日历学科筛选**：加学科 `Select`，前端 filter `selectedDay.planned/events/done`（按 subject）；日历格事件计数随之收窄。
  - R5 **ReviewPage 复习考核队列学科筛选**：加学科 `Select`，前端 filter `due.items`（按 `item.subject`，`DueReviewItem` 已带 subject `types.ts:184`）。**票面边界裁定：筛选仅影响展示的题目列表，不改 `due_total`/`daily_limit`/`today_completed` 等全局排期与进度口径**（goal/done 仍按全局 due 计算，复习节奏不变）。
- **DoD（含蕴含自检·每靶纸面可推出红）**：
  | # | 断言 | 变异靶 | 牙（蕴含） |
  |---|---|---|---|
  | 1 | R1 选学科 X→主考点 CategoryPicker 只出 X 考点候选；不选→全部 | 断言 CategoryPicker 收到 subject prop=选中值 | 不接线 subject→候选未按学科收窄→红 |
  | 2 | R1 筛选学科**不进** createBankItem payload | 断言 payload 无 subject 字段、仍只 topic_id | 把筛选学科塞进 payload→红（守纯筛选/第 53 次） |
  | 3 | R2 选学科→URL subject 写值、列表按该科过滤；清除→回全部 | 断言 writeSubject 改 URL + CategoryPicker 传 subject | 不写 URL→深链/筛选不联动→红 |
  | 4 | R3/R4/R5 各视图选学科→仅该科条目/事件/队列；不改排期/进度口径 | 断言 filter by subject + goal/done/due_total 仍全局 | 筛选误改 due_total→红（守 R5 边界） |
  | 5 | 五页筛选控件 data 均源自 useSubjects（禁硬编码学科清单） | 断言无字面学科数组、走 useSubjects | 出现硬编码清单→红（P8-1 真源） |
  | 6 | 〔不列靶〕筛选控件窄视口/大字档观感 | — | 人工验收 |
- **必改清单（含连带，presentation 预先纳入）**：`BankPage.tsx`、`MistakesPage.tsx`、`SchedulePage.tsx`、`ReviewCalendarPage.tsx`、`ReviewPage.tsx`、对应 `wengu-web/tests/{bankPage,mistakesPage,schedulePage,reviewCalendarPage,reviewPage}.test.ts`（新建或扩展学科筛选断言）、`wengu-web/tests/presentation.test.ts`（新增 Select 控件连带 sm/compact 计数）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`（零后端改动）、`migrations/**`、`requirements.txt`、`CategoryPicker.tsx`（已支持 subject，本票不改组件）、`useSubjects.ts`、`subjects.ts`、`print.css`、打印域页面。
- **禁止**：改后端（含 due 端点，归 P8-32）；把筛选学科写进 createBankItem/任何入库 payload（违反纯筛选、与第 53 次裁定打架）；改 CategoryPicker 组件接口；另建/硬编码学科清单（须走 useSubjects）；误改打印域；新依赖；skip/xfail。

### P8-32 背诵 due 分科参数（含后端改动；零迁移；批次 3）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #106 → main `5ffd637`**（squash；交付 `dedf554`；基线 `ed6a0b7`；无审核方折入）。实跑：后端全量 1091（1090+1）、前端 151/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3 各自见红；进度 goal 仍全局、due_total 筛后（按票面边界）。投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-32；D29/B4 纯筛选模式；原 P8-17 票表「P1/P8（后端 subject 已有/补 due 参数）」。
- **决策口径**：与 P8-17 同——纯筛选，选学科只收窄到期复习展示子集，不改背诵排期/掌握度/入库；`/api/recitations/due` 的姊妹端点 `list_recitations` 已支持 subject（`recitations.py:410`），本票把 subject 参数补到 `get_due_recitations`（433）。
- **任务**：
  - 后端 `get_due_recitations`（`recitations.py:433`）加 `subject: str | None = Query(default=None, max_length=80)`，透传 `due_items`（`services/recitation*.py`）按学科过滤；返回该学科到期子集，`due_total` 按筛后计。零迁移（查询参数不动 schema）。
  - 前端 `RecitationsPage.tsx`（孩子页到期复习）加学科筛选 `Select`（data=`useSubjects`、clearable），选学科→`getDueRecitations(today, subject)` 收窄到期卡片流；清除→全部。**纯筛选**，不改背诵排期与掌握度写入。
- **DoD**：后端 subject 过滤正确（`test_recitations_api.py` 补命中/不命中/组合用例）；前端选学科只出该科到期、清除回全部；筛选不改背诵排期与掌握度。
- **必改清单**：`wengu-api/app/api/recitations.py`（due 端点）、`wengu-api/app/services/recitation*.py`（due_items 过滤）、`wengu-api/tests/integration/test_recitations_api.py`、`wengu-web/src/pages/RecitationsPage.tsx`、`wengu-web/tests/recitationsPage.test.ts`、`wengu-web/tests/presentation.test.ts`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`、`requirements.txt`、`CategoryPicker.tsx`。
- **禁止**：迁移（查询参数不动 schema）；新依赖；把 subject 写进背诵入库/排期；skip/xfail。

### P8-33 复习考核队列学科筛选（含后端改动；零迁移；批次 3）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #107 → main `42a5e4d`**（squash；交付 `2cb67a0`；基线 `9e833ec`；无审核方折入）。实跑：后端全量 1092（1091+1）、前端 154/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3/5 各自见红、靶 4 只读证明；进度分母仍全局、due_total 按筛后重算（截图为证）。投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-33；D29/B4 纯筛选模式；P8-17 R5 验收发现 DueReviewItem 无 subject（types.ts:184 实为 QuizQuestionView.subject），收窄另立本票（§7 第 49 条第 65 次）。
- **决策口径（审核方盘上实读坐实，勿臆断）**：
  - **Mistake 无 subject 列**（`models/mistakes.py:32` 仅 primary_topic_id）；复习题 subject 是**派生**值，权威源 = `_resolve_subject`（`services/review.py:331`，从 problem_bank item.subject / seed.subject / hint 派生；排期时 537 已用它、复习日历 build_calendar 已据此暴露 CalendarPlannedItem.subject，P8-17 R4 靠它筛）。
  - 本票 = 复用同一 `_resolve_subject` 派生路径给 `/api/reviews/due` 的 DueReviewItem 补 subject + 端点加 subject 过滤，**零迁移**（派生不存列，绝不为筛而加 Mistake.subject 列）。
  - 纯筛选：subject 只收窄复习队列展示子集，不改排期（review_scheduled/due_date/rung）、不改掌握度、不改 daily_limit 全局上限。
- **任务**：
  - R1 后端 due_queue（`services/review.py:937`）：加 keyword-only `subject: str | None = None`；DueReview（186）加 `subject: str | None` 字段；构造 DueReview（1010）时调 `_resolve_subject(session, mistake, version)` 得 subject 填入。subject 非 None 时按派生 subject 等值筛 items。**关键约束**：due_total 须按派生 subject 筛后计——现有 SQL `count().where(due_filter)`（979）无法直接 where subject（Mistake 无该列），须在派生 subject 后计数或子查询 join primary_topic→seed.subject 派生；**严禁「items 已筛、due_total 仍全局」错配**。
  - R2 后端 due_reviews 端点（`api/reviews.py:160`）：加 `subject: str | None = Query(default=None, max_length=80)` 透传 due_queue；DueReviewItem view（52）加 `subject: str`（派生值）。
  - R3 前端 endpoints.ts getDueReviews 加 subject 参数；ReviewPage（145 调 getDueReviews）加「按学科筛选」Select（data=useSubjects、clearable），选学科→getDueReviews(reviewDate, subject) 收窄复习队列；清除→全部。goal/daily_limit 仍全局（同 P8-32 边界）。
- **DoD（含蕴含自检·每靶纸面可推出红）**：
  | # | 断言 | 变异靶 | 牙 |
  |---|---|---|---|
  | 1 | 后端 due subject 过滤：筛不存在学科→due_total=0 且 items=[] | 删 subject 筛（恒真） | 筛不存在仍返全部→红 |
  | 2 | due_total 与筛后 items 计数一致 | 只筛 items 不改 due_total 计数 | 计数仍全局→红 |
  | 3 | subject 派生与 _resolve_subject/日历同源；self_eval/redo（无 quiz）也取到 subject | 端点只取 quiz.subject（self_eval/redo 漏） | 无 quiz 任务 subject 空漏筛→红 |
  | 4 | 纯筛选不改排期：筛前后同题 rung/due_date/scheduled_next 不变 | 筛选误改排期 | 红 |
  | 5 | 前端选学科只出该科复习队列、清除回全部 | 不接线 subject | 红 |
  | 6 | 〔不列靶〕窄视口/大字档观感 | — | 人工验收 |
- **必改清单（含连带，presentation 预先纳入）**：`wengu-api/app/services/review.py`（due_queue + DueReview）、`wengu-api/app/api/reviews.py`（端点 + DueReviewItem view）、`wengu-api/tests/integration/test_reviews_api.py`（补 due subject 命中/不命中/due_total 一致/self_eval-redo 无 quiz 派生用例）、`wengu-web/src/api/endpoints.ts`、`wengu-web/src/pages/ReviewPage.tsx`、`wengu-web/tests/reviewPage.test.ts`、`wengu-web/tests/presentation.test.ts`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`（零迁移，派生不存列）、`Mistake` 模型（**禁加 subject 列**）、`requirements.txt`、`RecitationsPage.tsx`、`PomodoroTimer.tsx`、`CategoryPicker.tsx`。
- **禁止**：加迁移或给 Mistake 存 subject 列（违反零迁移，subject 必须派生）；due_total 与筛后 items 错配；self_eval/redo 任务（无 quiz）subject 取空导致漏筛（须复用 _resolve_subject 覆盖无 quiz 情形）；改排期/掌握度/全局上限；另建/硬编码学科清单（须走 useSubjects）；skip/xfail。

### P8-20 练习记录学科过滤 + 搜索（含后端改动；零迁移；批次 3）

- **状态**：**已合并**（2026-12-05 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #108 → main `d47c74d`**（squash；交付 `22156e5`；基线 `7782311`；无审核方折入）。实跑：后端全量 1094（1092+2）、前端 155/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3/4 各自见红；attempts 题面 q 走列表实际展示口径（题库正文→事件 payload 运行时题面→当前版本题干，经既有 `_problem_text` 内存对齐）。**盘上备注**：`test_attempts_api.py` 盘上原无该文件，按卡面落点新建。投单块见 `docs/tooling/qoder-build-plan.md` 末尾，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-20；D18=A（学科经 topic 映射、映射不到显「未分科」禁止丢弃，见 TICKETS 5061/5080）。
- **决策口径（审核方盘上实读坐实，勿臆断）**：
  - **attempts + practice_records 均无 subject 列**（`Attempt` events.py:35 仅 mistake_id/problem_bank_id、**无 topic_id 列**、无 problem_text 列；`PracticeRecord` mistakes.py:90 仅 topic_id/problem_bank_id）；学科是**三路派生值**，取先命中者：
    - 路1（attempts）：`mistake_id → Mistake.primary_topic_id → KnowledgeSeed.subject`（knowledge.py:20）
    - 路2（practice_records）：`topic_id → KnowledgeSeed.subject`
    - 路3（两表）：`problem_bank_id → ProblemBankItem.subject`（grading.py:42，非空）
  - 三路全落空 → `subject=None` → 前端显「未分科」徽标，**禁止静默丢弃**（D18=A）。
  - 学科过滤可 SQL join 实现（join Mistake/KnowledgeSeed/ProblemBankItem，COALESCE 三路优先级定学科再 where），比 P8-33 逐行 `_resolve_subject` 简单。
  - 搜索 q = 题干关键词 ilike、通配符转义，与 P8-9/P8-10 口径一致。**attempts 题面来源**：Attempt 无 problem_text 列，题面须经 `problem_bank_id→ProblemBankItem.problem_text` 或读 learning_event payload——施工方按现有 attempts 列表实际展示口径定位题面来源，**勿臆断**，交付报告注明。
  - 纯过滤/搜索不改数据、不写库、零迁移。
- **任务**：
  - R1 后端 `list_attempts`（api/attempts.py:63）：加 `subject: str | None = Query(default=None, max_length=80)` + `q: str | None = Query(default=None)`；学科三路派生（join 路1/路3，COALESCE 优先级）后 where subject；q 匹配题面（按上述 attempts 题面来源）；返回 view 加 `subject: str | None`（派生值可空）。
  - R2 后端 `list_practice_records`（api/practice.py:227）：同 R1 加 subject + q；学科三路派生（join 路2/路3）后 where；q 匹配 `PracticeRecord.problem_text`；view 加 subject。
  - R3 前端 `endpoints.ts` listAttempts/listPractice 加 subject + q 参数；`RecordsPage.tsx` 两表各加「按学科筛选」Select（data=useSubjects、clearable）+ 关键词搜索框（与现有 kind 筛选并存）；subject=None 行显「未分科」徽标。
- **DoD（含蕴含自检·每靶纸面可推出红）**：
  | # | 断言 | 变异靶 | 牙 |
  |---|---|---|---|
  | 1 | 学科三路派生取先命中（mistake→seed 优先于 problem_bank） | 只取 problem_bank.subject | 有 primary_topic 的题学科取错→红 |
  | 2 | 三路全空→subject=None 显未分科、**不丢行** | 过滤时丢弃 subject=None 行 | 未分科行消失→红（D18=A） |
  | 3 | subject 过滤正确（筛英语只出英语、筛不存在→空且 due 计数一致） | 删 subject where | 筛不存在仍返全部→红 |
  | 4 | q 搜索题干 + 通配符转义 | q 不转义 %_ | 注入/误匹配→红 |
  | 5 | 前端两表筛选控件 data 走 useSubjects | 硬编码学科清单 | 红 |
  | 6 | 〔不列靶〕窄视口/大字档观感 | — | 人工验收 |
- **必改清单（含连带，presentation 预先纳入）**：`wengu-api/app/api/attempts.py`、`wengu-api/app/api/practice.py`（+ 对应 services）、`wengu-api/tests/integration/test_attempts_api.py` + `test_practice_api.py`（补 subject 三路派生/未分科不丢/q 转义用例，边界字面钉死）、`wengu-web/src/api/endpoints.ts`、`wengu-web/src/pages/RecordsPage.tsx`、`wengu-web/tests/recordsPage.test.ts`、`wengu-web/tests/presentation.test.ts`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`（零迁移）、`Attempt`/`PracticeRecord` 模型（**禁加 subject 列**，学科必须三路派生）、`requirements.txt`、`CategoryPicker.tsx`、`RecitationsPage.tsx`。
- **禁止**：加迁移或给 attempts/practice_records 存 subject 列；丢弃 subject=None 未分科行（违反 D18=A）；q 不转义通配符；三路派生优先级错（须 mistake→seed 优先于 problem_bank）；硬编码学科清单（须走 useSubjects）；skip/xfail。

### P8-21 练习效果聚合（含后端改动；零迁移；批次 3）

- **状态**：**已合并**（2026-12-06 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #109 → main `341d905`**（squash；交付 `94c58f3`；基线 `7cb2b68`；无审核方折入）。实跑：后端全量 1095（1094+1）、前端 156/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3 各自见红；聚合落点 RecordsPage；formula_fallback 降级行 source=`student_self`+payload 标记归自评列；practice_records 仅计已答/加练与覆盖率、不混两列正确率（无 source 列，如实报）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-21；D19=A（规划496）、D20=B（规划503）、D27=A（规划509）；依赖 P8-20（subject 三路派生现成）。
- **决策口径（决策人贴原文 + 审核方盘上实读坐实，勿臆断）**：
  - **D19=A 正确率双指标 + 反虚假精确**：空白作答记 skipped、不写事件、不建 attempt → 只按事件算正确率会虚高（5题卷只答2全对=100%）。故**已答正确率（答对/已答）与卷面完成度（已答/卷面题数）两个都显示**。P8-21 无套卷维度时，「卷面完成度」随套卷归 P8-22；每知识点/每学科显示「已答 N 题 · 正确率 X%」并注记「空白未答不建 attempt、正确率仅反映已作答部分」。
  - **D20=B 覆盖率分母**：= `seed_grade_ceiling` 作用域内可见知识点集（实测作用域内 2748 / 全量 3557，差 800+，**分母必须用收窄后可见集、非全量**），与知识点覆盖浏览页（P8-26，A2/I2）同口径。覆盖率 = 已产生练习的点 / 作用域内可见集。
  - **D27=A 自评列单列**：客观判分正确率（source=system_quiz/manual）与自评正确率（source=student_self，含 formula_fallback 降级行）**分开两列显示、不混算**（可信度不同）。**非**把复习三档自评映射分值（复习三档是背诵页记忆阶梯、与 attempts 无关）。
  - **「每套卷」维度等 P8-22**：Attempt 无套卷持久实体列；用 (topic_id, seed) 分组冒充套卷会把同考点多次组卷混成一卷、数字可解释性差。本票先做**每知识点 + 每学科**两维 + 覆盖率，套卷维度随 P8-22 补。
  - 零迁移（聚合只读派生，不写库、不改数据）。
- **数据源（审核方盘上实读坐实）**：
  - attempts：`source ∈ {manual, student_self, system_quiz}`（attempts.py:92，**formula_fallback 非 source 枚举值**，是判分降级机制——施工方按现有判分链路实读 formula_fallback 降级行在 attempts 的归属标记，**勿臆断**）；is_correct；知识点键从事件 payload `quiz_topic_id` 派生（attempts.py:181，非列，同 P8-20 题面来源处理方式）或 mistake→primary_topic_id；subject 三路派生（P8-20 `_subject_expr` 现成）。
  - practice_records：is_correct；topic_id（列）；seed；subject 三路派生。
- **任务**：
  - R1 后端新建聚合端点（如 `GET /api/practice/stats`，权限挂法按现有 practice 端点口径）：入参 subject / topic_id / 时间窗（可选），按**每知识点、每学科**两维聚合，每维输出：已答数、客观判分正确率（system_quiz/manual）、自评正确率（student_self 含 formula_fallback）、覆盖率（已产生练习的点 / 作用域内可见集 D20=B）。空白 skipped 不建 attempt 的口径贯穿（正确率仅反映已作答）。
  - R2 前端 endpoints.ts 加聚合调用；RecordsPage（或看板，按现有展示归属，施工方定位）加聚合展示区：每知识点/每学科两维表，客观/自评正确率**分两列**（D27=A）、覆盖率列（D20=B 作用域分母）、已答数 + 反虚假精确注记（D19=A）。
- **DoD（含蕴含自检·每靶纸面可推出红）**：
  | # | 断言 | 变异靶 | 牙 |
  |---|---|---|---|
  | 1 | 客观/自评正确率分两列不混算（D27=A） | 合并成一个正确率 | 自评混入客观→红 |
  | 2 | 覆盖率分母用 seed_grade_ceiling 作用域内可见集、非全量（D20=B） | 分母改全量 | 覆盖率算错→红 |
  | 3 | 空白 skipped 不建 attempt、正确率仅反映已作答（D19=A） | 把未答计入分母 | 正确率虚低→红 |
  | 4 | 每知识点/每学科两维聚合正确 | 漏一维 | 红 |
  | 5 | 聚合只读、不写库不改数据 | 聚合里写库 | 红 |
  | 6 | 〔不列靶〕窄视口/大字档观感 | — | 人工验收 |
- **必改清单（含连带，presentation 预先纳入；测试文件先 ls-tree 确认存在性，不存在标「新建」——第 68 次教训）**：新建聚合端点（api/practice.py 或新 api/stats.py）、对应 services、`test_*_stats_api.py`（**先 ls-tree 确认落点文件是否存在，不存在则卡面标「新建」**）、endpoints.ts、RecordsPage.tsx（或看板页）、对应 test、presentation.test.ts、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`（零迁移）、`Attempt`/`PracticeRecord` 模型（禁加列）、套卷实体（归 P8-22）、`requirements.txt`。
- **禁止**：加迁移或给模型存聚合列；用 (topic_id,seed) 冒充套卷（套卷等 P8-22）；覆盖率分母用全量而非作用域内可见集（D20=B）；客观与自评正确率混算（D27=A）；把未答 attempt 计入正确率分母致虚高/虚低（D19=A）；formula_fallback 归属臆断（按判分链路实读）；硬编码学科清单（须走 useSubjects）；skip/xfail。

### P8-30 白名单入 API（含后端改动；零迁移；批次 3）

- **状态**：**已合并**（2026-12-06 出卡落盘、投单、交付后审核方独立验收通过并合并：**PR #110 → main `af160c6`**（squash；交付 `f12e9f5`；基线 `8fe025a`；无审核方折入；第四处 LOCAL_SUBJECTS 白名单扩展经决策人裁定、审核方追认）。实跑：后端全量 1097、前端 160/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3/4 各自见红；`local_seed_eligible`=SOURCE_SEED（经决策人 AskUserQuestion 裁定扩到全部有 seed 学科）、`vocab_import_eligible`=sources 非空；`LOCAL_SUBJECTS` 第四处后端硬编码同步收编（白名单扩展 3 文件，待审核方追认）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-30；P8-2 裁定②派生（2026-12-03 折入登记）。
- **决策口径（审核方盘上实读坐实，勿臆断）**：
  - **卡面纠正**：票表原写「RecitationsPage `IMPORT_SUBJECTS`」**已过时**——P8-13 迁移后 `IMPORT_SUBJECTS` 实际在 `ParentPage.tsx:56`（家长区背诵/词表灌库学科）。本票按盘上写 ParentPage。
  - **eligible 从 `derive_subject_manifest` 动态派生，不维护硬清单**（决策人选定）：manifest 按 `KnowledgeSeed.subject` group_by，每科 `sources` 含 `SOURCE_SEED`（非本地 seed 数据）/`SOURCE_LOCAL`（本地自建点）；`VOCAB_SUBJECT`（英语）带 `SOURCE_VOCAB`。
    - `vocab_import_eligible` = 该科有可背诵/词表灌库的数据源（manifest 有该科 entry 且 sources 非空）——**判据施工方按 manifest 实际语义坐实，勿臆断**。
    - `local_seed_eligible` = 该科可本地自建章级点——**现有 `LocalSeedPage.SUBJECTS=["语文","化学"]` 的业务含义与「manifest 派生」是否一致须施工方实读 LocalSeedPage 用途坐实，勿直接照搬硬清单**；若 manifest 派生与 ["语文","化学"] 不符，交付报告说明差异并以 manifest 为准。
  - **后端 `MEMORY_SUBJECTS`（review_policy.py:27）改为派生、不再硬编码 frozenset**：道法别名归并到「道德与法治」、科学按 manifest 自动纳入；`recitation_import.py:218` 校验集合改用派生结果。
  - 零迁移（eligible 是派生标记，不动 schema）。
- **任务**：
  - R1 后端 `/api/subjects`（subjects.py:134）SubjectItem 加 `local_seed_eligible: bool` + `vocab_import_eligible: bool`，从 derive_subject_manifest 派生（判据见上）。
  - R2 后端 MEMORY_SUBJECTS（review_policy.py:27）改为从派生结果取（不再硬编码 7 科），道法归并、科学纳入；recitation_import 校验集合随之。
  - R3 前端 LocalSeedPage.SUBJECTS（:35 硬编码 ["语文","化学"]）改消费 API local_seed_eligible；ParentPage.IMPORT_SUBJECTS（:56 硬编码 7 科）改消费 API vocab_import_eligible；经 useSubjects/toSubjectOptions 或新增 eligible 过滤。
- **DoD（含蕴含自检·每靶纸面可推出红）**：
  | # | 断言 | 变异靶 | 牙 |
  |---|---|---|---|
  | 1 | eligible 标记从 manifest 派生、不再硬编码 | 改回硬清单 | 红 |
  | 2 | 道法归并到道德与法治、科学纳入 vocab_import_eligible | 保留道法独立/漏科学 | 红 |
  | 3 | 前端两处镜像改消费 API、无硬编码学科数组 | 留 ["语文","化学"]/7科硬编码 | 红（P8-1 真源） |
  | 4 | local_seed_eligible 判据与 LocalSeedPage 用途一致（施工方坐实） | 判据与现有语义冲突未处理 | 红 |
  | 5 | 零迁移（eligible 派生不动 schema） | 加迁移 | 红 |
  | 6 | 〔不列靶〕窄视口/大字档观感 | — | 人工验收 |
- **必改清单（含连带，presentation 预先纳入；测试文件先 ls-tree 确认存在性·第 68 次教训）**：`wengu-api/app/api/subjects.py`（SubjectItem + list_subjects）、`wengu-api/app/services/review_policy.py`（MEMORY_SUBJECTS 派生）、`wengu-api/app/services/recitation_import.py`（校验集合）、`wengu-api/tests/`（subjects/review_policy 相关测试，**先 ls-tree 确认落点、不存在标「新建」**）、`wengu-web/src/pages/LocalSeedPage.tsx`、`wengu-web/src/pages/ParentPage.tsx`、`wengu-web/src/lib/subjects.ts`（useSubjects/eligible 过滤）、对应 test、`wengu-web/tests/presentation.test.ts`、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`（零迁移）、`KnowledgeSeed` 模型、`CategoryPicker.tsx`、`RecitationsPage.tsx`（IMPORT_SUBJECTS 已不在此页）。
- **禁止**：加迁移；保留硬编码学科清单（LocalSeedPage/ParentPage/MEMORY_SUBJECTS 三处必须收编到派生）；道法作独立学科与道德与法治并存导致重复计数；local_seed_eligible 判据臆断（须坐实 LocalSeedPage 用途）；skip/xfail。

### P8-25 看板总—分可展开学科表（纯前端；零后端改动；零迁移；批次 3）

- **状态**：**已合并 PR #111 → main `bc6a32b`**（2026-12-06 施工；交付分支 `feat/p8-25-dashboard-subject-table`、基线 `ebb0429` 实取复核；PR #111 → main `bc6a32b`。实跑：前端 163/0、tsc 0、后端全量 1097、ruff 绿、守卫 25；靶 1/2/3 各自见红 + 后端 diff 门禁。**前提失实**：卡面「ConceptMasteryView 带 subject」与盘上不符（services/api 两处视图均无）；经决策人 AskUserQuestion 裁定允许最小后端补 subject，`wengu-api/**` diff = 4 文件（视图×2+测试断言×2），审核方已追认（§7 第 57 条第 71 次缺陷）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-25；D24=B（规划 533，选 B「一张可展开的学科表」，因 10 科卡片会撑长看板、表格更宜横向比较）；K3（规划 635，沿用今日/本周/近30天，学期四问全部撤销、不单独立票）；G12/K2 禁硬编码学科清单消费真源。
- **决策口径（决策人贴原文 + 审核方盘上实读坐实，勿臆断）**：
  - **D24=B**：看板学科区从「每科一张卡」（现 `DashboardPage` SubjectCard，点击 `onOpen` 跳转该科错题本）改为**一张可展开的学科表**（Table，每行一科，行可展开）。
  - **展开行内容 = 仅该科知识点掌握度明细**（决策人选「纯前端」）：复用现有 `concepts`（`ConceptMasteryView` 带 subject，dashboard.py 已返回）按 `subject` 前端过滤，展开在该科行下显示该科知识点掌握度。**零后端改动**——不新增按科错因（ErrorCauseView 现不带 subject）、不新增按科三窗口聚合。
  - **K3 三窗口 = 今日 / 本周（week_start 周一为界）/ 近30天（curve_days，recent_days 即其返回形态）**：沿用现有口径，**不新增窗口、不新建参数、不单独立票、不做学期维度**（决策人已撤销学期四问）。
  - **禁硬编码学科清单**（G12/K2）：学科行 data 源自 getDashboard 的 `subjects`（P8-30 已按真源派生），**不得在看板写死第四份学科清单**。
  - 零后端改动、零迁移。
- **任务**：
  - R1 `DashboardPage.tsx` 学科区：SubjectCard 网格 → 可展开 `Table`（每行一科：subject + 收录/掌握/总 + 未掌握 + Progress；行尾展开控件）。原「点击进该科错题本」跳转保留为行内操作（展开看明细、行内按钮进错题本，二者不冲突——票面裁定）。
  - R2 展开行：按 `subject` 过滤现有 `concepts`（`ConceptMasteryView`）渲染该科知识点掌握度明细（复用现有 `ConceptTable` 单元格形态）；无该科 concepts → 空态。
  - R3 学科行 data 源自 getDashboard `subjects`（P8-30 真源派生）；禁新增硬编码学科数组。
- **DoD（含蕴含自检·每靶纸面可推出红）**：
  | # | 断言 | 变异靶 | 牙 |
  |---|---|---|---|
  | 1 | 学科区为可展开 Table（非每科一卡网格） | 改回卡片网格 | 红 |
  | 2 | 展开行按 subject 过滤现有 concepts、无后端新聚合 | 展开写死全量 concepts 不按科过滤 | 红 |
  | 3 | 禁硬编码学科清单（行 data 源自 getDashboard subjects） | 看板写死学科数组 | 红（G12/K2/P8-30 真源） |
  | 4 | 零后端改动 | 改后端 dashboard 聚合 | 红（本票纯前端） |
  | 5 | K3 三窗口沿用现有、不新增参数 | 新增窗口参数 | 红 |
  | 6 | 〔不列靶〕展开行窄视口/大字档观感 | — | 人工验收 |
- **必改清单（含连带，presentation 预先纳入；测试文件已 ls-tree 确认·第 68 次教训）**：`wengu-web/src/pages/DashboardPage.tsx`、`wengu-web/tests/dashboard.test.ts`（**已 ls-tree 确认存在**，扩展学科表可展开断言）、`wengu-web/tests/presentation.test.ts`（卡片改表格连带 size= 计数）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`wengu-api/**`（零后端改动）、`migrations/**`、`requirements.txt`、`getDashboard` 端点、`test_dashboard_api.py`。
- **禁止**：改后端加按科错因/按科三窗口聚合（展开仅复用现有 concepts）；看板硬编码第四份学科清单（须消费 P8-30 真源）；新增时间窗口/参数（K3 沿用现有）；做学期维度（已撤销）；skip/xfail。

### P8-18 背诵到期队列单元优先排序（收窄版·纯逻辑·零迁移·零数据变更；批次 4）

- **状态**：**已合并 PR #112 → main `af1fff5`**（2026-12-06 施工；交付分支 `feat/p8-18-due-unit-order`、基线 `fd6182a` 实取复核；PR #112 → main `af1fff5`。实跑：后端全量 1098、前端 163/0（零前端改动）、tsc 0、ruff 绿、守卫 25；靶 1/2/3/4 各自见红、靶 5 迁移 diff 空。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处 + 收窄说明**：票表 P8-18 原「背诵单元释放：灌库写 unit + 排序单元优先 + 历史行回填」。据盘上取证**收窄**——「灌库写 unit」与前端 unit 链路**已在盘上实现**（见实读③）、生产库 1775 条 unit 全 NULL、D12=B 原文不在仓库；经决策人裁定**砍掉历史回填**（无依据 + 改生产数据高危），本票仅做「排序单元优先」。排序键序采**审核方默认口径**（R1，决策人已确认「都按默认」）。迁移列由「有（回填）」改「零」、点数 3→1。
- **依赖**：无前置未满足（unit 列 0020 已存在、背诵链路 P8-12/13 已合）。**迁移：零；数据变更：零**。
- **盘上实读（2026-12-06 审核方实取；投单时施工方须复取）**：
  ① `RecitationItem.unit`（recitation.py:34）nullable Text，自 0020 迁移建列，**无 CHECK、无 index**。
  ② 排序落点 due_items：`due.sort(key=(scheduled_next or date.min, item.id))`（recitation.py:525）——**不含 unit**，本票唯一改动点。
  ③ unit 写入/展示链路已通：灌库 `recitation_import.py` 解析 prompt,answer,unit 三列（HEADER_KEYWORDS 含 unit）；`create_item`(346/372)、`update_item`(393/414) 写 unit；前端 ParentPage 手填「单元」框(546)+灌库示例 `abandon,放弃,Unit 1`(591)+条目表「单元」列(822/837)。
  ④ 生产库（只读核）：recitation_items 1775 行 **unit 全 NULL**、dictation_sheets 0 行 → 排序加 unit 键对现网短期无效果（全 NULL 同序），为带 unit 新数据铺路。
  ⑤ 测试落点：`test_recitations_api.py` 存在（并入排序用例，不新建）；基线后端 1097、前端 163/0、tsc 0、ruff 绿、守卫 25、main `7cd80b0`。
- **口径裁定（审核方默认·决策人已确认「都按默认」）**：
  R1 due.sort 键改为 `(unit 为空, unit 数值感知自然序, scheduled_next or date.min, item.id)`：有单元的条目**聚组排前**、按单元**数值感知自然序**（Unit 2 < Unit 10）、**unit=NULL 排最后**（无单元历史条目不抢占复习进度；现网全 NULL 暂时保持原 id 序、无破坏性变更），单元内再按到期日、同到期按 id。**unit 作主键**（单元优先于到期日）。
  R2 零迁移：不动 unit 列、**不加索引**（1775 行内存排序，加索引属过度工程）、不改任何生产数据（不回填）。
  R3 仅改 due 队列**展示顺序**，不动 `is_due` 到期判定、不动排期写入。
- **任务**：A) 改 due_items 排序键（R1）；B) test_recitations_api 并入排序用例（构造多单元+NULL+跨单元到期日，断言新序 + is_due 集合不变）；C) 治理留痕四件。
- **DoD（运行态证据；附「因不 X 而红」靶）**：
  1. 零改动面：`migrations/**` diff 0、无 backfill 脚本、生产库 unit 值不变；后端全量 1097 + 新增排序用例数（实取）。
  2. 排序键（R1）：有 unit 聚组、单元数值序正确、NULL 排最后、单元内到期序正确（靶：删 unit 键→混序红；NULL 排前红；纯字典序致 Unit10<Unit2 红）。
  3. is_due 不变：到期集合与改序前逐条一致、仅顺序变（靶：排序误增删到期项→红）。
  4. 前端到期复习卡片流按新序渲染、A 形态卡片流不破坏。
  5. node --test 163 + 新增数、tsc 0、ruff 全仓绿、守卫 25 不受牵连。
  6. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 排序前后序列对照 +「审核方需复核的点」。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 去掉 unit 排序键 | 红 | R1 + DoD2 |
  | 2 | NULL 单元排最前 | 红 | R1 + DoD2 |
  | 3 | 单元纯字典序(Unit10<Unit2) | 红 | R1 + DoD2 |
  | 4 | 排序改动误伤 is_due 集合 | 红 | R3 + DoD3 |
  | 5 | 新增迁移或 backfill | 红 | R2 + DoD1 |
  | 6 | 〔不列靶〕单元序业务合理性 | — | ③ 兜底：人工验收 |
- **必改清单**：`wengu-api/app/services/recitation.py`（due_items 排序键）、`wengu-api/tests/integration/test_recitations_api.py`（排序用例并入）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`（本票描述改收窄 + 状态行）、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`（零迁移）、unit 列定义、灌库/手填逻辑（已实现）、前端组件（除顺序自然跟随）、dictation 相关。
- **禁止**：加迁移或回填 1775 条历史 unit（无依据 + 改生产数据，已裁定砍）；为排序给 unit 加索引（过度工程）；动 is_due 排期判定；改 unit 列定义；新依赖；skip/xfail。

### P8-24 番茄钟中断事件 + tick 可配 + 时长现算/服务端校验 + 分档配色（D30=B 降为零迁移·纯逻辑；批次 4）

- **状态**：**已合并 PR #113 → main `da20db9`**（2026-12-06 施工；交付分支 `feat/p8-24-pomodoro-interrupt`、基线 `36c3e20` 实取复核；PR #113 → main `da20db9`。实跑：后端全量 1106、前端 167/0、tsc 0、ruff 绿、守卫 25；靶 1–7 各自见红、靶 8 迁移 diff 空。白名单扩展 `test_pomodoro_sessions.py` + `DashboardPage.tsx`（经决策人 AskUserQuestion 裁定，审核方已追认（§7 第 58 条第 72 次缺陷））+ `test_config_api.py`（config 字典机械连带）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-24；D26=A（中断率只进家长看板）、D28=A（tick 1/5/15/60s 默认 60 热加载·到点 setTimeout 单独检测·时长提交瞬间现算·服务端按 started_at 校验超差拒绝不重算）、**D30=B（零迁移事件派生·不加 ended_at 列）**、D31=A（中断=点放弃触发 abandon 唯一动作）、D32=B（三档字面阈值进 app-config+字面守卫）。依赖 P8-14（已合并）。**迁移：零**（D30=B 连带，0027 归 P8-22 独占）。
- **盘上实读（2026-12-06 审核方实取；投单时施工方须复取）**：
  ① `models/pomodoro.py`：PomodoroSession 字段 id/started_at/planned_minutes/mistake_id/actor/status；status CHECK('active','completed','abandoned')、planned_minutes CHECK 5-120、Index(status)；**无 ended_at**（D30=B 不加）。
  ② `services/pomodoro.py`：`POMODORO_COMPLETED="pomodoro_completed"`(38)；complete_session(109) 经 record_event 写完成事件（payload mistake_id/duration_minutes/completed_on、idempotency_key=pomodoro:{started_at秒}）；`remaining_seconds(started_at,planned_minutes,now)` 已有现算雏形；**abandon_session(256) 当前只翻 status、不写事件**（D31=A 要补写事件）。
  ③ `api/pomodoro.py`：start/complete/abandon 三端点；complete 返回 event_id+duration_minutes；abandon 仅返回 status；duration 服务端已钳制 5-120。
  ④ `core/runtime_config.py`：app-config 热加载字段真源（daily_limit/recitation_limit/seed_grade_ceiling）；D28 tick、D32 阈值落此处。
  ⑤ `services/events.py`：`record_event(session,event_type,actor,*,idempotency_key,mistake_id=None,payload=None)` append-only、同 key 重放返回已有事件。事件常量分散各 service（POMODORO_COMPLETED/REVIEW_SCHEDULED 模式）。
  ⑥ 前端 `PomodoroTimer.tsx`：setInterval 固定 tick(101)、color 现状；分档配色/tick 可配/到点不强制弹 待做。
  ⑦ 字面守卫先例：`tests/unit/test_runtime_config.py`。基线后端 1098、前端 163/0、main `bf89eb8`。
- **口径裁定（D 原文钉死；到点解耦 UI 细节属审核方票面裁量补全·决策人已认可）**：
  R1（D30=B）零迁移：不加 ended_at 列；完成/中断事实时间戳用 learning_events.occurred_at；时长=事件现算（occurred_at − started_at，cap 到 planned_minutes）；session 只翻 status。
  R2（D31=A）中断=点「放弃」触发 abandon 的唯一动作；**不做切走检测、不做暂停/恢复**。abandon_session 改为写 `POMODORO_ABANDONED="pomodoro_abandoned"` 事件（payload: planned_minutes / actual_seconds 服务端现算 / mistake_id 可空 / cause），idempotency_key 防重放；session 只动 status→abandoned。
  R3（D26=A）中断率只进家长看板（dashboard 从 pomodoro_abandoned 事件派生计数），**孩子页不显示中断次数**、不读 session 表算中断率。
  R4（D28=A）tick 可选值 {1,5,15,60}s、默认 60、走 app-config 热加载；到点 setTimeout 单独检测；时长提交瞬间现算；服务端按 started_at 校验、**超差拒绝不重算**（保持「客户端报、服务端验」）。
  R5（D32=B）分档配色三档字面阈值：剩余 >50% 常规 / 20–50% 提醒 / <20% 紧迫；阈值字面进 app-config（热加载，与 R4 tick 同路）+ 字面守卫钉死；**信息色非问责色**。
  R6（票面裁量·D28 半答补全·决策人已认可）到点解耦 UI：计时显示（tick）与完成提交分离——到点 setTimeout 仅提示、**不自动提交完成**，由用户主动「完成/放弃」。
- **任务**：A) 后端 R1/R2（abandon_session 写事件 + POMODORO_ABANDONED 常量 + 时长现算/服务端校验）；B) 后端 R3（dashboard 中断率从事件派生）；C) R4/R5（runtime_config 加 tick+阈值字段 + 热加载）；D) 前端 PomodoroTimer R4/R5/R6（tick 可配、分档配色、到点不强制弹）；E) 测试 + 治理留痕四件。
- **DoD（运行态证据；附「因不 X 而红」靶）**：
  1. **零迁移红线**：`migrations/**` diff 全空（D30=B）、无 ended_at 列、session 表结构不变；后端全量 1098 + 新增用例数（实取）。
  2. abandon 写事件：abandon_session 产 `pomodoro_abandoned` 事件（actual_seconds 服务端现算、cap planned_minutes）、session→abandoned；同 key 重放 created=False（靶：abandon 不写事件→红；actual_seconds 未现算/未 cap→红）。
  3. 时长现算+服务端校验：complete/abandon 时长按 occurred_at−started_at 现算、超差拒绝不重算（靶：采信客户端上报不校验→红；未 cap→红）。
  4. 中断率只进家长看板：dashboard 从事件派生中断计数、孩子页无中断次数（靶：孩子页显示中断→红；读 session 表而非事件→红）。
  5. tick 可配：runtime_config tick 字段 {1,5,15,60} 默认 60、热加载（靶：tick 硬编码 1000ms 不可配→红）。
  6. 分档配色字面守卫：阈值 >50/20-50/<20 进 app-config + test_runtime_config 字面钉死（靶：阈值漂移→守卫红）。
  7. 到点不强制弹（R6）：setTimeout 仅提示、不自动 complete（靶：到点自动提交→红）。
  8. node --test 163 + 新增数、tsc 0、ruff 全仓绿、守卫 25 不受牵连。
  9. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 分档配色/tick 前后截图 +「审核方需复核的点」。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 加 ended_at 列/新迁移 | 红 | R1 + DoD1（migrations diff 须空） |
  | 2 | abandon 不写事件 | 红 | R2 + DoD2 |
  | 3 | actual_seconds 未现算/未 cap | 红 | R2 + DoD3 |
  | 4 | 服务端采信客户端不校验 | 红 | R4 + DoD3 |
  | 5 | 孩子页显示中断次数 | 红 | R3 + DoD4 |
  | 6 | tick 硬编码不可配 | 红 | R4 + DoD5 |
  | 7 | 配色阈值漂移 | 红 | R5 + DoD6 |
  | 8 | 到点自动提交完成 | 红 | R6 + DoD7 |
  | 9 | 〔不列靶〕分档配色观感/到点提示交互 | — | ③ 兜底：截图人工验收 |
- **必改清单**：`wengu-api/app/services/pomodoro.py`、`wengu-api/app/api/pomodoro.py`、`wengu-api/app/core/runtime_config.py`、`wengu-api/app/services/dashboard.py`、`wengu-web/src/components/PomodoroTimer.tsx`、`wengu-api/tests/integration/test_pomodoro_api.py`、`wengu-api/tests/unit/test_runtime_config.py`、`wengu-web/tests/`（PomodoroTimer 断言）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`migrations/**`（D30=B 零迁移）、`models/pomodoro.py`（不加 ended_at/不改 status CHECK）、`dictation_sheets`/套卷相关（归 P8-22）。
- **禁止**：加 ended_at 列或任何迁移（D30=B 已定零迁移，时长用事件 occurred_at 现算）；做切走检测/暂停恢复（D31=A 中断仅=放弃）；孩子页显示中断次数（D26=A）；服务端重算覆盖客户端（D28=A 超差拒绝不重算）；配色阈值不字面钉死/用问责色（D32=B）；到点强制弹完成（R6）；新依赖；skip/xfail。

### P8-22 套卷持久实体（不存题面·完成写事件）+ 孩子按学科选套 + 家长组卷入口（含后端改动·迁移 0027·零新依赖；批次 4）

- **状态**：**已合并 PR #114 → main `7f798c9`**（2026-12-06 施工；交付分支 `feat/p8-22-paper-entity`、rebase 基线 `0722da8`（含 P8-24 留痕）；PR #114 → main `7f798c9`。实跑：后端全量 1104、前端 167/0、tsc 0、ruff 绿、守卫 25；迁移 0027 表数 23→24、head=0027_papers、up/down/up 实录；靶 1–8 各自见红。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处**：票表 P8-22；**D23=B（现在就建套卷表）**、**D33=A（套卷独立新表·dictation_sheets 一行不动·并存互不混）**；D18（孩子选套按学科过滤口径同源）、G6（组卷入口在家长新页）。依赖 P8-6/1（已合并）。**迁移：有（0027，down_revision=0026）**。
- **盘上实读（2026-12-06 审核方实取；投单时施工方须复取）**：
  ① `models/recitation.py`：仅 recitation_items/recitation_reviews/`DictationSheet`(dictation_sheets，默写卷≠套卷)；**无任何套卷表**（D23=B 新建）。
  ② 现状「一张卷」= topic_id+seed+count 即时抽题、可重放、**不落库、无命名/列表/完成状态**（D23 原文印证）。
  ③ `services/events.py` record_event append-only；事件常量分散各 service；system_quiz 事件形态（quiz.py:317 record_event payload）= 套卷完成事件对齐源。
  ④ `migrations/versions/` head=`0026_recitation_source`；迁移范式 batch_alter_table(recreate="always")（0026 示范）。`test_migrations.py` 含 EXPECTED_TABLES 表数 + head 断言（新表必连带，第 28 次教训）。
  ⑤ 抽题重放：seed 固定种子可 replay（AGENTS §5 可确定性重放）；套卷「不存题面、按 seed 重放重建」复用此机制。
  ⑥ 基线后端 1098、前端 163/0、main `bf89eb8`。
- **口径裁定（D23=B/D33=A 钉死；套卷完成事件 payload 属票面裁量按 system_quiz 对齐·决策人已授权不再回问）**：
  R1（D23①）新建套卷表，**七字段**：name / subject / topic_id / seed / count / status / 发布时间（published_at）；**不存题面**——卷面按 seed 重放即时重建。
  R2（D23②）套卷完成写 `learning_events`（新事件常量 `PAPER_COMPLETED="paper_completed"`，payload 按 system_quiz 形态对齐：套卷标识 + 结果计数）；**不存易变完成计数列**（完成状态由事件派生）。
  R3（D23③）孩子侧「选哪套」按学科过滤（D18 口径同源、消费 useSubjects/P8-30 真源，禁硬编码学科清单）。
  R4（D23⑤）组卷入口在家长新页（G6 家长区归位同批，家长创建套卷：name/subject/topic_id/seed/count）。
  R5（D33=A）套卷独立新表，`dictation_sheets` 一行不动；**两条禁令**：默写卷不进套卷列表、套卷不进默写打印面。
  R6（D23④）含迁移 0027（down_revision=0026）+ 回退说明 + 迁移测试三断言同轮（EXPECTED_TABLES 表数 +1、head=0027、回退）。
- **任务**：A) 后端 R1 新表 + R2 完成写事件 + R3 孩子选套端点 + R4 家长组卷端点；B) R6 迁移 0027 + 回退 + 迁移测试；C) 前端家长组卷入口（家长新页）+ 孩子选套页（按学科过滤）；D) 测试 + 治理留痕四件。
- **DoD（运行态证据；附「因不 X 而红」靶）**：
  1. 迁移面：`migrations/versions/` 新增 0027（down_revision=0026）、`test_migrations.py` EXPECTED_TABLES 表数 +1、head 断言=0027、回退可逆；后端全量 1098 + 新增用例数（实取）。
  2. 套卷表七字段、**不存题面**：建表列恰七字段、无 problem_text/题面列（靶：存题面→红）；卷面按 seed 重放重建、同 seed 同 count 结果确定（靶：重放不确定→红）。
  3. 完成写事件不存计数列：套卷完成产 paper_completed 事件、表无完成计数列（靶：加易变计数列→红；完成不落事件→红）。
  4. 孩子选套按学科过滤：选套列表按 subject 过滤、走 useSubjects 真源（靶：硬编码学科清单→红）。
  5. 组卷入口在家长新页：家长创建套卷端点 + 入口落家长区（G6）（靶：入口在孩子页→红）。
  6. D33 两条禁令：默写卷不出现在套卷列表、套卷不进默写打印面（靶：混入→红）。
  7. node --test 163 + 新增数、tsc 0、ruff 全仓绿、守卫 25；presentation 若新控件连带按裁定追加。
  8. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 迁移 up/down 实录 + 家长组卷/孩子选套截图 +「审核方需复核的点」。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 套卷表存题面列 | 红 | R1 + DoD2 |
  | 2 | seed 重放不确定 | 红 | R1 + DoD2 |
  | 3 | 加易变完成计数列 | 红 | R2 + DoD3 |
  | 4 | 完成不落事件 | 红 | R2 + DoD3 |
  | 5 | 选套硬编码学科清单 | 红 | R3 + DoD4 |
  | 6 | 组卷入口在孩子页 | 红 | R4 + DoD5 |
  | 7 | 默写卷混进套卷列表 | 红 | R5 + DoD6 |
  | 8 | 迁移未同步 test_migrations 表数 | 红 | R6 + DoD1（第 28 次教训） |
  | 9 | 〔不列靶〕套卷列表/选套观感 | — | ③ 兜底：截图人工验收 |
- **必改清单**：`wengu-api/app/models/`（新套卷表，建议新文件 paper.py 或并入 recitation.py，施工方按现有模型组织定）、`wengu-api/app/api/`（套卷 CRUD+选套+完成端点）、`wengu-api/app/services/`（套卷 seed 重放+完成事件）、`wengu-api/migrations/versions/0027_*.py`（新迁移）、`wengu-api/tests/integration/test_paper_api.py`（新，先 ls-tree 确认落点）、`wengu-api/tests/unit/test_migrations.py`（表数+head 连带）、`wengu-web/src/`（家长组卷入口+孩子选套页）、对应前端测试、`presentation.test.ts`（若连带按裁定追加）、`docs/STATUS.md`、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：`dictation_sheets`/DictationSheet 模型与默写打印域（D33=A 一行不动）、`models/pomodoro.py`（归 P8-24）。
- **禁止**：存题面（D23① 只存引用+seed）；加易变完成计数列（D23② 事件派生）；动 dictation_sheets（D33=A）；默写卷/套卷互相混入（D33 两禁令）；选套硬编码学科清单（走真源）；组卷入口放孩子页（G6 家长新页）；迁移漏同步 test_migrations 表数（第 28 次教训）；新依赖；skip/xfail。

### P8-19 课表按学期日期区间制 + 节次上限 16 + copy 端点 + 两消费点（含后端改动·迁移 0028·SQLite 重建表；批次 4 最重）

- **状态**：**已合并 PR #115 → main `e7d1c2e`**（2026-12-06 施工；交付分支 `feat/p8-19-timetable-term-range`、基线 `70ddca7` 实取复核；PR #115 → main `e7d1c2e`。实跑：后端全量 1116、前端 174/0（盘上基线 171）、tsc 0、ruff 绿、守卫 25、docs 13；迁移 0028 表数仍 24、up/down/up 实录；靶 1–7 各自见红。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。
- **需求出处 + 决策人口径**：票表 P8-19；D15=B（课表按学期日期区间变 + copy 端点 + 两消费点）、D16=B（无全局开关·不留回退）、D17=16（period 12→16）。决策人逐条：① 日期区间=按学期；② copy=周课表复制到下周 或 复制整个学期；③ 两消费点审核方定；④ 不留回退；⑤ period 16 确认。**迁移：有（0028，down_revision=0027）**。
- **盘上实读（2026-12-06 审核方实取；投单时施工方须复取）**：
  ① `models/schedule.py` TimetableSlot：weekday(1-7 CHECK)/period(**1-12 CHECK**)/subject/note，UniqueConstraint(weekday,period)，**无日期区间、无 A/B 周**。
  ② `api/schedule.py`：/api/timetable list/create/delete（**无 copy、无日期参数**）；_require_subject 学科真源校验（P8-1）。
  ③ **两消费点（审核方定）**：① list_timetable 展示端点（前端 SchedulePage 经 endpoints.ts:1155）；② services/backup.py:52 备份含 timetable_slots。**考试日放宽读 CalendarEvent（review.py:910 _has_exam_today），非 timetable_slots，不属本票消费点。**
  ④ 生产库 timetable_slots **0 行** → 加 NOT NULL 列无历史回填负担，但空表加列/改约束仍走 SQLite recreate。
  ⑤ 迁移 head=0027_papers；P8-19 加 0028（**改 timetable_slots 列/约束、不新增表，表数仍 24**）；SQLite 改 CHECK/UNIQUE/加列须 batch_alter_table(recreate="always")（0026 范式）。
  ⑥ 测试落点（ls-tree 确认·第73次教训）：test_schedule_api.py + test_backup_api.py + test_migrations.py 均在 **integration/**；前端 schedulePage.test.ts。
  ⑦ **head 锚点普查（0027→0028 要同步三处）**：目录结构.md、wengu-api/README.md、docs/STATUS.md（test_docs_current_state 守卫钉，**预先纳入**——P8-22 rebase 丢 head 锚点教训）。
  ⑧ 基线：后端 1112、前端 167/0、tsc 0、ruff 绿、守卫 25、main `214559f`。
- **口径裁定（决策人原文 + 审核方票面细化·决策人已确认三点）**：
  R1（D15=B）：TimetableSlot 加 date_start/date_end（Date NOT NULL，学期生效区间）；UniqueConstraint (weekday,period)→(weekday,period,date_start)（同学期同周同节唯一、跨学期可不同）。
  R2（D17=16）：period CHECK 1-12→1-16。
  R3（D15 copy）：POST /api/timetable/copy 两模式——(a) 整学期复制：source_date 定位源区间 + target_date_start/target_date_end；(b) 周课表复制到下周：源 date→目标 date 复制对应 weekday 集。
  R4（两消费点·审核方定）：① list_timetable 加 date 查询参数，返回 date 落在 [date_start,date_end] 的生效课表（前端传今天）；② backup 随表含新列（test_backup_api 验）。
  R5（D16=B 不留回退）：不加 feature flag、日期区间制直接生效；迁移仍要可重入+downgrade 说明（"不留回退"=产品层不留旧模式开关，非不留 alembic downgrade）。
  R6：迁移 0028（down_revision=0027）SQLite recreate 重建 timetable_slots（加两列+period16+UNIQUE 调整）、不新增表（表数仍24）；test_migrations head=0028+up/down/up+表数24；同步三处 head 锚点 0027→0028。
- **任务**：A) R1/R2 模型+迁移0028；B) R3 copy 端点；C) R4 两消费点；D) R6 head 锚点三处+test_migrations；E) 前端 SchedulePage 日期区间/copy/period16；F) 测试+治理留痕四件。
- **DoD（运行态证据；附「因不 X 而红」靶）**：
  1. 迁移面：migrations 新增 0028（down_revision=0027）、**表数仍 24**（不新增表）、head=0028、up/down/up 可逆；test_migrations 三断言同轮；后端 1112 + 新增用例数（实取）。
  2. 日期区间生效：list_timetable?date=X 只返回 X 落在区间的课表（靶：不传返回全部/跨区间串档→红）。
  3. period 16：create 接受 period=16、拒 period=17（靶：CHECK 未改→period16 红；未拒17→红）。
  4. UniqueConstraint 跨学期：同 weekday/period 不同 date_start 可并存、同学期重复拒（靶：约束未改→跨学期第二条红）。
  5. copy 两模式：整学期复制生成目标区间课表、周复制到下周（靶：copy 不落库/模式错→红）。
  6. backup 含新列：导出 timetable_slots 含 date_start/date_end。
  7. head 锚点三处同步 0028：test_docs_current_state 守卫绿（靶：漏任一→守卫红，第73次/P8-22教训）。
  8. 不留回退无 flag：无 feature flag 分支（靶：加开关→红）。
  9. node --test 167 + 新增数、tsc 0、ruff 全仓绿、守卫 25。
  10. LF/UTF-8/无 BOM；交付贴 DoD 输出 + 蕴含表 RED→GREEN + 字节还原 SHA-256 + 迁移 up/down/up 实录 + head 锚点三处 diff + 日期区间/copy 截图 +「审核方需复核的点」。
- **蕴含自检**：
  | # | 变异靶 | 期望 | 由哪条规则推出 |
  |---|---|---|---|
  | 1 | 新增表（非改 timetable_slots） | 红 | R6 + DoD1（表数须仍24） |
  | 2 | list 不按 date 区间过滤 | 红 | R4 + DoD2 |
  | 3 | period CHECK 未改 16 | 红 | R2 + DoD3 |
  | 4 | UniqueConstraint 未含 date_start | 红 | R1 + DoD4 |
  | 5 | copy 不落库/模式错 | 红 | R3 + DoD5 |
  | 6 | head 锚点三处漏同步 0028 | 红 | R6 + DoD7（第73次/P8-22教训） |
  | 7 | 加了 feature flag | 红 | R5 + DoD8（D16不留回退） |
  | 8 | 〔不列靶〕学期区间/copy 观感 | — | ③ 兜底：人工验收 |
- **必改清单（head 锚点三处 + test 路径 ls-tree 已确认·预先纳入）**：`wengu-api/app/models/schedule.py`、`wengu-api/app/api/schedule.py`、`wengu-api/app/services/backup.py`（若需）、`wengu-api/migrations/versions/0028_*.py`、`wengu-api/tests/integration/test_schedule_api.py`、`wengu-api/tests/integration/test_backup_api.py`、`wengu-api/tests/integration/test_migrations.py`、`wengu-web/src/pages/SchedulePage.tsx`、`wengu-web/src/api/endpoints.ts`、`wengu-web/src/api/types.ts`、`wengu-web/tests/schedulePage.test.ts`、`wengu-web/tests/presentation.test.ts`（若连带）、**`目录结构.md`、`wengu-api/README.md`、`docs/STATUS.md`（三处 head 锚点 0027→0028）**、`CHANGELOG.md`、`TICKETS.md`、`docs/tooling/qoder-build-plan.md`。
  **明确不改**：calendar_events 考试日放宽逻辑（非本票）、dictation/paper/pomodoro（归他票）、其他表。
- **禁止**：新增表（改 timetable_slots、表数仍24）；加 feature flag/旧模式回退开关（D16=B）；漏同步 head 锚点三处（第73次/P8-22教训）；漏 test_migrations 三断言（第28次教训）；动考试日放宽逻辑；迁移漏回退说明；新依赖；skip/xfail。

## 作废清单（v2.5，保留标题供追溯，勿实现）
- **P1-2b 供应商自动故障转移**：无在环云模型调用 → 互备无意义。
- **P1-2c 按 task 配 VLM/OCR 模型**：模型调用外移 → 不适用。
- **P1-3b OCR 行聚类切题预处理**：切片随视觉栈退役；改外部 agent 认红笔。
- **P1-3c 切片裁剪覆盖配图**：同上作废。
- **P1-4 系统内结构化提取（VLM）**：能力移到外部 agent + `docs/templates`。
- **P1-7c 自动排复习（模型判错即入库）**：入本一律经核对页确认，"未确认自动入库"场景消失。

---

## 依赖总览（v2.5）
- P1-0 → 全部 P1；P1-1(+P1-1b) → P1-2(mock-only)。
- **主入本链**：P1-4b（模板）+ P1-3（手填后手）→ **P1-3d（监听目录导入引擎）** → **P1-6（核对页确认入本）**。外部工具：P1-4c（千问办公 Skill，依赖 P1-4b + P1-3d）。
- **同类题链（Phase 3 提前）**：**P1-10（题库检索引擎）** → P1-5（判分器）→ **P1-11（考核闭环）**；P1-7a（复习：考核优先/重做兜底 + 双来源）依赖 P1-6 + P1-10；P1-7b（前置回溯）依赖 P1-10。
- **收尾**：P1-9（五页 UI）依赖以上；P1-9b 依赖 P1-3d；**P1-12（退役视觉栈/Provider）后置到 P1-3d + P1-10 + P1-11 实跑通过之后**。
- Phase 0 不再是入本前置（批改外移绕过识别瓶颈）；P0-2 黄金集转供 P1-5/P1-4b 回归。
- Phase2 → Phase3（增量）→ Phase5；Phase4 任意时点（孩子用起来后）。

---

### P8-34 详卡 · 错题入库 list（含后端 + 迁移 0029；批次 5）

- **状态**：**已交付待审**（2026-12-07 施工；交付分支 `feat/p8-34-intake-unified-list`、基线 `7cf421b` 实取复核；**PR→SHA 锚点待合并后回填**。实跑：后端全量 1120、前端 177/0、tsc 0、ruff 绿、守卫 25；迁移 0029 表数仍 24、up/down/up 实录；靶 1–5 各自见红；迁移前生产库备份 `.backups/p834-wengu-pre0029.db`（sha256 `5c5ee670…`）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 实测）**：`/import` 与 `/intake` 是两个菜单（nav.ts:17-18）；草稿生命周期在单表 `ingestion_drafts`（status: draft→promoted，intake.py:424 确认后保留记录）；`intake.py:162` 已支持 `status: Literal["draft","promoted","all"]` + subject + q 筛选；**途径无字段承载**——手填 `importTranscribe` 与批量共用 `channel="agent_transcribe_v1"`（endpoints.ts:446）。「已删除（voided）」归错题本 /mistakes，本票不涉及。

**任务**：
1. **迁移 0029**：`import_batches` 加 `entry_kind Text NULL`（CHECK IN ('agent','manual') 或应用层校验，二选一在卡内定死）；旧行 NULL 筛选语义 == 'agent'；up/down/up 可重入；迁移 README 补 0029 条目；**迁移前按 §8 备份生产库**。
2. **写入面**：手填端点（`importTranscribe` → POST /api/imports 手填路径）落 `entry_kind='manual'`；监听目录/粘贴 JSON/文件上传三条路径落 `entry_kind='agent'`。
3. **查询面**（intake drafts 列表服务）：在既有 status/subject/q 之上新增 `entry_kind` 过滤（'agent'|'manual'|缺省全部）与 `created_from`/`created_to` 时间范围过滤（`ingestion_drafts.created_at`）。
4. **前端**：nav.ts 两项合为一项「错题入库」；统一页 = list 主体（列头含 途径/状态/时间，状态列映射 未核对/已核对 徽标）+ 顶部「批量导入」「家长手填」两入口（内容区 = P8-35 的 2 tab，本票先把入口与容器立住，tab 内容改造归 P8-35）；页面标题统一「错题入库」；/import 旧路由重定向到统一页。
5. **STATUS 交付区新增本票条目**（留痕时双写，出卡即登记此要求）。

**必改清单（状态类票纪律）**：
- `wengu-api/tests/integration/test_migrations.py` head 断言 `"0028_timetable_term_range"` → `"0029_import_entry_kind"`（实读：171 行一处 head 字面；0027 专属测试 199 行**不动**）；
- `wengu-api/migrations/README.md` 补 0029 条目（照 0028 风格，实读现有条目止于 0028）；
- `wengu-web/src/lib/nav.ts:17-18` 两行 → 一行；
- `docs/STATUS.md` 待审指针句 + 交付区新增条目；
- 加列不加表：`EXPECTED_TABLES` 与表数断言**不应被炸**（若实测炸了说明方案走偏，回查）。

**DoD（蕴含/空集/兜底三自检已过）**：
- D1 迁移 0029 up/down/up 绿；head 断言 0029；表数断言不变。
- D2 手填一条 → 该批 `entry_kind=='manual'`（**存在性断言**：测试至少落一条 manual 再断言）；批量路径 → =='agent'；变异「删 manual 写入点必红」成立——**兜底已查**：`entry_kind` 无其他写入方、下游无等价拦截（实读 imports.py/ingestion.py 确认）。
- D3 筛选：entry_kind=manual 只见录入、agent 只见导入、缺省全部；非法值 422；时间范围边界含当天。
- D4 **闸门红线**：promote 端点与 `draft.status='promoted'` 路径**零改动**（字节级 diff 取证）；草稿行保留显式「核对」操作入口；/mistakes 零改动。
- D5 nav 单入口；旧 /import 路由重定向可达；标题统一。
- D6 CI 后端/前端全绿 + 换靶变异 ≥2 靶 + 字节还原。

---

### P8-35 详卡 · 导入/录入 tab 化 + 说明提示词进产品（纯前端；零迁移；批次 5；依赖 P8-34）

- **状态**：**已交付待审**（2026-12-07 施工；交付分支 `feat/p8-35-import-tabs`、基线 `7096ebd` 实取复核；**PR→SHA 锚点待合并后回填**。实跑：后端全量 1121、前端 180/0、tsc 0、ruff 绿、守卫 25；靶 1–4 各自见红；P8-15 剩余范围已收编。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 实测）**：现 `ImportPage.tsx` 三卡片竖排一页（粘贴 JSON:210 / 监听目录:346 / 家长手填:382）；页面对 `docs/templates / 提示词 / prompt` 引用**为零**——模板真源 `docs/templates/doubao_transcribe_v1.md`（frontmatter version 4，含「使用方法」+「===[ 发给模型的指令 ]===」整段）家长在产品内看不到。

**任务**：
1. 导入区改 **2 tab**：①「批量导入」= 粘贴 JSON + 监听目录说明；②「家长手填」= 现有表单原样迁入。
2. 批量导入 tab 内展示**可复制「使用说明 + 提示词」**：内容取自 `doubao_transcribe_v1.md` 的「使用方法」节 +「发给模型的指令」整段，UI 标注 `v4` + 复制按钮；**防漂移守卫**：测试从 `docs/templates/doubao_transcribe_v1.md` 提取「发给模型的指令」段与前端常量逐字比对，模板升版未同步 UI 即红（蕴含自检：比对的是字面段，非摘要，段内任一字改动必红）。
3. 收编 P8-15 剩余范围：data/audio 目录首启创建 + 空态文案；**P9 红线：禁把 audio 加进备份包**（backup 白名单保持不含 audio，留痕时以测试/实读取证）。

**必改清单**：`docs/STATUS.md` 待审指针句 + 交付区新增条目；P8-15 行作废标注已落（票表），留痕时在 STATUS 登记收编关系。

**DoD**：
- D1 两 tab 可切，手填表单字段/校验/提交行为零变化（对照现 ImportPage.tsx:380-485 行为面）。
- D2 说明+提示词可见、可复制、标注 v4；守卫测试对漂移必红（改模板一字测试红=取证）。
- D3 audio 首启创建存在；备份导出不含 audio（P9）。
- D4 纯前端零后端改动（红线）；CI 前端全绿 + 换靶 ≥1 靶 + 字节还原。

---

### P8-36 详卡 · 背诵分科数据模型 + tab 骨架 + 数理化通用形态（含迁移 0030；批次 6）

- **状态**：**已交付待审**（2026-12-07 施工；交付分支 `feat/p8-36-recitation-kind-tabs`、基线 `5316938` 实取复核；**PR→SHA 锚点待合并后回填**。实跑：后端全量 1124、前端 182/0、tsc 0、ruff 绿、守卫 25；迁移 0030 up/down/up 表数仍 24；靶 1–4 各自见红；迁移前生产库备份 `.backups/p836-wengu-pre0030.db`（sha256 `18701cbd…`）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 实测）**：`recitation_items` 现字段 subject/prompt/answer/unit/status/created_by/source，**无 kind/context**，UNIQUE(subject,prompt)；自评二档 `remembered`/`forgot`（recitation.py:45-46，rung 阶梯，不倒退）；默写卷 `dictation_sheets.item_ids` 为条目 id JSON 快照；背诵维护/灌库/组卷已在家长区（P8-13）；迁移链 head=0029，表数 24（test_migrations 断言 796/2114/2132/2240）。

**任务**：
1. **迁移 0030**：`recitation_items` 加 `kind TEXT NULL`（∈{word,phrase,passage,formula,concept}，应用层校验非法值 422，NULL=未分类）+ `context TEXT NULL`（可选例句）。**加列不新增表（表数仍 24）、无 feature flag、up/down/up 可逆**。旧行 kind 留 NULL（"不用考虑老家庭"，不回填语义）。
2. **分科 tab 骨架**：背诵孩子页（RecitationsPage 到期复习）与家长维护页（ParentPage 背诵维护）按 subject 分 tab；tab 内按 kind 驱动差异化展示（word/phrase→prompt+answer+context；formula/concept→prompt=公式用途/概念名、answer=公式/定义；passage→上句/原文，本票只立形态，挖空归 P8-38）。
3. **数理化通用形态**：formula/concept 条目可手填/维护，默写卷对 formula/concept **都默**（Q4）。
4. head 锚点五处（STATUS×4 + 目录结构.md + README）+ seed-vocab 闸门 recitations.py:866 + test_migrations:171 同步 0029→**0030**。

**必改清单（含铁律三类必然连带，出卡已实读）**：
- `wengu-api/app/models/recitation.py`（加 kind/context 列 + CHECK 或应用层校验）；
- `wengu-api/migrations/versions/0030_*.py`（down_revision=0029）+ `wengu-api/migrations/README.md` 补 0030 条目（**实读现状：README 止于 0029**，第 76 次教训）；
- `wengu-api/app/api/recitations.py`（视图加 kind/context + **seed-vocab 闸门 :866 前移 0030**，第 74 次教训）；
- `wengu-api/app/services/recitation.py`（kind 校验、addItem 透传 kind/context）；
- `wengu-api/tests/integration/test_migrations.py`（head 断言 0029→0030、0030 up/down/up 表数仍 24、EXPECTED_TABLES **不变**）；
- `wengu-api/tests/unit/test_docs_current_state.py`（自派生 head，无需手改但须绿）；
- 前端：`wengu-web/src/pages/RecitationsPage.tsx`、`wengu-web/src/pages/ParentPage.tsx`（背诵维护区）、`api/types.ts`/`endpoints.ts`、`wengu-web/tests/recitationPage.test.ts`/`parentPage.test.ts`（**路径 ls-tree 到目录级确认，第 73 次教训**）、`presentation.test.ts` 机械连带；
- `docs/STATUS.md`（head 锚点四处 + 交付区新增本票条目 + 指针句）、目录结构.md:98、wengu-api/README.md:22、CHANGELOG、TICKETS、build-plan；
- **迁移前生产库新鲜备份**（§8 纪律，路径+sha256 写交付报告）。

**DoD（蕴含/空集/兜底自检）**：
- D1 迁移 0030：down=0029、表数仍 24、head=0030、up/down/up 可逆、旧行 kind NULL 保留；EXPECTED_TABLES 未新增表（若被改说明走偏，回查）。
- D2 kind 校验：合法五值入库、非法值 422（变异「去掉 kind 白名单校验」必红——兜底：确认无下游等价校验）；NULL 旧行 tab 归「未分类」不丢条目（存在性断言：至少一条 NULL kind 仍显示）。
- D3 分科 tab：按 subject 分组、kind 驱动形态；数理化 formula/concept 可维护且默写卷出（Q4，formula 与 concept 各至少一条入默写，缺一→红）。
- D4 **红线**：自评二档 `remembered/forgot` 逻辑、rung 阶梯、不建错题、不计掌握度、判分/排期链路 **零改动**（diff 取证）；背诵维护仍只在家长区（P8-13 面不回退）。
- D5 head 锚点五处 + 闸门 + test_migrations 同步 0030（漏一处→docs 守卫/CI 红，第 73/74 次教训）；同批若并行投票 rebase 不得简单取 ours 丢 head 锚点（第 74 次教训）。
- D6 CI 后端全量+新增、前端全绿、tsc 0、ruff 绿、守卫 25；换靶 ≥2 + 字节还原。

---

### P8-37 详卡 · 英语双向互译 + 词形归一（收编 P8-16）+ 例句（含后端·零迁移；批次 6；依赖 P8-36）

- **状态**：**已交付待审**（2026-12-07 施工；交付分支 `feat/p8-37-english-lemma-bidirectional`、基线 `ed0480c` 实取复核；**PR→SHA 锚点待合并后回填**。实跑：后端全量 1128、前端 186/0、tsc 0、ruff 绿、守卫 25；靶 1–3 各自见红；requirements/VocabDetail 零 diff。双向落点经决策人 AskUserQuestion 裁定为复习卡片（打印卷保持无 answer，守定案⑤）。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 实测）**：`english_word_tokens` 现只小写+去 `'s`+len≥2+停用词过滤，**无词形还原**（runs/ran 两词）；`candidate_words` 从 active 英语错题题面现算候选、排除背诵池已有词；**词卡 exchange/词根展示已在 P6-7 `VocabDetailView`（root:300/exchange:310/word_roots:314）落地**——P8-16 原卡「词卡展示」部分**作废、本票复用不重建**；kind/context 列由 P8-36 迁移 0030 提供。

**任务**：
1. **词形归一（纯标准库，Q5）**：新增 lemma 规则函数（复数 s/es、ing/ed 去缀、ies→y 等）+ 手工例外表（ran→run、went→go、bought→buy…）；`extract_word_candidates`/`candidate_words` 按归一后原形聚合计数。**不引 nltk/离线词库**（`wengu-api/requirements.txt` diff=0 红线）。归一失败/未命中规则→保留原形（不猜）。
2. **双向互译默写**：英语 tab 默写卷出「看英默中 / 看中默英」两方向；**一词一条**、`answer` 用分隔符（如 `；`）并列多义；看英默中写任一义即算记住、看中默英拼该英文词（自评二档，系统不判多解）。
3. **例句展示**：`context` 例句在词条目/词卡展示（可选，空则不显示）。
4. **词卡复用**：背诵英语词关联到 P6-7 词卡（exchange/词根），复用现有 VocabDetailView，不新建端点/表。

**必改清单**：`wengu-api/app/services/recitation.py`（lemma 规则 + 例外表 + extract_word_candidates/candidate_words 归一）、`wengu-api/app/api/recitations.py`（双向默写参数 + context 透传，词卡视图复用不改结构）、`wengu-web/src/pages/ParentPage.tsx`（背诵维护 kind=word 例句/多义录入）+ RecitationsPage（双向默写入口）、`api/types.ts`/`endpoints.ts`、`wengu-api/tests/integration/test_recitations_api.py` + `wengu-web/tests/*`、`docs/STATUS.md` 交付区+指针句、CHANGELOG、TICKETS（P8-16 标注词卡部分作废收编）、build-plan。**零迁移**（归一运行时算、不建反查表；kind/context 已在 0030）。

**DoD（蕴含/空集/兜底自检）**：
- D1 归一：`runs`/`ran`/`running` 归一到 `run` 后**合并计数**（变异「删 lemma 归一」→ 候选分裂成多词，测试红；兜底：确认 candidate_words 无其它去重掩盖——现仅按 token 去重，归一删除后 runs/ran 会分开，红成立）。
- D2 例外表命中（ran→run 非规则可推，须例外表；变异「删例外表项」→ 该词不红即说明测试无牙，须补断言）。
- D3 停用词仍过滤、归一未命中保留原形（不猜、不抛）。
- D4 双向默写两方向可选、answer 多义分隔符解析、context 空则不显示。
- D5 **requirements.txt diff=0**（引 nltk 即红，Q5 红线）；**词卡不重建**（VocabDetailView 结构 diff=0，复用取证）。
- D6 自评二档/不建错题/不计掌握度红线零碰；CI 后端+前端全绿、tsc 0、ruff 绿、守卫 25；换靶 ≥2 + 字节还原。

---

### P8-38 详卡 · 语文挖空默写（含后端·零迁移；批次 6；依赖 P8-36）

- **状态**：**已交付待审**（2026-12-07 施工；交付分支 `feat/p8-38-chinese-cloze-dictation`、基线 `ed0480c` 实取复核；**PR→SHA 锚点待合并后回填**。实跑：前端 186/0、tsc 0、守卫 25；后端零改动（分支后端基线 1124 不变）；靶 1–4 各自见红；打印卷不含 answer。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 实测）**：kind=passage 由 P8-36 迁移 0030 提供；默写卷 `dictation.py` 按 item_ids 生成、`normalize_item_ids` 校验；现默写模板对 passage 无挖空处理。

**任务**：
1. 语文 passage 条目：`prompt`=上句/提示、`answer`=要默的下句/原文、`context`=出处篇目（可选）。
2. **挖空默写模板**：默写卷对 kind=passage 生成挖空版（印上句、留空下句供默写），非 passage 保持原默写形态。
3. 挖空版并入现有默写卷打印链（PrintDictationSheetPage/dictationPrint），不新建端点。

**必改清单**：`wengu-api/app/services/dictation.py`（passage 挖空模板分支）、`wengu-api/app/api/recitations.py`（sheet detail 视图挖空字段透传，若需）、`wengu-web/src/pages/dictationPrint.ts`/`PrintDictationSheetPage.tsx`、`wengu-api/tests/integration/test_dictation*.py`、`wengu-web/tests/*`、`docs/STATUS.md` 交付区+指针句、CHANGELOG、TICKETS、build-plan。**零迁移**。

**DoD（蕴含/空集/兜底自检）**：
- D1 kind=passage 默写卷出挖空（印上句留空下句）；非 passage 不受影响（变异「挖空分支去掉 kind 判定」→ 非 passage 也被挖空，红）。
- D2 上句→下句映射正确（answer 为待默内容）；prompt/answer 缺一→该条不生成挖空并如实报告（存在性断言：至少一条 passage 出挖空）。
- D3 自评二档不变、不建错题、不计掌握度红线零碰；默写 item_ids 快照逻辑不回退。
- D4 CI 后端+前端全绿、tsc 0、ruff 绿、守卫 25；换靶 ≥1 + 字节还原。

---

### P8-27 详卡 · U4 申诉改判入口（含后端·零迁移；批次 7）

- **状态**：**已交付待审**（2026-12-07 施工；交付分支 `feat/p8-27-appeal-entry`、基线 `86cc066`；**PR→SHA 锚点待合并后回填**。实跑：后端全量 1130、前端 190/0、tsc 0、ruff 绿、守卫 25；端点复用 append_user_decision appealed、verdict=wrong 不改结论；换靶 DISTINCT→普通 count 两测试同红字节还原；零迁移。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 复验）**：`appealed` 仅出现在看板计数（dashboard.py:106/231 `appealed_gradings`），**全仓无 API 端点传 `action="appealed"` 调 `append_user_decision`**（机制/枚举/看板计数已在，只缺入口）。§6 铁律「申诉改判不重复计数」。

**任务**：A) 新增错题详情「申诉改判」端点，调既有 `append_user_decision(action="appealed")`（不新建判分逻辑）；B) 错题详情页按钮（孩子/家长可达，挂 require_parent 或既有门禁）；C) 申诉后看板 `appealed_gradings` 计数递增、**不重复计数**（同题多次申诉幂等）。

**必改清单**：`wengu-api/app/api/`（申诉端点落点，实读 mistakes/gradings 路由归属）、`wengu-api/app/services/`（append_user_decision 复用不改）、错题详情前端页 + endpoints/types、`wengu-api/tests/integration/test_*`（申诉幂等 + 不重复计数断言，路径 ls-tree 到文件级）、STATUS 交付区+指针、CHANGELOG、TICKETS、build-plan。零迁移。

**DoD（蕴含/空集/兜底）**：D1 申诉端点写 `appealed` 决策事实、看板 appealed_gradings +1（存在性断言：至少一次申诉后计数>0）；D2 **不重复计数**：同题重复申诉 appealed_gradings 不二次累加（变异「去掉幂等去重」→ 计数翻倍红；兜底：确认 append_user_decision 既有幂等键）；D3 判分/掌握度/排期链路零碰（diff 取证）；D4 CI 全绿 + 换靶 ≥1 + 字节还原。

---

### P8-28 详卡 · U2 掌握度归因（2026-12-07 复验改判：B 结案、A 拆 P8-39；批次 7）

**改判背景（2026-12-07 运行态实证，非沿用 2026-12-03 结论）**：深挖发现——写入代码**都在且正确**：自评/重做 ATTEMPT（review.py:795 写 `concept_ids=_confirmed_concepts(version)`）、考核 system_quiz ATTEMPT（quiz.py:307 写 `concept_ids=_concepts_for_topic(topic_id)`，按 `Concept.category_id==topic_id` 查）。契约**已被现有测试覆盖**：`test_recompute.py:64` 用 `payload={"concept_ids":[7,9],"source":"system_quiz"}` 断言 `mastery(...,7)==1.0`、`mastery(...,8)==0.0`——「有 concept→非 0」早已测。生产实测 mastery 恒 0.0 的真因是**试用数据没给错题挂考点/概念**：7 条 ATTEMPT 事件 0 条带非空 concept_ids、`mistakes.primary_topic_id` 非空=0、无 `knowledge_mappings` 表。属**数据态、非代码缺陷**（类比 E1/E3 正常工作非缺陷）。

**B 处置（结案，无需施工）**：§6 缺口行口径已改为「代码契约正确、契约测试已覆盖、生产 0.0 系数据未挂 concept」；上游关联拆 A。

**A 处置**：转 **P8-39**（上游考点/概念关联引导），本票不再作为施工票。

---

### P8-39 详卡 · U2-A 上游考点/概念关联引导（含后端·零迁移；批次 7 后续；决策人 2026-12-08 定三口径）

- **状态**：**已交付待审**（2026-12-08 施工；交付分支 `feat/p8-39-topic-required-guidance`、基线 `2e08ff6`；**PR→SHA 锚点待合并后回填**。实跑：后端全量 1131、前端 191/0、tsc 0、ruff 绿、守卫 25；新确认无主考点 422 topic_required，概念默认预选可清空，列仍 nullable、老数据留空、零迁移；换靶删闸红字节还原；7 个既有测试夹具适配 legacy NULL。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-08 复验）**：mastery 脱离恒 0.0 的前提是错题挂主考点+细概念。现状——`intake.py:96` `primary_topic_id: str|None` **可空**、`models/mistakes.py:41` primary_topic_id **nullable**、IntakePage `topicId` 默认取 `draft.suggestion.topic_id`（:84，有建议才填）、`conceptIds` 默认 **空**（:87）。生产 0 错题挂考点 → mastery 全 0.0。

**决策人三口径（2026-12-08）**：① 主考点**强制必填**（转正/录入门禁）；② 细概念**默认预选引导**（选定考点后自动带出建议概念、家长可增减）；③ 无考点老数据**留空不管**（现均测试数据，不做批量补挂、不做 DB 约束回填）。

**任务**：A) **后端强制**：`services/intake.py` 转正确认时若 `primary_topic_id` 为空 → 抛 `DraftGateError`（新错误码如 `topic_required`），**仅约束新确认、不改 nullable 列、不回填老行**；B) **前端拦截**：IntakePage 主考点未选时「确认入本」按钮禁用 + 明确提示；C) **概念预选引导**：选定 topicId 后 `listConcepts({categoryId})` 自动加载并**默认预选建议概念**（无则提示可新建/留空可放行——概念仍软引导、主考点才硬必填）；D) 转录 `suggested_topic_id` 命中时预填主考点（减少摩擦）。

**必改清单（文件名到文件级）**：`wengu-api/app/services/intake.py`（topic 必填闸）、`wengu-api/app/api/intake.py`（错误码透传，若在此）、`wengu-web/src/pages/IntakePage.tsx`（必填禁用 + 概念预选）、`wengu-web/tests/intakePage.test.ts`、`wengu-api/tests/integration/test_intake_api.py`（topic_required 断言）、docs/STATUS.md（交付区+指针）、CHANGELOG、TICKETS、build-plan。**零迁移**（列保持 nullable，仅应用层校验）。明确不改：判分/掌握度/排期算法、老数据回填、DB NOT NULL 约束。

**DoD（蕴含/空集/兜底）**：D1 新确认无主考点 → DraftGateError `topic_required`（存在性断言：无 topic 转正必红；有 topic 转正 mastery 侧 ATTEMPT 后续带 concept_ids）；D2 老数据 NULL 不受影响（primary_topic_id IS NULL 行仍可查询/展示，不报错——兜底：确认校验只在新转正路径，不追溯历史）；D3 概念预选：选 topic 后建议概念自动进 conceptIds（可清空，软引导）；D4 **零迁移**（migrations diff=0）、列仍 nullable（models diff=0 或仅注释）；D5 判分/掌握度/排期算法零改（diff 取证）；D6 CI 后端全量+新增、前端全绿、tsc 0、ruff 绿、守卫 25；换靶 ≥1（去 topic 必填闸→无 topic 转正红）+ 字节还原。

**风险/待观察**：强制主考点会增加转正摩擦——若家长乱选考点，mastery 归因到错概念。缓解 = 转录 suggested_topic 预填 + 概念预选引导。人工核对阶段观察实际摩擦。

---

### P8-23 详卡 · 日历整天顺延窄版（含后端·零迁移；批次 7）

**背景（2026-12-07 复验）**：D22=C 已确认；日历事件 infra 在（calendar.py `_calendar_day`、schedule.py:310 `list_calendar_events`、backup 含 calendar_events）。本票 = 到期任务/复习「整天顺延」窄版：把当天未完成项整体顺延到次日，**写事件、可重算**（不存易变字段）。

**任务**：A) 顺延操作端点：将指定日到期未完成项写为**新日期的事件**（learning_events 只追加，UNIQUE 幂等防重复顺延）；B) 可整体重算（重放事件得同结果）；C) 窄版范围 = 整天整体顺延，不做逐项/部分顺延（D22=C 口径）。

**必改清单**：`wengu-api/app/services/calendar.py`/`review.py`（顺延写事件落点，实读归属）、`wengu-api/app/api/schedule.py`（顺延端点）、前端日历页顺延按钮 + endpoints/types、`wengu-api/tests/integration/test_*`（顺延幂等 + 可重算 + 不重复计数断言，路径到文件级）、STATUS/CHANGELOG/TICKETS/build-plan。零迁移。

**DoD（蕴含/空集/兜底）**：D1 顺延写事件、次日到期集含被顺延项（存在性断言）；D2 重复顺延同日幂等不双份（变异「去 UNIQUE 幂等键」→ 重复顺延红）；D3 可整体重算（重放同结果、不存易变字段）；D4 排期算法本身零改（只写事件）；D5 CI 全绿 + 换靶 ≥1 + 字节还原；**D6（2026-12-08 审核方换靶发现退回）窄版边界测试**：夹具须造「早于 target 的逾期项」+「target 当日到期项」各≥1，断言顺延后**只有当日项被移、更早逾期项不动**——变异「过滤 `==target` 放宽为 `<=target`」必须红（当前缺此夹具，`==`→`<=` 无测试证伪=空集陷阱，第 36–41 次蕴含自检同族）。

**状态（2026-12-08）**：已交付待审（分支 `feat/p8-23-calendar-defer`，基线 `7b80f44`；PR 待开、SHA 合并后回填）。

---

### P8-26 详卡 · 知识点覆盖浏览页 + I4 版本可见（含后端·零迁移；批次 7）

**背景（2026-12-07 复验）**：coverage 枚举在（practice.py:89 ok/thin/gap）；覆盖率分母 = `grade_scope_condition()` 作用域可见集（P8-21 D20=B 同口径）；**无独立浏览页端点**。I4 = 数据版本/上游 commit 展示（seeds/data/_source.json 有 commit_evidence 人工策展键）。

**任务**：A) 知识点覆盖浏览页：学科→年级→册→章 层级浏览，与覆盖率同分母（复用 grade_scope_condition 作用域，禁第二套分母）；B) I4 更新版本可见：展示 seed 数据版本 + 上游 commit（读 _source.json commit_evidence，只读不改）；C) 消费 P8-30 /api/subjects 真源，禁硬编码学科清单。

**必改清单**：`wengu-api/app/api/`（浏览端点落点，实读 seed/knowledge 路由归属）、`wengu-api/app/services/`（复用 grade_scope_condition 不新造分母）、前端新浏览页 + nav + endpoints/types、`wengu-api/tests/`（同分母断言 + 版本展示，路径到文件级）、STATUS/CHANGELOG/TICKETS/build-plan。零迁移。

**DoD（蕴含/空集/兜底）**：D1 浏览页层级正确、分母与覆盖率同源（变异「另造分母」→ 与 P8-21 覆盖率断言不一致红）；D2 I4 版本/commit 只读展示（不改 _source.json 人工策展键，diff 取证）；D3 禁硬编码学科清单（消费 P8-30 真源，变异「写死清单」→ 守卫红）；D4 纯查询页零模型调用（§5）；D5 CI 全绿 + 换靶 ≥1 + 字节还原。

**状态（2026-12-08）**：已交付待审（分支 `feat/p8-26-knowledge-browse`，基线 `5a06e8f`；PR 待开、SHA 合并后回填）。

---

### P8-29 详卡 · U12 备份包只读校验 + 恢复步骤 + J1 文案（含后端·零迁移；批次 7）

- **状态**：**已交付待审**（2026-12-08 施工；交付分支 `feat/p8-29-backup-verify`、基线 `7d2ca06`；**PR→SHA 锚点合并后回填**。实跑：后端全量 1139、前端 198/0、tsc 0、ruff 绿、守卫 25；只读校验完整/篡改/截断、包字节不变、P9 audio 断言保持绿；恢复文案链接化 + J1 三要素；换靶禁表计数比较红字节还原；零迁移。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-07 复验）**：backup.py manifest 结构在（MANIFEST_NAME、manifest dict、_add_tree uploads/seeds_local/inbox/config）。本票 = 便宜半：备份包**只读校验**（导出后校验 zip 完整性/manifest 一致，不改动包）+ 恢复步骤链接化 + J1 文案写清「不含 PIN/音频/退役缓存」。**热恢复/加密云备份仍缓做**（不在本票）。

**任务**：A) 备份包只读校验：导出后校验 zip 可打开、manifest head/表数/文件数与实际一致（只读，不重写包）；B) 恢复步骤 UI 链接化（指向文档，不新造恢复逻辑）；C) J1 文案：备份页写清不含 PIN/音频/退役缓存（退役缓存已由 J3 清理）。

**必改清单**：`wengu-api/app/services/backup.py`（只读校验函数，禁改打包排除逻辑）、备份前端页文案 + 校验触发、`wengu-api/tests/integration/test_backup_api.py`（校验一致 + 不含 audio/PIN/退役缓存断言，路径到文件级）、STATUS/CHANGELOG/TICKETS/build-plan。零迁移。**禁**：把 audio/PIN 加进包（P9 红线）、热恢复、加密云备份。

**DoD（蕴含/空集/兜底）**：D1 只读校验对完整包绿、对损坏/不一致包红（变异「篡改 manifest 表数」→ 校验红）；D2 校验为只读、不改包字节（diff 取证导出包字节不变）；D3 J1 文案含「不含 PIN/音频/退役缓存」三要素；D4 打包排除逻辑零改（audio 仍不进包，复用 P8-35 断言）；D5 CI 全绿 + 换靶 ≥1 + 字节还原。

---

### P8-40 详卡 · U1 前置回溯诊断（含后端·零迁移；批次 8）

- **状态**：**已交付待审**（2026-12-08 施工；交付分支 `feat/p8-40-prerequisite-diagnosis`、基线 `6f439ba`；**PR→SHA 锚点合并后回填**。实跑：后端全量 1147（+8）、前端 203/0（+5）、tsc 0、ruff 绿、守卫 25；默认浅层 + depth/limit 懒加载、visited/深度/节点上限防环、掌握度复用 P8-21 同源、诊断小题空不给、两触发都在；换靶环防护 / 默认浅层各红字节还原 sha `33dd6968…`；零迁移。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-08 实测）**：`prerequisite_edges` 表 + `seed/loader.py:82 prerequisites_of(topic_id)` + `:359-360` parents/children 邻接图 + `:299/knowledge.py:29 diagnostic_question` 字段均在；**无诊断服务/端点/前端**（grep 无 diagnos 业务）。掌握度消费 P8-21 结果。

**决策人四口径**：① 两触发都要（手动「回溯前置」按钮 + 掌握度低自动提示）；② 整条前置链、过长**逐步展开**（懒加载，不一次拉全链）；③ 每前置**掌握度 + diagnostic_question 诊断小题都展示**；④ 复用 edges 表、零迁移。

**任务**：A) 诊断服务：给定知识点，沿 prerequisite_edges **递归前置链**（带深度/节点上限防环与爆炸），每前置取掌握度（复用 P8-21 `_mastery_for`/mastery）+ diagnostic_question；B) 端点：`GET /api/knowledge/{topic_id}/prerequisites`（**浅层优先 + 分页/深度参数支持逐步展开**，禁一次无限递归全链）；C) 前端：错题详情/复习页「回溯前置」按钮展开前置树（懒加载子层）、每节点显示掌握度徽标 + 诊断小题入口；D) 掌握度低于阈值的前置**自动高亮提示**（"根可能在这"）。

**必改清单（文件名到文件级）**：`wengu-api/app/services/`（诊断服务，复用 loader prerequisites_of + P8-21 掌握度）、`wengu-api/app/api/`（前置链端点，实读 knowledge/concepts 路由归属）、`wengu-web/src/pages/MistakeDetailPage.tsx`/`ReviewPage.tsx`（回溯按钮 + 前置树 + 低掌握度高亮）、`api/types.ts`/`endpoints.ts`、新前端组件 + `wengu-web/tests/*`、`wengu-api/tests/`（前置链正确 + 环/深度上限 + 分页展开断言，路径到文件级）、STATUS/CHANGELOG/TICKETS/build-plan。零迁移。

**DoD（蕴含/空集/兜底）**：D1 前置链正确（给定知识点返回其传递前置集，存在性断言：至少一条多级前置链可展开）；D2 **环/深度上限**：prerequisite_edges 有环或超深时不无限递归（变异「去掉 visited 集/深度上限」→ 环用例死循环或栈溢出红，兜底：loader 图可能含环须防）；D3 **逐步展开**：端点默认浅层、深度/分页参数取更深层（禁一次全链，防大 seed 爆炸）；D4 每前置掌握度取 P8-21 同源、diagnostic_question 非空则展示（空则不显示，不猜题）；D5 判分/排期算法零碰（只读诊断）；D6 CI 全绿 + 换靶 ≥2（环防护 / 分页展开）+ 字节还原。

---

### P8-41 详卡 · U5 考试日临近→相关复习置顶（含后端·零迁移；批次 8）

- **状态**：**已交付待审**（2026-12-08 施工；交付分支 `feat/p8-41-exam-pin-top`、基线 `f92fbc1`；**PR→SHA 锚点合并后回填**。实跑：后端全量 1149（+2）、前端 210/0、tsc 0、ruff 绿、守卫 25；N=3 常量（today..today+3 含端点）该学科置顶、稳定排序、无 subject 不驱动；换靶窗口边界 / 置顶全体各红字节还原 sha `83b28e1a…`；零迁移。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-08 实测）**：`due_queue`（review.py:1112）现按到期排序、无权重；考试日硬事件在（calendar_events，P8-19 学期化）；`exam_today`（review.py:223）/`exam_day_limit_factor`（runtime_config）已有放宽逻辑（考试日提高上限）。作业 deadline 无数据源。

**决策人口径**：① deadline 单独录入（本票不做，后续另票）；② 简单置顶（不加权、不改到期日）；③ **先只做「考试日临近→相关复习置顶」窄版**。

**任务**：A) 定义「临近」窗口：某考试日 ≤ N 天内（N 复用/对齐 exam_day_limit_factor 语义或新配置，报审核方）；B) `due_queue` 排序中，**考察知识点命中考试范围的到期复习项置顶**（考试→知识点关联：实读 calendar_events 是否带 topic/subject 范围，若无则按考试日 subject 匹配）；C) 仅改展示排序（置顶），**不改 due_date、不改排期算法、不动事件事实**；D) 前端复习队列体现置顶顺序。

**必改清单**：`wengu-api/app/services/review.py`（due_queue 排序加考试置顶，实读 :1112 现排序）、`wengu-api/app/api/reviews.py`（若需考试范围参数）、`wengu-web/src/pages/ReviewPage.tsx`、`api/types.ts`、`wengu-api/tests/integration/test_reviews_api.py`（考试临近置顶断言 + 非临近不置顶）、STATUS/CHANGELOG/TICKETS/build-plan。零迁移。**作业 deadline 单独录入 = 另票（本票禁做）**。

**DoD（蕴含/空集/兜底）**：D1 考试临近窗口内、考察相关知识点到期项置顶（存在性断言：造考试日 + 相关到期项 → 排序首位）；D2 非临近/不相关项不被误置顶（变异「窗口判断反了」→ 不相关项置顶红）；D3 **只改排序不改 due_date/排期/事件**（diff 取证 due_date 与事件零变，兜底：置顶是视图层，重算不受影响）；D4 判分/掌握度/排期算法本身零碰；D5 零迁移；D6 CI 全绿 + 换靶 ≥1 + 字节还原。

---

### P8-42 详卡 · U6 消息盒子（前端为主·零迁移；批次 8）

- **状态**：**已交付待审**（2026-12-08 施工；交付分支 `feat/p8-42-message-tray`、基线 `4aa39ab`；**PR→SHA 锚点合并后回填**。实跑：前端 210/0（+7）、tsc 0、ruff 绿、守卫 25；后端全量 1147 不变（diff=0）；四类聚合、三类全空折叠隐藏、无打断弹窗、复用 dashboard/番茄 active 无新端点；换靶逾期聚合 / 空态护栏各红字节还原 sha `13b01187…`；零迁移。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-08 实测）**：AppLayout.tsx 是全局壳（含 Drawer/侧栏，P8-14 番茄钟浮层已在此）；dashboard 有 today/overdue（dashboard.py:80-81）+ 今日任务/复习/背诵数据；无提醒聚合组件。家长周报无。

**决策人口径**：① **不做打断式弹窗**，改**左下角常驻消息盒子**，聚合复习逾期 + 今日任务 + 设定的其他提醒；② 家长周报**暂缓**。

**任务**：A) 前端 AppLayout 左下角消息盒子组件：折叠/展开，聚合条目 = ①复习逾期数（due overdue）②今日任务（到期复习/背诵/套卷）③其他已设定提醒（如番茄阈值，复用现有 remind 配置）；B) 数据源复用 dashboard（禁新造聚合端点，除非 dashboard 缺字段——缺则最小补字段报审核方）；C) 消息盒子只读展示 + 点击跳转对应页，**不新造提醒事实来源、不改排期**；D) 「设定的其他提醒」范围 = 现有运行时配置里的提醒项，无则不显示空类。

**必改清单**：`wengu-web/src/components/AppLayout.tsx`（消息盒子挂载）+ 新组件 `wengu-web/src/components/MessageTray.tsx`（命名施工方可微调报审核方）、`wengu-web/src/api/endpoints.ts`/`types.ts`（复用 dashboard 数据）、`wengu-web/tests/`（消息盒子聚合断言）、presentation.test.ts 连带、（仅当 dashboard 缺字段才动）`wengu-api/app/api/dashboard.py`+services、STATUS/CHANGELOG/TICKETS/build-plan。零迁移。

**DoD（蕴含/空集/兜底）**：D1 消息盒子聚合逾期+今日任务+其他提醒三类（存在性断言：有逾期时盒子显示逾期条目）；D2 空态优雅（无逾期/无任务不显示该条，不空报）；D3 **复用 dashboard 数据源、禁新造提醒事实/不改排期**（diff 取证：无新事件类型、无排期改动）；D4 无打断式弹窗（决策人明确，弹窗组件不得引入）；D5 CI 前端全绿 + tsc 0 +（若碰 dashboard）后端全绿 + 换靶 ≥1 + 字节还原。

---

### P8-43 详卡 · U3 毕业/复活复习周期（含后端·零迁移；批次 8）

- **状态**：**已交付待审**（2026-12-08 施工；交付分支 `feat/p8-43-graduation-revive`、基线 `f398241`；**PR→SHA 锚点合并后回填**。实跑：后端全量 1154（+5）、前端 210/0、tsc 0、ruff 绿、守卫 25；复活落点=decide 毕业边界窄分支（rung=0/times_wrong=1/尾对清零）、毕业后仅允许答错、答对仍抛、两类来源同一分支；换靶复活分支 / 毕业遇对守卫各红字节还原；不新建错题、零迁移。投单块见 `docs/tooling/qoder-build-plan.md`，交付补记见该文件末尾追加段）。

**背景（2026-12-08 实测）**：`replay_review_state`（review.py:456）现把 graduated 当**终态**——`:475` 毕业后仍有复习事件→抛 `ReviewStateError`；`:864-867` 已毕业但存在下一次排期 / 未毕业但缺排期→抛错。毕业判据=尾部连对≥3（§5）。

**决策人口径**：① 已毕业错题再次做错→**重开新周期（复活）**；② 复活从 **rung=0** 起、毕业判据重置；③ 触发=系统考核判错 **或** 孩子自评不会（**都算**）；可整体重算。

**任务**：A) 打破终态：毕业态错题若来**新的 wrong 事件**（system_quiz 判错 或 student_self 自评不会）→ 复活为新周期（rung=0、times_wrong/连对尾部重置），**不再抛「毕业后仍有事件」**；B) 重放确定性：`replay_review_state` 对「毕业→做错→复活→再毕业」序列可重算得同结果（幂等、事实驱动，不存易变字段）；C) 排期：复活后生成新 next_schedule（rung=0 起）；D) 看板/统计：复活不重复计错题（错题本条目不新增，仍同一 mistake 的版本/周期）；E) 两类触发都接（self_eval forgot + system_quiz wrong）。

**必改清单**：`wengu-api/app/services/review.py`（replay_review_state 复活分支 + :475/:864 终态断言改写为复活语义 + next_schedule 生成）、`wengu-api/app/api/reviews.py`（若复活需端点参数）、`wengu-web/src/pages/ReviewPage.tsx`（复活后队列再现）、`wengu-api/tests/unit/test_review_policy.py`/`tests/integration/test_reviews_api.py`（复活重放确定性 + rung=0 + 两类触发 + 不重复计错题断言，路径到文件级）、STATUS/CHANGELOG/TICKETS/build-plan。**迁移：目标零**（复活是重放逻辑变化，无新列；若确需状态列再报审核方）。

**DoD（蕴含/空集/兜底）**：D1 毕业后新 wrong 事件→复活 rung=0 新周期（存在性断言：造毕业态错题+新判错 → 复活且 rung=0、有 next_schedule）；D2 两类触发都复活（system_quiz 判错 + student_self 自评不会各一条用例）；D3 **重放确定性**：同事件序列两次重放同结果（变异「复活引入易变字段/非确定」→ 重放断言红）；D4 **不重复计错题**：复活不新建 mistakes 条目（错题本计数不变，diff/断言取证）；D5 旧终态断言（:475/:864）改写后，纯毕业无新事件的常规路径仍绿（回归）；D6 判分算法零碰；D7 CI 全绿 + 换靶 ≥2（复活触发 / 重放确定性）+ 字节还原。

---

### P9-1 详卡 · 毕业复活 UI 触发入口（含后端·零迁移；批次 9）

- **状态**：**已合并**（2026-12-08 施工方交付 `35a67e9`（基线 `3177933`）→ **PR #130 → main `154bc88`** squash、分支已删。审核方独立验收：定向复跑 40 passed、CI 日志实取 api **1158 passed in 396.73s**、前端 212/0、tsc 0、ruff 绿、守卫 25；自造换靶 2 枚——谎报拒绝分支红 / payload graduated 查明无消费方非缺口（登记观察项），字节还原 sha `b3024e6e…` diff=0；5 复核点裁定认可；migrations/models/requirements diff=0。第 9 批首票）。

**背景（2026-12-08 盘上实取）**：P8-43（PR#129 → main `db66df3`）交付了复活的重放/决策层语义——`replay_review_state`（review.py:460）毕业后新 wrong 事件→decide 复活分支（rung=0/times_wrong=1/尾对清零），毕业后答对仍抛（:471-472）；`:869-875` 逐事件不变式保留。但**写入面无入口**：`complete_attempt`（review.py:898）签名强制 `schedule_id`（:924 `_schedule_by_id`），毕业态错题无下一次排期 → 经既有 `/complete` 与 `/quiz` 端点**都无法提交**；全仓无「给已毕业错题追加错答」的 UI。Attempt 行本身不依赖排期（:1002-1010 仅 mistake_id/learning_event_id/kind/source/answer_text/is_correct）。

**决策人口径**：2026-12-08 拍板四项进第 9 批，本票为「毕业复活 UI 触发入口」。复活语义（rung=0、两类触发、不重复计错题）全部沿 P8-43 定案，**本票只做写入面（端点+UI）**，不改 decide/replay 决策逻辑。

**任务**：A) 服务层复活写路径：毕业态校验（当前 state 必须 graduated，否则 409）→ 写 wrong 复习事件（payload 与 :961-985 同构；`schedule_id` 字段语义施工方实读 :653-656 与 `_load_history` 后定并**报审核方**——复活事件无排期可绑）+ Attempt 行（:1002 同构）+ 新 ReviewSchedule（rung=0，:1022 同构）；幂等键不绑排期、防同一提交重复落库（设计报审核方）；B) 端点：建议 `POST /api/reviews/{mistake_id}/revive`（落点 api/reviews.py，实读归属后可调、报审核方），请求体 `source`（student_self 自评不会 / system_quiz 判错，两类都接——system_quiz 路径的判分仍走确定性 judgeAnswer，绝不让客户端传 correct 判结果，实读 submit_review_quiz 后定实现方式）、`completed_on` 可选；C) 前端：MistakeDetailPage 毕业态加触发入口（自评不会按钮 / 重做判错入口）+ 复活成功提示；ReviewPage 到期队列再现新周期（due_queue 已按 next_schedule 驱动，应天然出现——断言之）；D) 不新建 mistakes 条目、不重复计错题（P8-43 D4 沿袭）。

**必改清单（文件到文件级）**：`wengu-api/app/services/review.py`（复活写路径新函数）、`wengu-api/app/api/reviews.py`（revive 端点）、`wengu-web/src/pages/MistakeDetailPage.tsx`、`wengu-web/src/pages/ReviewPage.tsx`（如需复活态展示）、`wengu-web/src/api/endpoints.ts`/`types.ts`、`wengu-api/tests/unit/test_review_policy.py`、`wengu-api/tests/integration/test_reviews_api.py`、`wengu-web/tests/mistakesPage.test.ts`、`wengu-web/tests/reviewPage.test.ts`（如 ReviewPage 有改动）、`wengu-web/tests/presentation.test.ts`（连带）、docs/STATUS.md（交付区新增条目+指针句）、CHANGELOG.md、TICKETS.md、docs/tooling/qoder-build-plan.md。零迁移。明确不改：decide/replay 决策分支本体（P8-43 交付语义零碰）、判分算法、migrations/、models/。

**DoD（蕴含/空集/兜底）**：D1 毕业态经新端点提交自评不会 → 复活 rung=0 + 新排期 + ReviewPage 队列再现（存在性断言）；D2 system_quiz 判错触发同样复活（用例）；D3 **幂等**：同幂等键重复提交只落一次（变异「去掉幂等键或改绑可变字段」→ 重复提交用例红）；D4 **非毕业态走 revive → 409**（防绕过既有完成链路；变异「去掉毕业态校验」→ 红）；D5 毕业态答对（correct=true）→ 拒绝（review.py:471 不变式保住，断言 4xx）；D6 重放确定性：毕业→复活→再毕业序列两次重放同结果（沿 P8-43 D3）；D7 错题本计数不变（不新建 mistakes 条目）；D8 零迁移（migrations/models diff=0）+ CI 全绿 + 换靶 ≥2（幂等 / 毕业态校验）+ 字节还原。

**禁止**：改 decide/replay 复活分支本体；客户端传 correct 判 system_quiz 结果；新建 mistakes 条目；加迁移/新表/新列；新依赖；skip/xfail。

---

### P9-2 详卡 · 作业 deadline 录入 + 临近置顶（含后端·迁移 0031；批次 9）

- **状态**：**已合并**（2026-12-09 施工方交付 `11a02ee`（基线 `0e85fd8`）→ **PR #131 → main `00046ed`** squash、分支已删。审核方独立验收：定向复跑（0031 迁移 1 / schedule_api 7 / pin+exam 5）+ 宿主守卫 25、前端 213/0、tsc 0；CI 日志实取 api **1162 passed in 349.21s**；五处 head 锚点 + seed 闸门逐处实取 0031；自造换靶 2 枚（窗口含端点变排他红 / deadline 混入上限放宽 2 红），字节还原 sha `845559dd…` diff=0；白名单扩展 2 处决策人授权、审核方追认；ReviewCalendarPage 灰徽标兜底登记观察项；部署前备份已取 `p92-deploy-pre0031.db`。第 9 批第 2 票）。

**背景（2026-12-08 盘上实取）**：`CalendarEvent.kind` CHECK 四值 `'exam','competition','leave','other'`（models/schedule.py:62-66；`CALENDAR_KINDS` schedule.py:18）；SQLite 改 CHECK 须**重建表迁移**。P8-41（PR#128 → main `fcfc70f`）已交付考试日置顶：`_upcoming_exam_subjects`（review.py:1098，`kind=='exam'`，subject 空/空白不驱动）+ `exam_day_limit_factor` 放宽（`_has_exam_today` :1085，kind=='exam' 专属）。日历事件端点：POST `/api/calendar/events`（api/schedule.py:334）、DELETE :358。前端 SchedulePage 有事件管理（`wengu-web/tests/schedulePage.test.ts` 在盘）。

**决策人口径**：① 录入落点 = **排程页 SchedulePage**；② 行为 = **同考试日置顶**（复用 P8-41 临近窗口机制，仍简单置顶、不改 due_date、不改排期算法）；③ kind 新增 `'deadline'` 走迁移；④ **上限不放宽**——`exam_day_limit_factor` 仍 exam 专属。

**任务**：A) **迁移 0031_deadline_kind**：重建 `calendar_events`，CHECK 放开为五值（含 `'deadline'`），可重入 + down + up/down/up 迁移测试（旧行 kind 与全部列值不变）；B) 后端：`CALENDAR_KINDS`（schedule.py:18）同步五值、事件创建/校验/视图透传新 kind（非法值 422）；C) 置顶：deadline 临近 N 天窗口（复用 P8-41 窗口语义）内该学科到期项置顶——**与 exam 置顶并存的排序语义施工方实读 due_queue 现实现后定并报审核方**（建议同一置顶集合 union、稳定排序不变）；subject 空的 deadline 不驱动（沿 :1101-1103 口径）；D) SchedulePage 录入 UI（date/title/subject 可选/note 可选，kind 固定 deadline）+ 事件列表 deadline 徽标。

**必改清单（文件到文件级，迁移铁律五处锚点全预纳）**：`wengu-api/app/models/schedule.py`、新 `wengu-api/migrations/versions/0031_*.py`、`wengu-api/app/api/schedule.py`、`wengu-api/app/services/review.py`（置顶 kind 集合扩展）、**head 硬闸门 `wengu-api/app/api/recitations.py:876` 前移 0031**、`wengu-api/tests/integration/test_migrations.py`（:171/:2339 head 断言 → 0031 + 新 0031 up/down/up 用例）、`wengu-api/tests/integration/test_schedule_api.py`、`wengu-api/tests/integration/test_reviews_api.py`（deadline 置顶用例）、`wengu-api/tests/unit/test_docs_current_state.py`（自派生 head 会抓文档漂移）、`docs/STATUS.md`（:7 head 行、:1643、:2164 表述 + 交付区新增条目 + 指针句）、`wengu-api/README.md`（:22 head 行，实读现状再改）、`目录结构.md`（仓库根，head 行）、CHANGELOG.md、TICKETS.md、docs/tooling/qoder-build-plan.md、`wengu-web/src/pages/SchedulePage.tsx`、`wengu-web/src/api/endpoints.ts`/`types.ts`、`wengu-web/tests/schedulePage.test.ts`、`wengu-web/tests/presentation.test.ts`（连带）。**部署前生产库备份 `VACUUM INTO D:/MyProducts/StudyDesk/.backups/p92-deploy-pre0031.db`。**

**DoD（蕴含/空集/兜底）**：D1 deadline 临近窗口内该学科到期项置顶（存在性断言：造 deadline + 相关到期项 → 排序首位）；D2 非临近/subject 不匹配项不被误置顶（变异「窗口判断反了」→ 红）；D3 **上限不放宽**：deadline 当天 `exam_day_limit_factor` 不生效（断言 daily 上限与 exam_today 标记不变；变异「deadline 也进 _has_exam_today」→ 红）；D4 迁移 up/down/up + 旧行零改（断言既有 exam/competition/leave/other 行逐列不变）；D5 SchedulePage 录入 → 列表可见 → 复习队列置顶 **端到端**；D6 **五处 head 锚点 + seed 闸门（recitations.py:876）全部前移 0031**（漏一处 = 卡面缺陷记审核方，漏一处即测试红）；D7 exam 置顶回归不破（P8-41 既有用例全绿）；D8 CI 全绿 + 换靶 ≥2（kind 校验 / 置顶窗口）+ 字节还原。

**禁止**：改排期算法/due_date/`exam_day_limit_factor` 语义；deadline 抬权重或改上限（决策人明确只置顶）；新造事件事实来源（复用 calendar_events）；skip/xfail。

---

### P9-3 详卡 · 家长周报叙述（家长区只读展示区·含后端·迁移 0032；批次 9）

- **状态**：**已合并**（2026-12-09 交付 `8de241b` + 退回修复 `3ef63ed`（rebase 后）→ **PR #132 → main `0622b34`** squash、分支已删。审核方复验：定向 `test_parent_reports_api` 3 + `test_dashboard_api` 7 passed、宿主守卫 25、前端 217/0、tsc 0；CI 日志实取 api **1166 passed in 419.33s**；自造换靶 2 枚（GET 加回门禁红 / 覆盖正文不落库红），字节还原 sha `1589a1a9…` diff=0；CRLF 事故申报核实 blob CR=0；折入测试 docstring 旧口径修正；红线 diff=0。第 84 次卡面缺陷已登 §7 第 68 条。第 9 批第 3 票）。

**决策人裁定注（2026-12-09，覆盖原卡 D2/D4）**：① **同周覆盖更新**——`POST /api/parent/reports` 遇已存在 `week_start` 改为 UPDATE `narrative`/`created_at`（`source` 仍服务端固定 `ai`、UNIQUE 保留），不再 409；`IntegrityError` 兜底改「撞库转 UPDATE」，不留 409 死分支；空正文 422 保留。② **孩子只读可见**——`GET` 去 `require_parent`（本机任何会话可读），`POST` 保持门禁；家长区展示不动，**孩子侧新增展示落点**（倾向 DashboardPage 共见区显示最新一条，实读后选定报审核方，禁新造页面/新路由）。③ 更新后 DoD：**D2'** 同周二次提交仅 1 行、正文为新值、source 仍 ai；**D4'** 孩子 GET 200 + 孩子 POST 4xx，原 `require_parent` 用例改写不得整条删除；**D9'** 孩子侧展示存在性断言。零新迁移（口径变化只在应用层）。④ 覆盖更新会刷新 `created_at`、不留同周历史版本（决策人试用期口径；如需修订留痕另票）。

**背景（2026-12-08 盘上实取）**：设计定案（设计文档 §340、docs/STATUS.md:1600）「叙述性周报不在内核生成；如需，由外部 agent 产出、以『来源=ai』入库，绝不进判分/排期」。全仓无周报存储面（grep 周报仅文档命中，无业务表）。ParentPage 三区骨架在 `unlocked` 门控内（ParentPage.tsx:104/109）；写门禁 `require_parent`（api/session.py:74）。

**决策人口径**：家长区**只读展示区**形态；叙述文本由外部 agent 定时产出、家长经 ParentPage（unlocked 门控）**手动粘贴录入**，来源固定 `ai`；wengu 内核零模型、不生成叙述（AGENTS §4 红线）。

**任务**：A) **迁移 0032 新表 `parent_reports`**：`id` PK、`week_start` Date 唯一（一周一报；如决策人要多报改口径报审核方）、`narrative` Text 非空、`source` Text 非空 default `'ai'`、`created_at` DateTime 非空（新表落点 models/ 下建议新文件 `parent_report.py`，报审核方；表数 24→25，`test_migrations` EXPECTED_TABLES/表数断言连带）；B) 端点：`POST /api/parent/reports`（**挂 require_parent**）+ `GET /api/parent/reports`（**挂 require_parent**——家长周报定位家长侧，孩子不可见；若决策人要孩子可见再改口径）；C) ParentPage 新「周报」区：只读展示列表（week_start + 来源徽标 + 叙述全文，纯文本渲染、无 HTML 注入面）+ unlocked 门控下录入粘贴框（多行文本，来源固定 ai 不可改）；D) **绝不进判分/排期/掌握度/消息盒子聚合**（红线，diff 取证）。

**必改清单（文件到文件级，迁移铁律五处锚点全预纳）**：models/ 新表文件、新 `wengu-api/migrations/versions/0032_*.py`、`wengu-api/app/api/`（新路由或 dashboard.py 归属，实读后报审核方）、`wengu-api/app/api/session.py`（如 require_parent 依赖复用无改动则零碰，diff 取证）、**head 硬闸门 `wengu-api/app/api/recitations.py:876` 前移 0032**、`wengu-api/tests/integration/test_migrations.py`（head 断言 → 0032 + EXPECTED_TABLES/表数 24→25 + 新 up/down/up 用例）、新 `wengu-api/tests/integration/test_parent_reports_api.py`、`wengu-api/tests/unit/test_docs_current_state.py`、`docs/STATUS.md`（head/表数表述 :7/:1643/:2164 + 交付区新增条目 + 指针句）、`wengu-api/README.md`（:22 head 行）、`目录结构.md`（仓库根，head 行）、CHANGELOG.md、TICKETS.md、docs/tooling/qoder-build-plan.md、`wengu-web/src/pages/ParentPage.tsx`、`wengu-web/src/api/endpoints.ts`/`types.ts`、`wengu-web/tests/parentPage.test.ts`、`wengu-web/tests/presentation.test.ts`（连带）。**部署前生产库备份 `VACUUM INTO D:/MyProducts/StudyDesk/.backups/p93-deploy-pre0032.db`。**

**DoD（蕴含/空集/兜底）**：D1 录入 → 家长区列表展示（存在性断言）；D2 **一周一报唯一性**：同 week_start 重复录入 → 409（变异「去唯一约束/去 409 分支」→ 红）；D3 **未解锁不可录**（unlocked=false 时录入区不渲染 + 端点 401/403；变异「去掉 unlocked 门控」→ 红）；D4 **写与读挂 require_parent**（孩子 PIN 会话访问 → 4xx；变异「去依赖」→ 测试红；兜底：核对该端点确在 require_parent 之后，别造恒绿守卫）；D5 **叙述不入判分/排期/掌握度**：review.py/recompute/judge diff=0（红线取证）；D6 迁移 up/down/up + 表数 25 断言；D7 **五处 head 锚点 + seed 闸门前移 0032**；D8 叙述纯文本渲染（含 `<script>` 字样的粘贴内容不执行——断言转义或纯文本组件）；D9 CI 全绿 + 换靶 ≥2 + 字节还原。

**禁止**：wengu 内核生成叙述（零模型红线）；叙述进判分/排期/掌握度/消息盒子；加非 require_parent 的写端点；新依赖；skip/xfail。

---

### P9-4 详卡 · U1 诊断题题库检索补位（含后端·零迁移；批次 9）

- **状态**：**已合并**（2026-12-09 施工方交付 `60ed839`（基线 `7e0fecf`）→ **PR #133 → main `1d7651b`** squash、分支已删。审核方独立验收：`test_prerequisites_api` 9 passed（宿主复跑同数）、前端 218/0、tsc 0、ruff 绿、守卫 25；CI 日志实取 api **1167 passed in 334.23s**；红线 `migrations/`/`models/`/`requirements.txt`/`main.py` diff=0；自造换靶 2 枚（`order_by` 倒序红 / `answer` 塞进 SELECT 拼进题干红），字节还原 sha `2defa0dc…` diff=0；夹具带牙核实（voided 故意小 id、第三条大 id、seed 并存、双空节点）。偏差裁定：题干空白顺延无独立用例登记观察项。U1（P8-40，PR#126 → main `db5b5ad`）收尾票，第 9 批末票收官）。

**背景（2026-12-08 盘上实取）**：P8-40 交付 `services/diagnosis.py`——`_diagnostic_text` 只取 seed `diagnostic_question` 题干（JSON `question` 或纯文本），空/异常一律 None **不猜题**、seed 答案不外泄；端点 `GET /api/knowledge/{topic_id}/prerequisites`（api/concepts.py:182-206，`diagnostic_question` 透出）；前端 `PrerequisiteTree.tsx` 非空才显示诊断小题。`ProblemBankItem` 有 `topic_id` FK（models/grading.py:72，ondelete SET NULL）+ `status` CHECK（'active'/'voided'，:85-89）+ `verify_status` + `unaudited`/`blind_verified` 标签 + `answer`/`verify` 字段。

**决策人口径**：2026-12-08 拍板「题库检索补位」——seed 无诊断题的知识点，从题库按 topic_id 检索现成题当诊断题；**不 AI 生成、不凭空造题**（AGENTS §2 红线「生成题需四道校验、暂不纳入闭环」）。

**任务**：A) diagnosis.py 检索补位：seed `diagnostic_question` 为空时，按 `topic_id` 查 `problem_bank`（`status='active'`；**确定性排序取 1 条**，如 id asc——禁随机；题库无命中维持 None 不猜题）；返回题干 + **来源标记**（`source='bank'` + `bank_item_id`）+ `unaudited`/`blind_verified` 标签透传（AGENTS §2 License/UI 提示纪律）；seed 有则仍 seed 优先、来源标记 `seed`；**答案绝不外泄**（bank `answer`/`acceptable_answers_json`/`verify`/`verify_vars_json` 一律不返回）；B) 端点视图扩展（concepts.py 前置节点 schema 加来源/标签字段，向后兼容）；C) 前端 PrerequisiteTree：来源徽标（「内置诊断题」vs「题库题」）+ unaudited 提示照 P8-40 既有 UI 口径透传；D) 零迁移零新依赖。

**必改清单（文件到文件级）**：`wengu-api/app/services/diagnosis.py`、`wengu-api/app/api/concepts.py`、`wengu-web/src/components/PrerequisiteTree.tsx`、`wengu-web/src/api/types.ts`（如需）、`wengu-api/tests/integration/test_prerequisites_api.py`、`wengu-web/tests/prerequisiteTree.test.ts`、`wengu-web/tests/presentation.test.ts`（连带）、docs/STATUS.md（交付区新增条目 + 指针句）、CHANGELOG.md、TICKETS.md、docs/tooling/qoder-build-plan.md。零迁移。明确不改：`_diagnostic_text` 的 seed 解析语义、前置链 BFS/掌握度同源（P8-40 交付零碰）、problem_bank 本体与判分沙箱。

**DoD（蕴含/空集/兜底）**：D1 seed 空 + 题库有 → 返回题库题 + 来源标记 + 标签透传（存在性断言）；D2 seed 有 → 仍 seed（优先级断言，变异「检索无条件覆盖 seed」→ 红）；D3 **答案不外泄**：response 全文断言不含 bank `answer`/`verify` 字面值（空集护栏：用例里 bank 行必须带非空 answer 才有牙）；D4 双空（seed 空 + 题库无 active 命中）→ None 不猜题（P8-40 既有「不猜题」用例回归）；D5 **voided 题不进检索池**（变异「去掉 status 过滤」→ 红）；D6 零迁移（migrations/models diff=0）+ CI 全绿 + 换靶 ≥2（优先级 / status 过滤）+ 字节还原。

**禁止**：AI 生成/编造题目（AGENTS §2 红线）；返回 bank 答案/verify 字段；随机排序；加迁移/新依赖；改 P8-40 BFS/掌握度；skip/xfail。

---

### 第 9 批批头（2026-12-08 出卡落盘）

- **顺序（决策人拍板）**：P9-1 毕业复活 UI 入口 → P9-2 deadline 录入+置顶 → P9-3 家长周报 → P9-4 诊断题检索补位。串行施工（P9-1/P9-2 均碰 review.py；P9-2/P9-3 为迁移票，head 顺序 0031→0032 不可乱）。
- **迁移链预告**：0030 → 0031_deadline_kind（P9-2）→ 0032_parent_reports（P9-3）。
- 投单块见 `docs/tooling/qoder-build-plan.md`（「投」词授权后落盘）。

