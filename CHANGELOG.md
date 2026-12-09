# Changelog

本项目所有值得注意的变更都记录在此文件。
格式参考 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.1.0/)，版本号遵循 [Semantic Versioning](https://semver.org/lang/zh-CN/)。

---

## [Unreleased]

（2026-12-02 v0.9.0 定版后本区清空，后续条目从这里开始累积。）

- **P9-4 诊断题题库检索补位（含后端·零迁移）**（2026-12-09，交付分支 `feat/p9-4-diagnostic-bank-fallback`，基线 `7e0fecf`）：
  `services/diagnosis.py` 在 seed 诊断题为空时按 `topic_id` 检索 `problem_bank` **active** 现成题
  （id asc 确定性取 1 条；voided 不进池），返回题干 + `diagnostic_source=bank` + `bank_item_id` +
  `unaudited`/`blind_verified` 透传；seed 有则 **seed 优先**（source=seed）；双空维持 None **不猜题**；
  bank `answer`/`acceptable_answers_json`/`verify`/`verify_vars_json` **绝不进响应**。
  `api/concepts.py` 前置节点视图扩展来源/标签字段（向后兼容）；`PrerequisiteTree` 来源徽标
  （内置诊断题 / 题库题）+ unaudited / 未二遍提示。**不 AI 生成**（AGENTS §2），P8-40 BFS/掌握度/
  `_diagnostic_text` 零碰，零迁移。验证：后端全量 **1167**（+1）、前端 **218/0**（+1）、`tsc` 0、
  `ruff` 绿、守卫 25；换靶 seed 优先 / voided 过滤各红字节还原；scratch 三场景（内置题/题库题/双空）截图。

- **P9-3 家长周报叙述（含后端·迁移 0032）**（2026-12-09，交付分支 `feat/p9-3-parent-reports`，基线 `1e0570a`；退回修复基于 `8de241b`）：
  新增 `parent_reports` 表（week_start 唯一、narrative、source 固定 `ai`、created_at；业务表 24→25）。
  **退回新口径（决策人 2026-12-09 裁定）**：同 week_start **覆盖更新** narrative/created_at（source 仍 `ai`、
  UNIQUE 保留、不再 409，`IntegrityError` 兜底转 UPDATE）；`GET` 去 `require_parent`（孩子只读可见），
  `POST` 保持门禁；ParentPage 家长区展示不变，DashboardPage 共见区新增「最新家长周报」纯文本卡。
  **内核零模型**：wengu 不生成叙述，叙述不进判分/排期/掌握度/消息盒子（review/recompute/judge/MessageTray diff=0）。
  五处 head 锚点 + seed 闸门 + 迁移/文档守卫同步 0032。验证：后端全量 **1166**（+4）、前端 **217/0**（+4）、
  `tsc` 0、`ruff` 绿、守卫 25；迁移 up/down/up + 表数 25；换靶覆盖分支/POST 门禁各红字节还原；
  scratch 运行态：孩子看板读最新周报 → 家长同周覆盖后旧文被替换。

- **P9-2 作业 deadline 录入 + 临近置顶（含后端·迁移 0031）**（2026-12-09，交付分支 `feat/p9-2-deadline-pin`，基线 `0e85fd8`）：
  `calendar_events.kind` CHECK 放开 `'deadline'`（batch recreate，索引与旧行逐列保留；表数仍 24）；
  `due_queue` 置顶集合 = 临近窗口内 exam ∪ deadline 的学科 union（P8-41 同窗口 N=3、稳定排序、
  subject 空不驱动），**不放宽每日上限**、不改 due_date/排期算法；SchedulePage 新增「作业截止（deadline）」
  固定 kind 录入与事件列表徽标。五处 head 锚点 + seed 闸门 + 迁移/文档守卫同步 0031。
  验证：后端全量 **1162**（+4）、前端 **213/0**（+1）、`tsc` 0、`ruff` 绿、守卫 25；
  迁移 up/down/up 旧行逐列不变（单测 4 行 + 生产副本 0 行）；换靶 kind 校验/置顶集合各红字节还原
  sha `de337289…` / `845559dd…`；scratch 运行态：截止录入 → 队列置顶 → 徽标。

- **P9-1 毕业复活 UI 触发入口（含后端·零迁移）**（2026-12-08，交付分支 `feat/p9-1-revive-entry`，基线 `3177933`）：
  新增 `GET/POST /api/reviews/{mistake_id}/revive`：毕业态错题可「自评不会」或「重做同类题判错」，写入一次答错并
  重开 rung=0 新周期（复用 P8-43 `decide` 毕业例外；不新建错题、作答不入库、答案不外泄）。`system_quiz` 判分仍走
  `judge_answer`，答对（含自评谎报 correct=true）一律 409；未毕业 409；幂等键绑定毕业完成事件 id，重复提交
  回放同一结果、只落一次。MistakeDetailPage 毕业态新增复活卡 + 成功提示；ReviewPage 队列按新排期再现。
  验证：后端全量 **1158**（+4）、前端 **212/0**（+2）、`tsc` 0、`ruff` 绿、守卫 25；换靶毕业态校验 / 幂等重放
  各红字节还原 sha `b3024e6e…`；scratch 隔离实例 CDP 实测四步取证（复活卡 / 同类题 / 成功提示 / 队列再现）。

- **P8-43 U3 毕业/复活复习周期（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-43-graduation-revive`，基线 `f398241`；**PR #129 → main `db66df3`**）：
  毕业态再错 = 复活：`review_policy.decide` 加毕业边界窄分支，重置为 `initial_state()`（rung=0/times_wrong=1/
  尾部连对清零）并产首档排期；普通答错仍不倒退。`replay_review_state` 毕业后仅允许答错，答对仍按数据损坏抛错；
  两类来源（system_quiz/student_self）同为 correct=False 共用同一分支；复活不新建错题、事件只追加。
  验证：后端全量 **1154**（+5）、前端 **210/0**、`tsc` 0、`ruff` 绿、守卫 25；换靶复活分支 / 毕业遇对守卫各红字节还原；
  scratch 实测毕业→复活后 `due` 重现、graduated_total 1→0、active 不变。

- **P8-41 U5 考试日临近→该学科到期复习置顶窄版（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-41-exam-pin-top`，基线 `f92fbc1`；**PR #128 → main `fcfc70f`**）：
  `due_queue` 新增 `_upcoming_exam_subjects`（today..today+3 含端点、kind='exam'、subject 非空），
  命中时以稳定排序把该学科到期项置顶（同组保持原到期升序）；无 subject 考试不驱动，多考试取并集。
  只改展示顺序：due_date/排期/事件/上限零改；exam_today 放宽上限保留。验证：后端全量 **1149**（+2）、
  前端 **210/0**、`tsc` 0、`ruff` 绿、守卫 25；换靶窗口边界 / 置顶全体各红字节还原 sha `83b28e1a…`；
  scratch 实测有考试 [语文,数学] vs 无考试 [数学,语文]。

- **P8-42 U6 消息盒子（前端为主·零迁移）**（2026-12-08，交付分支 `feat/p8-42-message-tray`，基线 `4aa39ab`；**PR #127 → main `972b798`**）：
  新增左下角常驻 `MessageTray`（AppLayout `Affix` bottom-left，番茄钟仍 bottom-right）：折叠/展开聚合
  ①复习逾期 ②今日到期复习 ③今日背诵进度 ④专注剩余（复用番茄 active 的 `remind_below_pct`/`urgent_below_pct`）。
  数据全部复用 `getDashboard()` 与现有 active 端点，**无新端点、无新提醒事实、无排期改动、无打断弹窗**；
  三类全空且折叠时整盒不渲染。验证：前端 **210/0**（+7）、`tsc` 0、`ruff` 绿、守卫 25；后端全量 **1147** 不变
  （diff=0）；换靶逾期聚合分支 / 空态护栏各红字节还原 sha `13b01187…`；scratch 隔离实例 CDP 实测四类条目与左右不重叠。

- **P8-40 U1 前置回溯诊断（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-40-prerequisite-diagnosis`，基线 `6f439ba`；**PR #126 → main `db5b5ad`**）：
  新增只读 `GET /api/knowledge/{topic_id}/prerequisites`：沿 `prerequisite_edges` 迭代 BFS 回溯前置链，
  **默认只回直接前置（depth=1）**，depth/limit 逐层懒加载；visited 集 + 深度上限 5 + 节点上限 50 防环防爆。
  每节点掌握度复用 `review._mastery_for`（已确认 concept 的 min mastery，P8-21 同源，无信号 = 0.0），
  `diagnostic_question` 只透出题干、空/异常不给、答案不外泄；`low_mastery`/`weakest_topic_id` 由后端算。
  前端 `PrerequisiteTree` 挂错题详情与复习页：手动「回溯前置」+ 低掌握度「根可能在这」自动提示，
  点节点再取下一层。零迁移、判分/排期/掌握度公式零碰。验证：后端全量 **1147**（+8）、前端 **203/0**（+5）、
  `tsc` 0、`ruff` 绿、守卫 25；换靶去 visited → 环用例红、`DEFAULT_DEPTH` 1→5 → 默认浅层断言红，字节还原
  sha `33dd6968…`；scratch 隔离实例 CDP 实测两页按钮/提示/逐层展开。

- **P8-29 备份包只读校验 + 恢复步骤链接 + J1 文案（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-29-backup-verify`，基线 `7d2ca06`；**PR #125 → main `da1633e`**）：
  新增 `verify_backup` 与 `GET /api/backup/verify/{name}`：只读校验 zip 完整性、manifest 文件清单
  （size/sha256）与实际条目双向一致、解出数据库核对 alembic head 与表计数；校验前后包 sha256
  必须一致（不重写/不重打包）。备份页恢复文档与 restore.ps1 链接化，J1 写明不含 PIN /
  音频（data/audio）/ 退役缓存，列表行可触发只读校验。打包排除逻辑与恢复脚本零改、migrations
  diff=0。验证：后端全量 **1139**（+1）、前端 **198/0**、`tsc` 0、`ruff` 绿、守卫 25；
  换靶禁表计数比较 → 篡改包测试红、字节还原；P9 audio 断言保持绿。

- **P8-26 知识点覆盖浏览 + I4 版本可见（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-26-knowledge-browse`，基线 `5a06e8f`；**PR #124 → main `6fdffb4`**）：
  新增只读 `GET /api/seed/coverage`：按 学科→年级→册→章 聚合作用域内可见 seed 点，每层给出可见/已覆盖/覆盖率；
  **分母唯一复用 `grade_scope_condition()`**，学科唯一复用 `derive_subject_manifest`（`/api/subjects` 同源）。
  覆盖口径复用 P8-21：attempt（`quiz_topic_id` 或错题主考点，来源限 system_quiz/manual/student_self）+ 已判
  practice_record 即算可见点已覆盖；不新造掌握度公式。I4 只读 `seeds/data/_source.json` 的 pinned
  `upstream_commit` / 日期 / 许可 / `commit_evidence`，**运行时绝不联网检查 GitHub**；文件缺失时优雅降级为版本不可用。
  前端新页 `CoveragePage`：学科 Select（数据来自覆盖响应）+ 年级/册/章层级 + 已覆盖/未覆盖徽标 + unaudited
  数据未审核横幅与逐点徽标；入口经决策人裁定放**孩子组**（`/coverage`），App.tsx 路由经决策人批准作机械连带项纳入。
  验证：后端全量 **1138**（+2）、前端 **195/0**（+3）、`tsc` 0、`ruff` 绿、守卫 25；
  换靶「去掉分母作用域」→ 层级测试红（可见 4≠3）、「版本读取运行时联网」→ 离线守卫红（socket 全封仍 200 的断言被破坏），
  均字节还原；`migrations/`/`models/`/`recompute.py`/`review_policy.py`/`judge/`/P8-21 覆盖率算法 diff=0，
  `_source.json` 响应前后 sha256 不变。

- **P8-23 日历整天顺延窄版（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-23-calendar-defer`，基线 `7b80f44` rebase 至 `742ee70`；**PR #123 → main `7e88094`**）：
  复习日历新增「整天顺延」动作：`POST /api/reviews/defer-day` 把指定日到期的未完成复习计划整体后移 N 天
  （默认 1、允许 1–30）；顺延写 `review_deferred` 追加事件（payload 带 `defer_from` / `defer_days` /
  `defer_to`），到期日由来源事件 `due_on` 叠加顺延事件重放派生（`derive_due_date` / `replay_due_date`），
  幂等键 `review:defer:{schedule}:{date}:{days}` 保证同批次重复请求不产生第二条事件、不多顺一天。
  `review_schedules.due_date` 只是可重算投影；不新增表/列、零迁移；`review_deferred` 不进日历 done 白名单。
  窄版边界：无单条挪日期端点、无手工排期事实来源（D22=C）。前端日历选中日面板加「整天顺延」+ 确认弹窗，
  成功后就地刷新投影。验证：后端全量 **1135**、前端 **192/0**、`tsc` 0、`ruff` 绿、守卫 25；
  换靶「不写事件直接 UPDATE due_date」→ 可重算+幂等两测试红、「幂等键加时间戳」→ 幂等测试红，均字节还原；
  `recompute.py` / `review_policy.py` / `judge/` / `migrations/` diff=0。

- **P8-39 U2-A 上游考点/概念关联引导（含后端·零迁移）**（2026-12-08，交付分支 `feat/p8-39-topic-required-guidance`，基线 `2e08ff6`；**PR #122 → main `eede90c`**）：
  核对页转正确认强制主考点：`promote_draft` 对空/空白 `primary_topic_id` 抛
  `DraftGateError("topic_required")`，仅约束新确认（幂等重试不受影响）；列保持 nullable、
  零迁移、老 NULL 行不回填且照常查询展示。前端主考点未选时「确认入本」禁用并提示；
  suggested_topic 预填；选定考点后该考点细概念默认全选（可增减/清空，不阻断确认），
  无细标签时提示可留空或先新建。验证：后端全量 **1131**（+1）、前端 **191/0**、`tsc` 0、`ruff` 绿、守卫 25；
  换靶删 topic 必填闸 → 无考点转正测试红、字节还原；连带 7 个既有测试夹具适配 legacy NULL。

- **P8-27 U4 申诉改判入口（含后端·零迁移）**（2026-12-07，交付分支 `feat/p8-27-appeal-entry`，基线 `86cc066`；**PR #121 → main `7009b47`**）：
  错题详情新增 `POST /api/mistakes/{mistake_id}/appeal`，复用既有
  `append_user_decision(action="appealed", verdict="wrong")` 追加决策版本 + `grading:{id}:v{n}`
  事实事件，不改判分结论、错题状态、标签与复习排期；已作废错题 409。孩子/家长均可在详情页
  「申诉改判」按钮提交理由；看板 `appeal_count` 记版本数、`appealed_gradings` 按 grading DISTINCT，
  同题重复申诉不二次累加。验证：后端全量 **1130**（+2）、前端 **190/0**、`tsc` 0、`ruff` 绿、守卫 25；
  换靶 DISTINCT→普通 count 两测试同红后字节还原；judge/append_user_decision/掌握度/排期 diff=0。

- **P8-38 语文挖空默写（前端打印链·零后端·零迁移）**（2026-12-07，交付分支 `feat/p8-38-chinese-cloze-dictation`，基线 `ed0480c` rebase 至 `a5b36d6`；**PR #120 → main `6f66e50`**）：
  `kind=passage` 默写卷出挖空版——打印模板 `buildPrintRows` 增 kind/cloze/clozeMissing，仅 passage 且上句非空时印「上句 + 加高留空行」默下句，非 passage 保持原默写形态；挂音频听写卷仍不出 prompt/挖空（定案⑥）。**定案⑤红线守住**：SheetItem/孩子可达 API/打印 HTML 无 answer（源码守卫 `assert print.includes(".answer")==false`），缺上句的 passage 不出挖空并卷尾如实报告。纯前端、后端改动=0、零迁移。施工方自检发现并修复新增静态断言初版把 `\b` 误写成退格控制符导致恒绿、改为字面 `.includes(".answer")` 复验有牙。

- **P8-37 英语双向互译 + 纯标准库词形归一（收编 P8-16；零迁移）**（2026-12-07，交付分支 `feat/p8-37-english-lemma-bidirectional`，基线 `ed0480c`；**PR #119 → main `0242156`**）：
  候选抽词加纯标准库词形归一（规则 + 手工例外 ran→run/went→go + 保护词），runs/ran/running 合并为 run
  计数；英语复习卡片支持看英默中/看中默英两方向（中文侧仅屏幕展示，打印卷保持无 answer），answer 以
  「；」并列多义；context 例句展示；P6-7 词卡结构复用零改。requirements.txt diff=0。验证：后端全量
  **1128**、前端 **186/0**、`tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1–3 各单独见红后字节还原；词卡与依赖
  零 diff；DoD 截图（scratch 隔离实例）并入人工验收六单并一。残留：无词典规则有边界（making→mak 等不做
  e 恢复），确定性不抛错；P8-16 词卡展示部分作废。

- **P8-36 背诵分科数据模型 + tab 骨架 + 数理化通用形态（含迁移 0030）**（2026-12-07，交付分支 `feat/p8-36-recitation-kind-tabs`，基线 `5316938`；**PR #118 → main `5b66aec`**）：
  `recitation_items` 加 `kind`（word/phrase/passage/formula/concept，NULL=未分类）与 `context` 例句；
  迁移 0030 只加列不新增表（表数 24、head=0030_recitation_kind_context）。创建/更新透传并做 kind
  白名单校验；孩子到期复习与家长维护改**学科分 tab**、按 kind 显示形态（公式「看公式」/概念「看定义」）
  与例句；家长维护可填形态/例句；数理化 formula/concept 均可入默写卷。自评二档/rung/判分/排期零改动。
  验证：后端全量 **1124**、前端 **182/0**、`tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1–4 各单独见红后
  字节还原；迁移 up/down/up 实录；迁移前生产库备份 `.backups/p836-wengu-pre0030.db`（sha256
  `18701cbd…`）。DoD 截图（scratch 隔离实例）并入人工验收六单并一。残留：tab 含「全部」；默写挖空版
  归 P8-38；kind 无按科默认值。

- **P8-35 导入/录入 tab 化 + 说明提示词进产品（纯前端为主 + audio 首启）**（2026-12-07，交付分支 `feat/p8-35-import-tabs`，基线 `7096ebd`；**PR #117 → main `064fe5a`**）：
  错题入库页两入口落成真 Tabs：批量导入（产品内可复制「使用说明 + 提示词 v4」+ 粘贴 JSON + 监听目录）与
  家长手填（原表单行为零变化）。提示词以内嵌生成常量承载（`src/lib/transcribeHelp.ts`），新守卫
  `transcribeHelp.test.ts` 按模板两锚点逐字比对，改模板未同步 UI 即红；运行时绝不 fetch docs。
  收编 P8-15 剩余范围：`main.py` 首启创建 `data/audio/`（与 dictation_audio 同源），备份断言「audio
  不进包」（P9 红线）。验证：后端全量 **1121**、前端 **180/0**、`tsc` 0、`ruff` 绿、守卫 25；
  蕴含靶 1–4 各单独见红后字节还原；DoD 两张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。
  后端改动仅 main.py 一处 mkdir + 测试；不碰通道契约/校验器/迁移。残留：说明按模板原文展示含 Markdown
  记号，复制内容与模板逐字一致。

- **P8-34 错题入库 list（含后端·迁移 0029）**（2026-12-07，交付分支 `feat/p8-34-intake-unified-list`，基线 `7cf421b`；**PR #116 → main `3f118b6`**）：
  `/import`+`/intake` 两菜单合并为「错题入库」：草稿队列（途径/状态/时间列 + 学科/关键词/状态/途径/
  起止日期筛选）与顶部导入/手填入口容器；`/import` 重定向统一页。`import_batches` 加 `entry_kind`
  （'agent'|'manual'，NULL 旧行按 agent）：手填路径写 manual、监听/粘贴/文件写 agent；迁移 0029
  只加列不新增表（表数仍 24，head=0029_import_entry_kind）。promote 转正闸门与 /mistakes 零改动。
  验证：后端全量 **1120**、前端 **177/0**、`tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1–5 各单独见红后字节
  还原；迁移 up/down/up 实录；迁移前生产库备份 `.backups/p834-wengu-pre0029.db`
  （sha256 `5c5ee670…`）。DoD 截图（scratch 隔离实例）并入人工验收六单并一。残留：tab 内容暂内嵌
  既有 ImportPage（P8-35 拆分）；去重命中旧批保留首见途径。

- **P8-19 课表按学期日期区间制 + period 16 + copy 端点 + 两消费点（迁移 0028）**（2026-12-06，交付分支 `feat/p8-19-timetable-term-range`，基线 `70ddca7`；**已合并 PR #115 → main `e7d1c2e`**）：
  `timetable_slots` 加学期区间 `date_start`/`date_end`（NOT NULL），UNIQUE 改为
  (weekday, period, date_start)，period CHECK 1–12→1–16；迁移 `0028_timetable_term_range` 以
  batch_alter_table(recreate="always") 两趟重建（不新增表，表数仍 24；旧行保留并取 1970 哨兵）。
  `GET /api/timetable?date=` 只返回该日生效课表；新增 `POST /api/timetable/copy`（整学期 / 周复制，
  冲突跳过不覆盖）；备份随表带出新列。前端 SchedulePage 按今天取课表、表单带学期区间、period 16、
  copy 两模式与结果提示。无 feature flag（D16=B）。验证：后端全量 **1116**、前端 **174/0**、
  `tsc` 0、`ruff` 绿、守卫 25、docs_current_state 13（head 锚点三处同步 0028）；蕴含靶 1–7 各单独
  见红后字节还原；迁移 up/down/up 实录（24 表、旧行保留、约束集合核对）；DoD 截图（scratch 隔离实例）
  并入人工验收六单并一。连带：`seed-vocab` head 闸门前移 0028；`test_review_calendar_api`/
  `test_subject_source` 的课表夹具补学期区间。残留：旧行升级后需家长重录学期；周复制按周一为界；
  回退遇跨学期同节并存需先删重复行。

- **P8-22 套卷持久实体（不存题面·完成写事件）+ 孩子选套 + 家长组卷（含后端·迁移 0027）**（2026-12-06，交付分支 `feat/p8-22-paper-entity`，rebase 基线 `0722da8`；**已合并 PR #114 → main `7f798c9`**）：
  新增 `papers` 七字段（+id，name/subject/topic_id/seed/count/status/published_at），**不存题面**（按 topic_id+seed+count 确定性重放）、**不存完成计数**（完成写 `paper_completed` 事件、idempotency_key=paper_completed:{id}）；孩子 `/api/papers?subject=` 选套、家长 `/papers-admin` 组卷（门控）。D33=A：`dictation_sheets` 零改动、默写卷/套卷双向不混入。迁移 `0027_papers`（down_revision=0026、可重入、回退可逆）：业务表 23→24、head=0027，`test_migrations` 三断言同步。验证：`test_paper_api` 5 用例、后端全量 **1112**、前端 **167/0**、`tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1–8 各见红后字节还原；迁移 up/down/up 实录；同批 rebase 补回 STATUS 三处 Alembic head 锚点。残留：孩子端仅查看卷面、作答提交复用既有考核链路；套卷完成不自动排复习。
- **P8-24 番茄钟中断事件 + tick 可配 + 时长现算/服务端校验 + 分档配色（D30=B 零迁移）**（2026-12-06，交付分支 `feat/p8-24-pomodoro-interrupt`，基线 `36c3e20`；**已合并 PR #113 → main `da20db9`**）：
  放弃轮次现在写 `pomodoro_abandoned` 事件（`actual_seconds` 服务端现算并 cap planned_minutes、
  idempotency_key 防重放 `created=False`）；完成/放弃时长按 `started_at` 服务端校验，超差 409 拒绝
  不重算（容差 5 分钟＝最低记账粒度）；看板从事件派生中断率，仅家长解锁后展示；`app-config` 新增
  `pomodoro_tick_seconds ∈ {1,5,15,60}`（默认 60）与配色阈值 50/20（热加载、字面守卫），前端计时按
  tick 刷新、剩余三档信息色、到点仅提示**不自动提交**。验证：后端全量 **1106**、前端 **167/0**、
  `tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1–7 各单独见红后字节还原、靶 8 迁移 diff 空；无 ended_at 列、
  session 表零变；DoD 五张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。白名单扩展
  `test_pomodoro_sessions.py` + `DashboardPage.tsx`（经决策人裁定，待审核方追认）。残留：校验容差 5
  分钟、提前完成仍以客户端上报为准（≤已用时+5 分钟）；tick=60 时倒计时按分钟跳变。

- **P8-18 背诵到期队列单元优先排序（收窄版；零迁移·零数据变更）**（2026-12-06，交付分支 `feat/p8-18-due-unit-order`，基线 `fd6182a`；**PR #112 → main `af1fff5`**）：
  `due_items` 排序键改为 `(unit 为空, unit 数值感知自然序, scheduled_next or date.min, item.id)`：有单元
  聚组排前（Unit 2 < Unit 10，非字典序）、NULL 排最后（现网全 NULL 保持原 id 序、无破坏性变更）、单元内
  按到期日与 id。`is_due` 判定、排期写入与 `due_total` 零改动，仅展示顺序变；零迁移、无 backfill、unit
  列/索引零碰。验证：`test_recitations_api` 并入 5 条排序用例（Unit 1/Unit 2×2/Unit 10/NULL + 跨单元
  到期日；先断言 scheduled_next 与 due_total、再断言新序），本文件 12/12；后端全量 **1098**、前端
  **163/0**（零前端改动）、`tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1/2/3/4 各单独见红后字节还原，靶 5 由
  migrations diff 空证明；DoD 两张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。残留：
  全 NULL 旧数据行为不变；同单元同到期回退 id；无数字单元按 casefold 文本自然位序。

- **P8-25 看板总—分可展开学科表**（2026-12-06，交付分支 `feat/p8-25-dashboard-subject-table`，基线 `ebb0429`；**已合并 PR #111 → main `bc6a32b`**）：
  看板「各科错题」由每科一卡网格改为**一张可展开学科表**（学科/收录/已掌握/未掌握/掌握率/操作），
  行尾「展开/收起」+「错题本」行内按钮（原深链跳转保留）。展开行为单开手风琴，内容 = **按
  `concept.subject` 前端过滤既有 `concepts`** 后复用 ConceptTable 展示该科知识点掌握度，无该科概念给空态。
  行 data 仍取 `getDashboard().subjects`，零学科字面数组；K3 三窗口与其余指标零改动。
  **偏差（经决策人 AskUserQuestion 裁定）**：卡面原写「零后端改动」且称 ConceptMasteryView 已带
  subject，实读两处视图均无 subject；裁定允许最小后端补 `subject: str | None`（复用同函数已加载的
  category→KnowledgeSeed.subject 映射，无新查询/聚合/参数/迁移），故 `wengu-api/**` 有 4 文件 diff，
  待审核方追认。验证：前端 **163/0**（160+3）、`tsc` 0、后端全量 **1097**、`ruff` 绿、守卫 25；
  presentation 连带 sub 101→99 / compact-sm 68→70 / SimpleGrid 4→3；蕴含靶 1/2/3 各单独见红后字节
  还原，靶 4 由 `wengu-api` diff 门禁证明（仅授权 3 文件）；DoD 三张 headless CDP 截图（scratch 隔离
  实例）并入人工验收六单并一。残留：category 解析不到的 concept 无 subject、不进任何学科展开行；
  展开沿用后端 concepts 弱项排序、不新增分页。

- **P8-30 白名单入 API（eligible manifest 派生；含后端改动；零迁移）**（2026-12-06，交付分支 `feat/p8-30-eligible-api`，基线 `8fe025a`；**PR #110 → main `af160c6`**（squash；交付 `f12e9f5`；CI 三 job 全绿 api 4m42s / web 32s / transcribe 7s，日志实取 api **1097 passed in 260.57s**、web **160/0**））：
  三处学科硬编码白名单收编到 `/api/subjects` 动态派生。`SubjectItem` 新增 `local_seed_eligible`
  （= manifest 含 `SOURCE_SEED`，原 `LocalSeedPage.SUBJECTS=["语文","化学"]` 的旧假设被"上游已收录"
  推翻，按决策人裁定以 manifest 为准）与 `vocab_import_eligible`（= entry 的 `sources` 非空）；
  `MEMORY_SUBJECTS`/`SUBJECT_LADDERS` 删除，复习阶梯改 `ladder_for(subject, subjects)` 由调用方传 manifest
  派生集合（数学类 MATH_LADDER、其余含科学为 MEMORY_LADDER），`recitation_import` 校验改
  `valid_subject_names`，**道法归并为道德与法治**（不再作独立学科）。第四处后端硬编码 `LOCAL_SUBJECTS`
  同步收编（装载器按上游 seed 学科、创建/列表按 manifest、导出脚本按上游 topics 派生）。前端
  LocalSeedPage/ParentPage 两处镜像删除，改吃 `useEligibleSubjects(...)`；`LocalTopicCreatePayload.subject`
  收宽为 string。验证：`test_subject_source` 增 eligible 三源字面断言并把前端硬编码普查白名单翻转为空集；
  `test_review_policy` 增道法归并/科学阶梯；`test_recitation_import` 增科学纳入+道法归并落库；
  `test_local_seed` 补上游夹具并验证派生闸门；`test_local_namespace` 断言两模块无 `LOCAL_SUBJECTS`；
  前端新增 `localSeedPage.test.ts`（新建）+ subjects eligible 用例；后端全量 **1097**、前端 **160/0**、
  `tsc` 0、`ruff` 绿、守卫 25；蕴含靶 1/2/3/4 各单独见红后字节还原；DoD 两张 headless CDP 截图
  （scratch 隔离实例）并入人工验收六单并一。残留：仅 SOURCE_LOCAL 的学科不计 local eligible（manifest
  派生边界）；道法别名仅在导入侧归并。

- **P8-21 练习效果聚合（每知识点 + 每学科两维；含后端改动；零迁移）**（2026-12-06，交付分支 `feat/p8-21-practice-stats`，基线 `7cb2b68`；**PR #109 → main `341d905`**（squash；交付 `94c58f3`；CI 三 job 全绿 api 4m43s / web 28s / transcribe 6s，日志实取 api **1095 passed in 257.62s**、web **156/0**））：
  新增只读聚合端点 `GET /api/practice/stats`（`subject`/`topic_id`/`days` 可选）。**D27=A**：客观判分
  （`source ∈ {system_quiz, manual}`）与自评（`source=student_self`，含 formula_fallback 降级行）正确率
  **分两列不混算**；**D20=B** 覆盖率分母 = `grade_scope_condition()` 作用域内可见知识点集（非全量），
  covered = 已产生作答的知识点键 ∩ 可见集；**D19=A** 正确率仅反映已作答（practice_records
  `is_correct IS NULL` 未判行跳过、不入分母；空白作答本就不建 attempt）。attempts 知识点键 = 事件 payload
  `quiz_topic_id` → 回退 `Mistake.primary_topic_id`；formula_fallback 归属**实读判分链路**：降级行
  `source=student_self`、事件 payload 带 `"formula_fallback": true`（review.py:1142-47/1164/1168-1180），
  故计入自评列 + `fallback` 计数。practice_records 计入「已答 / 练习（加练）」与覆盖率、**不混入两列正确率**
  （无 source 列、无法可靠分客观/自评）。前端 RecordsPage 顶部新增「练习效果聚合」卡（`useSubjects` 学科
  筛选；学科×6 列 / 知识点×6 列：已答、客观正确率、自评正确率、练习（加练）、覆盖率；反虚假精确注记）。
  验证：`test_practice_stats_api.py` **新建**（盘上原无）：可见集作用域 1/2、coverage 字面 1.0/0.0、客观
  {2,1}/自评 {1,1}/练习 {2,2}/已答 5/fallback 1、未判行不入分母、topic 两行、`?subject=` 收窄、只读计数
  不变；后端全量 **1095**、前端 **156/0**、`tsc` 0、`ruff` 绿、守卫 25、presentation sm157/sub101/
  compact-sm68（预纳入）；蕴含靶 1/2/3 各单独见红后字节还原；DoD 两张 headless CDP 截图（scratch 隔离
  实例）并入人工验收六单并一。残留：「每套卷」维度等 P8-22；加练正确率单列不拆客观/自评。

- **P8-20 练习记录学科过滤 + 搜索（含后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-20-records-subject-search`，基线 `7782311`；**PR #108 → main `d47c74d`**（squash；交付 `22156e5`；CI 三 job 全绿 api 6m6s / web 21s / transcribe 6s，日志实取 api **1094 passed in 339.31s**、web **155/0**））：
  attempts/practice_records 无 subject 列，学科改**三路 SQL 派生**（scalar 子查询 + COALESCE）：attempts
  `mistake→primary_topic→seed` 优先于 `problem_bank`；practice `topic→seed` 优先于 `problem_bank`；三路全空
  NULL 显「未分科」、**过滤时绝不丢行**（D18=A）。两列表加 `subject`/`q`；practice 的 q SQL ilike + 通配符
  转义；attempts 无 problem_text 列，q 按**列表实际展示口径**（题库正文→事件 payload 运行时题面→当前版本
  题干）内存对齐、total 按筛后重算。前端两表各加学科 Select（useSubjects）+ 关键词搜索 + 学科列（未分科灰
  徽标），导出沿用筛选。验证：`test_attempts_api.py` 新建（盘上原无）：4/2/1/0 字面钉死 + 优先级 + 未分科
  不丢 + q 展示口径 + `%` 字面；practice 新增同族用例；后端全量 **1094**、前端 **155/0**、`tsc` 0、`ruff` 绿、
  守卫 25、presentation compact-sm 66→68（预纳入）；蕴含表靶 1/2/3/4 各单独见红后字节还原；DoD 三张 headless
  CDP 截图（scratch 隔离实例）并入人工验收六单并一。残留：attempts q 为内存对齐（total/分页筛后重算）；
  未命中派生行按学科筛选时被排除。

- **P8-33 复习考核队列学科筛选（含后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-33-review-due-subject`，基线 `9e833ec`；**PR #107 → main `42a5e4d`**（squash；交付 `2cb67a0`；CI 三 job 全绿 api 5m23s / web 19s / transcribe 7s，日志实取 api **1092 passed in 295.68s**、web **154/0**））：
  复习队列此前无学科维度（Mistake 无 subject 列，subject 为派生值）。R1 `due_queue` 加 keyword-only
  `subject`；`DueReview.subject` 由 `_resolve_subject` 权威派生（problem_bank→category seed→hint；
  **self_eval/redo 无 quiz 也覆盖**）；筛后 `due_total = len(筛后 items)` **重算**（替换无法 where subject
  的全局 SQL count，杜绝 items 筛了而 due_total 仍全局）；R2 端点加 `subject` Query + `DueReviewItem.subject`；
  R3 前端 `getDueReviews(today, subject)` + ReviewPage「按学科筛选」Select（useSubjects）。**纯筛选**：不改
  排期（用例断言筛前后 rung/due_date 不变）/掌握度/每日上限；**进度分母仍全局**（筛选时另取未筛 due_total，
  实测「到期 1 道 / 今日任务 0/2」）。验证：改动限 services/review.py + api/reviews.py；`test_reviews_api.py`
  **16/16**（新用例 2/1/1/0 字面钉死 + 无 quiz 派生命中 + 排期不变）；前端 `node --test` **154/0**、`tsc` 0、
  `ruff` 全仓绿、守卫 25、presentation 零变动；蕴含表靶 1/2/3/5 各单独见红后字节还原、靶 4 只读证明；
  DoD 两张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。残留：未命中派生的题 subject 为空、
  按学科筛时排除；到期查询改全量取回+内存筛（家庭量级可接受）。

- **P8-32 背诵 due 分科参数（含后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-32-recitation-due-subject`，基线 `ed6a0b7`；**PR #106 → main `5ffd637`**（squash；交付 `dedf554`；CI 三 job 全绿 api 5m55s / web 29s / transcribe 6s，日志实取 api **1091 passed in 325.73s**、web **151/0**））：
  `/api/recitations/due` 此前无学科参数。R1 端点加 `subject`（max_length 80）透传；R2 `due_items` 按
  `RecitationItem.subject` 等值过滤（due_total 按筛后计；零迁移、`list_recitations` 零碰）；R3 前端
  `getDueRecitations(today, subject)`；R4 孩子页到期复习「按学科筛选」Select（useSubjects）→ 收窄卡片流。
  **纯筛选边界**：不改排期/掌握度/任何写入；进度 goal 仍全局 `recitation_limit`（筛选后仍 0/5），
  「今日到期 N 条」显示筛后数。验证：后端改动面严格限于 recitations.py + services/recitation.py；
  `test_recitations_api.py` **11/11**（due 用例 3/2/1/0 字面钉死）；前端 `node --test` **151/0**、`tsc` 0、
  `ruff` 全仓绿、守卫 25、presentation 零变动；蕴含表靶 1/2/3 各单独见红后字节还原；DoD 两张 headless CDP
  截图（scratch 隔离实例）并入人工验收六单并一。

- **P8-17 学科筛选控件落地（4 页；R5 按裁定收窄；纯前端；零后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-17-subject-filters`，基线 `68dcf1b`；**PR #105 → main `2f67133`**（squash；交付 `9294890`；CI 三 job 全绿 api 5m25s / web 23s / transcribe 7s，日志实取 api **1090 passed in 297.48s**、web **150/0**））：
  D29/B4 纯筛选模式：R1 BankPage 手填「学科（筛选考点）」Select→CategoryPicker subject（**入库 payload
  无 subject、仍 topic_id**，第 53 次裁定延伸）；R2 MistakesPage「按学科筛选」URL 真源（writeSubject）+
  主考点同步收窄；R3 SchedulePage 同时收窄 slots/events；R4 ReviewCalendarPage 收窄 planned/events 与格内
  计数。**R5 按盘上收窄（经决策人裁定）**：DueReviewItem 无 subject（卡面引用 types.ts:184 实为
  QuizQuestionView.subject），本票不做、另登记 P8-33（含后端 subject）；ReviewCalendarDone 无 subject，
  done 照实不筛。机械连带（经裁定）：P8-3 接线普查随 MistakesPage 转传更新（8 实例、透传 7）；presentation
  零变动。验证：`wengu-api/**` diff 全空、全量 **1090** 不变；前端 `node --test` **150/0**（146+4）、`tsc` 0、
  `ruff` 全仓绿、守卫 25；蕴含表靶 1/1b/2/3/4/5 各单独见红后字节还原；DoD 四张 headless CDP 截图（scratch
  隔离实例）并入人工验收六单并一。残留：默认列表偏科根治归 P8-26；筛选控件观感人工验收。

- **P8-14 悬浮操作区（操作列 sticky）+ 番茄钟全局浮层（纯前端；零后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-14-sticky-pomodoro-global`，基线 `53e548b`；**PR #104 → main `97cea32`**（squash；交付 `3f37f3b`；CI 三 job 全绿 api 3m54s / web 32s / transcribe 16s，日志实取 api **1090 passed in 214.97s**、web **146/0**））：
  按 D10=A/D11=A 落地：R1 五个已表格化列表页（Bank/Mistakes/Records 双表/Intake/Parent 双表）操作列
  `position: sticky; right: 0`（只操作区、非整条头部；运行态计算样式实测 `sticky/0px`）；R2 PomodoroTimer
  自 ReviewPage 局部挂载迁至 AppLayout 全局 `Affix` 浮层（右下角可展开/收起，任何页可开；ReviewPage 零
  残留；跨页进行中经 active 端点保持，实测「非复习页开始 → 切看板 → 仍计时」）；R3 大字档 × sticky 挤压
  并入人工验收（D10=A 明示不列靶）；R4 零后端零迁移（active 端点已跨页，组件本身零改动）。**机械连带
  （预先纳入）**：presentation 分布表 sm 155→156、compact-xs 2→3；四个既有列头测试的 Td 计数随 sticky
  属性更新（保持列头增删的牙）。验证：`wengu-api/**` diff 全空、全量 **1090** 不变；前端 `node --test`
  **146/0**（143+3）、`tsc` 0、`ruff` 全仓绿、守卫 25；蕴含表靶 2/3/4/5 各单独见红后字节还原、靶 1/6 零
  diff 证明；DoD7 三张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。残留：760px 窄视口
  verify 徽标被裁（观感）；全局浮层默认收起。

- **P8-13 家长维护归位：背诵手填/灌库/组卷迁 ParentPage（纯前端 UI 搬迁；零迁移；零后端门禁改动）**（2026-12-05，交付分支 `feat/p8-13-parent-maintenance`，基线 `d5d400f`；**PR #103 → main `d8b19ae`**（squash；交付 `0702e48`；CI 三 job 全绿 api 5m4s / web 24s / transcribe 6s，日志实取 api **1090 passed in 277.38s**、web **143/0**））：
  背诵维护此前与孩子复习混在 RecitationsPage。按 D09=A 与决策人 **A 三区**裁定：R1 ParentPage 扩为三区
  （`unlocked` 三元式门控内）——背诵维护（手填/批量导入/候选抽词/条目状态/条目表 20 页+学科筛选）、默写卷
  （组卷/回录/sheets 学科筛选）、练习记录清理（现状保留）；R2 RecitationsPage 仅留到期复习自评卡片流
  （due 卡片 + 记得/没记住 + 词卡，A 形态护栏），维护函数与 UI 零残留；R3 迁移完整性（不重复不丢失，
  结构断言双向）；R4 后端零改动（require_parent 门禁已在）；R5 列表规范随迁；R6 presentation 预先纳入：
  分布表**零变动**、SimpleGrid 落点 RecitationsPage→ParentPage（机械连带）；R7 TICKETS 4866 已于出卡提交
  `d5d400f` 纠正（P8-13/14 移出含迁移列表）。**白名单 9→10 裁定**：`test_subject_source.py` 数组映射随迁
  （RecitationsPage:[66] → ParentPage:[56]，数组内容未变），经决策人 AskUserQuestion 裁定、待审核方确认入
  留痕（§7 第 32 条）。验证：`wengu-api/**` 除该守卫映射外 diff 全空、**1090** 全绿（首轮唯一红即该守卫、
  更新后复跑）；前端 `node --test` **143/0**（recitationsPage 6→2 + parentPage 5 新）、`tsc` 0、`ruff` 全仓绿、
  守卫 25；蕴含表靶 1/2/3/4 各单独见红后字节还原、靶 5/6 零 diff 证明、靶 7 盘上行证明；DoD9 五张 headless
  CDP 截图（scratch 隔离实例）并入人工验收六单并一。**守卫自检**：靶 2 首轮未红（调用点同名掩蔽函数删除，
  子串陷阱第四次）→ 改函数定义形态断言后红。残留：家长区纵向较长观感人工验收；SeedVocabPanel 灌库随迁。

- **P8-12 背诵列表（P1/RecitationsPage）+ 默写卷按学科（P8）落地（含后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-12-recitation-dictation-list`，基线 `b3b5ac4`；**PR #102 → main `cbeebbc`**（squash；交付 `0fdf181`；CI 三 job 全绿 api 5m42s / web 25s / transcribe 8s，日志实取 api **1090 passed in 315.21s**、web **142/0**））：
  背诵页四区块此前：条目表 limit 200 一次取、无分页/学科筛选；默写卷列表无学科参数（P1/P8）。
  按 `docs/frontend-list-spec.md` §六 P8-12 + 决策人裁定 **A 形态**落地：R1 后端 `list_dictation_sheets` +
  `list_sheets` 加 `subject`（sheet.subject 等值、与 status AND）+ 用例（命中/不命中/组合）；R2 前端
  `listDictationSheets(status, subject)` + 默写卷区学科筛选（useSubjects）；R3 背诵条目管理表 `PAGE_SIZE=20`
  字面 + Pagination + limit/offset（组卷选择池改由独立 activePool 供给，组卷功能零丢失）+ 学科筛选；
  R4 **A 形态护栏**：到期复习卡片流与「记得/没记住」自评原样保留（禁表格化）；R5 已选态沿用
  （selectedWords + 「入库选中的 N 个词」+「清空勾选」）；R6 空态双态；R7 `presentation.test.ts`
  **预先纳入白名单且零变动**（未新增 size=，分布表原样绿、零删显示）。**白名单 12+1 裁定**：
  `test_subject_source.py` 行号机械连带（65→66，数组内容未变），经决策人 AskUserQuestion 裁定、待审核方
  确认入留痕（§7 第 32 条）。验证：后端全量 `pytest -q` **1090**（1088+2）、前端 `node --test` **142/0**
  （136+6）、`tsc` 0、`ruff` 全仓绿、守卫 25；蕴含表靶 1–7 各单独见红后字节还原；DoD10 十张 headless CDP
  截图（scratch 隔离实例）并入人工验收六单并一。**守卫自检**：靶 5 首轮未红（「没记住」在说明文案同字样）
  → 改按钮结构断言后红。残留：条目表与 sheets 筛选为独立状态（未联动）。

- **P8-11 错题本（N1/MistakesPage）+ 练习记录（S3/RecordsPage）列表化落地（纯前端；零后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-11-mistakes-records-list`，基线 `7780081`；**PR #101 → main `61c3cab`**（squash；交付 `af41cc1`；CI 三 job 全绿 api 4m49s / web 16s / transcribe 9s，日志实取 api **1088 passed in 264.06s**、web **136/0**））：
  两页此前均为卡片流（N1 无列头；S3 双列表无列头、无导出）。按 `docs/frontend-list-spec.md` §六 P8-11
  落地：R1 N1 卡片→表格行 + 六列头（`LIST_COLUMNS` 同源、排序键 id 倒序、题干显式 md），20/页 + Pagination
  保持；R2 N1「导出当前筛选全部」CSV（200/页拉全量、UTF-8 BOM/CRLF 客户端下载）+ PII Alert
  「导出含全部题目与作答全文，请勿上传到任何外部服务。」，**保留「导出打印」PDF 跳转（两按钮并存）**；
  R3 S3 attempts（五列，**不摆作答空列**，表下保留「作答不入库（考核只记对错）」说明）与 practice（六列含
  作答）双列表表格化 + 分组合并保留 + 各加 CSV 导出+PII；R4 未判态回归（`CorrectnessBadge` null→「未判」
  结构断言、answer_text 不摆空列）；R5 空态双态；R6 零后端零迁移。**白名单 8→9 裁定**：`presentation.test.ts`
  分布表机械连带（sm 148→155、sub 103→100、compact-sm 63→66、md 7→9（题干 md wrap）、其余五档不变、
  零删显示内容），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。验证：后端零改动
  （`wengu-api/**` diff 全空，全量 **1088** 不变）、前端 `node --test` **136/0**（126+10）、`tsc` 0、`ruff`
  全仓绿、守卫 25；蕴含表靶 1/2/3/4a/4b/5/6 各单独见红后字节还原、靶 7 零后端 diff 证明；DoD9 七张
  headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。**守卫自检**：靶 5 首轮未红（「未判」在 CSV
  助手同字样）→ 改 null 分支内结构正则后红。残留：列宽未设提示（观感人工验收）；attempts 无筛选故空态单态。

- **P8-10 核对列表（M2/IntakePage）落地 + 后端补 subject/q（含后端改动；零迁移）**（2026-12-05，交付分支 `feat/p8-10-intake-list-subject-q`，基线 `2da5610`；**PR #100 → main `7aa15c8`**（squash；交付 `5630e53`；CI 三 job 全绿 api 4m23s / web 27s / transcribe 7s，日志实取 api **1088 passed in 242.76s**、web **126/0**））：
  核对页此前是 50 条封顶卡片流（无 Pagination、无学科/关键词筛选）。按 `docs/frontend-list-spec.md`
  §六 P8-10 + 决策人裁定 **A 双层**落地：R1 后端 `list_intake_drafts`+`list_drafts` 加 `subject`
  （normalized.subject 等值）与 `q`（normalized.problem_text ilike、通配符转义；`json_extract` 只读查询，
  **不改 normalized 存储**）+ 集成用例（subject/q 命中、大小写、`%`/`_` 字面、subject+q、q+status 组合）；
  R2 前端 `IntakeDraftFilters.subject/q` + 学科 Select + 关键词搜索框（与 CategoryPicker 考点筛选并存）；
  R3 表格队列 + 五列头（草稿/学科/题目（卷面原文）/出处/操作），点行展开 **保留 题目｜错答｜正答
  三列并排回显** 与完整确认表单（核对功能零丢失）；R4 `PAGE_SIZE=20` 字面 + **补 Pagination**；
  R5 空态双态（「没有匹配的草稿」/「还没有待核对草稿」）；R6 不做导出（M2 不在 D08 三页）；R7 规范 §2.5
  IntakePage 行纠正为「20/页，有 Pagination」。**白名单 11→12 裁定**：`presentation.test.ts` 分布表机械
  连带（sm 145→148、xs 27→28、compact-sm 60→63、其余六档不变、零删显示内容），经决策人 AskUserQuestion
  裁定、待审核方确认入留痕（§7 第 32 条）。**盘上备注**：卡面⑤「无 *intake* 测试文件」失实——既有
  `tests/integration/test_intake_api.py`（新用例并入）与 `test_imports_api.py`。验证：后端全量
  `pytest -q` **1088**（1087+1）、前端 `node --test` **126/0**（121+5）、`tsc` 0、`ruff` 全仓绿、守卫 25；
  蕴含表靶 1–7 各单独见红后字节还原；DoD9 五张 headless CDP 截图（scratch 隔离实例）并入人工验收
  六单并一。残留：展开内容较高（全表单）观感人工验收；`q` 仅题干全文。

- **P8-9 题库列表（H1/BankPage）落地 + 后端补 q 关键词（含后端改动；零迁移）**（2026-12-04，交付分支 `feat/p8-9-bank-list-q`，基线 `21191cc`；**PR #99 → main `7434396`**（squash；交付 `ccb633b`；CI 三 job 全绿 api 5m55s / web 28s / transcribe 8s，日志实取 api **1087 passed in 329.06s**、web **121/0**））：
  题库页此前是 200 条封顶卡片流（无列头/分页/关键词搜索/导出）。按 `docs/frontend-list-spec.md` §六
  P8-9 落地：R1 后端 `GET /api/bank/items` 加 `q`（`problem_text` ilike、`%`/`_` 转义按字面、与 status/
  topic_id/subject AND 并存）＋集成用例（命中/不命中/大小写/与 status·topic_id 组合/通配符按字面）；
  R2 前端 `BankItemFilters.q` + `listBankItems` 传参 + 题目关键词搜索框（Enter/搜索提交，与考点筛选
  并存不替换）；R3 卡片流 → 表格行 + 七列头（`LIST_COLUMNS` 字面集合、表头与单元格同源、列宽提示、
  排序键 id 倒序注释），题干/选项/标准答案/verify 徽标/状态/行尾编辑·作废全保留；R4 `PAGE_SIZE=20`
  字面 + Pagination + limit/offset（移除一次性 limit 200）；R5「导出当前筛选全部」按当前筛选（含 q）
  分页拉全量 → CSV（UTF-8 BOM/CRLF）客户端下载，旁置 PII Alert「导出含全部题目与作答全文，请勿上传到
  任何外部服务。」与 `BackupPage.tsx:125` 同口径；R6 空态双态（有筛选/搜索「没有匹配的题目」/ 无
  「还没有题目」）。**白名单 9→10 裁定**：`presentation.test.ts` 分布表机械连带（sm 141→145、sub 106→103、
  xs 24→27、compact-sm 57→60、其余五档不变、零删显示内容），经决策人 AskUserQuestion 裁定、待审核方
  确认入留痕（§7 第 32 条）。验证：后端全量 `pytest -q` **1087**（1086+1 新用例）、前端 `node --test`
  **121/0**（116+5）、`tsc` 0、`ruff` 全仓绿、守卫 25（EOL 6+docs 13+subject 6）；蕴含表靶 1–7 各单独
  见红后字节还原；DoD9 四张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一。残留：列宽为
  百分比启发式、长题干行高较高；`q` 只查题干全文（考点名走 CategoryPicker）。

- **P8-8 列表规范设计票：新增 `docs/frontend-list-spec.md`（G5 规范票；纯文档；零代码零迁移零后端改动）**（2026-12-04，交付分支 `feat/p8-8-list-spec`，基线 `790cc6c`；**PR #98 → main `c8438c2`**（squash；交付 `b4fa84d`；CI 三 job 全绿 api 6m0s / web 21s / transcribe 6s，日志实取 api **1086 passed in 329.24s**、web **116/0**））：
  六页列表（H1 题库 / M2 核对 / N1 错题本 / P1 背诵 / P8 默写卷 / S3 练习记录）形态不统一、分页散落
  （50/20/200/无分页并存）、无空态/未判态口径（G5）。按 D07=A 一次定规范：新文档
  `docs/frontend-list-spec.md`（与 frontend-typography.md 并列的呈现真源，不另立字号/行高），七维度
  逐维给「应然值 + 现状差异（实读）+ 落地票验法」——列头 / 行高 / 操作列（sticky 只操作区 D10=A）/
  空态 / 分页（D08=C 统一 20/页、打印域豁免）/ 已选反馈 / 未判态（`is_correct` NULL 显式「未判」）；
  两坑写进规范（组卷行 `answer_text` 恒 NULL 不摆空列；`is_correct` 可 NULL）；D08=C 三页（错题本 /
  题库 / 练习记录）「导出当前筛选全部」+ PII 提醒与 `BackupPage.tsx:125` 同口径；六页覆盖清单含
  H1/M2/N1/P1/P8/S3 实读矩阵与落地 6 张票拆分建议（P8-9…12 + P8-13 + P8-14）。**盘上备注**：H1 题库
  后端 `GET /api/bank/items` 缺 `q` 关键词参数（落地票 P8-9 补），M2 缺 `subject/q`（落地票 P8-10 补）。
  验证：零代码改动（`src/**`、`wengu-api/**` diff 全空）、后端全量 **1086**、前端 **116/0**、`tsc` 0、
  `ruff` 全仓绿、EOL 6 + docs 13 不受牵连。残留：规范可执行性与落地切分靠人工评审（靶 1/2/4 人工、
  靶 3 文档内判据直查）。

- **P8-31 大字档字号随 scale 放大修复（P8-4 回归 T5；纯前端；零迁移零后端改动）**（2026-12-04，交付分支 `feat/p8-31-fontscale-fontsize`，基线 `e29d8a6`；**PR #97 → main `852e689`**（squash；交付 `ebccb79`；CI 三 job 全绿 api 6m24s / web 28s / transcribe 7s，日志实取 api **1086 passed in 354.28s**、web **116/0**））：
  P8-4 引入的回归：`theme.fontSizes` 写裸 px，Mantine 对自定义档按字面输出、不吃 `--mantine-scale`——
  大字档下间距/圆角照常放大而字号纹丝不动（§7 第 39 条，T5 六单并一运行时实测）。R1 六档改
  **`calc(<px> * var(--mantine-scale))`**（未选 rem 形态：calc 直接以 px 锚定，正常档不受根字号影响）；
  R2 正常档计算字号逐档 **13/16/18/14/20/24px 不变**；R3 大字档每档 = 正常档 ×1.25；R4 守卫双层：
  `typography.test.ts` 静态改版（逐档钉 calc 形态字面 + 禁裸 px，取代原 px 字面钉死），CDP 运行时探针
  （正常/大字档逐档计算字号比值 = 1.25，真实 Text 16→20px）；R5 三处自述对齐（theme.ts 注释 /
  frontend-typography.md §一§四 / 本条目 + P8-4 条目勘误注）。验证：后端零改动（`wengu-api/**` diff 全空，
  全量 **1086** 不变）、前端 `node --test` **116/0**（条数不变，原 fontSizes 字面测试改写）、`tsc` 0、
  `ruff` 全仓绿、EOL 6 + docs 13；蕴含表靶 1/2 静态各 RED→GREEN（字节还原）、靶 3/4 运行时红演示
  （注入裸 px → 比值恒 1.0；注入 17px → 正常档断言红），靶 5 零改动面 diff 证明。残留：calc 形态依赖
  `--mantine-scale` 在 :root 定义；小数计算值（16.25/17.5/22.5px）观感并入人工验收。

- **P8-6 导航命名三改 + 家长组加「设置」+ 家长区页壳与清空按钮落位（纯前端；零迁移零后端改动）**（2026-12-04，**PR #96 → main `0ab9e8d`**（squash；交付 `2602e6e` + 审核方折入 `1e2e4ca`；基线 `2250df2`；CI 三 job 全绿 api 5m41s / web 22s / transcribe 7s））：
  导航三处旧名与破局点（"导入/核对/学科 seed"语义过窄、家长功能无独立收口页）一并处理。R1 `lib/nav.ts`
  label 三改（导入→**错题导入**、核对→**错题入库核对**、学科 seed→**自建知识点**），家长组追加
  `{/setup, 设置}` 与 `{/parent, 家长区}`（NAV 12→14：9 孩子 + 5 家长），孩子组顺序不动；R2 新路由 `/parent`
  + `pages/ParentPage.tsx`：标题「家长区」+ 说明文案（维护功能集中于此，背诵维护/组卷等随 P8-13 迁入），
  **未解锁显示「需家长解锁」提示、不渲染操作区**（`unlocked` 门控）；首个落位功能 = 清空练习记录——按钮、
  确认弹窗、`clearPractice` 调用链自 RecordsPage **整体迁移**，成功后显示已清空条数；P8-5 过渡态撤销，
  RecordsPage 回归纯展示；R3 设置入口仅加 NAV 项，AppLayout `completed === false` 横幅逻辑一字未动；
  R4 守卫：`nav.test` 14/9/5 + 家长组 to 五项 + label 全表逐字钉死，`presentation.test` 分布表**实取重钉**
  （sm 139→141、xs 24→24「−1+1」、其余七档不变、总数 345→347），`recordsPage.test.ts` 改写为 RecordsPage
  三关键字零命中 + ParentPage 三件套/门控/反反转（P8-5 补强形态）+ /parent 路由静态断言（保名未改名）。
  实现备注：未解锁提示用三元式渲染以保反反转断言字面，操作区仍为 `{unlocked && (` 门控。验证：后端零改动
  （`wengu-api/**` diff 全空，全量 **1086** 不变）、前端 `node --test` **116/0**（113 + nav 1 + recordsPage 2）、
  `tsc` 0、`ruff` 全仓绿、EOL 6 + docs 守卫 13 全绿；蕴含表靶 1/2/3/4a/4b/5 各 RED→GREEN（字节还原）、
  靶 6 零改动面 diff 证明。DoD8 五张 headless CDP 截图（scratch 隔离实例，非真机）并入人工验收六单并一。
  残留：家长区页在 P8-13 前内容单薄；清空按钮不再以列表空态置灰（空表清空为无害 no-op）。

- **P8-5 破坏性端点门禁：三 DELETE 挂 require_parent + 删 /api/attempts 清空端点 + 守卫（后端为主；零迁移）**（2026-12-04，**PR #95 → main `b385a8a`**（squash；交付 `c4bb175` + 审核方折入 `ea5ea3b`；基线 `09ca9a4`；CI 三 job 全绿 api 5m59s / web 21s / transcribe 8s）：
  三个破坏性端点此前无 `require_parent`（孩子可直接清空加练/作答明细）。本票 D04=A：R1 `DELETE /api/practice`
  与 `DELETE /api/practice-records` 挂 `require_parent`（未解锁 403）；R2 删 `DELETE /api/attempts` 端点 +
  `AttemptClearResponse` 模型 + `clear_attempts` 函数（**不删 attempts 表与数据**，「被复习排期引用的行保留」
  逻辑随端点退役消失，排期外键约束仍由 DB 层保护）；R3 前端 RecordsPage「清空练习记录」按钮与确认弹窗
  引入 `useParentSession` 仅解锁渲染（P8-6 完整落位的过渡态）；R4 新守卫
  `tests/unit/test_destructive_endpoints.py`（破坏性端点静态普查：未挂门禁 DELETE == 孩子区白名单
  {原题图移除}；两端点 403 存在性；`/api/attempts` 405 不存在）。**盘上修正两处**：① 删端点后
  `DELETE /api/attempts` 实际 **405**（GET /api/attempts 仍在，卡面写 404 是照「整条路径不存在」想的）；
  ② 卡面「三测试文件解锁夹具连带」实为 test_mistakes_api 已默认解锁（零改动）、test_practice_api 补
  `unlock=True`、test_reviews_api 的 `test_clear_attempts_keeps_review_bound_and_rebuilds_paper_rows` 随端点
  退役删除（replayed/重建行为由 test_formula_fallback_api 覆盖）。验证：全量 `pytest -q` **1086**
  （1084 − 1 删测试 + 3 新守卫）、`ruff` 全仓绿、前端 `node --test` **113/0**（112 + 1）、`tsc` 绿；
  蕴含表靶 1/3/4/5 各 RED→GREEN（字节还原）、靶 2/6 diff/断言证明。残留：`/api/practice-records` 别名端点
  挂门禁保留（防外部直接调用）；清空进 P8-6 家长页完整落位。
  **审核方折入（2026-12-04）**：验收通过——全量 1086 分块闭合、换靶四枚中靶 IV 抓出recordsPage.test.ts 断言漏口（`indexOf < indexOf` 在 -1 时恒真），折入补强存在性 + 反反转断言；记**第 55 次审核方卡面缺陷**（405 未实读 + 连带判定失准，§7 第 36 条）；image 删除端点裁定留孩子区（版本追加可追溯）；别名端点保留、reviews 用例删除均接受。

- **P8-4 排版规范表 + 基准字号 + 大字档 1.25 + 绝对 px 清零 + 普查守卫改版（纯前端；零迁移零后端改动）**（2026-12-03，**PR #94 → main `366da20c`**（squash；交付 `956e2c5`；基线 `666f17c`；CI 三 job 全绿 api 5m0s / web 26s / transcribe 8s）：
  全站此前无基准字号（Mantine 默认 xs12/sm14/md16），题干 14px 与背诵条目 20px 跨页不一致（T1/T2），
  大字档 1.15 不足、绝对 px 不随档缩放、开关本身 compact-xs（T3）。本票按 D21=A 落地：R1
  `theme.fontSizes` 设 `xs13/sm16/md18/sub14/lg20/xl24`（新增自定义档 `sub`，Mantine 自动生成
  `--mantine-font-size-sub`），题干渲染处（ReviewPage 原题重做 / QuizQuestionCard / ExplanationSlot /
  RecordsPage）显式 `size="md"`；R2 大字档 `resolveFontScale` 1.15→**1.25**；R3 屏显绝对 px 3 处改 rem
  （ImportPage 12→0.75rem、ReviewCalendarPage 10×2→0.65rem），打印域豁免不动；R4 `presentation.test`
  的「341 总数断言」改版为**各档分布字面表**，新增 `typography.test.ts`（fontSizes 字面 / 屏显 px 普查==0 /
  题干 md）；R5 compact-xs 18 处审计：16 处主 CTA→`compact-sm`、2 处次要切换保留（VocabCard 展开释义、
  RecitationsPage 取消回录）；R6 关键提示 `size="xs"`（说明/提示/警告）→`sub`，106 处改、24 处保留
  （徽标/时间戳/序号/数字单元格）；R7 新文档 `docs/frontend-typography.md`（七档表 + 打印域豁免 +
  绝对 px 禁令）。**连带项（必改清单枚举之外，均限 size/compact/px/theme 变更行，以 diff 为准）**：
  R6 xs→sub 波及约 24 文件（AppLayout/ParentGate/PomodoroTimer/ScheduleBrief/SeedVocabPanel/VocabCard/
  BankPage/DashboardPage/IntakePage/LocalSeedPage/MistakesPage/…）。验证：后端零改动（`wengu-api/**` diff
  全空，全量 1084 不变）、前端 `node --test` **112/0**（109 + 3）、`tsc` 绿；蕴含表靶 1–5 各 RED→GREEN
  （字节还原），靶 4（341 残留）/靶 6（打印域）由 diff 证明。残留：全局抬升字号致固定布局观感变化、
  `sub` 自定义档依赖 Mantine 升级行为、暖/深色下可读性——均靠三档截图人工验收。
  **勘误（P8-31，2026-12-04）**：本票 `theme.fontSizes` 裸 px 使字号未随 `--mantine-scale` 放大
  （间距/圆角照常放大），「大字档 1.25」当时对字号不成立（§7 第 39 条）；P8-31 已改
  `calc(px * var(--mantine-scale))` 修复，守卫从 px 字面升级为静态形态 + 运行时探针双层。

- **P8-3 CategoryPicker 一次修全站：subject 透传 + 副标题消歧 + 收窄默认集（纯前端；零迁移零后端改动）**（2026-12-03，**PR #93 → main `03c3ffac`**（squash；交付 `88c836f` + 审核方折入 `66f73ab`；基线 `36ea40d`；CI 三 job 全绿 api 6m07s / web 22s / transcribe 9s）：
  核对页主考点此前不按草稿学科过滤、空输入整页化学（B1），下拉项信息不足（B2）。本票 R1 `CategoryPicker`
  增可选 `subject?: string` prop，透传 `searchTopics(query, limit, subject)`；R2 label 改为
  新纯函数 `lib/topicLabel.ts`（`名称 · 学科 · 年级/册`：10–16 纯数字加「册」后缀、1–9 显示「N 年级」、
  文本原文透传、空省略段、semester 附于 grade 后）；R3 `limit` prop 默认 20→50 收窄默认集；R4
  `nothingFoundMessage` 按有无关键词双态（无输入「该学科暂无知识点」/有关键词「没有匹配的知识点」）。
  接线**随盘上裁定**（决策人 AskUserQuestion，待审核方确认）：8 实例中 5 处透传 subject（BankPage 详情/
  编辑、IntakePage、MistakeDetailPage 主考点/细标签），3 处不传（BankPage 手填/筛选、MistakesPage，
  各加注释指回 P8-17——卡面「7 传 1 不传」盘上实读有误，手填表单与已入库筛选区均无学科状态）。
  新增 `tests/topicLabel.test.ts`（5 条）+ `tests/categoryPicker.test.ts`（5 条静态守卫：透传/limit50/双态/
  5传3不传普查/MistakesPage 指回）。验证：后端零改动（`wengu-api/**` diff 全空，全量 1084 不变）、
  前端 `node --test` **109/0**（99 + 10）、`tsc --noEmit` 绿；蕴含表靶 1–6 各 RED→GREEN（字节还原）。
  残留：空输入默认集仍按后端 `(subject,id)` 排序（化学开头由副标题可视化但顺序未改，通览归 P8-26）；
  搜索型选择器无分页（P8-26）；BankPage 筛选清空时回退全学科（预期）。
  **审核方折入（2026-12-03）**：接线裁定「7/1→5/3」经复核追认（手填 subject 由后端按考点回填、无绑定约束，盘上 `bank_import.py:218` 证实）并记**第 53 次卡面缺陷**（接线分布未实读，§7 第 35 条）；semester 直接拼接与 grade 0/17+ 原文透传批准；前端 109/0、tsc 0、ruff 绿、后端 diff 0、CR 普查 383/0；换靶两枚新靶（formatGrade 文本分支返 null / 删 MistakesPage P8-17 注释）各自见红后字节还原。

- **P8-7 日历硬事件投影 + 计划行学科/题干 + /review?date= 参数面（消费 P8-1 口径；零迁移零后端改动面外）**（2026-12-03，**PR #92 → main `65b3157`**（squash；交付 `d847bed` + 审核方折入 `5cd8295`；基线 `cc14eb1`；CI 三 job 全绿 api 6m04s / web 24s / transcribe 6s）：
  考试日放宽复习上限此前在日历上「看不见」。本票：R1 `build_calendar` 增硬事件投影（`CalendarDay.events`，
  `{title,kind,subject}` **不含 note**——备注可含个人信息）；R2 计划行 `CalendarPlanned` 增
  `subject`/`problem_text`（学科复用 `services.subjects.subject_for_topic`+`load_topics` 唯一口径，
  映射不到 → `None` 前端显示「未分科」；题干取当前版本、服务端 `truncate_problem_text` 截断 ≤60 字，
  >60 取前 59 字 + `…`）；R3 前端日历格事件徽标（exam 红/competition 黄/leave 灰/other 蓝，
  有 leave 的日期「N 道」标灰）、选中日详情卡列事件（标题+学科无 note）、计划行学科徽标 + 题干截断；
  R4 `ReviewPage` 经 `useSearchParams` 读 `date`，纯函数 `lib/reviewDate.ts` 解析校验（非法/空/越界年
  回今天），透传 `getDueReviews`/`getDueRecitations`，非今日页头显示投影提示，日历「去复习」改
  `navigate(/review?date=<选中日>)`。新守卫 `tests/unit/test_calendar_projection.py`（5 条：截断两侧字面
  60/61、唯一映射来源、事件投影 + note 隐私、未分科 None、题干截断）与 `tests/reviewDate.test.ts`
  （5 条：parseReviewDate 合法/非法 + 去复习 URL 含 date= + 透传 + 投影提示条件）。**连带项（卡面必改清单
  漏列，如实上报）**：`wengu-web/src/api/types.ts`（响应模型新字段须同步前端类型）、
  `wengu-web/tests/presentation.test.ts`（新增 size= 声明使 P7-1 普查 332→341，机械计数漂移）；
  `endpoints.ts` 卡面写「透传 today」实为**已支持**（`getDueReviews`/`getDueRecitations` 均已有 today 参数），
  零改动。验证：全量 `pytest -q` **1084 passed**（1079 + 5）、`ruff check --no-cache .` 全仓绿、
  前端 `node --test` **99/0**（94 + 5）、`tsc --noEmit` 绿、`test_repo_eol.py` 6 passed、docs 守卫 13；
  蕴含表靶 1–7 各 RED→GREEN（字节还原）。残留：done 侧仍全量扫 9 类事件；历史日期 `exam_today` 反映
  「该日有无 exam」而非当年放宽结果（投影不重放）；`?date=` 越界由后端 422 兜底。
  **审核方折入（2026-12-03）**：三处连带项确认 = **第 52 次卡面缺陷**（必改清单漏连带第四次复发，
  §7 第 34 条），卡面必改清单已修订（去 endpoints.ts、加 types.ts / presentation.test.ts）；
  截断标记"59+U+2026=总长 60"与"未挂考点/未分科"文案并存均批准追认（§7 第 34 条）；
  `fontSize:10` 第三处绝对 px 加进 P8-4 清零清单；换靶三枚新靶各自见红后字节还原；
  DoD8 四张截图与 P7-1 十三项、P8-2 DoD5 三单并一人工验收。

- **P8-2 前端学科收编（消费 P8-1 契约；零迁移零后端改动）**（2026-12-03，**PR #91 → main `a6c8106`**（squash；交付 `aa9198f` + 审核方折入 `a3d7427`；基线 `e340d69`；CI 三 job 全绿 api 5m49s / web 19s / transcribe 9s）：
  前端学科清单此前 5 处写死/自由文本（ImportPage / SetupPage 数组、RecitationsPage 手填 TextInput、
  SchedulePage 科目与日历事件 TextInput）。本票按 P8-1 契约把它们统一收编到 `GET /api/subjects`：
  新增 `listSubjects()` + `SubjectInfo`/`SubjectsResponse` 类型、纯函数 `toSubjectOptions()`（字典序派生）
  与 `useSubjects()` hook，5 处一律改 Select/展示消费该 hook。守卫 `test_subject_source.py` 前端普查
  由「登记 4 处数组」翻转为「通用学科字面数组零命中、2 处后端白名单镜像豁免」
  （`BACKEND_WHITELIST_ARRAYS`）；前端新增 `tests/subjects.test.ts`（Select 数据源 = mock `/api/subjects`
  派生，靶：改回硬编码 → 红）。**口径随盘上裁定两处（决策人 AskUserQuestion，待审核方确认）**：
  ① R2「TSV 补第 10 科（科学）」作废——科学仅小学内容（grade 1–6，无初中 7–9），
  `docs/templates/topics_junior.tsv` 保持 9 科（= seed 全部初中学科）不补，「9 vs 10」作作用域差异
  （初中转录目录 vs 全学段 /api/subjects）记录不修；② R1「7 处一律 /api/subjects」收窄为「5 处通用清单」，
  LocalSeedPage（`LOCAL_SUBJECTS` 语文/化学）与 RecitationsPage IMPORT（`MEMORY_SUBJECTS` 背诵导入白名单）
  两处后端白名单本票不动、留待 §7 第 32 条欠账统一收编。验证：后端零改动（`wengu-api/app/**` diff 全空）、
  全量 `pytest -q` **1079 passed**（P8-1 基线不变，仅守卫断言翻转）、`ruff check --no-cache .` 全仓绿、
  前端 `node --test` **94/0**（92 + 新增 2）、`tsc --noEmit` 绿；靶 1/3 各 RED→GREEN（字节还原）。
  残留：LocalSeedPage / RecitationsPage IMPORT 两处白名单仍硬编码（等后续票）；BankPage 本就动态、
  无需改动（卡面「7 处/7 文件」计数有误）。
  **审核方折入（2026-12-03）**：卡体按裁定就地修订并记**第 51 次卡面缺陷**（§7 第 33 条）；
  两处裁定经复核追认（科学 grade 1–6 逐科统计证实）；白名单入 API 登记为 **P8-30**；
  J3 退役缓存 104 文件已可回收清理并在 `backup-restore.md` 加清理记录。

- **P8-1 学科清单单一真源·后端（读接口 + 受控校验 + 守卫；零迁移零新依赖零前端改动）**（2026-12-03，**PR #90 → main `89db54f`**（squash；交付 `46c4fdd`；基线 `origin/main` `4c97890` 实取复核）：
  学科清单此前在 7 处各自写死/自由文本，且 TSV 9 科 vs seed 10 科。本票按 D01=A 立**单一真源**：
  R1 新增 `GET /api/subjects`（孩子可读免 PIN）返回 `{subjects:[{name,topic_count,in_scope_count,
  sources}],derived_at}`，`derive_subject_manifest()` 动态派生 = `knowledge_seed` 实际学科 ∪
  `source='local'` 自建 ∪ 词表覆盖「英语」，`name` 字典序、`sources ⊆ {seed,local,vocab}`、
  作用域计数复用从 `api/seed.py` 抽取的 `grade_scope_condition()`（同一把尺，仅抽取不改语义）。
  R2 受控校验：`create_item`（背诵）与课表/日历事件 `subject` 写入必须 ∈ 真源集合，否则 422
  `subject_not_in_source`（校验集合与 R1 同一函数派生，禁止第二份清单）；历史行不回填不归一。
  R3 新守卫 `tests/unit/test_subject_source.py`：三源并集 + 存在性（防空集恒真）、插第 11 科立即出现
  （证明无硬编码）、写入拒绝、历史自由文本行不动、作用域边界字面 9/16、前端 4 处学科字面数组登记
  （P8-2 合并后翻转为零命中）。零迁移（head `0026_recitation_source`、23 表）、零新依赖、
  `wengu-web/**` / `migrations/**` / `requirements.txt` diff 全空。验证：全量 `pytest -q`
  **1079 passed in 649.55s**（1073 + 6）、`ruff check --no-cache .` 全仓绿、前端 `node --test` **92/0**、
  `test_repo_eol.py` 6 passed。残留：真源含 vocab 覆盖 ⇒ 英语恒在（D01 并集口径必然结果，记录不修）；
  `sources` 字段供 UI 标注自建/词表来源。

- **P5-23 部署指引禁令扫描面扩到 agent-ops.md 与 DEPLOY.md（纯守卫；零生产代码、零迁移、零新依赖、零前端改动、零部署指引正文改动）**（2026-12-02，**PR #89 → main `1890a4f`**，squash；交付 `89957c3` + 审核方 R2 空档自证折入 `84042e7`）：
  新增 `GUIDANCE_SCOPE_DOCS = (*MANAGED_DEPLOY_DOCS, "docs/deploy/agent-ops.md", "DEPLOY.md")`（四份部署
  指引的超集），把"旧指引值必须等于派生现行版本"与"未来式锁标签句禁令"两条检查从
  `test_managed_deploy_guidance_has_tag_self_check` 的 `MANAGED_DEPLOY_DOCS` 循环移出，放进新测试
  `test_tag_guidance_rules_hold_across_guidance_scope()` 遍历四份——覆盖面由超集接管，不重复也不留空档。
  新测试自带防空集三件（恰四份且逐字含两新面 / 与 `HISTORY_EXEMPT_PATHS` 无交集 / 每份先断非空且
  >200 字符）与 R4 反向对照（派生现行版本放行、`v0.8.0` 拒绝）。**不扩 `MANAGED_DEPLOY_DOCS`**：它另牵动
  Docker 安装命令相等与版本段自查两条规则，扩它会误红 `agent-ops.md`（此错误做法做成 DoD 靶）。验证：
  守卫文件 **13 passed**（12 → 13）、全量 `pytest -q` **1073 passed**（1072 + 1）、`ruff check --no-cache .`
  全仓绿、静态 8 + EOL 6 不受牵连、前端零改动 `node --test` **92/0**；7 靶各自 RED→GREEN（字节还原
  SHA-256 一致），错误做法靶（把 `agent-ops.md` 塞进 `MANAGED_DEPLOY_DOCS`）令
  `test_docker_install_command_matches_from_zero` 红。四份部署指引正文（`DEPLOY.md` / `from-zero.md` /
  `docker.md` / `agent-ops.md`）零改动、零迁移。残留：扫描面清单式（新增第五份仍需手工入面）；只禁
  `现在请跟 \`vX.Y.Z\`` 与 `等 \`vX.Y\` 打出来` 两种句式。
- **P5-22 发布现状对账 v0.9.0 + 文档当前态守卫改为从 CHANGELOG 派生现行版本（纯文档 + 一个测试文件；零生产代码、零迁移、零新依赖、零前端改动）**（2026-12-02，**PR #88 → main `0efacdfe`**，squash；交付 `6dbb5a2` + 审核方事实修正折入 `18c7756`）：
  v0.9.0 发布后 `docs/deploy/from-zero.md` 与 STATUS 头部仍写"现行 v0.8.0"，且被
  `test_docs_current_state.py` 用字面量钉死，导致"改文档必红守卫、改守卫要动测试"。本票把
  现行版本改为**自派生**：`current_release()` 从 `CHANGELOG.md` 取自上而下第一个
  `## [x.y.z] - YYYY-MM-DD` 小节（存在性断言 + 紧跟 `## [Unreleased]` 的位置断言）；
  `from-zero.md` 现行段与 STATUS 头部「现行已发布标签」分句都断派生值；现行标签句的提交号
  只做 **7–40 位十六进制格式断言**（CHANGELOG 无 SHA，写错真实值仍绿——兜底 = STATUS §7
  第 29/30 条纪律 + 审核方服务端复核，**守卫不保证发布事实正确**）；旧指引禁令扩面为
  "凡 `现在请跟` 必须等于派生现行版本"（原只抓 `v0.[1-7]`，`v0.8.0` 漏网）；STATUS 三处
  v0.7.0 历史句只断"恰 3 行 + 含 `9bbcb6b`"，删掉对 v0.8.0 版本/提交号/日期的硬编码；
  元守卫禁止"写死版本字面断言 / 恢复发布三元组 / `current` 赋常量"三种形态，并断言派生函数
  必须有调用点（防空转死派生）。文档翻正：from-zero 现行标签 → `v0.9.0` → `94b9a45`
  （annotated tag 对象 `d4f2dd8`）、GitHub Release 已发布（2026-12-02，id `465662934`）；
  STATUS 头部快照行 Release 状态与基线行现行句同步；STATUS §7 追加第 30 条（发布不再需要
  改守卫）。验证：文档守卫 **12 passed**（新增 3 条）、12 靶全部 RED→GREEN（每条靶各自见红，
  字节还原 SHA-256 一致）、2 条反向对照（合法十六进制提交号 / "现在请跟"派生版本）保持绿；
  后端全量 **1072 passed**（1069 基线 + 3）；`ruff check --no-cache .` 全仓绿；EOL 6 +
  部署脚本静态守卫 8 不受牵连；前端零改动 `node --test` **92/0**。残余：日期与提交号不派生
  （只格式断言），写错真实值守卫抓不到；派生取"第一个小节"，并列最新时取第一个、不做语义
  比较；`v0.7.0` / `v0.8.0` 无定版小节的历史漂移保留在 `[0.9.0]` 内，不追改。

## [0.9.0] - 2026-12-02

> 定版说明：定版提交 `94b9a45`（annotated tag `v0.9.0` → tag 对象 `d4f2dd8`；
> 首次打标签在 `cc9437b`／tag 对象 `0c9835c`，经决策人授权后重打，经过见
> `docs/STATUS.md` §7 第 29 条）。Alembic head
> `0026_recitation_source`、业务表 23 张——从 `v0.8.0` 升级为**零迁移**，起服时
> `alembic upgrade head` 为 no-op（已真仓真库实证）。质量：后端 **1069 passed**、
> 前端 `node --test` **92 tests / 0 fail**、`ruff check --no-cache .` 全仓绿、
> main 分支推送 CI 全绿。
> 历史漂移如实记：`v0.7.0`（2026-11-17，tag→`9bbcb6b`）与 `v0.8.0`（2026-11-30，
> tag→`afe4907`）当时**未做定版小节**，其条目一并落在本节，本次不追改拆分；
> 自本节起，发布必须同步做定版小节。

### Added

- **P4-7 部署脚本假失败根治：PS 5.1 stderr 合并 + 旧 pip 读 UTF-8 无 BOM requirements（只改两份根目录启动脚本 + 一个纯文本静态守卫 + 五处文档；零生产代码、零迁移、零新依赖、零前端改动）**（2026-12-01，**PR #87 → main `762f6fb`**，squash，交付 `9a883e1`；基线 `c405805`）：
  `deploy-local.ps1` / `run-trial.ps1` 各自内联 `Invoke-NativeText`（照仓内
  `scripts/remote-check.ps1` 样板四步：存旧值 → 临时 `$ErrorActionPreference = "Continue"` →
  `try` 内执行并只取 `$LASTEXITCODE` → `finally` 还原），把 pip / `npm install` /
  `npm run build` / `alembic upgrade head` 六处前台调用全部接入（`Start-Process` 后台起服不套）；
  `deploy-local.ps1` 在首次 pip 前自设 `$env:PYTHONUTF8 = "1"` 并给 pip 加
  `--disable-pip-version-check`（均为字面值；未加 `pip install -U pip`，未动
  `requirements.txt` 一字）；`run-trial.ps1` 按定案不设 `PYTHONUTF8`（反向断言钉住）。
  参数面（`-Rebuild` / `-Stop` / `-Install`）、端口（8000 / 5173）、URL、数据目录提示、
  "已有 dist 免 Node"分支与四条中文失败文案全部原样。新增纯文本静态守卫
  `wengu-api/tests/unit/test_deploy_scripts_static.py`（8 条，只读文本与字节，绝不执行
  PowerShell），14 个变异靶全部 RED→GREEN、字节还原 SHA-256 一致。
  验证：后端全量 **1069 passed in 512.04s**（1061 基线 + 8）；`ruff check --no-cache .` 全仓绿；
  迁移/EOL/文档当前态/部署脚本静态守卫合计 **23 passed**；前端零改动 `node --test` **92/0**。
  真机验收（施工方，独立副本 + 新建 venv，日志存仓库外）：Run1 全流程（venv → pip 50 包 →
  跳过构建 → 空库 alembic 升至 `0026_recitation_source` → 清理旧 8000 → 起服）`SCRIPT_RC=0`、
  `/health` HTTP 200；`-Stop` 停服并释放端口；Run2 幂等重跑 RC=0、health 200；Run3 把 Node
  移出 PATH（`node_found=False`、`npm_found=False`）仍 RC=0、health 200；单独复验
  `pip_LASTEXITCODE=0`、`alembic_LASTEXITCODE=0`。**假失败因果复现（旧脚本副本 + `2>&1`
  捕获对照）按卡面留给审核方**，施工方不把"现在能跑"写成因果结论。实测残留：`PYTHONUTF8=1`
  下 pip/alembic 的中文输出经 PowerShell 5.1 管道按 GBK 解码**呈乱码**（退出码与功能不受影响；
  父会话可先 `[Console]::OutputEncoding=[Text.Encoding]::UTF8`，helper 内对齐编码留另票）；
  `--disable-pip-version-check` 同时掩盖 pip 升级提醒属有意取舍；对方机器"agent 临时 PATH 的
  node/npm"仍未复现、本票不做适配。`git grep -n "2>&1" -- "*.ps1"` 命中 5 行（remote-check
  样板 1 + 两脚本 helper 各 2），无新增"吞错不查码"用法。**卡面与盘上不符三处已上报**：
  基线实为 `c405805`（P7-1 留痕后）、§7 现最大编号 27（新条实取 28）、前端基线已 92 而非 75。

- **P7-1 界面呈现适配：配色三档（含护眼暖白）+ 字号两档 + 大屏断点（纯前端；零迁移、零新依赖、零后端改动、零 API 契约改动）**（2026-12-01，**PR #86 → main `c69e6be`**，squash；交付 `9bc23fa` + 审核方漏口折入 `ee95859`；基线 `0f7657e`）：
  顶栏配色改**三态分段按钮**（浅色 / 护眼暖白 / 深色）。暖档**不新增第三种 Mantine scheme**——
  `colorScheme` 仍取 `light`，以 `<html data-wengu-warm="true">` 叠加新文件 `src/warm.css`
  （在 `main.tsx` 中排在 `@mantine/core/styles.css` 之后导入），**只覆盖**三个变量：
  `--mantine-color-body #f7f2e7`、`--mantine-color-text #26211a`、
  `--mantine-color-default-border #d9d0bd`；语义色板（blue/teal/red/green）与卷面红绿逐字不动
  （浏览器实测变量值不变）。两存储键正交：Mantine 内置键仍只写 `light|dark`，暖旗标走
  独立键 `wengu-warm-value`；呈现偏好只进 localStorage，**不进 app-config/数据库/日志**；
  防闪白内联脚本同批预设 `data-wengu-warm`（只接受合法枚举）。字号两档：正常档**逐字等于现状**
  （不设 scale、不改 fontSizes），大字档走全局 `--mantine-scale` 字面 **1.15**（键
  `wengu-font-scale-value`），332 处 `size=` 声明一处未改。全站唯一 Container 按
  `resolveContainerSize(viewportWidth)` 四档取值（`<768 sm / 768–1279 md / 1280–1599 lg /
  ≥1600 xl`，相邻两侧 767/768、1279/1280、1599/1600 字面断言），7 处 `SimpleGrid cols`
  （4 个文件）补 `lg/xl` 档；打印视图对暖档豁免（永远白纸深字），`print.css` 既有 hex 与
  `@media print` 白底逐字未改，注释点明 `styles.css` 即第三方 `@mantine/core/styles.css`。
  后端零改动：施工方全量 **1061 passed in 591.08s**、审核方 `--collect-only` 实取 **1061 collected**；
  前端 `node --test` **92 tests / 0 fail**（P6-7 基线 75 + 新增 17，合并后 main 复跑同数）、
  `tsc --noEmit` exit 0 零输出、`vite build` exit 0（产出 index-*.js 990.58kB / index-*.css 236.37kB）；
  施工方 13 个变异探针全部 RED→GREEN（12 有牙靶 + 1 条后端配置键白名单探针，字节还原 SHA-256 一致）；
  审核方 5 探针换靶 4 红 **1 绿**——漏口靶（`toPresentationMode` 优先级翻转不响）由折入 commit
  `ee95859` 补两条断言封住并复跑变红；PR #86 CI 三 job 全绿（api 5m41s / web 15s / transcribe 11s）。
  人工验收（截图 17 张存仓库外 `p71-shots/`，不随仓库提交）：三档各一张（暖档 body 实测
  rgb(247,242,231)、正文不蓝）；大字档下看板/背诵页/打印预览各一张（scale=1.15 生效、无页面级
  横向溢出、打印预览仍为白纸深字）；CDP 精确视口 360/412 无溢出（表格横向滚动在自带容器内）、
  1600/2560 Container 均封顶 1320px 居中且指标卡到 5 列；暖档刷新属性先行不闪白、分段按钮
  选中态正确、三切往返回原点、切回正常档 `--mantine-scale` 属性被移除。残留：断点表为可调口径
  （未测屏幕分布，调表须同步改断言）；`--mantine-scale` 等比放大同时影响间距/圆角，compact
  控件观感待真机试用；暖档仅叠加在 light、深色下不生效（正交的必然代价，另票可议）；
  打印与屏幕白底不一致为有意设计。**卡面与盘上不符一处已上报**：卡面写基线 = P5-21 合并后的
  main，盘上 `origin/main` 已到 `0f7657e`（多两笔 docs 提交），按盘上为准。**合并 ≠ 验收通过**：
  真机人工验收 13 项未结（17 张截图系 headless + CDP 模拟视口，施工方已如实披露）；审核方
  **第 44 次卡面缺陷**（`size=` 计数代理指标与意图不同构）与两条产品级发现（2560 留白仅从 1140
  抬到 1320、暖档下卡片内部仍是纯白）登 `docs/STATUS.md` §7 第 27 条。

- **新增根目录《部署速查》`DEPLOY.md`（纯文档；零代码、零迁移、零脚本移动）**（2026-12-01）：
  面向"只想照着命令走"的自托管家长，一页收口四件事——**① 形态 A（Docker）**：盘上事实是
  Docker 路径**没有 .ps1 包装**，入口即仓库根 `docker-compose.yml` + `docker compose up -d --build --wait`，
  含离线换机（`git archive`）、端口覆盖、日常运维与升级顺序；**② 形态 B（免 Docker）**：
  `.\deploy-local.ps1`（`-Rebuild` / `-Stop`）、单入口 `127.0.0.1:8000`、数据目录
  `<仓库>\wengu-api\data\`，并显著警告同机 Docker 在跑时勿执行（会清 8000 端口转发，
  见 STATUS §7 第 25 条）；**③ AI agent 完整提示词**：可整段粘贴的成品，含环境事实自查命令、
  形态 A/B 与两套数据目录、L0–L3 动作分级、三条红线（密钥/孩子数据/不许自证通过）、
  Windows 实证坑、交付要求与停止条件；**④ Tailscale 内外网接入**：手机同 tailnet、
  Windows/macOS 宿主机 `tailscale serve --bg --yes 5173`（形态 A）/ `8000`（形态 B）、
  首次 `Serve is not enabled` 的一次性启用说明、Linux/群晖 compose 注释块 A +
  `deploy/tailscale/serve.json`、`.\scripts\remote-check.ps1` 只读自检与三态判定、
  公网暴露红线。另附**全仓脚本与入口索引表**（根目录 2 个 `.ps1`、`scripts/` 2 个、
  `wengu-api/scripts/` 运维 CLI、`docker-compose.yml`、`Makefile`），逐个标注用途、参数与是否写盘。
  口径：**脚本本次不移动**——根目录两个 `.ps1` 用 `$PSScriptRoot` 反推仓库根，
  `wengu-api/scripts/` 的 CLI 依赖包内导入（`-m scripts.backup_cli`），合并需同时改脚本取径、
  前端可见文案与既有文档命令，属代码改动，另议另开票。本文**不写版本号**（自查命令自取）。
  连带更新：`README.md` 与 `README-en.md` 文档地图各加一行 + 快速开始加指针句、
  `目录结构.md` 根清单加 `DEPLOY.md` 行并把"`docs/deploy/` 是部署类命令唯一落点"改写为
  "展开真源在 `docs/deploy/`、根目录 `DEPLOY.md` 是一页索引"、`docs/deploy/agent-ops.md` §3
  顶部加一句指向本节成品（规则真源仍在 agent-ops，避免两处口径漂移）。

- **新增《用 AI agent 做部署与运维》文档（纯文档；零代码、零迁移）**（2026-12-01）：
  `docs/deploy/agent-ops.md` 面向想用通用 AI agent（豆包 / 千问办公 / WorkBuddy / Codex /
  Claude Code 等）代跑部署、升级、备份、排障的自托管家庭。内容含：**动作四级分级**
  （L0 只读可自便 / L1 本机可逆写须先说明影响面 / L2 需逐次确认 / L3 对外与不可逆只能本人授权）、
  **三条红线**（密钥与 PIN 不进对话不截图、明文即泄露须重置；孩子的题面与卷面属个人信息，
  上云只走 `transcribe/` §0 checklist；agent 不许自证通过，须给命令原文 + 输出 + 退出码）、
  **可直接复制的任务描述模板**（目标 / 环境事实 / 允许 / 禁止 / 交付要求 / 停止条件 六段）、
  **Windows 实证坑**（PowerShell 5.1 不认 `&&`、cmd `set` 等号空格与引号禁忌、会话级环境变量
  不跨进程、GBK 管道乱码与 `git commit -F`、容器运行期禁从宿主写挂载库、8000 落 Hyper-V 保留段、
  同机 Docker 在跑时勿执行 `deploy-local.ps1`）、**五条只读抽查命令**与出错处置
  （写失败先只读对账不盲目重放、`restore.ps1` 回滚及其两个坑）。
  与 `transcribe/README.md` 分工：那份管转录用 agent，这份管运维用 agent；沿用其"不复制第三方
  agent Skill 资产"的中立原则。连带 README 文档索引表新增一行、`docs/deploy/from-zero.md`
  第 0 步后加一段指引（该段刻意不含版本号字符串，避免触发 P5-21 新增的
  "版本段必配自查命令"守卫）。P5-21 卡面"README.md diff 全空"是该票自身范围约束，
  本次属新增文档的索引收录，另记于此以免误读。
- **P5-21 部署文档标签/发布现状对账到 v0.8.0 + 装软件步骤补全 + 文档当前态守卫加固（纯文档 + 一个测试文件；零生产改动、零迁移）**（2026-12-01，
  基线 `origin/main` `54a0b04`，已交付待审）：
  `from-zero.md` 第 1 步改「检查 → 安装 → 验证」，四项各给 winget 命令、官网兜底、验证命令与
  装完重开终端提示：`Git.Git` / `Docker.DockerDesktop` / `Python.Python.3.12`（Add to PATH）/
  `OpenJS.NodeJS.LTS`（仅构建期，保留免 Node 的 dist 拷贝路径）。Docker Desktop 补 WSL2 后端、
  虚拟化只查不改（任务管理器 → 性能 → CPU）与 `docker ps` 不报 `dockerDesktopLinuxEngine` 的
  daemon 就绪判断；`netsh` 保留段原位不动。第 2 步与文末「标签现状与升级」改跟最新已发布标签 +
  `git describe --tags` 自查；现行 `v0.8.0` → `afe4907`，Release 已发布（2026-11-30，
  `id=463275640`、`draft=false`）。`docker.md` 补与 from-zero 字面一致的 Docker 安装命令。
  守卫新增 4 条形态断言（版本段必配自查命令、禁未来式锁标签、禁旧标签现行指引、四项安装/验证/
  免 Node/两文档命令相等、STATUS 三处发布括注），并补 P5-20 两处豁免面：A 组 token 口径与 E 组
  对齐为 `\d{4}_`，§5.2 扫首行 + 缩进续行，E 组静默 `return` 改 assert；原有 5 测试断言未放宽。
  10 个文档变异靶均 RED→GREEN，2 处旧洞探针均「旧实现放行 → 新守卫红 → 还原绿」，字节还原
  SHA-256 一致。后端全量 **1061 passed in 486.20s**（1057 基线 + 4 新增），Ruff 全仓绿，
  迁移/EOL/文档守卫 **39 passed**；head 仍 `0026_recitation_source`、业务表仍 23 张。
  四个 winget ID 经只读 `winget show --exact` 核实可解析；未安装软件、未打 tag、未发 Release。
  **残留**：形态守卫只保证写死值配了自查钩子，不保证值本身正确；极老 Win10 可能无 winget（已给
  官网兜底）；BIOS 虚拟化改法不写；from-zero 全文人工通读评审待审核方执行。
- **P6-7 词卡富化：孩子可读的只读词表详情端点 + 背诵页展开卡（零迁移、零新依赖）**（2026-11-30，
  基线 `origin/main` `034307d`，已交付待审）：
  新增 `GET /api/recitations/vocab-detail?prompts=<逗号分隔>`，按 `by_word` 大小写敏感精确匹配，
  批量最多 20 条；空批、批内空串、重复项分别保留其契约，未解锁孩子区可直接访问。
  词表缺失或坏结构返回 200 + `vocab_available=false`，不沿用家长灌库端点的 409；每次经
  `asyncio.to_thread(load_vocab)` 装载，不写 SQLite、不缓存、不常驻详情索引。响应顶层固定四键、
  单项固定十二键，`word_roots` 只含 `root/path`；不展示 `pos`、中文助记或卡片级语源。
  背诵页首次展开一次批量取回本页 prompts，之后本地渲染；词卡按纯函数构造区块，空字段整块省略，
  释义默认一行可展开，未审核词显示 Badge + Tooltip。
  新增后端 8 条、前端 6 条测试；十个蕴含靶均 RED→GREEN，恢复后 SHA-256 一致。后端全量
  **1057 passed in 491.32s**、Ruff 全绿、行尾与文档当前态守卫绿；前端 **75 tests / 0 fail**、
  lint 绿、生产 build **5.24s**（810 modules，仅既有 >500 kB 提示）。零迁移，head 仍
  `0026_recitation_source`、业务表仍 23 张。
  隔离真实 seed + 临时库人工验收：Friday 卡片音标、释义折叠/展开、词形、考试标签、Collins/Oxford、
  词根链与未审核 Badge/Tooltip 均可见；apple 无词根区块，未命中词与缺词表文案可读；反复展开仍仅
  1 次详情请求，浏览器 performance 实测 **402.5ms**，控制台 error/warn 为 0。
  **残留**：详情请求每次重装词表；`exchange` 约 22%、词根约 32% 无值；信息密度是否影响轻量背诵
  待孩子反馈。P6-6 界面与 P4-2 脚本人工验收欠账不因本票勾销。
- **P4-2 可移植部署：Windows 原生单进程 + 单命令脚本（免 Docker；零迁移、零新依赖）**（2026-11-29，
  实际开工基线 `origin/main` `bd7b276`，代码已交付待审；PowerShell 人工验收阻塞）：
  新增 `Settings.web_dist_dir`（默认仓库 `wengu-web/dist`，env `WENGU_WEB_DIST_DIR`，
  相对路径照 `seeds_dir` 解析）与全部路由注册后的条件静态托管：dist 存在且含 `index.html`
  才提供 `/assets/*`、非 API/data 的 GET SPA 深链；未知 GET/POST `/api/*` 与 `/data/*`
  保持 404 JSON，绝不挂仓库根。新增根级 `deploy-local.ps1`（仅 `-Rebuild` / `-Stop`）：
  预检 Git/Python，按需创建 venv、pip install、Node 构建，迁移成功后才清理 8000 并启动一个
  `127.0.0.1:8000` uvicorn；已有 dist 时不检查 Node/npm。`run-trial.ps1` 未改
  （sha256 `570a284a4a121cbda2675a92f9df3461d743a354214581c04a029f575010e654`）。
  新增 6 条集成测试，覆盖默认/相对 env 路径、根/深链/资产标记、API GET+POST 与 data 404、
  缺 dist、dist 缺 index；10 个蕴含靶全部 RED→GREEN 且源文件字节还原、SHA-256 一致。
  后端全量 **1049 passed in 675.48s**（基线 1043 + 6）、`ruff check --no-cache .` 全绿、
  迁移/EOL/文档当前态守卫 **35 passed in 41.28s**；前端 **69 tests / 0 fail**、lint 绿，
  生产 build **8.01s**（808 modules，仅既有 >500 kB 提示）。新脚本 UTF-8 BOM + LF（4391 B，
  sha256 `3538142a6997d68fec43c1003cf542c4b501356c844a1a00c4a255137fd82273`），
  Windows PowerShell 5.1 parser 通过；compose/Dockerfile/依赖/迁移/前端代码 diff 全空。
  **未完成的人工验收**：当前 8000 被既有 `wengu-api` Docker 容器（`a5b7a0a3f232`）及
  WSL relay（PID 11340）占用，未获授权停止这些进程，故未实跑脚本全流程、`-Stop`/重跑幂等、
  从 PATH 排除 Node、各阶段耗时，也未在原生单进程下回验 P6-6 灌库按钮与只读预览。
- **P6-6 背诵页课标词表灌库入口 + 家长只读预览（零迁移、零新依赖）**（2026-11-28，实际基线
  `origin/main` `6d9efd9`，已实现待审，界面人工验收待补）：
  新增 `GET /api/recitations/seed-vocab/preview`（家长门、调用时热 band、可见词数、英语 seed
  已灌数、缺词表/坏结构 200 降级）与背诵页家长区块；POST 显式使用 120 秒超时，含确认、同步防抖、
  六计数回执、三种 409 差异文案及超时后的安全幂等重试提示。`ItemView` / `RecitationItem`
  字段集合不变，不做富词卡、词表详情、source 徽标或后台任务。
  新增后端 6 条与前端 8 条测试；12 个蕴含靶全部基线绿→变异红→恢复绿，恢复后 SHA-256 一致。
  真实 seed + 临时库 band=9 首灌 `seen=created=1775 / null_answer=17` **5.871s**，幂等重跑
  `created=0 / duplicate_exact=1775` **0.367s**。后端全量 **1043 passed**（基线 1037 + 6）、
  Ruff 全绿、迁移/EOL/文档守卫 35 passed；前端 **69 tests / 0 fail**、tsc 与 build 绿。
  内置浏览器无法附着可见视口，未取得界面回执与截图；不得将本条的自动验证视为渲染层人工验收。
- **P6-5 家长灌库触发端点（`POST /api/recitations/seed-vocab`；零迁移、零新依赖、零 service/seed 改动）**（2026-11-28，基线 `origin/main` `9374bc8`，已交付待审）：
  新增家长专属无请求体写端点，响应仅 `band / seen / created / duplicate_exact /
  duplicate_casefold / null_answer` 六计数。写事务前依次校验 Alembic head（含空库无
  `alembic_version` 表）、词表非空与结构可读，失败统一 409 +
  `detail={message,code}`；`load_vocab()` 经 `asyncio.to_thread` 装载，并把同一份 index 注入
  `seed_vocab_items(session, vocab_index=index)`，band 由 service 读取热配置。
  新增 9 条集成测试，覆盖 403、旧库/空库/缺词表/坏词表四类闸门、六计数与库况一致、幂等、
  6→9 热改档且旧行逐字不变、manual `china` 的 casefold 保护，以及四张事实表零写入。
  12 个蕴含靶全部 RED→GREEN，源码还原 sha256 一致；其中第 8 条卡面推演与盘上不符——
  P6-4 已捕获 `RecitationDuplicate`，单纯删 exact 闸仍会正确报重复，故该靶同时破坏冲突计数
  才被幂等断言捕获。真仓临时库 band=9 首灌 `seen=created=1775 / null_answer=17` **6.827s**，
  幂等重跑 `created=0 / duplicate_exact=1775` **0.494s**。全量 **1037 passed**（基线 1028 + 9）、
  `ruff check --no-cache .` 全仓绿、`test_repo_eol.py` 6 passed；新文件 LF / UTF-8 / 无 BOM。
  **家长界面仍无按钮，词卡 UI 与只读预览另票；首灌长事务超过 `busy_timeout=5000` 的并发写风险按定案留痕。**
- **P6-4 课标词表灌入共享背诵池（Phase 6 最后一张数据票；零 schema、零新依赖、零 API/UI 接线）**（2026-11-27，基线 `origin/main` `0857a10`）：
  `create_item` 增加 `source: str = "manual"`，既有手填/CSV/候选调用零改动；新增
  `wengu-api/app/services/recitation_seed.py`，调用时解析热配置 band 与冻结 `VocabIndex`，
  按 exact → 非 seed casefold → seed casefold 放行三级查重，同批新行即时进入映射。
  seed 行固定 `source='seed'`，prompt 保留官方大小写与多词短语，answer 原样透传 `translation`，
  无详情保持 NULL；exact 命中含 retired，绝不复活旧行，零 mistakes 写入。
  新增 12 条集成测试（合成 `VocabIndex` + 真仓逐条互证）：真仓 band=16 实测
  `seen=created=3318`、`duplicate_exact=0`、`duplicate_casefold=0`、`null_answer=17`、
  `due_total=3318`、`mistakes=0`，单事务灌库 **8.629s**；二次调用 `created=0`。
  蕴含自检 1–10、12 均实际 RED→GREEN，11 为现状 GREEN 回归守卫；两个源文件还原后
  sha256 一致。定向新增 12 + 既有背诵 27 全绿；全量 **1028 passed**（开工基线 1016 + 12）、
  `ruff check --no-cache .` 全仓绿、`test_repo_eol.py` 6 passed；新文件 LF / UTF-8 / 无 BOM。
  **本票交付后背单词服务可用，但家长触发端点与词卡 UI 仍各另票；不自动灌库、不碰迁移/前端。**
  残留：家长 CSV 仍 `.strip().lower()`，seed `China` 与后续 CSV `China` 可形成大小写两轨；
  10 个多词短语与 91 条大写专名的词卡展示效果归前端票；逐词 SELECT+INSERT 的 8.629s 为当前单事务实测。
- **P6-3 背单词内存索引 loader（Phase 6 数据层；零 SQLite 写入、零新依赖、纯标准库）**（2026-11-26，基线 `main` `b63dc54`）：
  新增 `wengu-api/app/seed/vocab.py`，一次读入 `seeds/vocab/` 五份 JSON，提供冻结的 `VocabWord` / `VocabStats`
  与深层不可变的 `VocabIndex`；缺文件按固定顺序记录并返回空源，已有文件的非法结构、关键字段缺失或未知 stage
  立即抛 `VocabFormatError`。`visible(ceiling)` 在查询时按 6→primary、9→primary+junior、16→全学段过滤，
  非法 ceiling（含 7）拒绝；词根按词聚合多个家族，缺 `wordroot_meaning` 键时保留 engra 助记且 `root_meaning=None`，
  ECDICT 详情（含 `\r\n`）原样透传。实测 3318 词，visible 计数 6/9/16 = 501/1775/3318，加载约 0.25s。
  新增 14 条单测覆盖缺文件、坏结构、stage/ceiling、跨源 join、词根聚合、原文透传与真实 seed 集合；
  13 个蕴含靶全部 RED→GREEN 且源码还原 sha256 一致。全量 **1016 passed**（开工基线 1002 + 14）、
  ruff 全仓绿、`test_repo_eol.py` 6 passed；两个新文件均为 LF / UTF-8 / 无 BOM。
  **不做 API/前端、不灌库、不接服务、不碰迁移或 `recitation_items`；背单词仍不可用，P6-4 才接持久化。**
- **P6-1 背单词 seed 数据 + 构建期抽取器 + 授权署名（Phase 6 数据层；零运行时、零 schema、零新依赖）**（2026-11-26，基线 `main` `4d49c0a`）：
  新增 `seeds/vocab/` 五份分发真源：`levels.json`（小学/初中/高中/附录补充块合并范围）、
  `words.json`（ECDICT 两级精确 join 详情）、`roots.json`（engra 词根家族）、
  `wordroot_meaning.json`（ECDICT 词根含义）、`_source_vocab.json`（人工策展的 commit/哈希/verbatim/交集与缺口证据）。
  `_upstream/` 只 vendored 四个小件；ECDICT CSV、engra/vickysy 整仓、官方 PDF、转录缓存件与 OCR 交叉验证件均不进 git。
  新增 `scripts/import_vocab.py` 与 `scripts/vocab_extract/` 五个构建期抽取器；严格校验上游 commit、
  vendored 字节与 sha256，生成四份派生 JSON，**绝不覆盖人工策展的 `_source_vocab.json`**。
  Windows 保留名 `con.yml` 用 `git ls-tree` + `git cat-file --batch` 读取，不 checkout/archive；
  所有文本生成侧写死 LF，PDF/OCR 依赖仅延迟导入，构建脚本不进 requirements、镜像或 CI 主链。
  修复初中官方形态：先去 `*` 再 `strip_glue`，保留撇号/括号/斜杠/逗号/句点，`word` 不再取最短子形；
  `o'clock`、`a/an`、`actor / actress` 等原样保留，`miss`/`Miss` 两行并存。详情查找为整串精确 →
  等价子形逐形精确，不模糊匹配；高中按行解析，10 个多词短语不被单词正则拆开。
  数据实测：union 3318（primary 501 / junior 1751 / senior 3066 / supplement 150）、matched 3301、
  非 block 未命中 0、no_detail 17（集合相等守卫）；engra 2233 家族 / 23982 词节点，wordroot 611 条。
  初中重发射件由卡面旧值 196,595 B / `c7da5e5e…` 修正为 **202,717 B /
  `4bc41a2b55ee2e3b7dece9d0a1ddfcb5c5b7ef6440f5ab90a5dde0d74c152b2e`**，受影响 84 条；
  初中正文保持 `derived-from-transcription`，附录补充块保持 `ocr` + 全部 `unaudited=true`。
  授权分层：ECDICT / engra / vickysy 三家 MIT 数据可商用，课标词表按政府公开文件标注；
  `seeds/vocab/` 不继承 `seeds/data/` 的 CC BY-NC 限制，wengu 整体仍不称 OSI 开源软件。
  新增数据/构建边界/EOL 守卫共 12 条（定向 17 passed），十条蕴含靶全部 RED→GREEN 且还原 sha256 一致；
  仓库外 scratch 重跑四份生成 JSON 与初中重发射件均逐字节一致。
  全量 **1002 passed in 432.25s**（开工基线 990 + 12；unit 701 / e2e 11 / integration 290）、
  `ruff check --no-cache .` 全仓绿、`test_repo_eol.py` 6 passed；六个构建 CLI 的 `--help` 全部可启动。
  **本票只交付数据与构建脚本：不碰 `app/**`、迁移与 `recitation_items`，不做 API/前端；背单词仍不可用。**
  残留：初中正文无法由零文字层 PDF 升级 verbatim；17 条补充块专名 ECDICT 无详情；词根映射质量归 P6-3 与试用反馈。
- **P5-20 文档当前态自述对齐 + 字面守卫（纯文档订正 + 一条守卫单测；零生产改动、零迁移、零新依赖）**（2026-11-26）：
  翻正三处"当前事实"口吻的旧自述（head 一律写全名 `0026_recitation_source`）——
  `wengu-api/README.md` 目录树 migrations/ 行（0021→全名）、`docs/STATUS.md` §4.8（0023→全名）、
  §5.2（0023→全名 + 业务表 22→**23**，括号照既有写法补 0024 新建 `dictation_sheets`（22→23 唯一来源）/
  0025 加 `audio_ref` 列 / 0026 加 `source` 列三条来历）；§1 头部快照行"三处仍是旧自述"连带过实句一并翻正。
  新增 `wengu-api/tests/unit/test_docs_current_state.py`（unit 4 条，纯文本 + ORM 元数据，
  不调 git/alembic 子进程，守卫内不写死 head 与表数）：head 从 `migrations/versions/*.py` 正则派生
  （唯一未被 down_revision 引用者，分叉/多 head 即炸）、表数取 `len(Base.metadata.tables)`；
  A 组钉五处当前态锚点（目录结构/README 的 migrations/ 行 + STATUS 头部快照行/§4.8/§5.2 锚点句，
  不全文扫 STATUS 以免 §7 历史证据句假红）、B 组派生值自证（同名迁移文件 + 与 `EXPECTED_TABLES` 互等）、
  C 组钉 §5.2 三条来历字面（`dictation_sheets`/`audio_ref`/`source`）、
  D 组反向钉 CHANGELOG 历史串计数（4/1/1/1）与 deploy 升级表行原样。
  四靶变异（目录结构 head 回退 0021 / README 裸数字 0026 / §5.2 表数回退 22 / CHANGELOG 历史串
  顺手翻正）均 RED→GREEN，还原 sha256 逐字节一致；临时 0027 探针迁移加→红 / 删→绿 /
  git status 无残留（证明对未来新增迁移有报警能力）；scratch 库 `alembic upgrade head` 前后
  `recitation_items` 的 sqlite_master dump 逐字节一致（本票零 schema 影响）。
  全量 **989 passed in 523.04s**（基线 `--collect-only` 实取 985 + 4）、ruff 全仓绿、行尾守卫 5 绿；
  历史工单正文（TICKETS / build-plan / deploy / specs）旧 head 串一律不动。
- **P6-2 `recitation_items` 加 `source` 列（Phase 6 背单词数据层第一票；迁移 0026 + 模型 + 迁移测试）**（2026-11-25）：
  新增迁移 `0026_recitation_source`——`source TEXT NOT NULL DEFAULT 'manual'` +
  `ck_recitation_items_source`（`source IN ('seed','manual','candidate')`），既有行经
  server_default 自动回填 `manual`；SQLite 加 CHECK 走 `batch_alter_table(recreate="always")`
  反射重建，既有 `ck_recitation_items_status` / `uq_recitation_items_subject_prompt` 与
  `recitation_reviews` 两条 FK（CASCADE/RESTRICT）逐字保留（迁移测试钉死）；
  `source` **不进任何唯一键**（一词一条记忆轨不变）。模型 `RecitationItem` 同步追加列与 CHECK，
  与迁移逐字一致。upgrade/downgrade 均按列+约束名探测幂等，stamp 回 0025 重跑不报错。
  **本票只是标记列，不改 `create_item`/`decide`/`due_items`/`candidate_words` 任何服务逻辑
  （导入路径接 source 是 P6-4），无用户可见行为变化，背单词尚不可用。**
  迁移测试：head 字面断言推至 `0026_recitation_source`；新增
  `test_p6_2_recitation_source_up_down_up`（0025→0026 DDL 规范化逐字比对 = 原样 + source 列 + 新 CHECK、
  唯一键仍 `(subject,prompt)`、`PRAGMA foreign_key_check` 空、CASCADE 实测、seed 读回 / bogus 拒 /
  缺省 manual 三条行为、downgrade 行内容零变化、up/down/up + stamp 重跑幂等）。
  三靶变异（server_default 改 `'seed'` / downgrade 丢 UNIQUE 恢复 / source 纳入唯一键）
  均 RED→GREEN，还原 sha256 逐字节一致。
  全量 **985 passed**（基线 `--collect-only` 实取 984 + 1）、ruff 全仓绿、行尾守卫 5 绿；
  零新依赖、零联网，不碰 `seeds/**`、`wengu-web/**`、判分器与 AST 沙箱。
- **P5-19 `dictation_sheets` 迁移与 ORM 结构等价测试（清 STATUS §7 第 19 条欠账；纯测试、零生产改动）**（2026-11-21）：
  新增 `wengu-api/tests/integration/test_schema_equivalence.py`（集成 1 条）——alembic `upgrade head` 与
  `Base.metadata.create_all()` 双路建库，前置断言两侧都建出目标表（失败指明哪一侧，无 skip 语义）；
  `describe_table` 纯函数比**六项结构化指纹**（列名+类型+可空性+默认值 / 主键 / CHECK 名 / 外键 / 唯一约束 / 索引），
  不比 `sqlite_master` 文本（0025 ALTER 后必然不同）；不等时打印列名级差集与逐项指纹。
  范围钉死 `dictation_sheets` 一张表：全仓 23 表约 30 处历史性 `server_default` 差异**仍未处置、未立项**，不扩面。
  两靶变异（ORM 单侧加列 / 迁移单侧加列）均 RED→GREEN 且失败指到具体列，还原 sha256 逐字节一致。
  全量 **984 passed in 522.61s**（基线 `--collect-only` 实取 983 + 1）、ruff 全仓绿、行尾守卫 5 绿；
  零生产代码改动（不碰 `wengu-api/app/**` 与 `migrations/**`）、零迁移、零新依赖、零联网。
- **P3-5 语文客观并入（题池全收 + 转录侧"不进本"闸门 + 语文闭环证据测试；零新依赖、零迁移）**（2026-11-21）：
  - **转录模板 v2→v3**（`docs/templates/doubao_transcribe_v1.md`）：「只转录这些题」新增"不进本"口径——
    作文/续写/仿写/看图写话、**需整篇材料或整段语境才能作答的阅读理解大题一律不转录**；
    语文独立可判分短小题（课文常识/字词/拼音/古诗文理解选择等）照旧转录。
    契约镜像 `template.version` 同步 **3**（其余字段一律不动），`transcribe/README.md` 两处示例与
    DRIFT 表同步 v3；`selfcheck --strict` **18 OK / 0 DRIFT / 0 WARN**（模板 version 两条均 模板=3 契约=3）、
    `evals` 13/13。Skill 只引用 `template_ref` 不内嵌版本号，零改动。
    折入轮再升 **v4**：删 subject/前缀两张硬编码清单、改以《知识点目录》（`topics_junior.tsv`）为唯一真源，
    新增语文 few-shot 示例（`cnc_j004`），契约同步 **4**，并加模板字面回退守卫 `test_template_gate_literals.py` 4 条。
  - **运行时零改动（A3′，§19-M 定案一）**：题池全收——原 A3"按 seed domain 切闸门"被实测否证
    （domain 标"阅读理解"的 480 道初中题实为独立短选题，按 domain 切会误伤）；不加任何按
    domain/学科的闭环白名单，`CANDIDATE_SUBJECT` 不动，判分器/AST 沙箱/`app/judge/**` 不动，
    不重跑 import（`seeds/data/*` 六文件 sha256 前后逐字一致）。
  - **闭环证据测试 `wengu-api/tests/integration/test_yuwen_closed_loop.py`（集成 3 条）**：
    ① 语文转录报文 → `POST /api/imports` → 草稿 → 核对页确认挂 `cnc_` 主考点 → 首排 → 到期 →
    组卷抽**真实 seed 语文 choice 题** → `judgeAnswer` 判分 → 事件与掌握度（0.5）更新全链；
    同一夹具仅换 subject/主考点，**语文与数学行为观测逐键相等**（零学科分支）；
    ② 遵守 v3 的转录输出（作文/整篇材料大题不产出）全链后 mistakes 恰好只有独立短小题——
    **不进本面零 mistakes 行，靠转录侧不产出、不靠代码过滤**；
    ③ 反向锚定：作文题即使误入报文服务端也照常收草稿、照常转正（闸门只在转录模板，
    钉住"闸门位置"防代码闸门回潮）。
  - **前端**：`RecitationsPage` 标题「英语背诵」→「背诵与默写」，抽词卡片补"语文古诗文请用手填 /
    批量导入整句，抽词只适用于英语词形"；默认 subject 仍"英语"、`IMPORT_SUBJECTS` 枚举与抽词逻辑不动。
  - 设计文档 §5.9 表下加注（闸门实现位置=转录模板 v3、A3 否证指向 §19-M 定案一）；STATUS 交付区留痕。
  - 新增集成 3，全量 **979 passed in 467.13s**（基线 `--collect-only` 实取 976 + 3）；
    `ruff check --no-cache .` 全仓绿、行尾守卫 5 绿、前端 tsc / 61 tests / build 绿。
- **P3-4b 听写音频线（卷级挂接 + 目录扫描 + index 化播放端点 + 听写卷面隐藏提示；零新依赖、零联网）**（2026-11-21）：
  - **迁移 `0025_dictation_sheet_audio_ref`（可逆，原生 ADD/DROP COLUMN）**：`dictation_sheets` 加
    `audio_ref` 可空 TEXT（只存纯文件名），**一卷一音频、默写卷留空、不预留其他列**；
    up/down/up + 9 列手写字面列集断言 + 回退再升级 sqlite_master 逐字一致测试随票新增。
  - **新增 `app/services/dictation_audio.py`**：mp3/m4a/wav **魔数嗅探**（ID3/帧同步、ftyp、RIFF…WAVE），
    扩展名与内容不一致即拒（伪装 `.mp3` 实为 PNG 头 → 422）；纯文件名校验 + `is_relative_to` 越界拦截；
    `MAX_AUDIO_BYTES=64MB` / `MAX_AUDIO_LIST=500` 硬常量（不做 UI 配置），列表按名排序、截断报
    `truncated`；**目录缺失 = 空列表而非错误**（家长还没放文件是常态）。
  - **三端点**：`GET /api/recitations/audio`（孩子可读，index+name+size+truncated）；
    `POST /api/recitations/sheets` 可选 `audio_ref`（服务层校验，失败 422 `{message, code}`）；
    `GET /api/dictation/sheets/{id}/audio`（**孩子可读**，字节 + 嗅探 media_type +
    `Cache-Control: no-store`；卷不存在 / 未挂接 / 文件被移走 → 404 稳定码，**绝不 500**）。
  - **前端**：生成卷区加「听写音频（可选）」下拉（来自列表端点）；`PrintDictationSheetPage` 按
    `audio_ref` 切换——**挂音频的卷面只印序号 + 空行、不印 prompt**（否则听写退化成抄写，本票最重要
    产品约束；`build_print_rows` 纯函数两侧手写字面断言）；家长回录面板与孩子打印页加
    `<audio controls>` 原生控件（不解析音频元数据）；open 卷列表加「听写」Badge。
  - **音频绝不进 git、绝不进备份包**（§19-G-3 定案二同一条理由）：备份守卫测试实导出 zip 无任何
    `audio/` 条目；`git check-ignore -v` 两种形式命中既有 `.gitignore:35/:38`，零新增忽略规则、
    零音频样本进仓库（测试样本全部手写字节头）。
  - 不做：上传端点/multipart、StaticFiles 挂载、改挂/多音频/逐词时间点、ffprobe/mutagen；
    `decide()`/`VERDICTS`/错题写入路径原样不动。
  - 新增单测 16 + 集成 6 + 前端纯函数 4，全量 **976 passed**；`ruff check --no-cache .` 全仓绿、
    行尾守卫 5 条绿、前端 lint / 61 tests / build 绿；浏览器实走 golden path（选音频生成 →
    听写卷面无提示 → 原生控件可播放 → 回录逐词入档）零控制台错误。
  - 卡面偏差两笔（以盘上为准并上报）：① `build_print_rows` 纯函数测试需新增前端模块与测试文件
    （白名单外 2 件，循 `mergeSelection.ts` 既有惯例）；② 0024 两条迁移测试钉到 `0024_dictation_sheets`
    修订号（head 列集随 0025 已变），原 ORM 逐字对照由 0025 的 head 列集字面断言承接。
- **P3-4 英语默写闭环（卷面生成 + 页内勾选回录 + 既有二档调度复用；听力线拆 P3-4b/P3-4c 两票）**（2026-11-20）：
  - **迁移 `0024_dictation_sheets`（可逆）**：`dictation_sheets`（id / created_on / created_by / subject / unit? /
    item_ids JSON 有序数组 / status open→recorded / recorded_on?），双 CHECK（status 二态 +
    recorded_on 与状态一致）库层兜底；不建逐词外键（条目停用/删除后卷面仍可回录，缺失跳过），
    **不预留音频/时间戳字段**（P3-4b 需要时由它自己的迁移加列）。up/down/up 迁移测试 +
    回退再升级 DDL 与 ORM 模型逐字一致测试随票新增。
  - **新增 `app/services/dictation.py`（纯函数层 + 输入层）**：词序按提交顺序固化
    （非空 / 正整数 / 不重复 / ≤200 / 同学科）；回录校验归属 + 二档 + 不重复、按卷面词序重排；
    **逐条复用 `recitation.review_item()`，`decide()` / `VERDICTS` 原样不动**——同一 fixture 同一输入下
    批量回录每条 rung / 下次到期与单条 review 端点逐项相等（集成测试对照断言，复用性自证）；
    整批一个事务，任何异常整批回滚。
  - **API 四端点（`api/recitations.py` 内联 schema）**：POST `/api/recitations/sheets`（require_parent）生成、
    GET `/sheets` + GET `/sheets/{id}`（孩子可读）、POST `/sheets/{id}/results`（require_parent）回录。
    **卷面投影与响应一律不含 answer**（schema 无字段 + 响应字段/值双层断言 + 打印页源码守卫三层）；
    open→recorded 单向状态机，重复提交 409 且不产生第二条事实；缺失/停用条目跳过并在响应
    `skipped` 列明；同日已有自评幂等沿用既有结果（`created=false`）。
  - **前端**：`/recitations` 家长区新增「默写卷」——勾选 active 条目生成 → 自动跳打印页；
    open 卷列表（可跨天/跨设备回录）；回录视图按卷词序逐词 对/错 → 批量提交 → 每词新档位 /
    下次到期 / 毕业与跳过报告。新 `/print/dictation` 打印页（卷号 / 日期 / 词序表 / 提示 / 空行，
    `window.print()`，**无答案页**）。错词只走 `recitation_reviews` 重默循环，**不进错题本**
    （错题四表全表内容不变断言）。
  - 判分主体是家长卷面红笔，**系统零判分代码**，只做一致性检查与调度；不动 `app/judge/**`、
    seeds、错题写入路径；零新依赖、零联网。
  - 新增单测 11 条 + 集成 13 条（含迁移 2 条），全量 **953 passed**；`ruff check --no-cache .` 全仓绿、
    行尾守卫 5 条绿、前端 lint / 57 tests / build 绿；浏览器实走 golden path
    （生成 → 打印 → 回录 → 到期变化）零控制台错误。
  - 卡面缺陷两笔（以盘上为准并上报）：① `test_migrations.py` 不在白名单，但其
    `EXPECTED_TABLES` / 22 张字面随新表必须更新（最小改动两处）；② 前端测试是 node --test
    纯逻辑、无 DOM 设施，定案⑤"组件测试双断言"以打印页源码守卫 + API 响应断言代替。
  - 折入轮（2026-11-20，审核方变异发现两处"有承诺无守卫"）：200 词上限补手写字面值
    边界两侧断言（常量调大 / `>` 写成 `>=` 均 RED→GREEN 变异自证）+ API 201 词 422 断言；
    `backup.py` `COUNT_TABLES` 补 `dictation_sheets` 并加真计数断言（建 1 卷 → manifest
    counts == 1，删表即红）；全量 **954 passed**（953 + 集成 1）。
- **P5-18 K12-KGraph 只读对照审计脚本（§19-G-3 定案二/三落地；零迁移、零新依赖、零联网、对仓库零写入）**（2026-11-20）：
  - **新增 `wengu-api/scripts/audit_kg.py`**（check_upstream 三层式：纯解析/计算 → 只读输入 → 输出）：
    CLI `--kg-dir`（默认 `../K12-KGraph-hf`，文件探测同时支持 GitHub demo 布局 `../K12-KGraph`）、
    `--out-dir`（默认仓外 `../kg-audit`）、`--books-yaml`、`--json`、`--subject`（默认四科全跑）。
    布局靠文件探测 + sha256 锚点校验（HF 六件 / demo 两件 + manifest + books.yaml），
    缺件/锚点不符/未知布局 → 可读报错 exit 2，绝不静默出半份报告；
    `--kg-dir` / `--out-dir` / `--books-yaml` 任一落在仓库内即拒绝运行（纯函数判定，单测覆盖）。
    报告 JSON+MD 成对只写仓外 `kg-audit/`（UTF-8 + `newline="\n"`）；
    他们的 definition/examples/stem/answer/evidence 原文**一律不进仓库任何位置**（抄文本即 Adaptation，触发 CC BY-NC-SA）。
  - **三层 schema 解析（读盘钉死）**：瘦图 `global_KG/` 扁平数组（节点仅 id/label/name、边仅
    source/target/type，**tests_* 在瘦图也是扁平形态**）；四科富图 `subject_specific_KG/`
    （节点 properties、边 properties.evidence，**evidence 有字符串与 {text,page} 两形态**）；
    demo 书级（富图同构 + tests_* 用 source_stem + target_name_to_ids[]）。
    边类型按实测集合遍历——数学富图缺 verifies，不写死 9 类。
  - **实测复现卡面锚点（全部对上）**：瘦图 10685 节点 / 23278 边 / 0 evidence；
    富图 math 2711/5273（evidence 27.9%、prereq 95.8%）、physics 2025/4092（34.9%、99.4%）、
    chemistry 3491/8141（45.9%、99.3%）、biology 2458/4965（38.7%、100.0%）；
    **上游化学 2 个先修环**（cpt100 极性分子 ↔ cpt108 相似相溶规律；skl2 根据键能估算反应热 ↔
    cpt10 化学键能量变化与反应热），四条边全带 evidence（原文只留仓外报告），瘦图全局 2 环交叉一致，
    与其 README「Automatic DAG validation」声称不符 → 处置走定案三 B 提上游 issue（另票人工决定）；
    **我们侧 5132 边 Kahn + 迭代 Tarjan 双算法 cycles=0**（自环 0、悬空 0）；
    数学初中候选 555 名 / 精确 44 / 子串 287；demo 书级 157/285、evidence 90、精确同名 9。
  - **读盘纠正三笔（卡面与盘上不符，以盘上为准）**：① 卡面⑨「tests_* 用 source_stem」仅指 demo 书级，
    瘦图 tests_* 实为扁平 source/target；② 卡面⑰子串口径有歧义——实测 287 = 同学科**全学段**比对
    （限同学段只有 223），候选表定为「精确=同学段档、子串=同学科全学段」；
    ③ evidence 除字符串外还有 {text,page} 字典形态（数学富图 77 条、demo 13 条），
    只数字符串会漏计（1396→1473、77→90），两形态都提取 text。
  - **gap 分类（定案三，只出候选表 + 结构体检，不出覆盖率结论）**：① 6 科无对照
    （英语/语文/道德与法治/科学/历史/地理）；② 17 条（2 环 + 15 缺失/方向相反边，全部带 evidence）；
    ③ 5150 条（全部带 evidence；**922 条无 evidence 被排除不进清单**）；④ 粒度差异单列不计缺失
    （化学 2302 vs 147、生物 1648 vs 66、数学 1470 vs 870、物理 1154 vs 269）；
    反向 gap 标注「不算问题、不得据此删点」。demo 布局：②1 条、③43 条、子串 61（全学段口径）。
    学科映射写死逐字四科（**他们「生物学」≠ 我们「生物」**，禁止包含式匹配）；学段仅 stage 三档，
    不做逐册年级映射（无实测依据）。books.yaml 在 HF 目录不存在 → 解析顺序：显式 `--books-yaml` →
    kg-dir 内 → HF 布局兄弟目录 `K12-KGraph/books.yaml`（新增旗标，卡面未列，审核复核点）。
  - **测试与守卫**：新增 `wengu-api/tests/unit/test_audit_kg.py` **23 条**（三种解析形态、坏形状拒绝、
    实测集合遍历、evidence 两形态、瘦图无 evidence 不进 gap 清单、两档匹配口径、布局探测失败、
    仓库内路径拒绝含兄弟目录不误伤、学科映射逐字相等、books.yaml 解析、NFKC、Kahn/Tarjan
    含三节点环/两节点互环/自环悬空/3000 节点深链）；断言一律手写字面（§19-L 纪律①）。
    全量 pytest **929 passed**（906 基线 + 23 新增，514.64s 实跑）；`ruff check --no-cache .` 全仓绿；
    `test_repo_eol.py` 5 条行尾守卫绿。
  - **零写入与不进备份证明（实跑）**：两布局各跑一遍前后 `git status --porcelain` 均空；
    `seeds/data/*` 六件 + TSV 共 7 件 sha256 逐件不变；`requirements.txt` 零 diff；
    脚本源码 grep 无 requests/urllib/httpx/socket/sqlite3/datasets/huggingface/networkx；
    真实跑一次备份导出（zip 21 条目 = DB 快照 + uploads + manifest），无任何 kg-audit / K12 路径，
    验证后测试 zip 已删除恢复原状。
  - **文档**：设计文档 §19-G-3 定案三后追加「P5-18 实测追加」段（三层 schema + 四科规模 +
    2 个上游化学环（evidence 定位描述，原文不进仓库）+ 6 科无对照 + 学科名逐字不等 + 候选表口径）；
    `docs/STATUS.md` 交付区新增本票条目。

- **P5-16 全量同步扩科（10 学科，新快照 `8b57f2e`；§19-G-3 定案一后半；改变数据面；零迁移、零新依赖）**（2026-11-19）：
  - **数据面**：上游快照 `d58785ce` → **`8b57f2e353ac041f81ba705a66503c9a9e2d8ba8`**（2026-11-15T11:27:27Z）——
    知识点 **3557**（小学 1481 / 初中 1267 / 高中 809）、先修边 **5132**（`dropped_cross_boundary=0`，
    初中→小学 93 条回溯可达）、题库 **14375**（5924 / 5215 / 3236，`out_of_scope=0`、`topics_without_questions=0`）。
    `SUBJECT_BY_PREFIX` 三处（import_seed / import_questions / check_upstream）扩至 10 科
    （新增 cnc_语文 / cnk_化学 / cnb_生物 / cns_科学 / cnd_道德与法治 / cnh_历史 / cng_地理）；
    `blind_verified` 仍只给初中数学 315 点（复算），不伪造质量标签。
    **钉死的是 8b57f2e 而非上游最新**：2026-11-19 上游触及 `data/` 的最新提交已前进到
    `df0879d0fe5f5da727fe2ba0d3aba8b79b354b07`（2026-11-19T08:58:33Z），按决策停钉不动；
    下一轮同步是有意批量动作（人工决定），`check_upstream` 报「上游有更新」是常态而非故障。
  - **重新取证（方法变更，不沿用旧证据串）**：git clone（`--filter=blob:none --no-checkout`，
    新 clone 在 `../cn-math-taxonomy`）+ detached checkout 到 8b57f2e + `git rev-parse HEAD` 真实探测；
    四 blob 交叉验证——本地 `git hash-object` 与 pinned tree blob 四段全等，GitHub API 实测
    topics/questions/README 走 contents API、dependencies 走 git trees API（contents 大响应网络中断，
    改小响应 tree 两段查询实测）。旧 zip 目录 `../cn-math-taxonomy-main` 保持原样（d58785ce 取证现场）。
    初中面随上游演进**不再逐字不变**：1267 点 / 1638 边 / 5215 题（9 学科）；7427 道共同题中
    1064 道内容有变、422 道答案有变，cnm_p109 点及其 4 题被上游删除（差异全部来自上游，非本地改动）。
  - **SVG 路线 B（净化前移 + 装载验哈希）**：`import_questions` 落盘前净化 `figure` / `choices[].figure`，
    逐段 sha256 落新文件 `seeds/data/figures_sha256.json`（640 段，键 = `<qid>:main` / `<qid>:choice:<key>`）；
    `app/seed/bank.py` 装载侧改验哈希——不一致或缺哈希 → 丢弃该题 + `stats.dropped["figure_hash_mismatch"]`，
    绝不静默放行；家长题装载期净化四处（`services/bank.py:265/299`、`bank_import.py:209/407`）一行未动。
    三条守卫：篡改图配 → 丢弃+计数 RED→还原 GREEN、缺哈希 → 丢弃、家长题路径仍净化回归。
  - **质量与性能实测**：verified 12828 / unverifiable 1547 / **mismatch 丢弃 0**；干净产物 `dropped == {}`。
    `load_bank(14375)` 1530–1628 ms ≤ 3000 ms 阈值（四段分相：json ≈150–180 ms / verify 沙箱 ≈1116–1201 ms /
    svg 验哈希 ≈18–19 ms / 其余 ≈224–246 ms；净化前移后装载侧 SVG 成本从干跑 1937 ms 降到 ≈18 ms）；
    `load_seed` 冷 493 ms / 热 490 ms（临时库）。
  - **体积涨幅（家长 clone 成本，双口径如实归因）**：`questions.json` 6,117,045 → 13,433,773 字节
    （盘上 indent=1 + Windows CRLF 口径；同内容紧凑序列化 4,935,301 → 10,912,402 字节——
    涨幅主体是内容增长；缩进 vs 紧凑口径差 +2,039,803、CRLF vs LF +481,568 为序列化口径差；
    净化本身 640 段仅 +57,273 字节）。`topics.json` 1,617,582 → 3,440,064；`dependencies.json`
    549,045 → 1,012,518；TSV 66,283 → 137,623；新增哈希清单 57,673；
    `seeds/data/` 总量 8,291,040 → 17,955,087 字节（**+9.66 MB**）。未做任何压缩/去缩进改动。
  - **转录目录**：`topics_junior.tsv` 665 → **1268 行**（表头 1 + 初中 1267；CRLF 写死、无 BOM、
    grade∈7–9；删导出过滤变异必红）；模板 version 未升。
  - **测试**：29 条失效字面逐条改对（右侧一律字面串、不从被测文件反算；不 skip / 不 xfail / 不放宽），
    全量 pytest **899 passed**（870 基线 + 29 归零）；`test_figure_integrity.py` 只改 267→640、7430→14374
    两处字面，机制与其余 10 条不动。补充（审核方读盘裁定折入）：新增 `test_seed_ghost_topics.py`
    2 条钉死**幽灵点语义**——点 upsert 不删 / 边全量重建是有意的不对称（保护错题 FK 引用与历史事实，
    清理走 P1-13，装载器不做破坏性删除；变异自证 RED→GREEN），并纠正 STATUS §4.15
    「语文/化学空 seed 起步」过实现状口径（上游已有语文 683 / 化学 147 点）；全量 pytest **901 passed**。
  - **文档口径**：README 中英双侧（历史条目保留原文 + 时间性括注，新增 P5-16 条）、`LICENSE-data.md`、
    `THIRD-PARTY-NOTICES.md`、`seeds/README.md`、`docs/STATUS.md`、`docs/methodology/evals.md` 同步；
    `Makefile` 的 `--src` 仍指旧 zip 路径（不在本票白名单，另票更新），`seeds/README.md` 已写明重跑须显式传 `--src`。

- **英文 README（P5-14；形态定案 A = 仓库根 `README-en.md`，纯文档 + 守卫）**（2026-11-18）：
  新建 `README-en.md` 全译中文主页 10 个 section（核心闭环 / 明确不做 / 技术栈 / 快速开始 / 本地开发 /
  当前进度 / 文档地图 / 安全与合规 / 贡献 / License）；首段定位句与 `README.md` 顶部英文句**逐字一致**
  （测试写死同一句守卫，两处不许分叉）；数字与命令同源同值（seed 1821 / 2917 / 7431、`docker compose`、
  端口 5173 / 8000、投递目录 `./data/inbox`）；许可分层明写 **MIT + CC BY-NC 4.0 + non-commercial +
  not OSI-approved open source**；指向中文文档的链接保留中文标题 + 英文括注（不假装翻译）；顶部回指
  `README.md` 并写明 Chinese version is authoritative。`README.md` 顶部 +1 行互链；审核方裁定折入（中文侧 + 英文侧镜像 + 漂移守卫）：中文侧「当前进度」
  新增 P5-14 条目 + 改写「下一步」行，同步清掉 README「下一步」行三处过实（P4-1c / 英文 README / 首个 Release）；
  英文侧 `README-en.md` 进度条目与 Next 行镜像；新增两侧已合并项漂移守卫
  （`P4-1c 命令行备份入口` / `P4-1c CLI backup entry` / `剩英文 README` 三字面串不得回流）。
  新守卫 `wengu-api/tests/unit/test_readme_english.py` 6 组字面断言（前 12 行四关键词 / 负断言
  AI learning workbench / 互链双向 / 定位句一致 / 数字字面 / 许可字面），两处变异 RED→GREEN 自证。
  `docs/STATUS.md` 四处与 `目录结构.md` 同步为「英文 README 已交付（待评审）」（不写死 PR 号，
  合并后按 §8 留痕双写翻正）。零代码、零前端、零 seeds/data 改动，不升版本。
- **P5-12 上游更新检查脚本（v2.8 §19-F-1 后续；纯开发者侧；零应用改动、零新依赖、零迁移）**（2026-11-17）：
  - **新脚本 `wengu-api/scripts/check_upstream.py`**（唯一跑法 `python wengu-api/scripts/check_upstream.py`，
    手动跑；不进 CI cron / make 目标 / 应用）：从 `seeds/data/_source.json` 读 `upstream_commit` 钉死快照
    （不硬编码；缺文件/缺键 → 明确报错）；stdlib `urllib` 只读 GET、无鉴权、无 token
    （`commits?path=data&per_page=1`）取最新触及 `data/` 的 commit sha + 日期。sha 相同 → 报"已同步" exit **0**；
    不同 → 按 raw.githubusercontent 下载该 sha 的 `data/{topics,dependencies,questions}.json`，**只算不写**：
    topics 总数/分带/分科、deps、questions 逐指标 delta + **未知前缀点名**（`SUBJECT_BY_PREFIX` 之外的前缀
    只报告、不引入）；人读报告（`--json` 可选），exit **1** = 有更新；网络失败 / 403 限流 → 明确报错 exit **2**，
    **不猜、绝不静默当"已同步"**。`--pinned <sha>` 复检模式：对比指定快照与仓内数据，delta 全 0 → exit 0。
    网络薄壳与纯解析/计算分层（网络层无业务逻辑）；计算函数不接受任何路径参数；**无状态、不落盘缓存**，
    留痕 = 贴报告；对 `seeds/data/` 零写入。
  - **实跑自证**：`--pinned d58785ce…` 对仓内真数据 delta **全 0**，报告数字逐字 == 两个 source JSON `counts`
    （1821/450/664/707、2917、7431/1800/2803/2828）；常规模式实跑发现上游已动（`8b57f2e3`，2026-11-15）：
    topics 1821→3557、questions 7431→14375，未知前缀 cnb_/cnc_/cnd_/cng_/cnh_/cnk_/cns_ 点名上报（exit 1）。
    **同步永远是另一票**（重导入 + §19-F-1 重新取证 + 重新策展 + 新学科是否引入等产品决策，人工决定）；
    本票不动 `seeds/data/`、不动 `upstream_commit`。
  - **测试**：新增 `tests/unit/test_check_upstream.py` **42 条**（API 响应解析字面 / 分带分科字面 /
    `cnl_` fixture 点名 / delta 字面钉死：上游 schema 投影 fixture vs 仓内真数据全 0 + 本地 stats == source counts /
    pinned sha 从 tmp `_source.json` 读取 / 零写入三重守卫：计算函数签名 + CLI 选项 + 源码扫描 /
    常量与两 import 脚本漂移守卫 / main 编排三态 monkeypatch 网络边界）；**两处变异实弹各 RED → 还原 GREEN**
    （① 删 topics 侧未知前缀检测 4 红；② 删 questions 侧检测 2 红）。全量 pytest **875 passed**（833 基线 + 42 新）。
  - **文档**：`seeds/README.md` 新增「上游更新检查」段（何时跑 / 怎么读报告 / 发现更新后走 §19-F-1 重取证流程，
    明确"同步是另一票"）；`docs/STATUS.md` 下一步口径。顺带清理 `seeds/README.md:11`「初中包」残句
    （→ 全量包（小学+初中+高中））与 STATUS P5-10 bullet 状态行（→ 已合并 2026-11-17，PR#63 → main `6edd2b8`）。
- **P5-10 全量收录小学与高中 seed（v2.8 §19-G-1 后半；改变数据面；零迁移、零新依赖）**（2026-11-17）：
  - **数据面**：同一上游快照 `d58785ce` 全量内置——知识点 **1821**（小学 450 / 初中 664 / 高中 707）、
    先修边 **2917**（跨学段边不再丢弃，初中→小学 74 条回溯复活）、题库 **7431**（小学 1800 / 初中 2803 /
    高中 2828；数学 3459 / 英语 2896 / 物理 1076）。初中子集（664 点 / 1018 边 / 2803 题）与扩段前
    **byte-identical**；默认 `--grades junior` 重跑与扩段前逐字节一致，可复现可回退。
  - **脚本参数化**：`import_seed.py` / `import_questions.py` 学段过滤改 `--grades primary,junior,senior`
    参数驱动（默认仍 junior）；收录范围写进 `_source.json.filter` / `grade_semantics_note`；
    `blind_verified` 收紧为"仅初中数学"（新增学段无二遍盲解，不伪造质量标签）；
    `upstream_commit` / `commit_evidence` 保持原值（同快照，未重取）。
  - **转录目录不变**：`export_topics_junior.py` 改自带 grade 7–9 过滤（不再继承 import_seed 收录范围），
    `topics_junior.tsv` 输出 665 行不变；模板 version 未升。
  - **新增 4628 题质量如实**：verified **4258** / unverifiable **370**（forbidden_call 332 /
    choice_text_mismatch 35 / unknown_name 2 / non_integer_exponent 1）/ **mismatch 丢弃 0**；
    全量 verified 5996 / unverifiable 1435 / figures 267；7431 题标准答案自答全对、4730 选择题干扰项全判错。
    `questions_source.json.counts.load_quality` 策展全量 / 初中基线 / 新增三桶分布（含实测时间与脚本）。
  - **作用域语义**：默认 `seed_grade_ceiling=16` 不变；ceiling=9 总数 664→**1114**（+450 小学点，算术必然），
    "初中面零变化"实现为 grade 7–9 子集恒等（数据层 byte-identical + 集成测试钉死 ceiling 9 vs 16 初中行逐字相同）。
    **初中家庭建议把学段作用域调到 9**；诊断回溯不受作用域限制，仍可向下看见小学根因点。
  - **实测耗时**：`load_bank(7431)` 约 **1.3–1.5 s**（随机器而异；初中基线 ≈0.35 s）、`load_seed` 冷 ≈**0.30 s** / 热 ≈0.25 s，
    均在 3 s 阈值内。
  - **测试**：新增 `test_seed_full_coverage.py` 7 条守卫（三桶字面 / 初中面恒等 / 质量标签不伪造 /
    load_quality 与 load_bank 自洽 / TSV 初中-scoped + **实弹变异双 RED→GREEN** / ceiling9 真实回溯复活）；
    `test_bank_seed.py` / `test_seed_provenance.py` 字面扩全量（自答 2803→7431、干扰项 >1000→==4730 收紧）；
    物理 thin→ok 为学科级阈值（500）的正当语义变化（368→1076），thin 语义仍由合成池守卫；
    quiz ceiling 测试改受控夹具（grade 3/7/12 三点，grade 12 为字典序反例）。
    **连带改对（票面允许清单外，单列上报）**：`test_import_questions.py` 夹具补 grade + 新增 2 条参数化守卫、
    `test_reviews_api.py` thin 测试改受控合成池、`test_bank_runtime.py` 物理基线 368→1076 / 370→1078、
    `test_bank_lifecycle.py` 物理基线 369→1077 / 368→1076。
  - **验证**：全量 pytest **833 passed**（824 基线 + 7 新覆盖守卫 + 2 参数化守卫）；`ruff check .` 全仓绿；
    `transcribe/validate.py selfcheck --strict` **18 OK / 0 DRIFT / 0 WARN**；前端 lint / test（57 pass）/ build 绿；
    migrations / app / 依赖清单零改动自证。
- **P5-9 学段作用域 seed_grade_ceiling（v2.8 §19-G；服务端过滤、零迁移、零新依赖、seed 数据未扩）**（2026-11-16）：
  - **新配置键 `seed_grade_ceiling`**：字面枚举 `{6, 9, 16}`（6=只小学 / 9=小学+初中 / 16=全部），默认 **16**
    （现有安装升级零行为变化）；不做多选 list、不做数字输入框。`runtime_config.py` 照 `daily_review_limit` 写法加
    `_effective_ceiling` + 访问器 + `validate_updates` 枚举分支（bool / 非 int / 不在枚举 → `ConfigError` → PUT 422）；
    `describe_config` values/sources 增键。`ConfigUpdate` 加 `seed_grade_ceiling: int | None = Field(strict=True)`
    （strict 拒 `"9"`/bool/float 强转；**票面只提 ConfigResponse，实际必须加 ConfigUpdate 字段否则 extra=forbid 必 422**）。
  - **服务端过滤（同一把尺）**：`api/seed.py` 的 summary group-by 与 topics 列表加
    `or_(grade IS NULL, cast(grade, Integer) <= ceiling)`（**文本列字典序地雷：`'16' <= '9'` 为真，必须 cast**）；
    `api/quizzes.py` 的 quiz_topics 用 `_within_grade_scope` 复刻 SQLite CAST 语义（NULL→保留；int→比较；
    str→正则取前导整数否则 0→恒保留）。**grade NULL 一律保留**；非数字 grade（如 "七年级"）CAST 得 0 恒保留。
    **edges_total 与先修回溯不受限**。
  - **回溯不受限**：PrerequisiteEdge 遍历 / 前置诊断 / 错题已挂载点照常；上限式过滤下低学段恒在范围内，回溯天然安全。
    诊断端点（P1-7b）尚未存在，回溯断言落 `load_seed` 返回的 `SeedIndex.prerequisites_of` + quiz_topics 排除。
  - **SetupPage 三档单选**：`src/setup/gradeScope.ts` 纯函数（`GRADE_SCOPE_OPTIONS` 字面 [[6,小学],[9,初中],[16,高中]] +
    `parseGradeScope`），Radio.Group 文案「只影响可以主动选题的范围，不影响复习与诊断回溯。」；
    **前端不做任何 ceiling 过滤、不读 ceiling 做筛选**（守卫 grep src 确认含 ceiling 的文件仅 types.ts/SetupPage.tsx 且无 `.filter(`）。
  - **测试与可证伪**：新增 `tests/unit/test_seed_grade_ceiling.py` **40 条**（枚举字面钉死、字典序主锚点 grade "9"/"16"
    ceiling=9、同尺+独立重算、默认零变化、NULL ceiling=6、回溯双断言、计数同尺、PIN 挡+列表收窄、HTTP 422/200、前端无过滤守卫）
    + `test_quiz_api.py` / `test_seed_status.py` 各 1 条集成 + `wengu-web/tests/gradeScope.test.ts` 2 条。
    **五处变异各 RED → 还原 GREEN**：① 去 cast 改字符串比较（4 红）；② 放开枚举任意 int（8 红）；③ 去 NULL 保留（2 红）；
    ④ quizzes Python 侧退字符串比较（换靶点，2 红）；⑤ 前端注入 ceiling+`.filter(` 注释（grep 守卫 1 红）。
  - **验证（本人实跑）**：全量 `pytest -q` **824 passed**（基线 782 + 42 新）、`ruff check --no-cache .` 全仓绿、
    `npm run lint / test / build` 绿（**57 pass / 0 fail**）；`test_seed_provenance.py` 19 条仍绿；
    `git diff` 自证 `migrations/**` / `seeds/data/**` / `app/services/**` / `app/models/**` / 依赖清单零改动（9 改 + 3 新）。
  - **UI 取证（CDP headless Chrome）**：三档切换选择器条目数 10→4→7 + 刷新保持 + 360/412 无横向溢出，15 步全过、
    9 截图 + report.json 存档 `C:\Users\roc\AppData\Local\Temp\p59-evidence\`（allPass=true、console/http 零错误）。
  - **审核方需复核**：`test_config_api.py` 白名单外最小 2 行（describe_config 增键的必然连带）；DoD 回溯双断言按
    "无题前置根因点" 解读（ceiling=9 含小学，"小学点不在 quiz_topics" 仅当该点无题可组才自洽）；基线读盘 `1b67ae2`
    （票面 `0b8b8e3` / 卡块 `81ce118`）、DoD 基线 763 实为 782；SetupPage card ① 文案微调。
  - **（P5-10 后更新）**：全量收录落地后，默认 16 = 全学段可见（选择器多出小学 450 + 高中 707 个点），
    "默认 16 升级零行为变化"对当前读者不再成立；初中家庭建议把学段作用域调到 9（见 P5-10 词条）。

- **P5-5 开源基线收口（v2.8 §19-F / §19-F-1 A 方案；零迁移、零新依赖、前端零改动、seed 数据未扩）**（2026-11-16）：
  - **LICENSE 恢复纯 MIT 规范文本**：删除原 :15-17 插在 MIT 正文中间的第三方数据声明段
    （GitHub 许可证识别器因此判 `NOASSERTION` 的真因）；版权行保留 `Copyright (c) 2026 wengu (温故) contributors`。
    数据许可另置新文件 **`LICENSE-data.md`**（CC BY-NC 4.0 + SPDX + legalcode 链接、上游项目与作者
    **Aifeng**（GitHub `xiaoyang111222`）署名、快照 commit、"已修改：仅取初中子集 grade 7-9、跨学段先修边已丢弃"
    当前事实标注（664 点 / 1018 边 / 2803 题，**不预告扩段**）、非商用声明、上游"AI 初稿未经教师审核"免责转述、
    下游分发义务）。分层授权用分文件表达，**整体不称 OSI 开源软件**。
  - **seed 快照 provenance 钉死（只增键、不改既有键名与语义）**：`seeds/data/_source.json` 与
    `questions_source.json` 两边同键新增 `upstream_commit`（null → **`d58785cef744341bf02d41e5568ebb953595ab18`**，
    2026-10-23T12:40:17Z）、`upstream_commit_date`、`upstream_author`、`upstream_spdx: "CC-BY-NC-4.0"`、
    `code_spdx: "MIT"`、`modified`（题目口径：仅取 topicId ∈ 初中 664 点的题）、`disclaimer`、
    `snapshot_source`、`commit_evidence`（5 条字符串：zip 无 .git → 内容寻址反查；四 blob 逐一相等
    `79cd0a87…`/`76058ca5…`/`28cee1a8…`/`cc60a25e…`；父提交 `7dc3d6ad…` README blob `76db74d1…` 不等 → 唯一锁定；
    无 `cnl_` 排除 10-24 语文提交；topics 10-24 / questions 10-29 两次导入**同一快照**）。
    `loader.py` 只把 `_source.json` 存进 `SeedIndex.source`、现无消费方，增键安全；`unaudited`/`blind_verified`
    来自 topic 对象、不受影响。
  - **探测不猜（两脚本同规则）**：`import_seed.py` / `import_questions.py` 新增 CLI `--upstream-commit <sha>`
    显式覆盖（zip 来源必传）；未提供仍走 `git rev-parse HEAD`；**探测失败写 null 并打印 stderr 警告，
    严禁按导入日期猜测**。`write_out` 加可选 `commit_override` 参数（既有测试签名兼容、两旧测试文件零改动）。
    **脚本不自动发射策展 provenance 键**——它们是当前快照的取证工件，换快照重跑后须按 §19-F-1 重新取证策展
    （`seeds/README.md` 重生成节已写明，含"zip 来源必须显式传 --upstream-commit"）。
  - **新文件 `PRIVACY.md`（独立隐私声明）**：数据本土化清单（wengu.db / uploads / inbox / seeds_local /
    backups / app-config.json / .session_secret）；**外部转录上云的真实字段清单**（发送 = 擦除 PII + 裁剪后的
    卷面图片 + 版本化模板指令；返回 = 转录 JSON 9 字段落本地 inbox）与擦除指引，逐条对齐 `transcribe/README.md`
    §0 六条 checklist（擦除姓名/学校/班级/学号/座位号/家长签名/教师评语/EXIF、裁剪、告知、境内已备案禁境外、
    本地留存、离线替代）；**监护人告知与单独同意可直引文案**；离线 `/import` 一等公民；点名
    《个人信息保护法》《未成年人网络保护条例》。**指南引文口径纠偏（审核打回补正）**：
    《中小学生成式人工智能使用指南（2025年版）》发文主体写准为**教育部基础教育教学指导委员会**（2025 年 5 月），
    原文措辞分对象如实区分（教师「严禁…」/ 学生「避免…」/ 家长「避免…」），不把教师侧禁令套到用户身上；
    六条 checklist 保留不变、改标注为 **wengu 自定的内部硬门槛（严于指南的「避免」表述）**——
    处理未成年人学习数据，自愿按教师级标准自我约束。
    公网暴露前须加鉴权/隔离或走 Tailscale。**不再沿用"题目图片不进网络""完全不上云"旧口径**
    （内核零模型，但可选外部转录确实会把擦除 PII 的卷面送境内第三方 AI）。
  - **README 口径校正**：**前三行定位按 AGENTS §7 改写（审核打回补正）**——中英各一行
    「**本地优先的错题复习工作台（AI 转录为可选外挂）**」，前三行内明写**不判真实作业、不生成讲解、内核零模型**；
    去掉"自托管 AI 学习工作台 / AI learning workbench"的 AI 定语（内核零模型，称 AI 工作台与 §19 定位自相矛盾）。
    克隆地址占位符 `<你>` → `https://github.com/beiyunanpeng/wengu.git`（:45）；
    "数据不出家门 / 所有数据留在你自己家里"（:4 / :149 旧）→ "默认只留在本机 + 外部转录例外见 PRIVACY.md"；
    文档地图设计文档行**不写死版本号**（"版本以该文件首行为准"）并补 `PRIVACY.md` / `LICENSE-data.md` 两行；
    License 节改分层表述（代码 MIT + 数据 CC BY-NC，整体不称 OSI 开源软件）。
    `THIRD-PARTY-NOTICES.md` §1 补作者 / 快照 commit / 新文件链接；`docs/STATUS.md` Phase 5 行与 P5-5 行、
    `目录结构.md` 按盘上事实同步（英文 README 仍另票、未做）。
  - **测试与可证伪**：新增 `wengu-api/tests/unit/test_seed_provenance.py` **19 条**字面串守卫
    （LICENSE 纯净、两 source 署名字面串 + 新键两边一致、commit_evidence 四 blob + 父 SHA 钉死、
    探测无 git → None + 警告 ×2 脚本、override 生效 ×2、write_out null/override ×2、README 占位符清除、
    PRIVACY 正四串负两串、PRIVACY ↔ §0 字段逐条对齐、数据未扩 664/1018/2803、LICENSE-data/NOTICES/README 锚点、
    **指南发文主体 + 三对象措辞 + 内部硬门槛正断言 / 旧"教育部《…》严禁"套用户负断言**、
    **README 前 12 行四关键串正断言 / "AI 学习工作台"与"AI learning workbench"负断言**）。
    **七处变异各 RED → 还原 GREEN**：① LICENSE 加回第三方段；② SHA 错一位；③ 探测失败分支回退日期字符串；
    ④ 克隆地址改回占位符；⑤ PRIVACY 加回"题目图片不进网络"；⑥ PRIVACY 引文改回旧"教育部《…》明确严禁"口径；
    ⑦ README 首行改回"自托管 AI 学习工作台"。
  - **验证（本人实跑）**：全量 `pytest -q` **782 passed**（基线 763 + 19 新）、`ruff check --no-cache .` 全仓绿、
    `npm run lint / test / build` 绿（**55 pass / 0 fail**，前端零改动）、`transcribe/validate.py selfcheck --strict`
    **18 OK / 0 DRIFT / 0 WARN**（探针未动）；`git diff` 自证 `seeds/data/topics.json` / `dependencies.json` /
    `questions.json` 与 `wengu-api/app/**` / `wengu-web/**` / `migrations/**` 零改动，两 source 只增键
    （唯一删除行 = `upstream_commit: null`）。
  - **范围切分（未做、属审核方侧 gh 动作）**：GitHub 仓库 description / topics / homepage、首个 Release、
    Discussions 开启均未做；`license.spdx_id` 是否由 NOASSERTION 变 MIT 由审核方合并后跑 API 判定。
    英文 README / 整站本地化另票；§19-G-1 全量内置 + 学段作用域属 P5-9 / P5-10，本票未越界。

- **P2-14 主题切换（v2.7 §18 D10；纯前端、后端零改动、零迁移、零新依赖）**（2026-11-16）：
  - **浅色/深色切换**：`createTheme({primaryColor:"blue"})`（`src/theme.ts`，最小锚点、不改全站配色）+
    `MantineProvider theme defaultColorScheme="light"`；头部右侧新增 `ColorSchemeToggle`（`ActionIcon`+`Tooltip`，
    内联 SVG 日/月图标走 `currentColor`，**不引任何图标库**），**孩子区与家长区都可见、解锁与否都能切**。
    切换 label/icon/下一态由**纯函数库** `src/lib/colorScheme.ts` 派生（`nextColorScheme`/`colorSchemeToggleLabel`/
    `colorSchemeToggleIcon`/`chartTokens`，**不 import @mantine、不碰 DOM**，可被 node 单测直接覆盖）。
  - **主题只存 localStorage（Mantine 内置 `mantine-color-scheme-value`），不进 app-config、不进数据库**——理由写进
    `main.tsx` 注释：主题是**每设备的呈现偏好、不是学习数据**；`app/api/config.py:24` 把 `require_parent` 挂在
    **router 级**，**连 `GET /api/config` 都要 PIN**，放进去等于孩子连自己设备的外观都读不到/改不了，且把 UI 偏好
    伪装成业务配置。**本票是"localStorage 只准存呈现偏好、不准存业务数据"的边界样本，不是放宽数据入库的先例。**
  - **DashboardPage 4 处硬编码色改 Mantine 语义色（:207 一行两色按两个算，共 5 个值；逐处原值→新值）**：
    - `:106` 掌握度曲线网格 `stroke="#e9ecef"` → `chartTokens.grid` = `var(--mantine-color-default-border)`（浅 `#ced4da` / 深 `#424242`）；
    - `:114` 曲线 `stroke="#228be6"` → `chartTokens.line` = `var(--mantine-color-blue-filled)`（浅 `#228be6` / 深 `#1971c2`）；
    - `:117` 曲线端点 `fill="#228be6"` → `chartTokens.point` = `var(--mantine-color-blue-filled)`（同上）；
    - `:207` 打卡日历已点亮 `backgroundColor:"#12b886"` → `chartTokens.streakDone` = `var(--mantine-color-teal-filled)`（浅 `#12b886` / 深 `#099268`）；
    - `:207` 打卡日历未点亮 `backgroundColor:"#e9ecef"` → `chartTokens.streakIdle` = `var(--mantine-color-default-border)`（浅 `#ced4da` / 深 `#424242`）。
    - 数字色阶（`blue-6`/`teal-6`/`gray-2`）不随主题自适应，故一律换语义 var；**浅色下网格/未点亮由 `gray-2(#e9ecef)` 微调到
      `default-border` 的 `gray-4(#ced4da)`**（语义值，白底上更清晰），深色下由硬编码浅灰变为 `dark-4(#424242)`。**其它页面未顺手换色。**
  - **深色首屏防闪白**：`index.html` `<head>` 内联一段 IIFE（**零依赖**），paint 前读 `mantine-color-scheme-value`，
    合法值即预设 `documentElement[data-mantine-color-scheme]`；`try/catch` 兜隐私模式、非法/缺失回落默认浅色。
    **逐行理由见该脚本注释**；这是为消除深色刷新瞬间白闪所必需的最小改动，未引任何依赖。
  - **打印豁免（只配色、不改打印内容结构；`App.tsx` 与两个打印页 tsx 一字未动）**：`print.css` 仅在 `.print-shell` 块后
    **追加** `html:has(.print-shell){color-scheme:light}` + `html:has(.print-shell) body{background:#eef0f3;color:#111}`，
    把打印壳强制拉回浅色（特异性 (0,1,1)/(0,1,2) 压过 Mantine 的 (0,1,0)/(0,0,1)）；`:has()` 不支持时优雅降级——
    `.print-sheet{background:#fff}` 与 `@media print` 白底仍独立生效。**既有 `@media print`（`html,body #fff !important`、
    `.print-shell #fff`、工具栏 `display:none`）与卷面红绿语义色（`#a11`/`#116329`/`#fff5f5`/`#f0fff4`）全部原样保留、不因深色变低对比。**
  - **测试（禁 DOM 测试栈，不引 jsdom/vitest）**：新增 `tests/colorScheme.test.ts` **7 条纯函数 node 单测**
    （storage key 钉死、`nextColorScheme` 对合、label/icon 浅深两态、label/icon/next 三者自洽、`chartTokens` 5 值全为
    `var(--mantine-color-*)` 且无 `#`、5 映射 deepEqual 钉死）；"刷新保持/切换不发请求/localStorage 只有主题键"三条**一律 CDP 真实浏览器取证**（见下）。
  - **CDP 取证（自建 headless Chrome + Node 内置 WebSocket/fetch，零依赖；存档 `C:/Users/roc/AppData/Local/Temp/p214-evidence/`）**：
    干净浅色起步 `keys=[]` → 点切换 `light→dark`、`keysAfter=["mantine-color-scheme-value"]`、**`newRequestCount=0`/`newDataRequests=[]`**、
    刷新后仍 `dark`；深色 **1280/360/412** 三档看板（曲线 `line=rgb(25,113,194)`、网格/未点亮 `rgb(66,66,66)`、已点亮 `rgb(9,146,104)`，
    标题对比度 9.37 / 横幅 12.87 / 表格 8.2，**三档均无横向溢出**）+ `/review` 360/412 计时器 + `/review-calendar` 360/412 月视图（`2026年11月`、7 个计划日）；
    **打印豁免逐页各一条**：`/print/mistakes` 与 `/print/paper` **各自** 11 项断言全过——屏幕态 `.print-sheet` 白底 `rgb(255,255,255)` 深字 `rgb(17,17,17)`、
    `@media print` 仿真 `html/body/shell/sheet` 全白 + 工具栏 `none`、红绿语义色不变且可区分；`consoleErrors=[]`、`httpErrors=[]`。
  - **可证伪两处且换靶点（RED→还原 GREEN，两次输出存档）**：
    - **① 把 `:207` 未点亮改回硬编码 `"#e9ecef"`** → 深色三档 `idle=rgb(233,236,239)`（≠ 绿态 `rgb(66,66,66)`），
      截图对照**清晰可见**：打卡日历"近 30 天"一排刺眼浅灰方块凸出于深色卡（绿态为融入卡片的暗灰）；还原 → `idle=rgb(66,66,66)` 绿。
    - **② 删 `print.css` 的 `.print-sheet{background:#fff}` 一行** → **两个打印页取证都暴露**：`/print/mistakes` 与 `/print/paper`
      的 `screenSheetWhite` 与 `printSheetWhite` **同时 false**（`sheetBg=rgba(0,0,0,0)` 透明，白纸失去白底、融进浅灰壳），`allPass=false`；还原 → 两页 11 项全过。
  - **验证（本人实跑）**：`npm run lint` EXIT 0、`npm test` **40 pass / 0 fail**（含 7 新）、`npm run build` EXIT 0（chunk-size 警告为既有、非错误）、
    `ruff check --no-cache .`（**全仓**）`All checks passed!` EXIT 0；**`git diff -- wengu-api/` 为空（后端零改动）**、`App.tsx` 与打印页 tsx 零改动；零迁移、零新依赖。
  - **已知界外（如实上报、未改）**：深色看板副标题"只读确定性统计…"用 Mantine 标准 `c="dimmed"`（`#828282` on `#242424` = **4.04**，14px），
    三档各计 1 条 lowContrast；**非本票 4 处之一**，属 Mantine 深色默认 dimmed，本票禁"借主题之名全站换色"故不动；主文本（标题/表格/横幅）对比度均达标。

- **P2-12 复习日历（v2.7 §18 D9；只读投影、非自动排课、零新增状态、零迁移、零新依赖）**（2026-11-15）：
  - **新只读端点 `GET /api/reviews/calendar?from=&to=&today=`**：默认窗口 `today-7..today+30`；
    `from>to`→422、跨度 `>92` 天→422（恰好 92 放行）。按日返回
    `{date, planned:[{mistake_id,due_date,kind,overdue,completed}], done:[{date,type,mistake_id?}]}`，含空日。
  - **planned 取区间内 `due_date` 的排期行（含历史完成行）**，统一按 `Mistake.status=active` 过滤
    （与 `due_queue` **同一把尺**）；`completed` 由 `completed_at` 判定（`review_schedules` 无 status 列）；
    `overdue` = 未完成且 `due_date < today`。
  - **kind 沿用 `due_queue` 判定、不另建**：把选题/判型抽成 `review.task_pick`/`task_kind` 共用入口
    （`due_queue` 行为保持不变的等价重构）；kind 按查询时 `primary_topic_id` **现算**（P1-18 后主考点可事后更正），
    **不是快照、绝不落库**。
  - **done 按日归属采用 streak 的回退规则**（`completed_on` 优先 → 回退 `occurred_at` 的日期），
    但白名单是日历自己的 **9 个真实 event type**（`attempt_correct/attempt_wrong/recitation_reviewed/
    pomodoro_completed/review_scheduled/mistake_labeled/mistake_voided/mistake_reactivated/mistake_primary_topic_set`）：
    **不复用** `streak._learning_day`（只收 3 type）、**不照抄** dashboard `_review_completed_on`/`_recitation_completed_on`
    那套缺 `completed_on` 就返回 None 的口径（否则 5 类无 completed_on 的事件整类消失）；按 type 白名单扫 + Python 侧归属，
    不在 SQL 截 UTC 日。
  - **前端新路由 `/review-calendar` + 侧栏「复习日历」**（孩子组，插 `/schedule` 之后；`AppLayout`/`isNavActive` 一字未改，
    `/review-calendar` 不点亮 `/review`）：月视图每天标「N 道计划」（红=含逾期）、✓N 当日完成事实数，
    点某天看计划/完成清单并可跳 `/review`、错题号深链 `/mistakes/{id}`；**纯只读页，无任何 PIN 写操作**。
  - **测试**：+7 集成 +1 unit（3 条不同 due_date 归属/逾期/不重复计、回退口径专门一条、今日数字与 `due_queue` 一致 + kind 逐条相等、
    `>92`/`from>to`→422 + 默认窗口、与 `/api/calendar/events` 硬事件/课表互不混入、只读零写入 + 零网络 + 确定性、
    无 `completed_on` 的 5 类逐类各一条按 `occurred_at` 归日）；unit 以 `set(CALENDAR_EVENT_TYPES) == {9 个字面串}` 钉死白名单（增删任一 type 即红）；
    **三可证伪**：① 删 `_calendar_day` 的 occurred_at 回退→`assert 'review_scheduled' in []` 红、还原绿；
    ② kind 恒 `redo`→`{1:'redo',3:'redo'} != {1:'quiz',3:'quiz'}` 红、还原绿；
    ③ 删白名单成员 `mistake_primary_topic_set`→白名单钉死与 5 类归日两条同时红、还原绿（`calendar.py` 实现一字未改）。
  - **验证**：全量 `pytest -q` 763 passed、`ruff check --no-cache .`（全仓）绿、`npm lint/test/build` 绿；
    零迁移（head 仍 0023）；CDP 360/412 月视图 `scrollWidth === clientWidth` 无横向溢出取证存档。
- **P2-11 错因聚合卡（v2.7 §18 D9；只读聚合、零新增状态、零迁移、零新依赖）**（2026-11-15）：
  - **`GET /api/dashboard` 新增 `error_cause_distribution: [{cause,label,count}]`**：口径=**在册未掌握**
    （`status=active` 且非 `is_graduated`，与 P2-13 学科卡同一把尺），按**当前版本 `effective_labels().error_cause`**
    计数（确认值优先、未确认回退建议值，唯一入口不绕过）；未填错因**单列 `unlabeled`（未标注）、不塞进 `other`**；
    只输出 `count>0` 的桶，按 count 降序、cause 升序。
  - **避开照抄陷阱**：`_mistake_rows` 扩到版本列时**不照抄** `_confirmed_concept_ids` 的
    `confirmed_by IS NOT NULL` 过滤——那会把"只被外部 agent 建议、孩子未确认"的题整类漏掉；
    行不按 confirmed_by 过滤、只对**取值**用 confirmed-else-suggested。
  - **自洽算式**：`sum(error_cause_distribution 各项) == sum(subjects[].active)`，与学科卡**共用同一份
    `_mistake_rows` 输入与同一个 `graduated_ids`**；右端**不用** `inventory.active`（含已毕业、不按 status 过滤）。
  - **前端看板新增「错因分布」横向条卡**（与薄弱分布同区域同风格）：7 错因条可点跳
    `/mistakes?error_cause=<键>`（**复用 P2-9 既有筛选、不新增端点**）；`unlabeled` 仅展示不可点（现有筛选无法表达"无错因"）。
  - **`MistakesPage` 错因筛选改以 URL 为唯一真源**（镜像 subject）：页内 Select 回写 `?error_cause=`，
    深链进来即已筛选；「清除筛选」**一次性删除 subject+error_cause**（避免两次 `setSearchParams` 基于旧闭包互相覆盖）；
    「导出打印」顺带尊重深链错因。
  - **测试**：+3 集成（suggested-only 反例钉照抄陷阱、confirmed/suggested/unlabeled/other 混合+自洽+零写入、
    改判后数字变）；**可证伪**：临时把取值改成只取 `confirmed_error_cause`→suggested-only 断言红、还原绿。
  - **验证**：全量 `pytest -q` 755 passed、`ruff check --no-cache .`（全仓）绿、`npm lint/test/build` 绿；
    零迁移（head 仍 0023）；CDP 360/412 无横向溢出 + 错因条点击穿透（概念不清→`concept_unclear`→共 2 道）取证存档。
- **P1-18b 审计事件幂等键的"往返维度"纠偏（v2.8 §19-J；零迁移、纯服务层）**（2026-11-14）：
  - **成因（审核方出卡错，§19-J）**：P1-18 键 `mistake:{id}:primary-topic:{base_version}:{to}` 中 `base_version`
    对该端点恒定（不 bump `current_version`），区分度只剩 `to` → `A→B→A→B` 第 3/4 次撞键被
    `_insert_or_fetch` 静默吞掉，四次动作只落 2 条审计；`mistake:{id}:void`/`:reactivate` 连变化维度都没有，
    第二次作废同样被吞。**后果不止审计链**：`dashboard.void_events/reactivate_events` 与
    `event_stats.by_type` 按事件行数计数会少计。
  - **修复**：三处键各补单调序号 `n` = 同 mistake 同 type 已有 `learning_events` 行数（同事务 `select func.count()`，
    新增 `_next_event_seq`）：`...:primary-topic:{base_version}:{n}:{to|null}`、`...:void:{n}`、`...:reactivate:{n}`。
    **不用 uuid/时钟桶**（序号是事实推导值、可确定性重放，与 `v{version}` 同构）；**不关去重**——三处状态级早退
    保证同值/同态重试走不到 `record_event`，n 不是重复计数器。
  - **历史事件一字不动**：不回填旧键、不改 payload、不删行；新旧键天然不撞、历史链不回溯补齐（有意）。
    键之外一字不改：payload、根表写入、409/422/乐观锁、版本表与 `current_version`、streak 白名单均保持现状。
    **明确不动** `review:schedule:{id}:init`、recitation 按日粒度、`grading:v{n}`/`mistake:v{n}`（本就含变化维度）。
  - **测试只紧不松**：7 处字面键断言按新格式补全（n=0 起，禁 startswith/正则/删断言）；新增三组锚点
    （`A→B→A→B` 恰 4 条且 from/to 逐条正确、`作废→撤销→作废→撤销` 恰 2+2、同值/同态重试 0 增且 `updated_at` 不变）
    + 看板计数与现场行数/`recompute.stats` 独立重算双向对齐；P1-18 既有锚点保留，:2033 docstring 改口径
    （to_topic_id 由字面键相等钉、往返防线移到 n）。
  - **验证**：全量 `pytest -q` 752 passed、`ruff check --no-cache .` 绿、`npm lint/test/build` 绿（前端零改动）；
    可证伪四次（primary 去 n→`assert 2==4` 红/还原绿；void 去 n→`assert 1==2` 红/还原绿）；零迁移（head 仍 0023）。
- **P1-18 主考点可设定与更正（v2.8 §19-I；零迁移、零新依赖）**（2026-11-14）：
  - **新端点 `POST /api/mistakes/{id}/primary-topic`**（孩子区免 PIN，与 `/labels`/`/notes`/`/images` 同级）：
    body `{primary_topic_id: str|null, actor∈{student,parent}, base_version}`；`base_version≠current_version`→409、
    voided→409、未知 seed→422（稳定码、不含题干）、**同值幂等 no-op**（不写事件、不改 `updated_at`、返回当前详情）。
  - **写根表 `mistakes.primary_topic_id`+`updated_at`，追加 `learning_events` 新 type `mistake_primary_topic_set`**
    （payload 仅 `from_topic_id/to_topic_id/actor/base_version`；幂等键
    `mistake:{id}:primary-topic:{base_version}:{to_topic_id 或 null}`）；**不 bump `current_version`、不追加
    `mistake_versions` 行**——根表未被 append-only 触发器钉（触发器只钉版本表与事件表，见 §19-I 口径纠正）。
  - **`MistakeDetail` 补 `primary_topic_id`/`primary_topic_subject`**：复用 `services/subjects.subject_for_topic`
    唯一学科尺（与 P2-13 看板/筛选同口径），前端不另建映射；列表/详情/`/labels` 三处投影同步补齐。
  - **前端详情页新增「主考点」卡**：学科徽标（未挂=灰「未挂考点」）+ 复用 `CategoryPicker` 的设定/更正/清除控件
    （清除在无草稿时禁用）；409 自动刷新重试提示；**核对页交互与转正闸门一字未改**。
  - **主考点不参与** mastery/排期/streak（`streak.LEARNING_EVENT_TYPES` 不收新 type）；改后同 today 的 due 中该题
    kind 由 redo/self_eval 变 quiz（题库有题）或 `bank_gap=true`（无题不抛错）；学科卡归位、`inventory.unassigned_active` 减一。
  - **测试与取证**：`test_mistakes_api.py` +5 集成（根表+审计唯一写入且历史零改动、幂等键含 `to_topic_id` 的
    **可证伪锚**、409/409/422/404/非法 actor、孩子区免 PIN、mastery/排期/streak 全等 + due kind 迁移 + 学科卡归位）；
    全量 `pytest -q` 749 passed、`ruff check --no-cache .` 绿、`npm run lint/test/build` 绿；CDP 真实驱动 Select
    设定→保存→清除三态截图 + 360/412 两档 `scrollWidth === clientWidth` 取证存档。
- **TICKETS 新增 P1-18「主考点可设定与更正」卡**（2026-11-14，出卡前读盘核四处机制）：新端点
  `POST /api/mistakes/{id}/primary-topic`（孩子区免 PIN，与 `/labels`、`/notes`、`/images` 同级），
  **写根表 `mistakes.primary_topic_id` + 追加 `learning_events` 新 type `mistake_primary_topic_set` 做审计**，
  不 bump `current_version`、不追加版本行；`MistakeDetail` 补 `primary_topic_id`/`primary_topic_subject`，
  详情页加「设定/更正主考点」控件（复用 `CategoryPicker`）。DoD 四条硬断言：掌握度全等不变、
  排期行数与 `due_date` 不变、改后 due 自动出 quiz、学科卡从「未挂考点」归位且 `unassigned_active` 减一。
  本票解锁 P1-10/P1-11 同类题考核与 P2-13 学科卡在真实数据上的价值（生产库 3 条错题主考点全 NULL）。
- **§19-I 口径纠正（审核方第 10 次写错，改卡不由 agent 背）**：原写 P1-18「走追加版本、不改历史」不成立——
  `primary_topic_id` 在根表 `mistakes`（`models/mistakes.py:41`），`append_mistake_version`
  （`services/events.py:90-147`）参数里没有该列、版本表也存不了；append-only 触发器只钉
  `mistake_versions`（0008:115）与 `learning_events`（0002:55），**根表未被钉**（void/unvoid 本就就地翻 status）。
  正确口径 = 改根表 + 追加事件审计。
- **P2-13 看板信息层级：主 CTA + 各科入口卡（v2.7 D2；零迁移、零新依赖）**（2026-11-14）：
  - **新增 `app/services/subjects.py` = 学科归并唯一口径**：`primary_topic_id → knowledge_seed.subject`，
    查不到 seed（含未挂主考点）落 `未挂考点`。看板学科分布与错题本 `subject` 筛选**共用同一把尺**
    （`category_id` 是知识点 id、不是学科，见 §19-H）；独立成模块是因为 dashboard 已 import mistakes，反向会成环。
  - **`GET /api/dashboard` 新增 `subjects: [{subject, active, graduated, total}]`**：`active`=该学科在册未掌握、
    `graduated`=该学科在册 `recompute.is_graduated`、`total=active+graduated`；**voided 三项都不计**；
    全部从事件事实现算，不新增列、不建派生表、不做缓存。恒等式 `sum(subjects[].total) == inventory.active`；
    `graduated_total` **语义不变**（仍含 voided 且已毕业），故 `graduated_total - sum(subjects[].graduated)` = voided 且已毕业数。
    **DoD 两条算式经审核方裁定修正**（卡语义保留）：`sum(total)==inventory.active`、`sum(graduated)` 对齐 voided 排除后的重算。
  - **`GET /api/mistakes` 新增可选 `subject`（≤64 字符）**：经 seed 归并过滤，与 `q`/`category_id`/`error_cause`/`mastery_state`
    可组合；分页 `total` 为过滤后总数；未知学科名返回空集不报错。
  - **前端**：`DashboardPage` 首次引入 `useNavigate`——主 CTA「开始今日复习」跳 `/review`，`due.total===0` 时文案改
    「今天没有到期复习」但**仍可点击**（无禁用态）；各科入口卡（收录 / 已掌握 + 进度条）点击**直跳** `/mistakes?subject=<学科>`，
    无中间选择步骤；`MistakesPage` 从 URL 读 `subject`、渲染为可清除徽标并纳入「清除筛选」（四项 → 五项）。
    纯函数抽到 `src/lib/dashboard.ts` 供 node 原生测试断言（仓库无 jsdom/RTL，零新依赖）。
  - **一字未改**：既有 9 张 MetricCard、掌握度曲线、薄弱分布、题库缺口、事件事实的语义与顺序；看板仍为只读投影。
  - **测试与取证**：`test_dashboard_api.py` / `test_mistakes_api.py` 各 +1 集成（含 voided 已毕业不对称、恢复后对齐、
    学科×知识点双轴独立、分页契约）；新增 `wengu-web/tests/dashboard.test.ts` 6 条；全量 `pytest -q` 744 passed、
    `ruff check --no-cache .` 绿、`npm run lint/test/build` 绿；360/412 两档 `scrollWidth === clientWidth` 取证截图存档。
- **TICKETS 第四批四卡**（2026-11-14，出卡前逐条读盘核端点/字段/行号）：**P2-13** 看板主 CTA + 各科入口卡
  （`subjects` 现算 `active/graduated/total`，并为卡片提供真实消费方新增 `GET /api/mistakes?subject=`）、
  **P2-11** 错因聚合卡（计数走 `effective_labels` 优先级，未填错因单列 `unlabeled`、不塞进 `other`）、
  **P2-12** 复习日历只读投影（新 `GET /api/reviews/calendar?from&to` + `/review-calendar` 路由与 NAV 第 12 项）、
  **P2-14** 主题切换（偏好存 localStorage 不进 app-config、打印视图豁免深色）。
  四卡同步合订进 `docs/tooling/qoder-build-plan.md`（含内联投单纪律，可整段复制投单）。
- **设计文档新增 §19-H（出卡时的读盘纠正）**：`category_id` 是 `knowledge_seed.id`（粗粒度知识点）**不是学科**，
  学科在 `KnowledgeSeed.subject`；「已掌握」在盘上有 `recompute.is_graduated()`（attempt 事件尾部连对）与
  `review_policy.mastery_state()`（review 事件重放）**两个语义不同入口**，第四批统一取 `is_graduated`、
  禁止第三套，若两口径对同一数据集给出不同数字须单独开票而非各票自行挑选；
  `learning_events` **不存在** `mistake_confirmed` 类型（测试夹具里的该字符串属误导），真实类型 8 个且无统一枚举，
  日历/看板类投影必须用显式类型白名单常量。
- **P4-6 公式题判分：受限 LaTeX 子集 + `sympy` 等值判断，不可判降级自评（v2.8 §19-E；零迁移、零新依赖）**（2026-11-13）：
  - **路径（审核方 2026-11-12 定死）**：**不引入 antlr**（`sympy.parsing.latex` 需 antlr4-python3-runtime，属新重依赖，本票拒绝）。
    改**确定性字符串规则**把受限 LaTeX 子集归一为 sympy 可解析式，再做等式判断；超出子集或不可判 → **降级孩子卷面自评**并标
    `formula_fallback`，**绝不猜对错**。`sympy>=1.13,<2` 原为"已声明未使用"依赖（`grep sympy app` 零命中），**本票是其首次真正启用**；
    **`requirements.txt` 零变化**（`git diff origin/main -- wengu-api/requirements.txt` 为空）。
  - **新增 `app/judge/latex_subset.py`**：纯字符串转换器（**不解析任意 LaTeX**），支持 `\frac{a}{b}`、`\sqrt{a}`、`a^{b}`、
    `\cdot`/`\times`/`\div`、`\left`/`\right`、`\%`、`\pi`、`e^{x}`、四则/括号/等号两侧与隐式乘法（`3x`→`3*x`）。
    超出子集（`\int`/`\sum`/矩阵/`\begin{...}`/未识别宏/`n` 次根/缺参/括号不配对/坏转义/空/超长）→ 抛 `UnsupportedLatex(reason)`。
  - **`judge/normalize.py` 增 `formula_equivalent(a, b) -> bool | None`**（`None`=不可判）：先走现有 NFKC/有理数/单位规则，
    再试 sympy。`sympify` **前后双白名单**：转换式先过 AST 校验（仅 `Expression/Constant/Name/BinOp/UnaryOp/Call`，
    变量名 ∈ 受限符号集、常量 `int|float` 且 `abs≤1e15`、`Call` 只允许 `sqrt` 单参、`Pow` 常量指数 `abs≤1000`、节点数 `≤200`），
    `sympify(rational=True, locals=…)` 后再查 `free_symbols ⊆ 白名单`、`Function` 原子 ⊆ `{exp}`；**禁 `eval`/`exec`/属性访问/下标/任意函数调用**。
    等值只用 `Eq` 与 `simplify(lhs-rhs)==0`（等式两侧作差求比值，**含自由符号的等式保守返回 `None`**），**不用 `.equals()`**（随机数值测试，非确定性）。
    DoS 守卫：`MAX_FORMULA_CHARS=1000`。`judge_answer` 仅当**作答或任一参考答案含 LaTeX 标记**（`\宏`/`\%`/`^`）时进公式分支；
    **`【依赖图形】` 题二次守卫不启用**（上游 `is_answerable` 已把 `figure` 题排除在 `mode=system` 外）。
  - **口径（P4-6 返工③，仅说明不改实现）**：公式判分触发面是**「仅标记触发」**——作答或任一参考答案含 `\宏`/`\%`/`^` 才进公式分支；
    工单卡提到的 `answer_kind == formula` **并未实现**。纯文本等式（如 `2(x-3)+4=3x-5` 与 `x=3`）**不含标记 → 不进公式分支**，
    由既有文本/有理数规范化比对处理；该行为由 `test_formula_detection_is_narrow_and_excludes_figures` 钉住（DoD 措辞由审核方改卡）。
  - **三个考核面接入 fallback（只接系统自造同类题，绝不接真实作业链路）**：手动组卷 `quiz.py`、加练 `practice.py`、到期考核 `review.py`
    的 `system` 判分得 `uncertain/formula_fallback` 时——若客户端补了卷面自评 `correct` 则降级 `source=student_self` 并在事件 payload 打
    `formula_fallback=True` 标签；否则 quiz/practice 回 `uncertain`（不落库），review 抛 `ReviewQuizFormulaFallback` →
    **HTTP 422 `detail={"message":…, "reason":"formula_fallback"}`**。**标签只作展示/审计，不进判分结论、不改掌握度与排期算法**；
    加练面**仍只写 `practice_records`、绝不写 attempts/events**。同输入重放幂等（quiz/review 按事件回放、practice 按 dedup 复用）。
  - **前端**：`api/client.ts` 增 `FORMULA_FALLBACK_MESSAGE`（「公式题：系统未自动判定，请自评或家长核对」）+ `isFormulaFallback(error)`
    （`ApiError.status===422 && detail.reason==="formula_fallback"`）；`PracticePage`/`ReviewPage`（到期考核 + 手动组卷）对 fallback 题
    渲染橙色文案 + 做对了/没做对自评按钮，徽章区分「服务端判分」与「学生自评」，其余题照常记录、可单独补交自评。
  - **一字未改**：`judge_answer` 既有**非公式路径**行为与既有断言；题库 `verify` 仍走入库 AST 沙箱 `verify_sandbox.py`（本票不改）；
    真实作业不在系统内判分的纪律不变。
  - **测试**：新增 `tests/unit/test_latex_subset.py`（18 条确定性转换 + 11 条超子集抛错带 reason + 非字符串/超长/重放/去空白）、
    `tests/unit/test_judge_formula.py`（**18 条正例对**含 `\frac{1}{2}≡0.5`、`2(x-3)+4=3x-5≡x=3`、`\sqrt{16}≡4`、`50\%≡0.5`、`e^{x}≡E**x`；
    负例不误判为对；超子集→`None`→降级；**注入用例 `__import__('os')`/`open(...)`/属性/下标/`lambda` 被白名单拒绝**；`eval`/`exec` monkeypatch 守卫；
    巨指数拒绝；同输入重放一致；图形题识别与跳过；非公式路径不变；**返工① +10 条白名单承重墙用例**：直接测 `_parse_formula_side`
    断言精确 reason（`forbidden_node`/`bad_call`/`forbidden_name`/`forbidden_constant`/`forbidden_call`/`const_too_large`），
    `nodes=[]` 变异→10 条全红、还原→全绿）、`tests/integration/test_formula_fallback_api.py`
    （5 条：quiz 正例 `system_quiz` 无标签 + 重放、quiz fallback→自评降级 + 标签 + 重放、practice fallback **零 attempts/events**、
    review fallback **422 reason** + 补自评 `student_self` + 标签 + 重放、**返工② 标签惰性断言**：先系统判对建立非平凡 mastery，
    再 fallback 自评，断言 `recompute.mastery()`/下次到期日/判分结论字段与「剥 `formula_fallback` 标签的孪生输入」逐项一致 + mastery=0 反证）、
    `wengu-web/tests/formulaFallback.test.ts`（6 条 `isFormulaFallback`）。
  - **实跑**：全量 **742 passed**（较 P4-5 的 618 增 124：公式单测 119 + 集成 5；含返工① +10 白名单单测、返工② +1 集成；unit 496/integration 235/e2e 11）；全仓 `ruff check --no-cache .` 绿；
    `npm run build` 绿（5.45s）；`npm test` **26 passed**（20 基线 + 6 新增）；`requirements.txt` 零变化（git diff 为空）。
  - **残留 / 审核方需复核**：① 子集只覆盖初中常见公式，超出即降级自评（**设计预期，非缺陷**）；含自由符号的等式等价保守返回 `None`（不猜）；
    ② 等值用 `simplify` 作差/比值（确定性），**未用 `.equals()`**；③ 公式判分**只接系统自造考核**，真实作业链路零接入；
    ④ **无生产存量公式题复跑**（集成用自建 `cnm_formula` 考点 + 一道 `\frac{1}{2}` 题）；⑤ 前端 fallback UI 经 `npm run build`/单测验证，
    **未做浏览器端到端取证**（本票未起 dev server 走查）。

- **P4-4 后端健壮性与可观测性小修：seed 显式降级 + `occurred_at` 索引 + 同步 IO 收口 + 迁移回退说明（设计文档 §19-E）**（2026-11-13）：
  - **seed 装载失败显式可观测（不崩溃、不静默）**：新增进程内状态 `app/seed/state.py`
    （`SeedStatus` 冻结数据类 + `set/get/reset_seed_status` 单例，纯模块无 app 依赖）；
    `app/seed/loader.py` 加 `classify_seed_error()` 把异常映射成**安全错误类别**
    （`format`/`json`/`io`/`unknown`，**绝不回传 `str(exc)`/绝对路径/题目文本/堆栈**）。
    `main.py` lifespan 的 `except` 改 `logger.error("…类别=%s…", category)` + `set_seed_status(loaded=False, error=category)`
    ——**不用 `logger.exception`**（其堆栈含 `SeedFormatError` 的题目 repr 与路径，会泄漏 PII，AGENTS §5/§9）；
    成功分支 `set_seed_status(loaded=True, error=None)`。服务**仍以空 seed 继续启动**（家庭可用性优先，显式降级而非静默）。
  - **公开只读端点**：`GET /api/setup/status`（`public_router`，**不挂 `require_parent`**）增
    `seed_loaded: bool` + `seed_error: string | null`（只给类别）。前端 `SetupStatus` 增 `seedLoaded`
    状态（`null` 默认，fetch 失败留 `null` 不误报），`AppLayout` 在 `seedLoaded === false` 时渲染红色
    `Alert`（`aria-label="学科 seed 未装载警告"`，文本「学科 seed 未装载：检查 seeds/data/*.json」）。
  - **迁移 0023（可逆）**：给 `learning_events.occurred_at` 建索引 `ix_learning_events_occurred_at`
    （`services/dashboard.py` 掌握度曲线按 `occurred_at` 排序过滤的消费方）；`LearningEvent.__table_args__`
    同步三索引。用 `sa.inspect(...).get_indexes()` 守卫的幂等 up/down，**纯加索引、不碰 0008 触发器、不 batch 重建**。
    head 推进到 `0023_learning_events_occurred_at`。
  - **同步 IO 收口**：`runtime_config.save_config` 的写盘改 `await asyncio.to_thread(_write_json, …)`
    （内含 `os.fsync`），与同仓 `services/backup.py` 一致；**原子写（同目录 tmp + `os.replace`）与
    `asyncio.Lock` 文件锁语义不变**，不在 async 路由里保留同步 fsync。
  - **文档**：`docs/deploy/backup-restore.md` 补 §8「破坏性迁移与数据回退（0013 / 0019）」——
    二者 upgrade 直接 `drop_table`、downgrade 只重建空表，**逻辑可逆、数据不可逆**，升级前备份是硬前置。
    **未改 0013/0019 已合并历史迁移内容**（只补文档）。
  - **测试**：新增 `tests/integration/test_seed_status.py`（4 条**真跑 lifespan** 集成：坏 JSON 降级服务仍起、
    坏结构降级 + **PII 守卫**（`_LogCollector` 直挂 `app.main` logger，断言题目标记/`tmp_path` 绝对路径不出现在
    status 与日志、`format` 类别在日志、`Traceback` 不在日志）、不可读文件 `io` 类别、修复后重启翻转 `loaded=true`）
    + `tests/unit/test_seed_state.py`（3 条：分类映射、分类不泄漏、单例往返）+ 迁移 0023 DDL 原文守卫
    （up/down/up 逐字节一致、索引与 ORM `CreateIndex` 编译一致）。`test_config_api.py` / `test_closed_loop.py`
    的 setup status 断言扩 `seed_loaded`/`seed_error`。
  - **可证伪（两次 RED→GREEN 已留痕）**：① 临时改坏 0023 downgrade 的索引名 → 迁移守卫变红 → 改回 → 绿；
    ② 临时把 lifespan `logger.error` 改回 `logger.exception` → PII 守卫变红（堆栈泄漏题目 repr）→ 改回 → 绿。
  - **conftest 锁隔离（回归根因修复）**：`to_thread` 让出后并发写会把模块级 `asyncio.Lock` 绑到首个竞争循环，
    跨测试函数级循环触发「bound to a different event loop」。新增 autouse `_reset_config_file_lock`
    每测试前后换新锁（**仅测试隔离**，生产单循环不受影响、文件锁语义不变）。已用「同步写反证」定位根因
    （改回同步写两并发测试全绿、还原 `to_thread` 复现），非纸面绕过。
  - **实跑**：全量 **610 passed**；全仓 `ruff check --no-cache .` 绿；`npm test` **20**（16 基线 + 4 新增 `seedBanner` 纯函数单测）；`npm run build` 绿（6.38s）。
    **浏览器取证（隔离临时库 + vite 代理回环 8080，未碰生产数据）**：坏 seed 启动 → `/health` ok、
    `/api/setup/status` `seed_loaded=false`/`seed_error=json`、前端红色横幅出现（DOM 断言 `aria-label`/文本/红色 +
    无障碍快照）；修复 `topics.json` → 重启后端 → 刷新前端 → 横幅消失、`seed_loaded=true`/`seed_error=null`。
    **截图因 in-app 浏览器隐藏态（`NATIVE_BROWSER_VIEWPORT_UNAVAILABLE`）不可用**，改用 `evaluate_script`
    DOM 断言 + `take_snapshot` 无障碍树取证（两态均留痕）。
  - **横幅显隐回归保护（返工补强）**：显隐条件抽为 `wengu-web/src/setup/seedBanner.ts` 纯函数
    `shouldShowSeedBanner`（仅 `seedLoaded === false` 返回 `true`）+ `tests/seedBanner.test.ts` 4 条 Node 单测
    （`false→true`/`true→false`/`null→false`/`undefined→false`），承担 durable 回归保护；`AppLayout` 改调用该函数，
    渲染/样式/文案/位置逐字不变。**浏览器截图因环境不支持未做**，原 DOM 取证记录保留为历史事实。
  - **残留 / 审核方需复核**：① `occurred_at` 索引是**前瞻性**的——`dashboard._load_events` 仍 `ORDER BY id`
    全量加载、`_mastery_curve` 在 Python 排序过滤，**查询计划未变、未重构 dashboard**（按本票禁止条款）；
    ② `logger.error` 无堆栈（防 PII 必需），排障只给类别；③ alembic `fileConfig` 在测试进程内会禁用
    `app.main` logger（`disable_existing_loggers`），PII 守卫已用直挂 handler + `monkeypatch disabled=False`
    规避，**生产单独跑 alembic 不受影响**；④ `to_thread` 暴露的模块级锁跨循环脆弱性已用 conftest 每测试换锁隔离。

- **P5-8 转录契约收口 T2：三方字段对齐 + 文档口径 + CI + 后端行为锚定（v2.8 §19-D；改现有文件）**（2026-11-13）：
  把 P5-7 留下的「后端 10 键 / 模板 9 键 / 契约 9 键」三方漂移收口。① **契约对齐**：`contract/ingestion_v1.json`
  `fields` 补 `correction_notes:500` → **10 键与后端 `FIELD_LIMITS` 完全一致**；`template.version` 1→**2**；
  `status` proposal→**active**。② **模板不重复升版**：`docs/templates/doubao_transcribe_v1.md` 保持 **v2**——
  发给模型的指令与 `schema_fields`（9 键）一字未动，只在「给施工方」段补字段口径说明，**无语义变更故不升 v3**。
  ③ **`verify` 显式声明为题库通道专用**（二选一取「不向转录端暴露」）：`verify` 是 `agent_bank_transcribe_v1`
  的答案自洽表达式（入库 AST 沙箱核验），转录端只转录不推理、不得生成；契约新增 `template.bank_only_fields=["verify"]`
  + 理由，`selfcheck` 按「**契约字段 − bank_only_fields == 模板 schema_fields**」判定（含 bank_only ⊆ 契约字段守卫），
  **不靠忽略项蒙过**。④ **selfcheck 补强**：新增**模板 `id` ↔ 契约 `template.id`** 断言；把原「退役目录是否存在」
  检查改为「**文档引用的回归目录必须存在**」（`transcribe/evals/` 存在 + 文档引用 live 路径 + 不再出现退役旧路径）。
  ⑤ **文档口径**：模板「与 wengu 系统的契约」与旧 Skill 的回归目录改指 `transcribe/evals/`；
  `docs/tooling/wengu-transcribe.md` 加**已迁移横幅**指向便携 `transcribe/skills/wengu-transcribe/SKILL.md`、
  正文存档为历史草稿（不删历史），删除开发者本机绝对路径、inbox 改仓库相对默认 `./data/inbox`（`WENGU_INBOX_DIR` 覆盖）。
  ⑥ **后端行为锚定**：新增 `wengu-api/tests/integration/test_transcribe_contract_anchor.py`，直接加载
  `transcribe/evals/fixtures/*.json`，用后端真实 `validate_envelope`/`validate_and_normalize` 断言与 `_expect` 一致
  （**不复制校验逻辑、不 import transcribe 包**，13 用例参数化）。⑦ **CI 新增独立 `transcribe` job**：
  `selfcheck --strict` + `evals` + `py_compile`，**不装任何额外包**、不并入 api job；锚定测试由 api job 的 pytest 覆盖。
  包内 README §5 / CONTRACT §3·§6 同步为收口后口径。实跑：`selfcheck --strict` **18 OK / 0 DRIFT / 0 WARN 退 0**、
  `evals` **13/13**、锚定测试 **13 passed** 且**可证伪**（临时把后端长度校验 `limit`→`limit*1000` →
  `overlong_subject_rejected` 变红 1 failed/12 passed → 还原 → 13 passed，`ingestion.py` diff 归零）；
  `bank_only` 规则可证伪（清空 `bank_only_fields` → 模板 schema 项 DRIFT 退 1 → 还原 → 0 DRIFT）；
  全量 **602 passed**、全仓 `ruff check --no-cache .` 绿、`npm run build` 绿。
  **残留**：`correction_notes` 超长负例由既有单测 `test_normalize_correction_notes_overlong_and_bad_type` 覆盖，
  不在 13 条 fixtures 内（fixtures 保持 P5-7 原样、未增删）；TICKETS/qoder-build-plan 中作为「问题陈述」引用的退役旧路径
  属历史文本，未改。**转录准确率仍未验证**（无真值样本），本票只验契约一致性与负例拦截。

- **P5-7 转录可选包 T1：`transcribe/` 随仓库分发 + 两处包内修复（v2.8 §19-D；纯新增）**（2026-11-12）：
  新增 `transcribe/`（SOP README、CONTRACT.md、纯标准库 `validate.py`、机器可读契约
  `contract/ingestion_v1.json`、通用 Skill `skills/wengu-transcribe/SKILL.md`、脱敏合成 fixtures）。
  **不进 `wengu-api/requirements.txt`、不进 API 镜像、不进 CI 主链依赖**，后端零模型内核不变。
  包内修复：① `validate.py` 入口重配置 stdout/stderr 为 UTF-8 + replace，Windows 默认 GBK
  cmd/PowerShell 下 `selfcheck`/`evals`/`check` 不再抛 `UnicodeEncodeError`、汇总与退出码完整；
  ② `selfcheck` 新增 **portable Skill 校验**（`template_ref`/`contract_ref` 指向 + 模板
  `id`/`version`/`channel` 与契约对齐，不一致报 DRIFT，旧 Skill 检查保留）；③ 修 2 处 ruff `UP038`
  （`isinstance` 元组改 `X | Y`，不用 exclude/noqa 绕过）。契约 `status` 保持 `proposal`、
  `template.version` 保持 1、`fields` 不动（三方对齐属 P5-8）。实跑：GBK 默认控制台三命令无 traceback、
  `--strict` 有 DRIFT 退 1 / 无 DRIFT（隔离沙箱）退 0、`evals` 13/13、`py_compile` OK、
  全仓 `ruff check --no-cache .` 绿；portable 引用可证伪（改坏 `template_ref`→新增 DRIFT，改回→消失）。
  **转录准确率未验证**（无真值样本），本票只验契约一致性与负例拦截。

- **§19-E 参数定稿 + P4-5 / P4-6 出卡**（2026-11-12）：mastery 窗口 **N=20**（样本 <5 回退全历史，
  毕业判定与 `GRADUATION_STREAK` 不动）；公式题判分**不引入 antlr**，改受限 LaTeX 子集归一 +
  `sympy` 等式判断（白名单、禁 eval），不可判则降级自评并标 `formula_fallback`。
  顺带记录：`sympy` 原为"已声明未使用"依赖，P4-6 是其首次启用。
- **设计文档新增 §19（v2.8）：外部评估 + 转录可选包决策**（2026-11-12，逐项确认 10 项）：
  转录=独立可选包（不进运行时）、外转为主 + 强制 checklist + 离线路径一等公民、对外定位改"本地优先的错题复习工作台"、
  根目录旧文档归档横幅与 PII 隔离、CC BY 全项 + "MIT 代码 / CC BY-NC 数据"分层、技术债六项全做；
  AGENTS §5/§7/§9 同步（转录包边界、对外定位、数据与隐私口径）。
- **TICKETS**：新增 P5-7（转录包 T1，含 Windows GBK 控制台崩溃与 portable Skill 未校验两处修复）、
  P5-8（契约收口 T2：模板 v2 + 文档口径 + CI + 后端 fixtures 行为锚定）、P4-4（seed 显式降级 +
  `occurred_at` 索引 + 同步 IO + 迁移回退说明）；P5-5 扩卡（README 定位 / 克隆地址 / 隐私声明 / CC BY / 仓库元数据 / Release）。
- 根目录（非 git）：AGENTS / TICKETS / 设计文档加"已归档"横幅；新增 `PRIVATE-DO-NOT-SYNC.md`；
  `data/ai-cache` 20 个含题目全文的退役缓存移入回收站（可恢复）。
- **设计文档新增 §18（v2.7）：竞品对照「拾光自习室」借鉴决策**（2026-11-11，逐项确认 11 项）：
  导航 sidebar 骨架（P2-8 定案）、看板主 CTA + 各科入口卡、三档自评（模糊=安全中间档）、
  原题随机重做（=提前复习）、`problem_images` 附件激活、`correction_notes` 订正笔记、
  计时器服务端续走 + 时长可设、错题搜索 + 掌握状态筛选、回收站视图、错因聚合卡、
  复习日历只读投影、主题切换；**不借清单七项带理由**（游戏化/手动改期/难度/收藏/昵称/
  单文件浏览器存储形态/只计完整轮）。AGENTS §3/§5/§6 同步语义条款。
- **TICKETS 第一批四卡**：P2-8（骨架定案 + DoD 度量法改纯函数单测 + 真机手工取证）、
  P2-2b（计时器续走 + 可设）、P2-9（搜索 + 状态筛选）、P2-10（回收站视图）。
  票号预留 P1-14–P1-17 / P2-9–P2-14，第二至四批卡按批出（设计文档 §18-D）。
- **P2-9 错题本：全文搜索 + 掌握状态筛选（v2.7 D8）**（2026-11-11）：
  - **后端 `GET /api/mistakes` 两个可选参数**：`q`（≤100 字符，101 → 422）对**当前版本**
    `problem_text` + `standard_answer` 做大小写不敏感 LIKE（`%`/`_`/`\` 转义，
    不搜历史版本）；`mastery_state` ∈ `pending|consolidating|graduated`，全部由
    `review_schedules` 事件重放推导——graduated = 错数归零 + 尾部连对 ≥3、
    consolidating = 未毕业且 rung≥1、pending = 未毕业且 rung==0；新增纯函数
    `review_policy.mastery_state()` 与 `decide()` 毕业口径一致，**不加新列、
    不引 FTS5/虚拟表/搜索依赖**。
  - **组合与契约**：q/mastery_state 可与既有 category/error_cause/status 筛选叠加；
    分页契约不变（total = 过滤后总数，按 id 倒序切片）；掌握状态筛选仅在请求时
    逐题重放，不请求则零额外开销。
  - **前端**：错题本页新增搜索框（300ms debounce、maxLength 100）+ 掌握状态 Select
    （全部/待复习/巩固中/已掌握，可清除），筛选变化自动回第 1 页；「清除筛选」覆盖
    四项；零结果空态区分「没有匹配的错题」与「还没有错题」。导出打印与
    `status=active` 语义不变。
  - **测试**：新增 2 单测（纯函数三档分类 + 与 decide 毕业判定一致）+ 3 集成
    （题干/答案命中与大小写、通配符转义、空 q 不过滤、超长 422；三档 fixture
    rung0/rung1/graduated 各断言、非法值 422；组合过滤 + 分页契约）。
  - **运行态取证（headless Chrome + CDP，未引入 DOM 测试栈）**：桌面 1280×900
    题干/答案/大小写/无匹配/三档状态/组合/清除全命中预期；360×740 与 412×915
    零横向溢出、控件全在视口内；捕获 25 条 `/api/mistakes` 请求 URL 为证；
    console 仅既有 `/favicon.ico` 404，无 React 异常。
  - 全量 **564 passed**（unit 363 / integration 192 / e2e 9）；`ruff check --no-cache .`
    全绿；`npm run lint` / `npm test`（16 passed）/ `npm run build` 绿。
- **P2-10 错题本：回收站视图 + 恢复入口（v2.7 D8）**（2026-11-11）：
  - **前端「在本 / 回收站」视图切换**：`MistakesPage` 头部加 `SegmentedControl`，
    **仅家长解锁可见**；回收站走既有 `listMistakes status:"voided"`，每行「恢复」
    复用既有 `unvoidMistake`（`actor=parent`）——**零新端点、零迁移**。确认框范式
    照抄 `LocalSeedPage`：Modal + 「恢复后果」Alert + 题干预览 + 取消/确认恢复 +
    失败 Alert，恢复成功绿色通知。
  - **孩子区安全**：未解锁不渲染切换入口、`isTrash` 恒 false、锁定强制回 active，
    孩子区看不到也操作不了回收站；回收站视图隐藏导出打印、行按钮改「查看」、
    加「已作废」徽标与橙色「回收站（家长专属）」横幅；空态区分「回收站是空的」
    与「没有匹配的已作废错题」。
  - **计数与刷新**：解锁后并行取 active/voided 两路 `total` 显示在切换标签
    （不受筛选影响）；恢复成功 bump `refreshKey` → 列表与两视图计数一起刷新。
  - **测试**：新增 1 集成，复用 e2e ② 路径：void → 退出在本与到期队列 → 进回收站
    （`status=voided` 列表契约）→ unvoid → 回到在本与到期队列；未解锁
    unvoid/void 均 403（恢复入口家长专属）。
  - **运行态取证（headless Chrome + CDP，未引入 DOM 测试栈）**：桌面未解锁切换入口
    不可见；解锁后 `在本 (2)`/`回收站 (2)`；回收站 2 行「已作废」+「恢复」；确认框
    「恢复错题 #2」含恢复后果与题干预览；恢复后通知 + `在本 (3)`/`回收站 (1)`；
    切回在本恢复题回归；360×740 与 412×915 零横向溢出、控件全在视口内；
    console 仅既有 `/favicon.ico` 404，无 React 异常。
  - 全量 **565 passed**（unit 363 / integration 193 / e2e 9）；`ruff check --no-cache .`
    全绿；`npm run lint` / `npm test`（16 passed）/ `npm run build` 绿。
- **P1-16 错题原图附件：上传 / 读取 / 删除写入路径激活（v2.7 D5；零迁移，唯一新依赖 `python-multipart`）**（2026-11-12）：
  - **后端三个孩子区免 PIN 端点**（与 `/labels` 同级）：`POST /api/mistakes/{id}/images`
    （multipart 单文件）、`GET /api/mistakes/{id}/images/{index}`（返回 bytes + 正确
    Content-Type + `Cache-Control: no-store`）、`DELETE /api/mistakes/{id}/images/{index}`。
    校验 **MIME 白名单（jpeg/png/webp）+ 魔数双校验**（不看扩展名）、单文件 ≤5MB、单题 ≤3 张；
    落盘 `uploads/<mistake_id>/<uuid4>.<ext>`——**原始文件名绝不进路径**；读取/删除都断言解析
    结果在 `uploads_dir` 内（前缀断言），**不挂 StaticFiles、不暴露 uploads 之外任何目录**。
    稳定码 422：`image_too_large` / `image_mime_not_allowed` / `image_magic_mismatch` /
    `image_limit_reached` / `image_path_invalid`；错题/序号/文件缺失 → 404。
  - **append-only 合规（关键设计）**：`mistake_versions` 被迁移 0008 的数据库触发器钉死为
    append-only（UPDATE/DELETE 直接 RAISE），故上传/删除**不原地改**，而是复用唯一版本写入
    路径 `append_mistake_version` **追加新版本**承载更新后的 `problem_images` JSON 数组、
    其余内容/标签全量透传并 bump `current_version`——与 `append_label_version` 同构，
    详情页/检索（按 max version）与乐观锁（`base_version`）口径一致，**不开第二条写入路径**。
  - `core/config.py` 加 `uploads_dir` property = `data_dir / "uploads"`（与备份打包同名，
    全仓唯一目录）；`requirements.txt` 加 **`python-multipart`**（FastAPI 收文件前置，本票唯一新依赖）。
    **零迁移**（head 保持 `0021_pomodoro_sessions`）；不 OCR、不调模型（零模型红线）、不收 SVG/HTML。
  - **前端**：`MistakeDetailPage` 在标准答案展示块后加「原题图（N/3）」区——缩略图并排
    （`img` 走读取端点）、上传按钮（≥3 枚置灰 + 上限提示）、移除按钮（确认框：移除后果说明 +
    取消/确认移除）；上传/移除只刷新详情、不重置尚未保存的标签编辑。
  - **测试**：新增 5 集成（上传→读取→备份 zip 含该文件→删除；非白名单 MIME/魔数不符/>5MB/第 4 张
    → 422 稳定码；文件名注入 `../` 不可达、存储路径断言 uuid 形态；孩子区免 PIN；错题/序号缺失 404）
    + 1 e2e（上传→揭示→备份包含，manifest sha256/size 与 zip 内字节逐一对账）。
  - **运行态取证（隔离临时库 + 浏览器，未碰生产数据）**：UI 上传 → 缩略图从读取端点解码可见、
    计数 1/3、磁盘落 `uploads/1/<uuid4>.png`（原文件名不在路径）；UI 确认框移除 → 计数 0/3、
    缩略图消失、磁盘文件删除、再 GET 该序号 → 404。
  - 全量 **571 passed**（unit 363 / integration 198 / e2e 10）；本票文件 `ruff check --no-cache`
    全绿；`npm run lint` / `npm test`（16 passed）/ `npm run build` 绿。
- **P1-17 订正笔记 `correction_notes`：转录 / 手填 / 确认三径写入 + 详情展示与编辑（v2.7 D6；迁移 0022 + 模板 version 2）**（2026-11-12）：
  - **迁移 0022（可逆）**：`mistake_versions` 加 `correction_notes` Text 可空（应用层 ≤500 校验，
    库层不加 CHECK，与 `standard_answer` 同惯例）。用**原生 `ADD/DROP COLUMN`、绝不 batch 重建**
    ——batch 会连带丢掉 0008 钉死 append-only 的 UPDATE/DELETE 触发器；up/down/up 后 DDL 原文
    （含两条触发器）逐字节一致。head 推进到 `0022_correction_notes`。
  - **契约**：`services/ingestion.py` `FIELD_LIMITS` 加 `correction_notes: 500`（缺失/None→`""`、
    非字符串/超长逐条报错跳过、不静默截断）；转录模板 `docs/templates/doubao_transcribe_v1.md`
    **version 1→2**、`schema_fields` 加 `correction_notes`、新增铁律「只逐字抄卷面孩子/家长手写、
    绝不自产讲解」+ 含/不含笔记的 JSON 对照。**笔记纯展示，不进判分/排期/掌握度任何链路**。
  - **写入三径**：核对页确认 payload（`DraftConfirmRequest`）、`ImportPage` 手填表单、转录 JSON
    均可带可选 `correction_notes`；`promote_draft` 写入当前版本，**空 = 不存（NULL）**；含 `〔?〕`
    只标 `has_placeholder` 徽章、**不挡转正**（闸门只卡 `problem_text`/`student_answer`/`standard_answer`）。
  - **展示与编辑**：`MistakeDetailPage` 与标准答案并排展示（`MathText` 渲染）；新增孩子区免 PIN
    端点 `POST /api/mistakes/{id}/notes`（`actor ∈ {student, parent}`，与 `/labels`、`/images` 同级），
    复用唯一版本写入路径 `append_mistake_version` **追加新版本行、绝不改写历史**，`base_version`
    乐观锁（过期 409）、已作废 409、不存在 404、超长/非法 actor 422；笔记/标签/原题图三路编辑
    **互相全量透传**，任一路都不丢其他字段。编辑笔记**不记 `learning_event`**（纯展示，非学习事实）。
  - **测试**：新增 2 迁移（可逆 DDL 逐字节 + 可空/append-only 守卫）+ 3 单测（归一含/不含、超长/坏类型、
    占位徽章不挡闸门）+ 2 imports 契约 + 5 intake 确认（转录携带/不带 NULL/payload 覆盖/占位不挡/超长 422 不写盘）
    + 5 notes 编辑集成（追加版本 + 全表快照历史逐行不变、三路透传、孩子区免 PIN、乐观锁/作废/404、超长/空白→NULL/非法 actor）
    + 1 e2e（转录带笔记→确认→详情显示→孩子编辑→版本追加，历史逐行不变、零新事件）。
  - 全量 **589 passed**（unit 366 / integration 212 / e2e 11）；`ruff check --no-cache`（除未跟踪 `transcribe/`）
    全绿；`npm run lint` / `npm test`（16 passed）/ `npm run build` 绿。

### Changed

- **行尾根治（P5-17；零迁移、零新依赖、零运行时改动）**（2026-11-20）：全仓文本统一 **LF**，
  唯一例外 `docs/templates/topics_junior.tsv` 保持 **CRLF**（P5-10 定案，blob 137,623B /
  CRLF 1268 逐字节未动）。起因 = 两次事故（P5-10 TSV 换行 CI 红、P5-16 CRLF 幻影 diff）+
  普查发现 HEAD 含 CRLF 的文本 blob 有 **9 个**，根因是 import 脚本 `_write_json` 用
  `Path.write_text()`（Windows 生成即 CRLF）。**生成侧**：`_write_json` 改显式
  `open(..., encoding="utf-8", newline="\n")`，仓库文本产物禁用 `Path.write_text()`；
  同一快照 `8b57f2e` 显式 `--upstream-commit` 重跑两个 import，四个纯数据产物与旧 blob
  去 CR 后**逐字节相等**、`json.load` 语义全等（topics 3,440,064→3,332,573B /
  dependencies 1,012,518→981,724B / questions 13,433,773→12,952,205B /
  figures_sha256 57,673→57,031B，Windows 实测非推理）；两份 source JSON 含 P5-15/P5-16
  手工策展键（`commit_evidence` 等），不重跑覆盖，换行由 renormalize 机械处理。
  **仓库侧**：新增 `.gitattributes`（`* text=auto eol=lf` + TSV `-text` 例外 +
  `*.ps1 text eol=lf` + png/jpg/gif/ico 显式 binary）+ 一次性 `git add --renormalize .`
  单独 commit（4 文件纯换行，逐文件去 CR 逐字节相等 + json.load 全等）。
  **卡面缺陷两处如实上报（以盘上实况为准）**：① 卡面 TSV 例外行 `text eol=crlf` 实测会把
  blob 归一成 LF（eol 只控工作区），与「TSV blob 字节不变」DoD 冲突，改 `-text`；
  ② `.gitattributes` 生效后 `git add` 自动归一 CRLF（实测 index==HEAD），只查 HEAD blob
  的守卫抓不到「塞 CRLF 并 add」，守卫加查工作区字节层。新守卫
  `wengu-api/tests/unit/test_repo_eol.py` 5 条（HEAD blob / 工作区 / .gitattributes 规则 /
  源码禁 `write_text(` / `test_text_writers_pin_explicit_newline` 钉死 `newline="\n"` 取值
  ——只禁 `write_text` 挡不住「保留 `open()` 但换行取值回退」，由审核方变异发现，
  第 26 次卡面缺陷，折入轮补），三处变异 RED→GREEN 自证（还原 sha256 一致）；
  折入轮另做两靶变异（取值改 `\r\n` / 删 `newline` kwarg）均新守卫红、既有四条仍绿。
  文档：AGENTS.md §8 新增行尾与编码条、设计文档 §19-L 纪律⑦泛化（生成侧钉死 + 仓库侧兜底）、
  seeds/README.md 补「产物为 LF，TSV 例外」。全量 pytest **906 passed**（基线 901 + 新 5）、
  ruff / selfcheck --strict（18 OK）/ 前端 lint + 57 tests + build 全绿。
- **本地自建命名空间解耦（P5-15；§19-G-3 定案一；先于扩科同步票；零迁移、零新依赖）**（2026-11-18）：
  本地自建知识点 id 从「语文 `cnl_` / 化学 `cnc_`」改为**统一 `loc_` 单前缀**（`loc_001`…），
  学科由 `subject` 字段承载（白名单键语文/化学不变）；上游 10 科前缀全在 `cn?_` 家族内，`loc_` 永不冲突
  （上游 `cnc_` = 语文，旧约定会与之撞同一 ID 空间）。**判据与前缀解绑**：
  `export_topics_junior._in_junior_catalog` 的「本地恒保留」改按 `source == 'local'`，
  导出脚本 `load_local_topics` 为本地条目补 `source='local'`（`seeds/data/topics.json` 无 source 键，
  必须由本地装载路径打标记）——杜绝上游语文点被当本地点绕过 grade 过滤、转录目录静默膨胀
  （P5-10「借来的过滤」坑的第二次复发形态）。**legacy `cnl_`/`cnc_` 本地文件装载时明确拒绝**：
  `LegacyLocalIdError` → 整次装载失败 + P4-4 降级（`seed_loaded=false`、类别 `format`），
  错误文案含改名指引（"请将 cnl_001 改为 loc_001"），绝不静默装载；不写迁移脚本
  （审核方实测两个运行时目录均无 `seeds_local/`、零 legacy 本地点）。常量形态：
  `LOCAL_SUBJECT_PREFIXES` dict → `LOCAL_PREFIX = "loc_"` + `LOCAL_SUBJECTS = ("语文", "化学")`
  （loader 与导出脚本各持一份，守卫钉死两侧一致）。前端 `/local-seed` 文案不再点名旧前缀。
  新守卫 `tests/integration/test_local_namespace.py` 5 条（上游语文点 `cnc_j001` grade=10
  ceiling=9 被过滤且不进转录目录 / 前缀常量不得取 `^cn[a-z]_` 形态 / legacy 拒绝 + 降级 + 改名恢复 /
  导出侧 legacy 告警），三处变异 RED→GREEN 自证；`test_local_seed.py` / `test_seed_status.py`
  字面全部改 `loc_`。`docs/templates/topics_junior.tsv` 仍 665 行零 diff；`seeds/data/` 零改动。
  文档同步：`seeds/README.md` local 一节、`目录结构.md`、`docs/STATUS.md` 现状口径；
  README 双语 P3-8 历史条目加时间性括注（条目正文未改）。
- **STATUS 状态行对账 + 留痕流程固化（P5-13）**（2026-11-18）：纯文档票——`docs/STATUS.md` 盘上实测
  **19 处**「待评审/待审核」状态词漂移逐处最小改动清零（卡面写 17，以 grep 实况为准），只翻状态词 +
  补「PR 号 → squash SHA」锚点，bullet 正文与历史数字一字不动；锚点全部实查（`gh pr view` /
  `git log`）：P4-1=PR#39→`170b5da`、P4-4=PR#51→`cb6ab4c`、P4-5=PR#52→`c7511cb`、P4-6=PR#53→`6a4346a`、
  P5-1b=PR#33→`285fba7`、P5-5=PR#61→`0928104`、P5-8=PR#50→`30785d0`、P5-12=PR#65→`caf3b45`。
  头部快照更新为开工时 origin/main 实况（`9ac3786`）；两处事实过实纠正：首个 Release **v0.7.0 已发布**
  （2026-11-17，tag→`9bbcb6b`，`gh release view` 实查）、description/topics 已设；**homepage 留空、
  Discussions 未做照实保留**。同类过实纠正（审核方验收裁定）：Phase5 行「首次运行向导…未做」→
  **P5-1b 已合并（PR#33 → `285fba7`）**，其余四项保留。`AGENTS.md` §8 新增「合并留痕双写」规则：每票合并留痕必须同步翻转
  STATUS 状态词并附 PR→SHA 锚点，只写 TICKETS 不翻 STATUS 视为留痕不完整。零代码、零测试、零数据改动。
- **文档口径清理（P5-11）：seeds/README 全量口径 + P5-9 词条括注 + 耗时措辞**（2026-11-17）：纯文档票——
  `seeds/README.md` 目录布局 / 转换规则 / 题库统计 / thin 说明改全量口径（1821 / 2917 / 7431，
  reasons 明细指向 `questions_source.json` 的 `counts.load_quality`，不手抄）；P5-9 词条尾加
  "默认 16 升级零行为变化"失效括注（历史词条原文未改）；`load_bank` 耗时措辞改"约 1.3–1.5 s（随机器而异）"
  （审核方沙箱实测 1.52 s，同在 3 s 阈值内）。零代码、零测试、零数据改动。
- **P5-10 转录目录生成改为脚本内过滤，输出不变**（2026-11-17）：`export_topics_junior.py` 不再继承
  `import_seed.py` 的收录范围（后者已参数驱动全量收录），**自带 grade 7–9 过滤**（`_in_junior_catalog`）；
  `docs/templates/topics_junior.tsv` 仍 665 行（表头 + 664 初中行）、内容逐字不变、无 BOM；
  本地自建语文/化学点（`cnl_`/`cnc_`）无学段带概念、不受此过滤。转录模板 `doubao_transcribe_v1.md`
  **version 不动**。删过滤的变异会让 TSV 守卫与 `test_local_seed` 导出测试双红（已实弹验证）。

- **P4-5 掌握度改近期窗口：mastery 从全历史正确率收敛为最近 20 次（v2.8 §19-E；改现有语义）**（2026-11-13）：
  - **语义变更**：`recompute.mastery()` 原是该 concept **全部历史**作答正确率（docstring 自述"确定性占位实现"），
    与 `review_policy.review_interval()` 的 `基础档 × (1 + mastery × 4)` 叠加后，**很久以前答对多次、最近连错的孩子
    mastery 仍高、复习间隔反被拉长**——与复习目的相反。现改为**最近 `MASTERY_WINDOW_SIZE`=20 次计入作答**的正确率：
    按 concept 过滤 + 沿用 `_counts_toward_mastery`（source ∈ {student_self, system_quiz}，缺 source 旧事件按历史自评计入）
    + `_dedupe_grading_versions`（同一 grading 只计最高版本），按 `occurred_at + repr` 稳定排序取末尾 20 条；
    **样本 < `MASTERY_MIN_SAMPLE`=5 回退全历史**避免冷启动抖动。两常量模块级、**不做运行时可配、不进 app-config**。
  - **影响面（值变、形状不变）**：消费 `mastery()` 契约的三处——`review._mastery_for`（多 concept 取最小）、
    `dashboard._concept_mastery`（逐 concept + 均值）、`dashboard._mastery_curve`（逐日前缀回放）——
    **仅当某 concept ≥20 条计入事件时数值才变**；**复习间隔可能整体缩短，属预期**（最近表现差→mastery 降→间隔不再被历史拉高）。
    这是**启发式窗口、不是时间衰减模型**，仍是事实推导值、可整体重算。
  - **一字未改**：`GRADUATION_STREAK`=3 与 `is_graduated`（毕业仍看 mistake 尾部连对、全历史）、`stats`、
    `review_policy.review_interval` 公式形状（`×(1+mastery×4)` 与 `times_wrong>1` 折半）、多 concept 取最小契约。
    **不引入 FSRS / 时间衰减 / 外部依赖，不把 mastery 存成列或缓存。零迁移、零新依赖。**
  - **测试**：`tests/unit/test_recompute.py` 新增 8 条 DoD（窗口全对→1.0、窗口全错+历史全对→压到 0、
    样本<5 回退、恰好 20/21 边界、窗口内申诉只计最高 `grading_version`、多 concept 取最小、
    毕业不受窗口影响、同序列两次重算相等 + 输入序无关）；既有断言一字未改。
  - **可证伪（RED→GREEN 已留痕）**：临时把窗口截断改回全历史（`window = selected`）→ ①②④⑦ 4 条 DoD 变红
    （4 failed / 13 passed）→ 还原 → `test_recompute.py` 17 passed；证明窗口断言非空过。
  - **实跑**：全量 **618 passed**（unit 377 / integration 230 / e2e 11，较 P4-4 的 610 增 8 条 DoD 单测）；
    全仓 `ruff check --no-cache .` 绿。
  - **残留 / 审核方需复核**：① 参数 N=20 > MIN_SAMPLE=5 时，`n<5 回退全历史` 与 `[-20:]` 对 n<20 同效
    （回退是按工单显式实现的冷启动守卫，在当前参数下不改变结果，非 bug）；② 窗口仅在 concept ≥20 条计入事件时截断，
    现有集成测试均 <5 条走回退故全绿，**≥20 条的真实存量数据尚未观测**（无生产数据复跑）；
    ③ dashboard 曲线逐日前缀回放仍 O(天×事件)，本票未重构（按禁止条款）。

### Fixed

- **P2-13b 打印导出接 subject（v2.7 D2 补口；纯前端、后端零改动、零迁移、零新依赖）**（2026-11-16）：
  - **缺陷（"纸面撒谎"）**：错题本「导出打印」只转发 `category_id/error_cause`，丢弃 `subject`；
    打印页也不读 `subject`——按学科筛选后导出的打印稿，页眉仍写"知识点：全部知识点 · 错因：全部错因"，
    内容自述与实际筛选不符。只补参数不补标签会留下更坏的半真状态，故**学科标签同时进工具栏摘要与文档头两处**。
  - **转发与读取**：`MistakesPage` 导出按钮改走 `buildPrintMistakesQuery({subject, categoryId, errorCause})`
    （与既有两参同段构造）；`PrintMistakesPage` 经 `parsePrintQuery` 读 `subject`，进 `listMistakes` 入参
    **和 `useEffect` 依赖数组**（subject 变化即重拉）。**不转发 `q/mastery_state`**——打印页没有这两个标签位，
    转发=制造新的"内容自述与实际不符"；登记为观察项，等家长真在筛选态下导出再补文案设计。
  - **纯函数模块 `src/lib/printQuery.ts`**（不 import React/Mantine/DOM）：`parsePrintQuery`/`cleanPrintDate`/
    `printLabels`/`printToolbarSummary`/`printDocMeta`/`buildPrintMistakesQuery`；学科标签**只由 subject 参数驱动、
    绝不从 items 反推**（否则 0 道时回落"全部学科"继续撒谎）。有值「学科：X」、无值「全部学科」。
    打印页原 `DATE_PATTERN/cleanDate` 与三个标签 const 删除改由模块派生；**`groupMistakes` 一字未动**
    （sha256 前后一致 `7d13ce18…c4e2e5`）——按学科导出仍按知识点分页组是正确行为（§19-I 旧口径已读盘推翻）。
  - **测试**：新增 `tests/printQuery.test.ts` 15 条 node 单测（**禁 DOM 测试栈**，`node --test` 直跑 .ts）：
    三组合各一条钉死断言（subject 单独 / subject+category_id / subject+error_cause，标签集合与参数一一对应；
    subject 单独时知识点必须"全部知识点"）、导出 URL 中文百分号编码可解回、空态 0 道不回落、四标签缺省字面串。
    `npm test` **55 passed / 0 fail**（40 既有 + 15 新）；`npm run lint` / `npm run build` 绿；
    `ruff check --no-cache .` 全仓绿；`git diff -- wengu-api/` 空。
  - **可证伪两处换靶点（RED→还原 GREEN）**：① 删 `buildPrintMistakesQuery` 的 subject 分支 → 2 fail
    （导出 URL 转发/三键断言红）；② `printDocMeta` 摘掉学科前缀只留工具栏 → 5 fail（三组合/空态/文档头红，
    **工具栏摘要断言保持绿**，证明两处标签独立）。还原后 55/0。
  - **CDP 渲染层取证 31/31 断言绿**（headless Chrome 自有端口 + 临时夹具库，不碰生产）：三组合页眉两处标签、
    导出按钮真点转发（`subject=%E6%95%B0%E5%AD%A6` 解回"数学"）、SPA 内换 subject 不重载且两次
    `/api/mistakes` query 不同（依赖数组）、subject=数学 导出按知识点分 2 组无"数学"组、无筛选导出
    `__none__`（未挂知识点）殿后、subject=化学 0 道页眉仍"学科：化学 · 0 道"+打印按钮禁用、
    浅色/深色页眉截图各一（**P2-14 打印豁免不回退**：深色下纸张仍白底深字、红绿语义色不变、
    `@media print` 全白+工具栏隐藏）。存档 `Temp/p213b-evidence/`（report.json + 6 张 PNG + cdp_print.mjs）。

- **P2-2b 专注计时：进行中轮次服务端续走 + 时长可设（v2.7 D7，缺陷修复）**（2026-11-11）：
  - **缺陷**：P2-2 的倒计时是纯前端状态，刷新/切页/换设备即丢；时长硬编码
    `TOTAL_MINUTES = 25` 不可设。
  - **迁移 `0021_pomodoro_sessions`（可逆）**：新表 `pomodoro_sessions`
    （`id/started_at/planned_minutes/mistake_id/actor/status`，CHECK `status ∈
    active|completed|abandoned`、CHECK `planned_minutes` 5–120、`status` 索引）；
    up/down/up 与 DDL 逐字对比通过（P0-3 守卫；业务表 21 → **22 张**）。
  - **四个孩子区免 PIN 端点**：`POST /api/pomodoros/start`（已有 active 轮次 → 409）、
    `GET /api/pomodoros/active`（空 → `{"session": null}`；带 `remaining_seconds` +
    `server_now`）、`POST /api/pomodoros/{id}/complete`（body `duration_minutes` =
    实际分钟，**保留提前完成**）、`POST /api/pomodoros/{id}/abandon`。complete 复用现有
    `record_pomodoro`：`pomodoro_completed` 事件 **payload 键不变**
    （`mistake_id/duration_minutes/completed_on`）、幂等键仍 `pomodoro:{started_at 秒级}`，
    两次 complete 命中幂等键 + 轮次状态守卫、不产生第二条事件；**abandon 只翻状态、不写事件**。
    新端点 `StrictInt` + `ge=5/le=120` → 4/121 直接 422；旧 `POST /api/pomodoros`
    钳制语义保持不变。备份计数纳入 `pomodoro_sessions`。
  - **前端**：`PomodoroTimer` 挂载即 `GET active` 续走（剩余秒以服务端读数为真源，本地时钟
    只做两次读数间插值，**不用 localStorage**）；时长选择器 5–120、默认 25，删
    `TOTAL_MINUTES`；续走时已到点的轮次**不自动打点**（离开的时间不算专注），须手点「完成」；
    计时器从"第一张到期卡"移到复习页头部，队列清空后进行中轮次仍可完成/放弃。
    `focusMinutes` 纯函数 + 6 条 Node 单测（`npm test` 16 passed）。
  - **运行态取证（headless Chrome + CDP，两个独立 profile 模拟换设备；未引入 DOM 测试栈）**：
    45 分钟轮次刷新 / 第二台设备续走同一 session；回拨开始时刻 12 分钟后刷新剩 32:47，
    提前「完成」记 12 分钟、事件恰 1 条；放弃后事件数不变；5 分钟轮次回拨到点刷新显示
    00:00 且不自动打点、手点完成记 5；看板今日番茄 2 / 本周专注 17 与事件一致；真实键盘
    输入 4/121 失焦钳到 5/120、步进按钮停在下/上限，越界未失焦直接点开始被客户端拦截且
    不建轮次；360×780 与 412×915 两档进行中/空闲均零横向溢出、控件全在视口内。
    console 仅既有 `/favicon.ico` 404，无 React 异常。
  - 全量 **559 passed**（unit 361 / integration 189 / e2e 9）；`ruff check --no-cache .`
    全绿；`npm run lint` / `npm test` / `npm run build` 绿。**不做暂停语义、不自动连跑、
    不计入掌握度/streak/错题本**。

## [0.6.0] - 2026-11-05

### Added

- **P4-1c 命令行备份入口（服务未起也能用，零迁移、零新依赖）**（2026-11-05）：
  - 新增 `wengu-api/scripts/backup_cli.py`：`python -m scripts.backup_cli` 备份当前配置
    指向的库，`--data-dir PATH` 指定另一份数据目录，`--dry-run` 只打印将备份的库、产物
    目录、现有备份份数/最旧文件名、alembic 版本与计数，不写任何文件。
  - **与家长区「备份」页共用同一实现与轮转**：只调用
    `app.services.backup.create_backup`，产物同落 `<data_dir>/backups/`、
    同名 `wengu-backup-<UTC时间戳>.zip`、同 `KEEP_BACKUPS=10` 轮转；CLI 不含任何
    自写的 VACUUM INTO / zip 打包 / manifest 生成 / 轮转逻辑，不构成第二个写入路径。
  - 成功输出 filename / size_bytes / sha256 / alembic 版本 / 各表计数，退出码 0；
    失败只打印一行原因（来自 `BackupError`）并以非 0 退出，不做推送/通知。
  - `Makefile` 加回 `backup` 目标（`make backup`；Docker 形态 `make backup DATA_DIR=data`），
    `make help` 备份段保留家长区入口与"每次升级/迁移前必须先备份"提醒。
  - `docs/deploy/backup-restore.md` 新增「命令行 / 计划任务备份」：权限含义（能跑命令 =
    能导出全部错题/答案/原图，无 PIN）、两份数据目录怎么选、实测过的 Windows 计划任务
    示例、为何升级前跑。`app/services/backup.py`、`app/api/backup.py`、
    `scripts/restore.ps1` 均未改动。

### Fixed

- **P2-8 移动端导航溢出（零迁移、零新依赖）**（2026-11-11）：
  - **修法（v2.7 D1 定案）**：`AppLayout` 由"header 内一排 `nowrap` 页签"改为**左侧分组 sidebar
    + 窄屏 Drawer**。桌面（≥`sm`）常驻 sidebar，孩子组 8 枚 / 家长组 3 枚（仅解开家长区后渲染）；
    断点以下 header 只留品牌与家长区入口，汉堡打开 Drawer，点任一入口即关闭并跳转。
    header 中原两处 `Group wrap="nowrap"` 页签组已移除；页签数量继续增长时 sidebar 内滚动，
    不再出现"被裁掉且滑不出来"。
  - `NAV` 与分组/过滤抽到 `src/lib/nav.ts` 纯函数（`groupNavItems` / `isNavActive`），
    `tests/nav.test.ts` 5 条 Node 单测（`npm test` 10 passed）：11 项总数、未解锁仅孩子组 8 枚、
    解锁后「孩子组 8 + 家长组 3」分组与顺序、分组不修改入参、完全/子路径高亮。
  - **可达性取证（手工浏览器 + CDP 设备模拟，未引入 DOM 测试栈）**：360×780 与 412×915 两档、
    家长解锁态（11 枚全出）逐枚点击——路径逐一命中，`documentElement.scrollWidth === clientWidth`
    （两档横向溢出均为 0），Drawer 内 11 项包围盒全部落在视口内，每项点击后
    `aria-current="page"` 指向该项；1280px 桌面回归：sidebar 常驻、汉堡隐藏、11 项全在视口内、
    零横向溢出。console 仅 1 条既有 `/favicon.ico` 404（与本票无关），无 React 异常。
  - 零迁移、零新依赖（未引入 vitest/jsdom/playwright）；未改 `AppShell` 之外的页面布局。

- **P0-5 两处 Windows 本地噪音（零迁移、零新依赖）**（2026-11-05）：
  - **pytest 每次跑完刷一段 `PermissionError` Traceback（退出码仍是 0）**：
    `%TEMP%\pytest-of-roc\pytest-current` 被 ACL 锁死（曾提权跑过 pytest 的残留）后，
    pytest 在 atexit 的 `cleanup_dead_symlinks()` 里对它 `resolve().exists()` 且不捕获异常，
    于是每跑一次冒一次 WinError 5；清理在删旧编号目录之后才抛，编号目录再也收敛不下来
    （实见 5 个编号目录，默认只留 3 个）。`wengu-api/tests/conftest.py` 新增 `pytest_configure`
    钩子（仅 Windows，且未给 `--basetemp` 时生效）：先按 pytest 自己的默认根算法找到
    `pytest-of-roc`，把失效的 `pytest-current` 用 `os.rmdir`（目录符号链接的正确原语）移除；
    连链接本身都删不掉时，把整个临时根移开为 `pytest-of-roc.stale-<时间>-<pid>`（**不删除**、
    保留现场）并在 stderr 明确提示，本次在干净的新根上运行。没有吞异常、没有改保留数、
    没有换 pytest 版本。
  - **验证口径（按实测收紧，不写成"已根治"）**：**本机噪音已消除**——来源是**一次性**把坏根
    移开（`pytest-of-roc.stale-*`），审核方复跑三次均零 Traceback、编号目录收敛到 3；
    钩子的**主动修复分支（`os.rmdir` 删死链接）目前只有单元测试覆盖逻辑，尚无真机符号链接
    验证**——非管理员且未开开发者模式时 `os.symlink` 报 WinError 1314，pytest 自己也建不出
    这个链接，本机无法自然复现。新增 `wengu-api/tests/unit/test_conftest_temp_root.py` 5 条单测
    （全部打桩 `Path.is_symlink` / `Path.resolve` / `os.rmdir` / `os.rename`，临时根落 `tmp_path`，
    **不读写真实 `%TEMP%`、不建真符号链接**，Windows/ubuntu 均可跑）：① 死链接 + `os.rmdir`
    成功 → 链接被移除、临时根未改名、stderr 无 `[p0-5]`；② 死链接 + `os.rmdir` 抛 `OSError`
    → 整根改名为 `pytest-of-roc.stale-<时间>-<pid>`，stderr 打出 `[p0-5] cannot remove …;
    moved temp root to …`；③④⑤ 守卫三情形（给了 `--basetemp` / `sys.platform != "win32"` /
    链接健康）→ 计数桩断言 `os.rmdir` 与 `os.rename` **均未被调用**。
  - **`make help` 等中文输出被 cmd.exe 代码页吃掉**：Windows 分支 `SHELL := cmd.exe`，
    `@echo "…中文…"` 的 UTF-8 字节经 OEM 代码页（中文 Windows 为 936）后尾字节变 `?`
    （`make help` 原始字节里 25 个 `?`，`decode('utf-8')` 直接抛 `UnicodeDecodeError`）。
    Makefile 新增 `SAY`：Windows 分支 `$(info …)`（make 自己直写 stdout，不经过 cmd），
    Unix 分支保持 `@echo "…"`；把所有含中文的 `@echo`（`help` 整段 + 6 条既有 `===>`）改走 `SAY`。
    另**新增两条 `===>` 中文输出行**（`upgrade` 的"升级前请先 make backup"、`backup` 的导出说明）
    ——这是**为满足本票 DoD 断言而新增的输出行，属行为变更**（`make upgrade` / `make backup`
    现在会多打一行中文提示）。中文 help 未改英文，Linux/macOS 的 `/bin/sh` 分支行为不变。
  - 业务代码、测试断言、`pyproject.toml` 的 pytest 参数与版本线均未改动。

- **P4-1b 部署面命令体检（零迁移、零新依赖）**（2026-11-05）：
  - 删除 `make backup` 死目标（Makefile 曾调用全仓不存在的备份模块，实跑报
    `No module named ...`）；**未新造 CLI 备份实现**。现行唯一备份入口仍是家长区
    「备份」页（`POST /api/backup/export`），恢复见 `docs/deploy/backup-restore.md`。
  - 删掉 `.PHONY` 中无规则的 `restore`；`make help` 不再列出 `make backup`，备份段改为
    指向家长区导出与 `docs/deploy/backup-restore.md`，保留"每次升级/迁移前必须先备份"提醒。
  - `make lint` 加 `--no-cache`，与本仓"lint 证据必须 --no-cache"纪律及 CI 口径一致。
  - `seeds/README.md` 的 `--src` 修正为 `../../cn-math-taxonomy-main`（recipe 在 `wengu-api/`
    下执行）；`make help` 的 seed-load 描述改为"从上游转换生成 `seeds/data/`（一次性，开发者跑）"。
  - 删除 `docs/manuals/{guide,ops}` 空骨架（只有 `.gitkeep`，无任何文档），部署命令统一落
    `docs/deploy/`；`目录结构.md` 按磁盘实况重写（迁移 head=0020、web 实际目录、配置真源）。
  - `docs/deploy/backup-restore.md` 的原生恢复步骤修正：`.\run-trial.ps1 -Stop`（停止）、
    无参 `.\run-trial.ps1`（启动）——原 `stop`/`start` 位置参数脚本并不接受。

### Changed

- **`make dev-api` 默认只绑回环（行为变更）**（2026-11-05）：监听地址默认 `HOST=127.0.0.1`
  （与 P4-1 的 Docker/Vite 口径一致），同网段设备默认访问不到。**要局域网调试**：
  `make dev-api HOST=0.0.0.0`，自担风险（孩子区免登录，这不是远程访问方案）；远程请走
  Tailscale，见 `docs/deploy/mobile-access.md`。端口仍可 `PORT=8100` 覆盖。

- **P4-1 默认只绑回环 + Tailscale 可达性（无迁移、无新依赖）**（2026-11-04）：
  - **Docker（行为变更）**：api/web 的发布端口改为
    `"${WENGU_BIND_ADDR:-127.0.0.1}:${WENGU_API_PORT:-8000}:8000"`（web 同理），
    默认只有部署机能访问。此前默认绑 `0.0.0.0`，同网段任意设备都能读写孩子区（免登录）
    与家长区入口（PIN 只防误入）。**要恢复 LAN 直连**：显式
    `WENGU_BIND_ADDR=0.0.0.0 docker compose up -d`（PowerShell 先
    `$env:WENGU_BIND_ADDR="0.0.0.0"`），并自担风险；手机/平板远程请走 Tailscale，
    不要靠开 `0.0.0.0`。
  - **原生**：`wengu-web/vite.config.ts` 的 `server.host` 由 `true` 改为 `127.0.0.1`
    （原来 5173 局域网可达且 `/api` 代理直通后端）。LAN 调试需显式
    `npm run dev -- --host 0.0.0.0`；`run-trial.ps1` 与本机访问不受影响。
  - **Tailscale 修成可照做**：新增 `deploy/tailscale/serve.json`（`tailscale serve`
    官方 `TS_SERVE_CONFIG` 格式，`${TS_CERT_DOMAIN}` 由容器替换，`AllowFunnel=false`
    只走 tailnet）；`docker-compose.yml` 注释块拆成 A) Linux/群晖 sidecar（与 web 共享
    netns、目录挂载配置）与 B) Windows/macOS 宿主机 Tailscale + `tailscale serve`
    （Docker Desktop 不支持 `/dev/net/tun`，compose 不参与）。`TS_AUTHKEY` 仍只从
    环境变量注入，仓库内不含任何真实/示例 key；`tailscale-state/` 加入 `.gitignore`。
  - **只读自检**：新增 `scripts/remote-check.ps1`（PowerShell 5.1，UTF-8 带 BOM + LF），
    打印 web/api 监听地址与是否只绑回环、`docker compose port`、`tailscale status` /
    `serve status`、本机 `/health` 状态码，并给出「仅本机可达 / 局域网可达 /
    tailnet 已转发」判定；不修改配置、不重启服务、不写库、不打印 cookie/密钥。
  - **文档**：新增 `docs/deploy/mobile-access.md`（手机/平板三步接入）；README、
    `docs/deploy/docker.md`、设计文档 §2 技术栈的远程访问口径统一为
    "只认 Tailscale（tailnet 私有网）；CF Tunnel / 公网反代须先真鉴权与用户隔离，未支持"。
  - 业务 API、权限、`require_parent`/PIN、会话 cookie 与数据库结构均未改动。

## [0.5.0] - 2026-11-04

### Added

- **P1-13b 归并弹窗取消预选（零迁移）**（2026-11-04）：
  - 归并弹窗打开时源/目标**一律为空**，不再在"当前错题只有 1 个 concept"时把它预选为源——
    源是会被并入、从列表消失的那个，方向性后果交给家长显式选择。
  - 未同时选好源与目标时**不发** `merge-preview`，确认按钮禁用；选齐且不同后才预览/可提交。
  - 文案明示方向：选择器改为"源概念（将被并入，之后从列表消失）/ 目标概念（最终保留）"，
    弹窗顶部 Alert 同步说明。
  - 测试：新增 `wengu-web/tests/mergeSelection.test.ts`（Node 内置 test runner，`npm test`）
    5 条断言，覆盖 0/1/多个 concept 时初始为空、未选齐不就绪、选齐且不同才就绪；CI web job
    增加 `npm test` 步骤。后端归并语义/权限/预览契约与既有集成断言一字未改。

- **P1-13 知识点归并 UI（零迁移）**（2026-11-04）：
  - 背景：AGENTS §6"细粒度受控生长（优先复用·不覆盖确认值·归并需人工确认）"此前只有后端
    `POST /api/concepts/merge`，前端零调用，家长没有入口把重复建出的细粒度点并掉。
  - 后端：`POST /api/concepts/merge` 挂 `require_parent`；新增只读
    `GET /api/concepts/merge-preview?source_id=&target_id=`（同样 `require_parent`），返回
    `{source, target, source_aliases, projected_aliases_moved, affected_mistakes, same_category}`。
    `affected_mistakes` 只统计"当前版本 `confirmed_concept_ids_json` 含源点"的 **active**
    错题（只读扫描，不建表、不加索引）；跨 category 返回 `same_category=false` 而不报错；
    概念不存在 404。`GET /api/concepts` 与 `POST /api/concepts` **保持孩子区可用**。
  - 服务层：新增 `preview_merge` / `count_active_mistakes_with_concept`；`merge_concepts`
    未改动，仍只写 `source.merged_into_id` + 把源名称/别名并入目标，不碰历史。
  - 前端：`MistakeDetailPage` 标签卡新增"归并知识点"入口（仅家长解锁可见）；两个选择器
    限定当前 category；确认框显示"源名称 → 目标名称 · 将并入 N 个别名 · 影响 M 道错题"，
    提交 `actor="parent"`；成功后刷新 concepts 与详情，并提示"历史错题标签与事件未改动，
    仅名称解析指向最终概念"。
  - 测试：3 条集成测试——归并前后 `mistake_versions` **全表逐列快照相等**、`resolve_concepts`
    把源 id 解析到目标、`concept_family_ids(target)` 含源、列表只出目标、2 道 active + 1 道
    voided 只计 2；未解锁 merge/preview **403** 而 create/list **200**；错误分支（自归并 409、
    跨 category 409、别名与第三方冲突 409 且消息含"请先归并那个概念"、源/目标已归并 **409**
    非幂等、不存在 404）。
  - 运行态：临时数据目录（8001）+ Vite（5175）实测预览文案
    "P1-13源点 → P1-13目标点 · 将并入 1 个别名 · 影响 1 道错题"，确认归并后弹窗关闭、
    成功提示出现、`GET /api/concepts` 只剩目标点、错题详情解析到目标 id；锁定后入口隐藏、
    preview/merge 403 而建点/列表仍 200；375px iframe
    `documentElement.scrollWidth = clientWidth = 360`，归并按钮行右边界 327 无横向溢出。
  - 验证：`pytest -q` **526 passed**（unit 344 / integration 173 / e2e 9，274.49s）；
    `pytest -m e2e` **9 passed**；`ruff check --no-cache .` 全绿；`npm run build` 绿。
    无迁移（head 仍 `0020_recitation`）、无新依赖。
  - 与施工卡的偏差（以实际代码为准）：预览在**两个选择器都选好后**才请求，不是"打开弹窗
    即调"；测试 helper 为复用锁定态新增 `unlock` 参数。
  - 评审返工（PR#37）：`merge-preview` 新增 `projected_aliases_moved`，与 `merge_concepts`
    共用同一投影逻辑（源名称 + 源别名，按目标已有名称/别名与匹配键去重），确认框直接显示
    该值，集成测试断言它与 merge 响应的 `aliases_moved` 相等，不再少报源名称；
    预览响应改为在 `session.begin()` 块内构造，去掉对 `expire_on_commit=False` 的隐式依赖。

- **P1-3f 投递侧显式剥离 BOM（零迁移）**（2026-11-04）：
  - 背景：`ImportPage.submitRaw` 之前只靠 `text.trim()` 顺带去掉 BOM——ECMAScript 把
    `U+FEFF` 当空白，属语言规范巧合；将来换掉 trim 的空白处理方式，BOM 就会漏进投递体。
    后端收到的是 bytes，CPython 的 `json.loads` 会按 `utf-8-sig` 识别 BOM，因此实测**不是
    必然 400**，但带/不带 BOM 的同一报文会产生**不同 sha256**、重复导入不命中。
  - 前端：`submitRaw` 改为 `text.replace(/^\uFEFF+/, "").trim()`，先显式剥离再 trim，
    并注释说明「Python `json.loads` 拒绝以 U+FEFF 开头的 str」。粘贴与文件读取
    （`file.text()`）共用该函数；`file.text()` 按规范本就以 UTF-8 decode 去 BOM。
  - 测试：e2e 第 9 条按同一归一逻辑先投双 BOM 报文（201 / 2 条草稿 / 无错误），
    再投无 BOM 同内容 → `duplicate=true` 且批次号不变，证明归一到同一 sha256。
  - 运行态：浏览器粘贴含 BOM 报文 → 批次 #1 `IMPORTED`、2 条草稿、`duplicate=false`；
    同内容去 BOM 再投 → 「重复导入已跳过」、同批次；BOM 文件经 `FileButton` 读取 →
    同样命中重复；非 JSON 400 可读；空文本/全 BOM 按钮禁用不发请求。临时库
    `import_batches=1 / ingestion_drafts=2 / mistakes=0`。
  - 验证：`pytest -q` **523 passed**（unit 344 / integration 170 / **e2e 9**，269.06s）；
    `pytest -m e2e` **9 passed**；`ruff check --no-cache .` 全绿；`npm run build` 绿。
    无迁移、无新依赖、后端零改动。

- **P1-3e 移动端投递入口：粘贴整段转录 JSON（零迁移）**（2026-11-04）：
  - 背景：PWA 已砍（设计文档 §17-A），手机侧真正缺的是把外部 agent 产出的整段 JSON
    送进 `data/inbox` 等价物；`POST /api/imports` 早已就绪，导入页此前只有"手填一条"。
  - 前端：`/import` 新增"粘贴转录 JSON"卡片——Textarea 粘贴 + `FileButton` 读取本地 `.json`
    （`file.text()`）二选一，均进入同一个提交函数；新增 `importRawText(text)` 以**原文**
    为 body、`Content-Type: application/json` 直发（**不复用** `requestJson`，避免二次序列化），
    仍走同一个 `POST /api/imports` → `ingest_raw_payload` 的校验与 sha256 去重。
    成功渲染 `batch_id / status / duplicate / draft_count / accepted_count /
    dropped_unknown_fields`，`duplicate=true` 显示"重复导入已跳过"，并提供"去核对页确认"；
    400/413/422 按 `detail` 渲染，422 `{message, errors[]}` **逐行**展示 `index/field/reason`。
    不新增自动转正、文件上传/对象存储或任何绕过 `ingest_raw_payload` 的入库路径。
  - 移动端：375px iframe 实测 `/import` `clientWidth = scrollWidth = 360`，422 错误卡
    `scrollWidth = clientWidth = 293`，JSON 示例 `<pre>` 内部横向滚动、页面无横向溢出；
    Textarea 长文本内部滚动（`scrollHeight 3395 > clientHeight 277`）。
  - 测试：e2e 第 8 条走**原始文本路径**（body 即原文）投递 3 题含 1 坏项 → 2 条草稿 +
    `{index: 2, field: problem_text, reason: 题目为空（必填）}`，四表快照导入前后逐行相等
    （错题本零变化）→ 同段重投 `duplicate=true` 且批次号不变 → 非 JSON 400 可读无堆栈 →
    核对页确认一条入本（1 错题 / 1 版本 / 首次排期，attempts 不增）。
  - 验证：`pytest -q` **522 passed**（unit 344 / integration 170 / **e2e 8**，243.38s）；
    `pytest -m e2e` **8 passed**；`ruff check --no-cache .` 全绿；`npm run build` 绿。
    无迁移（head 仍 `0020_recitation`）、无新依赖、后端零改动。
- **P5-1b 首次运行向导：单页 `/setup` + 顶部横幅（零迁移）**（2026-11-04）：
  - 口径：**不采集年级、不做学科勾选**（seed 全量装载初中 7–9，复习/考核不以年级为输入；
    家里一个孩子、全部学科）。向导只做三件有作用的事：展示 seed 覆盖、设置运行上限、标记完成。
  - 后端：`setup_completed` 进入运行时配置白名单，**按字段独立校验**——布尔键只接受 JSON
    `true` / `false`（`"yes"` / `1` / `null` → 422 且不写盘），三个数值键继续拒绝布尔；
    新增公开只读 `GET /api/setup/status`（只返回该布尔，供未解锁横幅使用），
    完整 `GET/PUT /api/config` 仍挂 `require_parent`。
  - 前端：`/setup` 单页（`ParentGate` 解锁后才可写）按数学/英语/物理/语文/化学五行展示
    `GET /api/seed/summary` 的 `topics`，**`group_by` 缺席的学科按 0 展示**并链接
    `/local-seed`；`GET/PUT /api/config` 回填并保存上限，成功提示“已生效，无需重启”；
    完成与跳过都写 `setup_completed=true`（不新增 `setup_skipped`）。`AppLayout` 顶部横幅
    仅在未完成时出现，**不劫持路由**，完成后消失。
  - 文档：AGENTS §7 采集口径修正；README 快速开始、`config/README.md` 与样例、
    STATUS/TICKETS 同步。
  - 验证：`pytest -q` **521 passed**（unit 344 / integration 170 / **e2e 7**；新增 e2e 第 7 条
    “全新库 → 未完成 → 向导设 `daily_review_limit=3` 并完成 → `GET /api/reviews/due` 的
    `daily_limit` 立即为 3”）；`ruff check --no-cache .` 全绿；`npm run build` 绿；
    无迁移（head 仍 `0020_recitation`）、无新依赖。
- **P3-3c 从错题抽词：候选现算视图 + 家长勾选入库（零迁移）**（2026-11-03）：
  P3-3 第三期（C），把 active 英语错题当前版本题面里的词补进背诵池，作为手填（A）与
  词表导入（B）之后的增量来源；**候选是现算视图、不是新表，无迁移、无新依赖**，
  也**不改动错题链路语义与 0020 两表结构**。
  - **纯函数** `services/recitation.py`：
    - `english_word_tokens(text)`：正则 `[A-Za-z][A-Za-z'-]+` → lowercase、去尾 `'s`、
      长度 ≥2；中文与数字天然跳过，不抽中文词。
    - `extract_word_candidates(problem_texts, existing_prompts, limit)`：同一题面内的重复词
      只计一次；排除内置英文停用词起步集（80 个功能词，硬编码常量并注明「按试用反馈增删，
      不做配置化」）与背诵池已有词（`subject='英语'`，**active / retired 都算已有**，
      大小写不敏感）；按**出现错题数降序**（同数按字母序稳定）取前 50。只有「错题数」一把尺，
      不做 TF-IDF/权重。
    - `candidate_words(session)`：`mistakes.status='active'` JOIN `knowledge_seed.subject='英语'`，
      只取 `mistake_versions.version = mistakes.current_version` 且 `problem_text` 非空的题面。
  - **API**（全部 `require_parent`）：
    - `GET /api/recitations/candidates?limit=50` → `[{word, mistake_count}]`；只读，不写任何表。
    - `POST /api/recitations/candidates/batch` body `{words:[...], unit?}` → 复用 `create_item`
      （subject='英语'，`UNIQUE(subject,prompt)` 去重逐条报 duplicate），响应结构同 import 报告
      并多带 `created:[{id,prompt}]` 供前端撤销；`answer` 留空（**不自动配释义**）；
      单词校验：至少 2 个字母、可含 `-`/`'`，单次 ≤50 个。
    - 撤销本批 = 前端对本批 ids 逐条 `PATCH status='retired'`，不新增撤销端点。
  - **前端** `/recitations` 家长区「从错题抽词（英语）」：候选表（词 + 出现错题数）+ 勾选 +
    全选/清空 + 可选 unit + 「入库选中的 N 个词」；成功后显示报告与「撤销本批（N 条）」。
    候选每次现算，无后台任务、无定时同步、绝不未经勾选自动入库。
  - **测试**：新增单测 11 条（token 归一/`'s`/长度、中文跳过、题内去重、错题数排序 + 字母序、
    停用词、已有条目大小写不敏感、limit 截断与该范围外拒绝）+ 集成 7 条（active/英语/当前版本
    取数边界、active+retired 排除、两个端点 403 零写入、批量重复/非法逐条报告、重复幂等与
    51 词 422、**四表快照零变化**、retired 退出 `/due` 且再抽词不重现）+ `pytest -m e2e` 第 6 条
    （确认 2 条英语错题含重复词与停用词 → 候选排序/去重/停用词断言 → 勾选入库 → `/due` →
    自评走阶梯）。**实测**：全量 **484 passed**（unit 315 / integration 163 / e2e 6）；
    `pytest -m e2e` **6** 条全绿；`ruff check --no-cache .` 全绿；`npm run build` 绿。
  - **实测行为（写进 PR）**：批量入库后把条目 `retired`，它会退出 `/due`；由于「已有条目」
    包含 retired，**该词不会重新出现在候选里**，再次提交同名词也报 duplicate——要恢复背诵
    需家长在条目表手动「启用」，而不是重新抽词。

- **P3-3b 教材词表批量导入：CSV / TSV 一次性入库 + 逐行报告**（2026-11-03）：
  在 P3-3a 的自评闭环上补齐内容来源 A 的批量入口；**无迁移、不动 0020 表结构**，
  解析与校验全部在服务端，前端只上传/粘贴原文。
  - **解析** `services/recitation_import.py`（stdlib `csv`，零新依赖）：按首个非空/非注释行
    是否含 TAB 决定 TSV 或 CSV；支持引号转义与引号内换行，行号按**物理行**回报；
    可选表头（首行 ≥2 个非空单元格且全部命中 `prompt/answer/unit` 才跳过，避免把单词
    `unit` 误判成表头）；空行、`#` 注释整行跳过；首列 `prompt` 必填，`answer` / `unit` 可选。
  - **限额（超限整批 422，带行号/字段/原因）**：单次 ≤500 行、body ≤256KB、
    `prompt ≤200 / answer ≤500 / unit ≤40` 字符；编码只收 UTF-8（BOM 可带），
    含 U+FFFD 时提示用 Excel「CSV UTF-8」重新导出。
  - **逐行语义**：坏行（空 prompt、>3 列）与重复行（命中 `UNIQUE(subject,prompt)`）
    只记入报告、**不阻断好行**；重复**不静默丢弃、不更新已有行**。批量写复用
    `create_item` 的 SAVEPOINT，坏行回滚只影响本行。同文本重复提交 → 全部 duplicate，
    不产生第二条数据（天然幂等）。
  - **信任边界（代码注释固定）**：词表来自家长本人 = 可信来源，直接入库 + 逐行报告，
    **不走**外部 agent 转录的草稿/核对页；体积与字段校验照抄「导入即不可信输入」。
  - **API**：`POST /api/recitations/import`（`require_parent`），body
    `{subject, text}`，响应 `{imported, duplicates:[{line,prompt}], errors:[{line,field?,reason}]}`；
    `subject` 只接受 `MEMORY_SUBJECTS`，否则 422。
  - **前端**：`/recitations` 家长区新增「批量导入（CSV / TSV）」——文件选择与粘贴文本框
    二选一、共用同一提交函数；学科下拉默认英语；报告显示成功 N / 重复 N（前 5 条 prompt +
    行号）/ 错误逐条；附 UTF-8 导出提示（文件会替换文本框内容）。
  - **测试**：`tests/unit/test_recitation_import_parse.py` 11 条（TSV 判定、表头与单词
    `unit`、引号/换行行号、坏行不阻断、三类超长、BOM+CRLF、U+FFFD、500/501 边界、
    未闭合引号）+ `tests/integration/test_recitation_import.py` 11 条（CSV/TSV+BOM 全成功、
    混合批次且不覆盖已有行、超 500 行 422、三类超长 422、超体积 422、同文本幂等、
    非法学科 422、未解锁 403 且零写入）；`pytest -m e2e` 新增第 5 条（导入 3 行含 1 重复
    1 坏 → 报告正确 → 孩子端 `/due` 见新条目 → 自评进第 2 档）。
  - **实测**：全量 **465 passed**（unit 304 / integration 156 / e2e 5）；
    `pytest -m e2e` **5** 条全绿；`ruff check --no-cache .` 全绿；`npm run build` 绿。
  - **运行态证据**：浏览器实走——粘贴 4 行（含 1 条已存在、1 条空 prompt）→ 报告
    「成功 2 条 / 重复 0 条 / 第 4 行（prompt）：prompt 不能为空」，今日到期 2 条；
    再次提交同文本 → 「成功 0 条 / 重复 2 条（abandon 第 2 行、ability 第 3 行）」，
    列表仍 2 条；点「记得」→ `下次复习 2026-11-06（第 2 档）`、进度 1/5；
    看板「今日背诵 1/5」、连续 1 天。

- **P3-3a 英语背诵：家长手填条目 + 记忆阶梯自评闭环**（2026-11-03）：
  v2.6 把英语背诵定为"自评间隔重复（档③）"，内容来源按 B → A → C 三阶段推进；
  本票先交付 **A（家长手填）**：零模型、零相似度猜测，背诵条目**不是错题**。
  - **迁移 0020（可逆）**：新增 `recitation_items`（`id / subject / prompt / answer? /
    unit? / status(active|retired) / created_by / created_at`，`UNIQUE(subject,prompt)`、
    `CHECK status`）与 `recitation_reviews`（`id / item_id / verdict(remembered|forgot) /
    rung / reviewed_on / scheduled_next? / event_id / created_at`，`CHECK verdict`、
    `UNIQUE(item_id, reviewed_on)`、条目 FK `ON DELETE CASCADE`、事件 FK `ON DELETE RESTRICT`）。
    `downgrade` 按原定义删表；备份 `COUNT_TABLES` 同步加入两表（业务表 19 → **21**）。
  - **纯函数** `services/recitation.py`：复用 `review_policy.MEMORY_LADDER = (1,3,7,14,30)`；
    `remembered` 进一档、`forgot` **保持当前档且不倒退**；下次到期日从**实际自评日**起算；
    最高档仍 `remembered` → `scheduled_next=NULL`（毕业，条目保留）；状态可从未改动的事件
    历史确定性重算。
  - **事实与幂等**：每次自评追加 `learning_events(type='recitation_reviewed',
    mistake_id=NULL)`，payload 含 `item_id / verdict / rung / scheduled_next / completed_on`，
    幂等键 `recitation:{item_id}:{reviewed_on}`；同日重复提交返回既有结果，不产生第二条自评/事件。
    **全程不写 `mistakes` / `mistake_versions` / `attempts` / `review_schedules`，不影响掌握度。**
  - **调度**：新增运行时配置 `daily_recitation_limit`（`config/app-config.json` 热加载，
    默认 5、上限 20，非法值回退默认）；`GET /api/recitations/due` 最多返回该条数，
    前端在复习页把"今日背诵 N 条"卡片排在同类题考核之后；无到期条目则不显示、不硬凑。
    看板新增"今日背诵 x/N"（`recitations_today` + `recitation_limit`）。
  - **API**：`GET /api/recitations?subject=&status=&limit=`、`POST /api/recitations`、
    `PATCH /api/recitations/{id}`（写操作挂 `require_parent`，手填归家长）、
    `GET /api/recitations/due?today=`、`POST /api/recitations/{id}/review`（孩子区免 PIN）。
    错误映射 404/409/422；重复条目 409，已退役条目不可再自评。
  - **前端**：新增 `/recitations` 页（今日卡片 + 记得/没记住 + 今日进度；家长解锁后新增/编辑/
    退役/恢复；窄屏单列可用），导航"英语背诵"排在"复习考核"之后；看板加"今日背诵"卡片。
  - **测试**：`tests/unit/test_recitation.py`（阶梯逐档、毕业、不倒退、重放、校验）+
    `tests/integration/test_recitations_api.py` 9 条（家长门控、CRUD/重复/校验、全阶梯
    `BASE→+3→+10→+24→毕业+54`、同日幂等、四张错题链全表快照零变化、看板/streak、
    热改 5→2→25 收口 20、退役退出队列）；迁移 0020 up/down/up + **DDL 逐字对比**
    （回退再升级与首次升级、ORM 模型一致）；`pytest -m e2e` 新增第 4 条（手填 3 条 →
    到期 3 → 混合自评 → 阶梯推进 → 看板与 streak 咬合）。
  - **实测**：全量 **442 passed**（unit 293 / integration 145 / e2e 4）；`pytest -m e2e`
    收集 **4** 全绿；`ruff check --no-cache .` 全绿；`npm run build` 绿。
  - **运行态证据**：临时库迁到 `0020` + 本机 uvicorn/Vite 实走——家长设 PIN 解锁 →
    `/recitations` 手填 `abandon / 放弃；抛弃 / Unit 1` → 今日卡片立即出现、到期 1 条 →
    点「记得」→ 进度 1/5、提示 `下次复习 2026-11-06（第 2 档）`（11-03 + 3 天）→
    看板显示「今日背诵 1/5」且仅背诵即点亮当日打卡、掌握度仍 0%、活跃错题 0 →
    再加 `benefit` 后复习页在「今天没有到期复习」之后显示「今日背诵 1 条 · 排在考核任务之后」。

- **P0-3 端到端回归：把空转的 `e2e` marker 用起来 + 可逆迁移 DDL 原文对比**（2026-11-03）：
  v2.6 审计发现 `pyproject.toml` 声明了 `e2e` marker 但 `pytest -m e2e` 收集 **0 条**，端到端
  只在批次⑧手工验过一次、不可重放。本票新增 `wengu-api/tests/e2e/test_closed_loop.py`
  **三条**用例（真实 `ASGITransport` + 临时 SQLite + `alembic upgrade head`，不 mock 服务层、
  不调模型、无浏览器栈）：
  - ① **转录→确认→考核→看板**：投递 2 题 `agent_transcribe_v1` JSON → 2 条草稿 → 逐条确认
    入本 → 同日到期队列出 2 个 `quiz`（题面无 `answer/accept/explanation/verify`）→ 一真答
    一错答（客户端故意谎报 `correct:true` 被服务端忽略）→ 判 `["correct","wrong"]` 并写
    `attempts(source=system_quiz)` → 看板 `inventory` / `weak_topics` / `weak_subjects` /
    `mastery.overall=0.5` / `due=0` / `reviews_this_week=2` / `event_stats`（6 事件、
    准确率 0.25）与 streak 全部与手工推导逐项相等。
  - ② **作废/撤销可逆**：作废 → 活跃 2→1、到期 2→1、详情 `voided`，幂等重复作废不叠加；
    撤销 → 恢复 2/2。既有 `learning_events` 行与 `mistake_versions` **一字不改**，只追加
    `mistake_voided` + `mistake_reactivated` 两条审计事件（设计如此；工单原文"不增"与
    只追加审计事件的实现口径差异已在 STATUS §4.19 说明，未改业务代码迁就措辞）。
  - ③ **备份快照与 manifest 咬合**：上锁导出 403 → 解锁导出 200；下载字节 size/sha256 与
    响应一致；zip 含 `wengu.db` + `manifest.json`；快照 `PRAGMA integrity_check=ok`；
    manifest `counts`、快照库实算、业务库实算**三方逐表相等**（11 张计数表 +
    `alembic_version`）。
- **迁移测试加 DDL 原文 before/after 对比**（`tests/integration/test_migrations.py`）：
  - 0018：升到 0017 存 `practice_records` 及索引的 `sqlite_master.sql`，升 head 再降回后对比。
    因 `batch_alter_table(recreate="always")` 会改变引号/默认值括号/约束顺序，只做**表现层
    归一**（去标识符引号、`DEFAULT (X)`→`DEFAULT X`、列保序、约束排序），列类型 / NOT NULL /
    默认值 / UNIQUE 与 FK 约束名仍逐字比对，索引定义精确比对。
  - 0019：**7 个 DDL 对象（3 表 + 4 索引）零归一逐字节相等**——把 P5-6 审核方一次性脚本的
    结论固化为常驻测试。
  - **可证伪验证**：临时把 0019 `downgrade` 的 `photo_captures.source` 默认值改坏为
    `"phone_tampered"` → 用例红，差异精确落在 `table:photo_captures` 的 `source TEXT DEFAULT`
    一行；改回 → 变绿（两次输出见 PR）。
  - **实测**：`pytest -m e2e` 收集 **3** 且全绿；全量 **403 passed**（unit 266 /
    integration 134 / e2e 3）；`ruff check --no-cache .` 全绿。

### Fixed

- **P5-1a 运行时配置在 Docker 形态下读不到：改以 data 目录为准 + 家长配置端点**（2026-11-04）：
  **仅 Docker 形态受影响，原生一直正常**。原生 `PROJECT_ROOT` = 仓库根，`config/app-config.json`
  读得到；Docker 里 `WORKDIR=/app` → `PROJECT_ROOT=/`，旧逻辑指向容器根 `/config/app-config.json`，
  而 Dockerfile 未 COPY `config/`、compose 只挂 `./data` 与 `./seeds`，于是
  `daily_review_limit` / `daily_recitation_limit` / `exam_day_limit_factor` **永远静默用默认值**，
  AGENTS §5 承诺的"UI 内改免重启"在主部署路径上是空的。
  - **路径解析**（`app/core/runtime_config.py`）：`WENGU_APP_CONFIG`（测试覆盖）→
    **`<data_dir>/app-config.json`**（Docker 与原生都持久）→ 兼容回退仓库根
    `config/app-config.json`（存在则读，`GET /api/config` 返回 `legacy: true` 与迁移提示）；
    **写入一律落 data_dir**，绝不自动搬运/删除老文件。Docker 下配置文件随 `./data` 卷持久，
    **无需额外挂载 `config/`**。
  - **原子写**：同目录 tmp + `flush` + `os.fsync` + `os.replace`，模块级 `asyncio.Lock` 串行
    （照抄 `services/local_seed.py`）；并发 PUT 不留半截 JSON。保存时合并在盘已有键
    （不静默丢用户手写键），但 **PUT 输入只接受白名单三键**。
  - **API**（全部 `require_parent`）：`GET /api/config` 返回生效值 + 每项来源（`file`/`default`）+
    读写路径 + 兼容提示；`PUT /api/config` 白名单 + 区间校验
    （`daily_review_limit 1..200`、`daily_recitation_limit 1..20`、`exam_day_limit_factor 1..3`），
    非法值 **422 且不写文件**，未知键一律拒绝（含显式拒绝布尔值，防止 `true` 被当成 `1`）。
  - **备份纳入**：`services/backup.py` 打包 `<data>/app-config.json`（存在才加、不存在不报错），
    manifest `files` 记 sha256；`scripts/restore.ps1` 恢复时替换该文件（旧包无此文件则保留现状），
    `docs/deploy/backup-restore.md` 同步。顺带消除 P5-2"换机恢复后热参数回默认"的边界。
  - **测试**：新增单测 16 条（含参数化：Docker 布局落 data_dir、data 优先于仓库根、legacy 只读且首存合并、
    env 覆盖、11 类非法输入拒写、30 并发写 JSON 完整）+ 集成 6 条（PUT 后**不重启**
    `GET /api/reviews/due` 的 `daily_limit` 立即变化、10 类非法 PUT 422 且文件字节不变、
    未解锁 GET/PUT 均 403、legacy 读写边界、20 并发 PUT、备份含配置且解包后值不丢）；
    `test_backup_api` 补一条"未创建配置时不凭空打包"。**实测**：全量 **506 passed**
    （unit 331 / integration 169 / e2e 6，2026-11-04 本机实跑）；
    `ruff check --no-cache .` 全绿；`npm run build` 绿；Alembic head 仍 `0020_recitation`（无迁移）。
  - **已知边界（写进 PR）**：读取侧保留原有宽松口径（`daily_review_limit` 超 200 钳到 200、
    系数 ≥1 即接受），PUT 校验更严（系数 ≤3）；手改文件写超范围值仍按宽松口径生效。
    仓库根 legacy 配置**不进备份包**——想被备份需先迁到 data 目录。

### Changed

- **产品决定：知识点归并弹窗一律不预选**（2026-11-04，登记为 P1-13b）：P1-13 交付时弹窗在
  "当前错题只有 1 个 concept"时把它预选为**源**。源是"会被并掉、从列表消失的那个"，
  方向性后果不该由默认值替家长决定，而"只有 1 个标签"恰恰是最容易一次点错的场景。
  决定改为两个选择器初始都留空、未选齐不发预览也不可按确认。零迁移、不改归并语义与权限。
- **更正审核方写进工单的错误事实前提（BOM → 400）**（2026-11-04，doc-only）：
  P1-3f 的票、卡与待投清单 originally 都写"不显式剥离 BOM 会让 UTF-8-BOM 报文立刻变 400"。
  交付实测 + 审核方复验证明**这是错的**：后端入口 `ingest_raw_payload(raw: bytes)` 收 bytes，
  CPython 会按 `utf-8-sig` 识别并吃掉 BOM（`json.loads(b'\xef\xbb\xbf{...}')` 成功，
  只有对 `str` 才抛 `Unexpected UTF-8 BOM`），因此不会 400。
  真后果是带/不带 BOM 的同一报文产生**不同 sha256**，让 `import_batches` 批次去重失效。
  修法与价值不变（投递侧显式归一 + 断言），但理由已按事实改写
  （`TICKETS.md` P1-3f 背景、本文件待投清单、`docs/tooling/qoder-build-plan.md` 卡）。
  **这是本会话第 4 次"审核方的卡带错事实、被 agent 实测纠正"**（前三次：`daily_limit` 字段、
  `standard_answer` 缺失只标 `is_incomplete` 不报错、append-only ≠ 不追加事件）。
  规则收紧：写卡前凡涉及具体字段名 / 端点 / 错误码的判断，必须先读盘上代码核实；
  卡里固定保留"现有代码与本描述不符时以实际代码为准，发现不一致先上报不要硬凑"。
- **决定：首次运行向导不采集年级，并写下重开条件**（2026-11-04，`AGENTS.md` §7 + `TICKETS.md`
  P5-1b 同步）：维持 P5-1b 落地的口径（不采集年级、不做学科勾选），并明确复评条件——
  只有出现**真实年级噪音**（到期队列大量涌出已学完年级的知识点、反复考已会的）才做过滤，
  且实施顺序必须是**先写消费逻辑（过滤 + 测试）再加采集字段**，不得反过来。
  同时记录已知语义坑：`cn-math-taxonomy` 的 `grade 10–16` 表示"册"而非入学年（设计文档 §14），
  按年级过滤一旦做错会造成"该复习的知识点看不见"的实质伤害——这是本决定不轻易松口的核心理由。
- **打卡口径显式变更：`recitation_reviewed` 纳入 streak 白名单**（P3-3a，2026-11-03）：
  连续天数语义从"当天有作答"改为"当天有学习动作"——孩子只背诵、不做题也算打卡。
  `services/streak.py` 的白名单常量更名 `ATTEMPT_TYPES` → `LEARNING_EVENT_TYPES` 并加注释；
  `services/dashboard.py` 的按日统计同步识别背诵事件。原有"仅作答"用例保留不改，
  新增"仅背诵也计学习日 / 跨天延伸"用例；e2e 的独立推导函数同样纳入该类型，避免口径漂移。

- **P5-6（孤儿表切片）：退役视觉栈遗留的三张孤儿表 `problem_extractions` / `photo_capture_items` / `photo_captures`**（2026-11-03）：
  v2.5 视觉栈退役后，这三张表在 `app/` 已零读写，只剩建表迁移（0004/0005/0006）当"活化石"。
  **为何现在才删**：P1-12 只删了调用方、端点与 `model_runs` 审计表，0004/0005/0006 建的表
  （以及 `models/ingestion.py` 里的两个 ORM 类）一直留着，直到 v2.6 审计
  （`docs/audit/pr1-24-retrospective.md` §4-B3）把"文档/盘上不一致"收口才一并退役。
  本票出**可逆迁移 0019**（`0019_drop_orphan_photo_tables`）按"先子后父"一次 DROP 三表及显式
  索引（`problem_extractions` 的两个 FK 指向另两张表，若只删父表会留下永久悬空外键，故三张
  一并退役、不留悬空 FK）；`downgrade` 按 0004/0005/0006 原定义重建三张空表结构、
  **不回填历史数据**。同步删除两个 ORM 类与 `models/__init__.py` 导出；
  `services/backup.py` 的 `COUNT_TABLES` 去掉两项；业务表 22 → 19 张。
  **升级前先跑家长区导出备份**（迁移说明已写）。
  - 测试：新增 0019 up/down/up 用例（三表列/索引/唯一约束/FK/级联/数据不回填 +
    `PRAGMA foreign_key_check` 为空），`EXPECTED_TABLES` 去掉三表；全量 **398 passed**
    （按目录统计 unit 266 / integration 132；代理自述的"unit 272 / integration 126"是
    `-m integration` 标记口径，两者都对但会误导，此处按目录口径记），
    `ruff check --no-cache .` 绿、`npm run build` 绿。
  - 运行态证据：临时库 `alembic upgrade head` → head `0019`、**19 张业务表**、
    三表全部缺席且 `PRAGMA foreign_key_check` 返回空；`downgrade -1` 后三表按原结构重建（0 行），
    再升级再次缺席；带存量数据的 0018 库升级同样成功且其余表数据不变。

下一批待投工单（可复制的施工卡在 `docs/tooling/qoder-build-plan.md` 末段）：
~~**P5-1a** 配置持久化修复~~（PR#32）→ ~~**P5-1b** 首次运行向导~~（PR#33）
→ ~~**P0-4** 测试基线噪音清理~~（PR#34，`PytestUnhandledThreadExceptionWarning` 已固化为 error）
→ ~~**P1-3e** 移动端粘贴转录 JSON 入口~~（PR#35，原文直发 + 422 逐行渲染 + e2e 第 8 条）
→ ~~**P1-3f** 粘贴/文件导入显式剥离 BOM~~（PR#36；现在靠 `trim()` 顺带去掉 U+FEFF 是巧合，
需显式处理并加断言。**注**：本条原写"否则会让 UTF-8-BOM 文件变 400"是审核方的错误前提，
已由交付实测纠正——后端收 bytes 时 CPython 按 `utf-8-sig` 吃掉 BOM 不会 400，
真后果是带/不带 BOM 产生不同 sha256 让批次去重失效）
→ ~~**P1-13** 知识点归并 UI~~（PR#37，含一次审查返工：`projected_aliases_moved` 与真实
`aliases_moved` 同源、预览响应移入事务块）
→ **P1-13b** 归并弹窗取消预选（产品决定，一行级小改）。
（P3-3 三期 B/A/C 已全部交付：手填 PR#29、词表导入 PR#30、错题抽词 PR#31。）

历史口径提醒（避免照旧文案施工）：~~P1-7c 自动排复习~~ 已于 v2.5 **作废**——入本一律经核对页
人工确认，"未确认自动入库"这个被闸门卡住的场景已不存在；~~P0-1 边界表回填~~ 不再是入本前置
（批改外移后该瓶颈被架构绕过）。P0-2 黄金评测集仍未开工（`evals/` 为空）。

## [0.4.0] - 2026-11-02

> 标签 `v0.4.0` 指向 `3ad0718`——那才是本版本的完整代码状态。
> 本文件的**发布小节排版修订在 `b481943`**（纯文档提交、零功能改动），已发布的标签不回头改指向，
> 所以从 `v0.4.0` 检出的机器看到的 CHANGELOG 仍是切分前的排版。

### Added

- **P5-2 备份 v1：导出一致性快照 + 停机恢复脚本**（2026-10-31）：
  补上"家长无法自助备份、换机只能整目录拷 WAL 库"的缺口。备份 = **SQLite `VACUUM INTO`
  一致性快照** + zip 打包；恢复 = **停服务后整库替换**（脚本 + 文档），
  **不做运行中热替换 SQLite 的 UI 恢复**。
  - **服务** `app/services/backup.py`：`create_backup` 用 `VACUUM INTO` 在
    `<data_dir>/backups_tmp/` 生成快照（不拷 `-wal/-shm`，已含全部已提交数据），
    打包 `wengu.db` + `uploads/` 全量 + `seeds_local/`（含 `_id_counters.json`）+
    `inbox/` 根目录未处理文件（`.processed/` 不进包）+ `manifest.json`
    （`version` / `created_at` / `alembic_version` / 各表计数 / 每个文件的 sha256）。
    成品经 `os.replace` 原子落到 `<data_dir>/backups/wengu-backup-<UTC 时间戳>.zip`，
    临时目录 `finally` 清理。**全程只读业务库、不写任何表**；日志只记文件名/大小/sha256/
    计数，不记题目内容或 PII。只保留最近 **10** 份，超出按 `(mtime, name)` 删最旧，
    删除日志只记文件名。
  - **API**（`app/api/backup.py`，**路由级 `Depends(require_parent)`**）：
    `POST /api/backup/export`（回文件名/sha256/大小/manifest 摘要）、
    `GET /api/backup/list`、`GET /api/backup/download/{name}`。下载名只接受
    `wengu-backup-YYYYMMDDTHHMMSSffffffZ.zip`；含 `/`、`\`、`:`、NUL、`..` 或解析后
    不在 `backups/` 一律 400/404（路径遍历防护）。
  - **前端**：家长区新增「备份」页（导航仅解锁后可见）——立即导出（显示文件名/大小/
    sha256/错题与事件计数）、备份列表与下载；页面明示"恢复请按文档停机操作，
    本系统不做在线热恢复"。
  - **恢复**：`scripts/restore.ps1`（PowerShell 5.1，UTF-8 BOM）+
    [`docs/deploy/backup-restore.md`](docs/deploy/backup-restore.md)：校验 zip 无路径遍历并
    核对 `manifest.json` 里 `wengu.db` 的 sha256 → `docker compose stop api` → 先把现有数据
    拷到 `backups/pre-restore-<时间戳>/` → 解包覆盖 `wengu.db` / `uploads` / `seeds_local` /
    `inbox` → 起服务轮询 `/health`；支持 `-SkipServiceControl` / `-SkipHealthCheck` 做离线
    演练，默认要求输入 `RESTORE` 确认。
  - **验证**：新增 `tests/integration/test_backup_api.py`（6 条：只读且内容完整、并发写入下
    快照完整、轮转只保留 10 份、文件名/路径遍历拒绝、未解锁 403、导出→列表→下载闭环）。
    zip 内快照可被 sqlite3 打开且 `PRAGMA integrity_check=ok`；manifest sha256 与实际文件
    一致；导出前后各表全列快照相同；临时目录已清理。全量 pytest **397 passed**、
    `ruff check .` 绿、`import app.main` OK、`npm run build` 绿；**无迁移**
    （head 仍 `0018_practice_dedup`）。
  - **运行态证据**：临时库 + uvicorn 8112 + Vite 5174。未解锁 export/list/download 全 403；
    导出 `wengu-backup-20261031T131049098216Z.zip`（122557 字节，
    sha256 `8dc1196f5bb43fed8b59298a24f0af9bd323c53a225ee1a02f6616a8304e27eb`，
    `knowledge_seed=664` / `learning_events=3`），列表与下载 sha 一致；包内含 `manifest.json` /
    `wengu.db` / `uploads/sample.txt` / `seeds_local/*`；快照 `integrity_check=ok`；
    `../` 与绝对路径下载被拒；导出前后业务库零变化；`backups_tmp/` 已清空。
    恢复演练在临时副本上跑通：原库 `stale-event` 被备份内容替换，安全副本
    `pre-restore-20261031T210644120Z` 保留旧数据；`uploads` 只剩包内 `drill.txt`，
    `_id_counters.json=2`、`inbox/pending.json` 恢复；第二次运行 exit 0（幂等）；服务已停止。
  - **残留风险**：没有在线恢复；`inbox/.processed/`（已处理归档）不进备份；`seeds/data`
    与 `.session_secret` 不进包（前者随代码分发、后者留本机）；`config/app-config.json`
    在仓库根 `config/` 下、不在数据目录内，因此**也不进包**（换机需手工另拷，否则热参数回默认）；
    恢复脚本的 `backups/pre-restore-*` 安全副本不参与轮转、需手工清理；列表每次现算每份 zip 的
    sha256，备份很多时略慢；备份含全部错题与家长 PIN 哈希，**禁止上传网盘/群聊/外部服务**。

- **P3-2 主动加练变式（只写 `practice_records`）**（2026-10-31）：
  补上"错题详情只能去复习、不能主动加练"的缺口。加练 = **按错题主考点取同类题**
  （固定种子可重放），结果只进 `practice_records`（`kind='variant'`），
  **绝不写 `attempts`、不产生作答事件、不新建错题、不影响掌握度/复习排期/打卡**，
  可整表清空。
  - **服务** `app/services/practice.py`：`start_practice(session, *, mistake_id | topic_id,
    count=1..10, seed?)`——`mistake_id` 取其 `primary_topic_id`；无主考点或题池为空
    （gap）→ 返回 `items=[]` + `message="该知识点暂无同类题"`，**200 不报错、不硬凑**。
    组卷复用 `get_runtime_bank` + `paper_picks`（同 topic、mulberry32 固定种子、可重放），
    题面只走 `quiz_view`（题干/选项/题型/配图/质量标签，**无 answer/accept/explanation/verify**）。
    `submit_practice(topic_id, seed, count, answers, mistake_id?)` 重建同卷并校验题目归属，
    客户端重复/外来题 422；`mode=system` 由服务端 `judge_answer` 判分（空白跳过、
    `uncertain` 不写行），`mode=self_eval` 收孩子自评；每题写一行 `PracticeRecord`
    （`kind=variant`、`source_mistake_id`、`problem_bank_id`、`student_answer`、`is_correct`），
    **整个服务不 import `record_event`/`Attempt`**。seed 题 `problem_bank_id=NULL`；
    家长题按 `external_id` 反查 `ProblemBankItem.id` 落库。
  - **API（`tags=["practice"]`，全部孩子区免 PIN，不挂 `require_parent`）**：
    `POST /api/practice/start`、`POST /api/practice/submit`（响应只回
    `correct|wrong|uncertain|skipped` + mode + 记录 id，**不含答案钥匙**）、
    `GET /api/practice?mistake_id=&kind=&limit=&offset=`、
    `DELETE /api/practice`（整表清空，返回 `deleted`）。旧 `/api/practice-records`
    保留以兼容旧前端，内部共用同一查询。
  - **前端**：错题详情新增「加练同类题」入口——打开时先探测 `start`（count=1），
    gap/无主考点时**按钮置灰并显示 `message`**；`/practice` 页复用 `QuizQuestionCard`：
    系统题页面作答、自评题「做对了/没做对」、提交后逐题出「答对/答错/已跳过」+ 本轮计数，
    可「再练一组」（重新随机种子）或回看练习记录；页头明示"只写练习记录、不影响掌握度与排期"。
    「练习记录」页「变式 / 加练」tab 接 `GET /api/practice`，新增清空按钮 + 二次确认弹窗
    （写明不影响错题本/掌握度/复习排期/打卡）。
  - **验证**：新增 `tests/integration/test_practice_api.py`（4 条：确定性 + 无答案字段 +
    gap 200 + 孩子区免 PIN；提交前后 `attempts`/`learning_events`/`review_schedules`/
    `mistakes` 全列快照与 dashboard/due 字节级不变、只多 `practice_records`，清空后表空且
    不变量仍不变；自评收 `correct`、空白跳过、外来题 422；家长题记录回填
    `problem_bank_id`）。全量 pytest **386 passed**、`ruff check .` 绿、`import app.main` OK、
    `npm run build` 绿。
  - **运行态证据**：临时库（head 0017）+ uvicorn 8790 + Vite 5186。错题 #1（`cnm_001`）
    启动加练得 3 题（seed `900280951`），数值题答对、选择题选 B 答对、第 3 题留空跳过，
    结果 `2 对 / 0 错`；固定 seed 42 连续两次启动响应**字节完全一致**（q1/q4/q2）；
    客户端对错答谎报 `correct=true` 仍判 `wrong`；提交响应无任何答案字段。
    「练习记录 → 变式/加练」显示 2 条并带来源错题；清空前 `attempts=0`、`events=2`、
    `schedules=1`、`mistakes=1`、`practice_records=2`，清空后仅 `practice_records=0`，
    `attempts/events/schedules/mistakes` 与 dashboard、`/api/reviews/due` **完全不变**。
    无主考点错题 #2 的入口置灰并显示「该知识点暂无同类题」；临时服务已停止、临时库已删除。
  - **残留风险**：组卷目前只按"主考点"检索，category/错因/难度筛选尚未提供；
    每次"再练一组"换随机种子，不保存"上一组"身份用于重放。
  - **P3-2d 补充（2026-10-31）**：提交已加幂等键，见下一条。

- **P3-2d 加练提交幂等 + 本地 seed id 永不复用**（2026-10-31）：两个风险清单项的收口，
  不改任何既有信号语义。
  - **迁移 0018（可逆）**：`practice_records` 增 `topic_id TEXT NULL`、`seed INTEGER NULL`、
    `dedup_key TEXT NULL` + 部分唯一索引 `uq_practice_records_dedup_key`
    （`WHERE dedup_key IS NOT NULL`，多 NULL 不冲突）。升级只补缺失列/索引，既有行三列保持
    NULL；降级删索引与三列、业务行保留（但幂等键信息随列丢失，需保留时先备份）。
  - **提交幂等**：`submit_practice` 每题写行前算
    `dedup_key=f"variant:{topic_id}:{seed}:{question_id}"`；命中唯一冲突 → 不新增、回看
    已有行并返回 `reused=true`。同题重复提交**不覆盖原作答**（即使本次答案不同）；并发重复
    走 `session.begin_nested()` savepoint + 唯一索引兜底再回看。不同 seed 视为另一组练习，
    各自成行。响应新增 `reused`；题目结果项/记录信息新增 `topic_id` / `seed`。
  - **回看分组**：`GET /api/practice` 支持 `topic_id` + `seed` 过滤；练习记录页按
    `(topic_id, seed)` 分组显示「这一组 N 条」，旧 NULL 行归「历史记录（无分组）」。
  - **本地 seed id 永不复用**：`services/local_seed.py` 新增
    `<data_dir>/seeds_local/_id_counters.json`（`{"学科": 已发放最大序号}`），
    `next_local_id` 取 `max(计数器, 文件与 DB 中同前缀最大序号) + 1`；创建时**先原子写
    计数器再落盘**，后续失败只留空号；删除点**不回退**。计数器损坏/格式非法 fail-closed。
    `seed/loader.py` 与 `scripts/export_topics_junior.py` 跳过下划线开头文件，
    `_id_counters.json` 不会被当作 topics 数组装载。本地 topics 文件仍保持纯数组契约。
  - **验证**：迁移测试 `test_p3_2d_practice_dedup_up_down_up`（0017→head 建列/部分唯一索引、
    旧行 NULL 可读、多 NULL 并存、重复 dedup_key 冲突、不同 seed 可并存、down 后行保留、
    re-up 列恢复）；集成测试新增提交幂等（重复提交行数不增 + `reused=true` + 记录 id 不变、
    换 seed 各自成行、GET 分组过滤、facts/dashboard/due 不变）与旧 NULL 行可回看；
    local seed 新增 id 不复用（001→002→003→删 003→**004**→删 004→005、重启装载不变）
    与 loader 双 local 源跳过下划线文件。全量 pytest **391 passed**、`ruff check .` 绿、
    `import app.main` OK、`npm run build` 绿。
  - **运行态证据**：临时库 head `0018` + uvicorn `127.0.0.1:8111`。建 `cnl_001..003` →
    删 `cnl_003`（计数器仍 3）→ 再建得 **`cnl_004`**（计数器 4）→ 重启后装载仍见
    `cnl_001/002/004` 且 `_id_counters.json` 未被当 seed → 再建得 `cnl_005`。
    同 `cnm_001` + seed 7 连提两次：`rows=2/reused=false` → `rows=2/reused=true`（记录 id
    不变）；换 seed 8 → `rows=4`；GET 按 `topic_id+seed` 各回 2 条。加练前后
    `attempts/learning_events/review_schedules/mistakes` 均 0、`practice_records` 0→4，
    dashboard 与到期队列响应完全一致。迁移在独立临时库实跑 up → down 0017 → up：
    列/索引按预期增删、业务行数不变、旧行仍为 NULL。临时服务已停止、临时库已删除。

- **P3-8 家长自建章级 seed（语文/化学空 seed 起步）**（2026-10-31）：
  补上"语文/化学空 seed 起步"的最后一段——家长可在 `data/seeds_local/` 维护章级知识点，
  **JSON 文件即真源、SQLite `knowledge_seed` 只是装载副本**；语文/化学错题因此可挂主考点、
  题库可挂 `topic_id`，P3-5 语文客观题并入与化学真题录入的前提就位。
  - **多源装载** `app/seed/loader.py`：顺序 `<seeds_dir>/data/topics.json`（仓库只读）→
    `<seeds_dir>/local/*.json`（开发机分发，可选）→ `<data_dir>/seeds_local/*.json`
    （家长运行时自建；Docker 内 `./seeds` 只读、`data/` 随备份走）。按 id upsert 幂等；
    本地条目强制 `source='local'`、`unaudited=true`、`blind_verified=false`；
    **id 与上游/先前本地冲突 → error 日志并拒绝该条**；单文件解析失败只 warning 跳过，
    不阻塞服务与其余源。
  - **数据契约**：与上游 topics.json 同 schema 子集（`id/name/subject/domain/grade/semester/
    chapter/type/description/mastery_criteria`）；语文只收 `cnl_`、化学只收 `cnc_`
    （与上游 `cnm_`/`cne_`/`cnp_` 隔离）；无迁移（`knowledge_seed.source` 已存在）。
  - **原子写**：同目录 `mkstemp` + `fsync` + `os.replace`，进程内 `asyncio.Lock` 串行化，
    不产生半写文件；`next_local_id` 按前缀扫描已占用序号（零填充 3 位）。
  - **家长 API**（路由级 `Depends(require_parent)`，未解锁 403）：
    `GET /api/local-seed/topics?subject=`、`POST /api/local-seed/topics`、
    `PATCH/DELETE /api/local-seed/topics/{id}`。校验：subject 仅语文/化学（其它 422）、
    name 非空 ≤40、grade 7–9、单科 ≤200 点、mastery_criteria ≤20 条×200 字；
    非 local 行（含 `cnm_*` 上游）PATCH/DELETE → 404。
  - **删除联动**：从文件移除 + 删 `knowledge_seed` 行；`mistakes.primary_topic_id` /
    `problem_bank.topic_id` 显式置 NULL 并返回 `mistakes_unbound` / `problems_unbound`；
    错题本身保留（退回原题重做），历史 attempts/事件/排期不动；仍被 `concepts` 引用 → 409。
  - **导出脚本** `scripts/export_topics_junior.py`：合并仓库 topics.json + `seeds/local` +
    `<data_dir>/seeds_local`，冲突/坏文件只告警；输出仍 664 + local 行、UTF-8 无 BOM，
    转录模板的 `suggested_topic_id` 从此可选到语文/化学点。
  - **前端 `/local-seed`「学科 seed」**：家长解锁后导航可见（`parentOnly`），按语文/化学切换；
    列表显示 id/名称/年级/学期/章/类型/引用计数 + 「家长自建 · 未经教师审核」；新增/编辑弹窗
    （名称必填、年级 7–9、学期/章/领域/类型/描述/掌握标准）；删除二次确认写明后果并显示
    「将解绑错题 N 道、题库 N 道」。
  - **验证**：新增 `tests/integration/test_local_seed.py`（6 条：多源合并 + 坏文件/冲突跳过 +
    重启仍在；CRUD/原子写/上游行 404/学科 422；语文点 → 题库挂点 → 语文错题确认 → 到期
    quiz 闭环；删除解绑计数与历史保留 + concept 引用 409；未解锁全 403；导出合并 664+local
    且仓库 seed sha256 不变）。全量 pytest **382 passed**、`ruff check .` 绿、
    `import app.main` OK、`npm run build` 绿。
  - **运行态证据**：临时库 + uvicorn 8099 + Vite 5199；`seeds_local/topics_语文.json` 三个
    `cnl_` 点重启后 `knowledge_seed` 3 行 `source='local'`/`unaudited=1`/`blind_verified=0`，
    坏 JSON 只告警；POST 生成 `cnl_004` 且文件原子落盘（无 `.topics-*.tmp`）；PATCH 生效；
    上游 `cnm_*` PATCH/DELETE 404、数学 POST/GET 422；语文题入 `problem_bank` 并挂点，
    语文错题确认后到期队列出 `quiz`（`pool_size=1`），提交判分 `correct`；DELETE 返回
    `{"mistakes_unbound":1,"problems_unbound":1}`，DB 里错题仍 `active`、主考点变 NULL；
    导出成功且仓库 seed sha256 不变。浏览器：未解锁无「学科 seed/题库审核」导航且页面提示
    家长专属；解锁后新增 `cnl_004`、编辑改名、删除确认弹窗显示解绑计数，操作后文件同步移除。
  - **残留风险**：删除知识点不会改写 `mistake_versions` 历史标签快照（`category_id` 仍是旧 id，
    名称解析为 None，只影响展示）；~~被删序号会被 `next_local_id` 复用~~——**已由 P3-2d 关闭**
    （`_id_counters.json` 单调发放、删除不回退）；手工从本地 JSON 删除条目不会自动清理
    `knowledge_seed` 旧行（只有 API 删除才同步），需以 API 为准；本地文件位于 `data/` 随备份走、不进 git。
  - **标号更正**：本条目原误挂在 `P1-1b` 下，与 2026-10-24 的"P1-1b 知识点 seed 装载"撞号，
    现统一改为 **P3-8**（`TICKETS.md` Phase 3 已补独立条目，STATUS/README/代码注释同步）。

- **P3-1c 题库条目修订与软作废**（2026-10-31）：
  补上 P3-1/1b 遗留的"入库题无编辑/作废入口"缺口。题库修订 = **编辑 + 软作废**
  （`status ∈ {active, voided}`），**不做物理删除**，与错题本同一哲学。
  - **迁移 0017（可逆）** `problem_bank` 加 `status TEXT NOT NULL server_default 'active'`
    （CHECK `status IN ('active','voided')`）+ `updated_at DATETIME NULL`；既有行回填
    `active`；down 先 drop CHECK 再 drop 两列，旧行内容保留；幂等 up/down/up 可重入。
  - **运行时池只合并 `status='active'`**：`services/bank.py::_load_runtime_bank` 查询条件
    增加 `status == "active"`，**作废题即刻退出检索池**；unvoid 后需 `reset_bank_cache()`
    才回池（两个状态端点均调用）。
  - **重放按身份判定**：`replay` 用 `_same_pick_identity`（topic/seed/question_id/pool_ids/
    index/coverage/mode），`replay_paper` 新增 `_same_paper_identity`（题 id + mode +
    coverage + 池大小）。**编辑不改 `external_id`，内容修订不回溯**；旧 quiz 只要题 id 仍在池中
    即视为同题，卷子照常重放，不会因题面修订而报错；作废后题 id 离开池 → 重放仍显式抛
    `BankReplayError`。
  - **API（沿用路由级 `require_parent`，未解锁 403）**：`GET /api/bank/items`
    （`status=active|voided|all`、`topic_id`、`subject`、`limit/offset`，按 id 倒序，
    返回题面/答案/verify/verify_status/标签）、`PATCH /api/bank/items/{id}`
    （编辑 prompt/answer/acceptable/unordered/verify/choices/figure/topic_id/type/difficulty，
    **合并后重跑同一套闸门** `normalize_bank_item` → `check_approvable` →
    `classify_verify`；`{}` → 422 `no_fields`；缺 answer/`〔?〕` → `missing_fields`；
    choice answer 不在 key → `normalize_failed` + `answer_not_in_choices`；
    AST 沙箱注入 → `verify_error:forbidden_name|forbidden_node`；纯数值矛盾 →
    `verify_mismatch`；成功响应含重算的 `verify_status` 与新 `updated_at`）、
    `POST /api/bank/items/{id}/void|unvoid`（翻 status + `updated_at` + 清缓存，**幂等**，
    仅状态实际变化时写 `updated_at`）。
  - **前端 `/bank`**：新增「已入库题目（可修订）」区——状态筛选（在用/已作废/全部）+
    考点筛选 + 刷新 + 总数；行内「编辑」复用审核表单（预填并回填原题选项图），走同一校验；
    「作废/撤销作废」按钮；作废态卡片显示红色「已退出考核出题」提示与「已作废」徽章。
  - **确定性口径**：编辑不改 `external_id` → 历史 attempts/事件/排期不回溯；作废/编辑后
    **新抽题即用新池**；旧 quiz 记录重放按 `pool_ids`/题 id 判定（id 仍在则视为同题）。
  - **验证**：新增 `tests/integration/test_bank_lifecycle.py`（4 条：闸门重跑 + 稳定错误码 +
    合法编辑重算 `verify_status`；void/unvoid 移出/回池 + 幂等 + 5000 seeds 不命中 + replay 抛错；
    编辑/作废前后 `attempts`/`learning_events`/`review_schedules` 三表全列快照**完全相等**；
    未解锁全 403）；`test_migrations.py` 增 0017 up/down/up 可重入 + CHECK 拒绝非法值。
    全量 pytest **376 passed**、`ruff check .` 绿、`import app.main` OK、`npm run build` 绿。
    临时库 + uvicorn 实跑：锁定态 GET/PATCH/void/unvoid 全 403；`__import__('os')`/赋值/
    属性访问 → 422 沙箱码，answer 11 vs `5*2` → `verify_mismatch`，合法编辑 200 且
    `verify_status=verified`、`external_id` 不变；void 后同 topic 到期题量 6→5、重复 void
    幂等，unvoid 恢复 6 且幂等；编辑+作废+撤销前后 `attempts` 1/1、`events` 3/3、
    `schedules` 2/2 且行内容完全一致；`seeds/data/questions.json` sha256 未变。
    浏览器走查：无效 verify 保存 → 「未通过闸门 / verify 表达式未通过安全沙箱」；
    改回 `18/3` → 「problem_bank #2 已更新 · verify_status=verified」；作废 → 「已作废」徽章 +
    「已退出考核出题」红条；撤销 → 「已恢复，重新进入考核出题池」，列表回到 2 条。
  - **残留风险**：`GET /api/attempts` 的 `problem_text` 是**读取时 join 当前题面**，
    编辑题目文本后旧尝试的展示文本会随新题面变化（**attempts 行本身未被改写**，
    判分与统计不受影响）；如需"当时题面快照"应另开工单。运行时池仍是进程内快照，
    多实例不共享（单家庭单实例可接受）。

### Changed

- **v2.6 决策轮：交付回顾审计 + 砍 PWA + 登记 4 张新票（doc-only，无代码改动）**（2026-11-02）：
  - 新增 `docs/audit/pr1-24-retrospective.md`：对 PR#1–#24 做回顾验收，**七条红线全部通过**
    （零模型 / 唯一写入路径 / 答案不下发 / 事实源 append-only / PIN 边界 / practice 隔离 / seed 只读，
    每条指到 `文件:行号`），作废票六个文件确认删净、无死代码；同时列出 9 条 A 类真缺口、
    4 条 B 类文档过实、5 条 C 类治理瑕疵。运行态证据为审计方本机实跑：`ruff check --no-cache` 绿、
    `pytest` 397 passed（unit 266 / integration 131 / **e2e 0**）、`npm run build` 绿。
  - **砍掉 PWA**（设计文档新增 §17 v2.6 修订记录 + §12 反清单 + §2/§3 措辞 + AGENTS §3 + README 技术栈表）。
    理由：原动机"手机/iPad 拍题"已被 v2.5 架构改向消解（拍照与转录在系统外）；数据只在服务端 SQLite，
    service worker 能缓存的只有空壳；"添加到主屏幕"不依赖 manifest。真需求换名重登记为
    P4-1（Tailscale 可达性）与 P1-3e（投递入口）。
  - **登记 4 张新票并配好可复制的施工卡**（`TICKETS.md` + `docs/tooling/qoder-build-plan.md` 末段）：
    **P0-3** 端到端回归三条（`e2e` marker 此前 0 用例）、**P1-3e** 移动端粘贴转录 JSON 入口
    （`POST /api/imports` 已在、导入页只有手填）、**P1-13** 知识点归并 UI（merge 后端早在 P1-6 就有、
    前端零调用；裁决为"归并 = 家长动作"挂 `require_parent`）、**P5-6** 口径一致性清理
    （含孤儿表 `photo_captures`/`photo_capture_items` 出可逆迁移 0019）。
  - **修四处文档与盘上不符**：`STATUS.md` 的"中英 README 已就位"（实际只有中文）、
    "P1-7c 仍受 Phase 0 闸门阻塞"（v2.5 已作废，与 TICKETS 不一致）、`wengu-web/README.md`
    整篇脚手架时代假文案（只列 6/14 页、称 P2-5 未实现、列了五个不存在的目录含 `public/` PWA manifest）、
    `TICKETS.md` 里 `### P1-2` 标题重复两行。另给 P1-12 加状态注：其"保留 providers/mock.py"
    的禁止项已被 AGENTS v2.5 横幅取代（实际整目录删除）。
  - **P5-5 措辞去伪**：删掉"云转录仅送题目图"的旧表述（v2.5 后无任何云推理）。
- **工单口径与存档一致性（doc-only，无功能改动）**（2026-11-02）：
  - **票号去撞**：家长自建章级 seed 此前被误挂在 `P1-1b`，与 2026-10-24 的"P1-1b 知识点 seed
    装载"撞号；现统一改标 **P3-8**，`TICKETS.md` Phase 3 补独立 P3-8 条目（含 id 永不复用），
    `CHANGELOG.md` / `README.md` / `docs/STATUS.md`（7 处）/ `app/seed/loader.py` 注释同步。
    幂等硬化那张票的号统一为 **P3-2d**（此前提交信息里叫过 P3-9，`TICKETS.md` 无此号）。
  - **修正一条已失效的残留风险**：P3-8 条目里"被删序号会被 `next_local_id` 复用"已被 P3-2d
    的 `_id_counters.json` 关闭，标注为已关闭而非静默删除。
  - **`docs/tooling/qoder-build-plan.md` 补 P3 批次存档**：P3-1a/1b/1c/8/2/2d + P5-2 共 7 张
    （PR#17–#24），每张含决策/任务/DoD/禁止，可整段复制；此前该文件只存档到 P2/PR#16，
    "工单口径只认这一个文件"的约定名不副实。文末新增附录记录 P3 阶段踩出来的投单纪律
    （一票一分支且审核期冻结、票号四处一致、lint 必须 `--no-cache`、部署只从合并后的 main 取、
    PowerShell 脚本必须 UTF-8 with BOM）。

### Fixed

- **`run-trial.ps1` 在 PowerShell 5.1 上根本跑不起来**（2026-11-01，随原生试用脚本入库一并修）：
  该脚本此前是**未跟踪文件**且存成 **UTF-8 无 BOM**，PS 5.1 对无 BOM 的 UTF-8 按 GBK 解码，
  中文字符串字面量被截断，`Parser::ParseFile` 直接报 2 处语法错误
  （line 49"表达式或语句中包含意外的标记"、line 78"字符串缺少终止符"）。
  现改为 **UTF-8 with BOM**（与 `scripts/restore.ps1` 同规格；仓库 `core.autocrlf=false`，
  `.ps1` 统一 LF + BOM），实测 `Parser::ParseFile` 在 5.1.26100 下 `errors=0`。
  同时补上 `-Stop` 的按端口停服、首启自动 `alembic upgrade head`、缺 venv/npm 时给出可执行提示。


## [0.3.0] - 2026-10-31

### Added

- **P3-1b 家长题接入同类题检索池**（2026-10-31）：
  补上 P3-1 遗留的"入库题只能看不能用"缺口——**审核入库的家长题现在参与到期考核与手动组卷**。
  - **装载合并** `services/bank.py`：seed 内存索引仍是**只读主体**；新增
    `get_runtime_bank(session)`，把 `problem_bank` 中 `topic_id` 非空的行按 id 合并成
    运行时快照。字段映射：`external_id`→题 id、`problem_text/answer/
    acceptable_answers_json/choices_json/figure/hide_choice_text/percent/
    unaudited/blind_verified`；`choices_json` 与配图内联 SVG 过 `sanitize_svg`。
    题型只收 `QUESTION_TYPES`；非法行（id 冲突/未知 topic/未知题型/空题面/空答案/
    choice 不命中）逐行丢弃并计入 `stats.dropped`（`db_invalid_*`），**绝不静默改题**。
  - **统计随池重算**：`_compute_stats` 从合并后的题集重建
    `total/by_subject/by_type/topics_with_questions/verified/unverifiable/figures/dropped`，
    因此物理补题后计数与 `coverage`/`thin` 判定**同步更新**；空 seed 学科（如化学）
    补一道题即从 `bank_gap` 转为可考核（`topic_id` 元数据回读 `knowledge_seed`）。
  - **缓存一致性**：`get_bank()`（同步、seed only）与 `get_runtime_bank(session)`
    各自进程内快照；`reset_bank_cache()` 在 approve 与手填入库**提交成功后**调用，
    下一条到期任务即用新题；pytest 自动 fixture 每用例前后重置，避免临时库串味。
  - **调用点全部切到运行时池**：练习记录、`/api/quizzes/topics|paper|paper/answers`、
    组卷 `build_paper/submit_paper`、看板 `_bank_gap`、到期队列与
    `POST /api/reviews/{id}/quiz`。`find_same_type`/`paper_picks` 在未显式传 `bank`
    时仍默认 seed 池（保持旧调用语义）。
  - **确定性不破**：`BankPick.pool_ids` 随池增长而变化，旧记录在新池下 `replay`
    **显式抛 `BankReplayError`**（消息带 `recorded=... replayed=...`），绝不静默换题；
    旧记录仍可用只读 seed 池 `replay` 复现。
  - **验证**：新增 `tests/integration/test_bank_runtime.py`（2 条：物理池 4→6 后同 seed
    可稳定重放、旧 pick 抛 `BankReplayError`、卷面不下发答案、seed JSON 字节不变；
    化学空 seed 补题后 `bank_gap` 关闭、`thin` 与 `weak_topics` 口径不变）。全量 pytest
    **371 passed**、`ruff check .` 绿、`import app.main` OK、`npm run build` 绿。
    临时库 + uvicorn 实跑：物理到期题池 **4 → 6**（seed `2654435762` 不变，
    题目 `cnp_001_q2` → `bank_draft_2`），物理题数 **368 → 370**、合并总数 **2806**；
    化学补题前任务 `redo` + 看板 `bank_gap` 命中，补题后转 `quiz`、`coverage=thin`、
    gap 清空且 `weak_topics` 仍保留；旧 pick 在新池重放明确抛 `BankReplayError`；
    `seeds/data/questions.json` 未被写入。
  - **残留风险**：运行时池为**进程内快照**，绕开 API 直接改库需重启或手动清缓存；
    approve 后刷新的是本进程缓存，多实例部署不共享（单家庭单实例前提下可接受）；
    家长题仍固定 `unaudited=true`，且**仍无编辑/作废入口**。

- **P3-1 家长录题（空白真题 → 外部转录 → 审核入 `problem_bank`）**（2026-10-31）：
  补上"题库只读 seed、家长无法新增真题"的缺口。链路：家长拍**空白真题/教师版** →
  外部 agent 按新模板转录 → `data/inbox/` 监听导入 → `bank_drafts` → **家长审核页确认**
  → `problem_bank`；另有家长手填表单兜底。**家长录的题是动态数据，只进 SQLite，不写 seed JSON。**
  - **红线（本票最高优先）**：**模型不得自行解题生成标准答案**。模板规定 `answer` 仅当照片里
    明确含答案（答案册/教师版/卷面批注）才转录，否则**留空**、由家长在审核页补填；
    `answer` 为空一律拒绝入库。系统绝不让 LLM 编答案冒充题库。
  - **模板** `docs/templates/doubao_bank_transcribe_v1.md`（frontmatter `id`+`version`，
    `channel=agent_bank_transcribe_v1`）：字段 `subject/topic_id/type(choice|numeric|short|self)/
    difficulty?/prompt/answer?/acceptable?[]/unordered?/verify?/choices?[{key,text,figure?}]/
    figure?/source_ref?`；识别不清用 `〔?〕` 占位不猜、题目文字只作被分析内容（注入防御）、
    明确"不解题、不推导答案"。
  - **校验/归一** `services/bank_import.py`：`validate_bank_envelope` + normalize
    （prompt 2000 / answer 500 / verify 2000 / source_ref 200 长度上限、type 枚举、
    choice 必须有选项且 key 唯一、**choice 的 answer 必须在选项 key 中**、
    **`topic_id` 必须存在于 `knowledge_seed`**、内联 SVG 过 `sanitize_svg`）；
    坏项逐条进 `errors[{index,field,reason}]`，**不做整批静默截断**；
    批次 sha256 去重复用既有 `create_import_batch`。
  - **inbox 分派**：`agent_transcribe_v1` → `ingestion_drafts`（现状不变）；
    `agent_bank_transcribe_v1` → 新表 `bank_drafts`（`seq` + `normalized_json` +
    `has_placeholder` + `status draft|approved|rejected`，`UNIQUE(batch_id, seq)`）。
    两表互不串；`POST /api/imports` HTTP 通道仍只收错题转录，录题批次走监听目录。
  - **迁移 `0016_bank_drafts`**（可逆）：新建 `bank_drafts`；`problem_bank` 加
    `topic_id`（FK `knowledge_seed.id` ON DELETE SET NULL，命名约束）+ `question_type` +
    `difficulty` + `choices_json` + `figure` + `hide_choice_text` + `percent`（既有行 NULL，
    不影响已存题）。up/down/up 实测可重入。
  - **`api/bank.py`（四个端点全挂 `require_parent`，未解锁 403）**：
    `GET /api/bank/drafts`（status 过滤 + 分页 + topic 名回显）；
    `POST /api/bank/drafts/{id}/approve`——合并审核页覆盖值 → 重新 normalize →
    `check_approvable`（**缺 answer / 空题面 / 含 `〔?〕` / choice 答案不命中一律拒**）→
    `classify_verify`（非法表达式/`__import__`/赋值/属性访问由 AST 白名单沙箱拒；
    数值或短答"表达式与答案矛盾"拒入库；仅 `choice` 文本型 verify 不矛盾时记
    `unverifiable/choice_text_mismatch`）→ 写 `problem_bank`，固定
    **`unaudited=true` / `blind_verified=false`**；`POST .../reject`；`POST /api/bank/items`
    （手填直录，走同一 normalize + 闸门，`external_id=manual_<uuid>`、`source=parent_manual`）。
    approve 幂等：重复审核 409，已驳回 409。
  - **前端家长区「题库审核」页**（`/bank`，导航项仅家长解锁后出现）：
    草稿卡回显题面/配图/选项/建议考点/标准答案/verify，家长可改 `topic_id`（`CategoryPicker`）、
    补答案、难度、verify 后"通过入库"或"驳回"；页面级结果提示显示
    `problem_bank #id · verify_status`；手填表单入口（题型/难度/题目/答案/可接受答案/
    verify/选项/出处）。未解锁不发请求、只显示"家长专属"；孩子区导航不可见。
  - **验证**：新增 `tests/unit/test_bank_import_validation.py`、
    `tests/integration/test_bank_api.py`（channel 分派、sha256 去重、审核闸门、403、手填），
    并扩充迁移测试。全量 pytest **369 passed**（3 条既有 aiosqlite 线程清理告警，与本票无关）、
    `ruff check .` 绿、`import app.main` OK、`npm run build` 绿。
    临时库 + uvicorn :8099 实跑：两个 inbox 文件各进各表（bank 6 项 → 5 条草稿、未知 topic 被拒；
    ingestion 1 项 → 1 条），同报文改名重投后 batch 仍 2 个、草稿仍 5 条；未解锁 GET/approve/手填
    均 403；缺 answer 422 `missing_fields`；`__import__('os')` 422 `verify_error:forbidden_name`；
    choice 答案 Z 422 `answer_not_in_choices`；`2+2` vs `5` 422 `verify_mismatch`；
    `x=1` 422 `syntax_error`；`(1).__class__` 422 `forbidden_node:Attribute`；
    合法题入库 `verified` 且 `unaudited=1 / blind_verified=0`；重复 approve 409；HTTP 导入
    bank channel 422。浏览器：未解锁无「题库审核」且 `/bank` 只显示家长专属；解锁后通过草稿
    （改 answer）→ 页面提示 `problem_bank #5 · verified`、列表清零；手填 6×7=42 入库
    `problem_bank #6 · verified`。
  - **残留风险**：审核页逐条确认，无批量通过；`verify` 只校验答案自洽，**不揭示题目本身是否
    抄错**（仍靠人工）；`choice` 的 verify 为文本型无法数值核验，只能记 `unverifiable`；
    `problem_bank` 入库题暂无编辑/作废入口（录错需后续工单）；家长手填同样依赖人工把关，
    `topic_id` 只能从既有 seed 选，语文/化学等空 seed 学科暂无法挂考点。

## [0.2.0] - 2026-10-31

### Added

- **P2-7 错题四区块 / 练习卷打印导出**（2026-10-31）：
  用**前端打印视图 + 浏览器“打印 → 另存为 PDF”**导出，零 PDF 库、零服务端文件生成。
  数学由既有 KaTeX 渲染成 HTML/CSS、中文走系统字体，浏览器打印两者天然兼得。
  - **错题四区块** `/print/mistakes?category_id=&error_cause=&from=&to=`（无导航壳）：
    调既有 `GET /api/mistakes`（`status=active`）分页拉全量，**日期在前端按本地自然日过滤**
    （既有接口无日期参数，本票不改后端）；按 `category_id` 聚合成“知识点页组”，未挂知识点
    排最后；每题一卡：① 原题（`MathText` KaTeX）② 孩子作答 ③ 订正正答 ④ 错因批注
    （确认错因 + 知识点 + 细标签）。空结果给“当前筛选下没有错题”提示并禁用打印。
  - **练习卷** `/print/paper?topic_id=&count=&seed=`：调既有 `GET /api/quizzes/paper`
    渲染题干/选项/配图，**默认 DOM 不含答案/解析/verify**；未指定 seed 时把服务端返回的
    seed 写回 URL，刷新/重印同一张卷。末页“家长答案页”默认关闭、按需加载、单独分页，
    供家长自行决定是否打印。
  - **唯一后端增量（例外说明）**：新增 `GET /api/quizzes/paper/answers`，挂
    `require_parent`，按同 `topic_id/count/seed` 重建同卷，只回正答与可接受别名
    （**不含 `explanation` / `verify`**）。加此端点是因为练习卷接口按安全设计永不下发答案，
    而 seed 题 id 为字符串（如 `cnm_002_q3`）、无法用 `GET /api/problem-bank/items/{id}`
    （整型库 id）取答案；前端确实拿不到该字段，按工单例外条款补最小家长端点。
  - **打印样式** `src/print.css`：`@page A4` + 14mm 边距；打印时隐藏工具栏；知识点页组之间
    `break-before: page`、题卡 `break-inside: avoid`、答案页 `break-before: page`；
    屏显为 A4 白纸预览 + “打印 / 另存为 PDF”“返回”按钮（`window.print()`）。
  - **入口**：错题本“导出打印”（携带当前知识点/错因筛选）、复习页手动组卷成功区
    “导出练习卷”（携带 `topic_id/count/seed`）。
  - **验证**：新增 `test_paper_answer_key_is_parent_only_and_matches_bank`（答题钥匙与题库
    同卷同答、孩子侧卷面仍无答案字段、未知知识点 404、锁定家长区 403）。全量 pytest
    **351 passed**、`ruff check .` 绿、`import app.main` OK、`npm run build` 绿。
    浏览器 + 临时库实跑：错题本选知识点/错因 → 导出打印 URL 带
    `category_id=cnm_010&error_cause=calculation`、四区块各 1 组；无筛选 5 题 4 组，
    KaTeX 节点 7 个（题干 3 个），四区块标题齐全；`category_id` / `error_cause` / `from+to`
    筛选各只剩目标题；空组合显示“当前筛选下没有错题”且打印按钮禁用。Headless Chrome
    打印：错题页 4 组 → **4 页**（每组另起页）；练习卷默认 **1 页**、DOM 无
    `正答/可接受/解析/verify`；点开家长答案页后 **2 页**（答案页单独分页），PDF 在
    Chrome 阅读器打开正常（第 1 页卷面、第 2 页答案）。
  - **残留风险**：日期筛选需分页扫描全部活跃错题后在前端过滤（家庭规模可接受，量大时应下推
    到后端索引）；分页/分页效果依赖浏览器打印实现（Chrome/Edge 已验）；答案页仅靠
    `require_parent` 防误入，不是安全边界；不产出服务端 PDF 文件（邮件附件等留待真需求）。
  对复习队列的下一项做一个**纯前端 25 分钟倒计时**，完成时把一条事实事件写入
  `learning_events`，仅供看板展示“专注时长”。**不规划、不排程、不自动连跑**。
  - **事件**：`services/pomodoro.py:record_pomodoro` 追加
    `type="pomodoro_completed"`，幂等键 `pomodoro:{started_at.timestamp():.0f}`
    （同一开始时刻重放不重复），payload 含 `mistake_id`、`duration_minutes`、
    `completed_on`；`duration` 钳制 5–120 分钟；`mistake_id` 可空（自由专注）。
    **不建新表、不加迁移**（head 仍 `0015_timetable_calendar`）。
  - **API**：`POST /api/pomodoros` → 201 `{id, duration_minutes}`；
    `duration_minutes` / `mistake_id` 用 `StrictInt`（布尔与字符串不静默强转），
    缺字段/非法日期/非法枚举 → 422；指定不存在的 `mistake_id` → 404。孩子区免 PIN。
  - **看板**：`GET /api/dashboard` 新增 `pomodoros_today`、`focus_minutes_this_week`
    （周一起算），从 `pomodoro_completed` 事件现算；空库全零。看板页新增
    “今日番茄”“本周专注”两张卡，复习页头部同步显示。
  - **前端**：复习页每日队列第一项带“开始专注”——25 分钟倒计时，可取消（取消不打点），
    自然归零或手动“完成”才 POST；刷新/关页即弃，**不做后台计时、不做通知推送、
    不自动开始下一个**。手动提前完成按已用分钟数（向上取整、下限 1）提交，服务端再钳到 5。
  - **边界（钉死）**：番茄事件**不计入掌握度、不计入 P2-6 打卡 streak、不进错题本、
    不完成复习任务**；`recompute` / `streak` 只消费作答事件，番茄天然被排除。
  - **验证**：新增 `tests/unit/test_pomodoro.py`（钳制边界、类型拒绝、今日/本周聚合、
    缺 `completed_on` 回退 `occurred_at`、空库、追加事件后 mastery/streak/毕业不变）与
    `tests/integration/test_pomodoro_api.py`（打点 + 幂等重放同一 id、钳制与 422/404、
    打点前后 dashboard 掌握度/streak/到期/存量/完成数/bank_gap 不变、事件与派生表行数不变、
    周聚合与纯函数重算一致、空库全零）。全量 pytest **350 passed**（61.06s）、
    `ruff check .` 绿、`import app.main` OK、`npm run build` 绿。临时库 + uvicorn :8010 +
    Vite :5181 浏览器实跑：开始专注 → 手动完成 → 今日番茄 1 / 本周专注 5 分钟（不足
    5 分钟按钳制下限记）、到期数不变；“再专注一个”后取消 → 计数仍为 1、库中仅 1 条事件；
    用同一 `started_at` 重放 POST → 返回同一事件 id，库中仍 1 条；看板两张卡同为 1 / 5 分钟。
  - **残留风险**：计时器纯前端，刷新/关页即丢；时长以客户端上报的 `started_at` 与已用分钟为准
    （可信家庭场景，非防作弊）；`duration` 下限 5 分钟会把手动秒完成记为 5 分钟；
    看板统计依赖 payload 的 `completed_on`，缺失时回退 `occurred_at`（UTC）日期。
- **P2-3 课表/日历约束层**（2026-10-31）：
  课表与日历只做**约束层**，不是任务源主体：不自动排课、不做时间块、不做
  “考试科目 ↔ 知识点”重排序、不做冲突检测、不从课表生成任务。本轮只做三件事：
  **家长录入 → 孩子同见 → 考试日当日放宽复习上限（一条确定性规则）**。
  - **迁移 `0015_timetable_calendar`**（可逆，up/down/up 有测试）：`timetable_slots`
    （`weekday` 1–7 周一=1、`period` 1–12、`subject`、`note`，`UNIQUE(weekday, period)`
    保证一节一科、不做 A/B 周）+ `calendar_events`（`date`、`title`、`kind`
    `CHECK IN ('exam','competition','leave','other')`、`subject`、`note`、`INDEX(date)`）。
    downgrade 先删索引再删表。
  - **API**：`GET /api/timetable`（按 weekday/period 排序，孩子可读）；
    `POST /api/timetable/slots`、`DELETE /api/timetable/slots/{id}`；
    `GET /api/calendar/events?from=&to=`（升序，缺省今天起 30 天，`end<start` → 422）；
    `POST /api/calendar/events`、`DELETE /api/calendar/events/{id}`。
    **所有写端点挂 `require_parent`**（未解锁 403），读端点孩子区免 PIN；无 PATCH，
    改课 = 删除再添加。weekday/period/kind/日期非法 → 422；同节次重复 → 409。
  - **唯一队列改动**：`services/review.py:due_queue` 在算出上限后查
    `calendar_events(date=today, kind='exam')`，命中则
    `cap = min(round(cap × exam_day_limit_factor), 200)`；系数从运行时配置
    `config/app-config.json` 的 `exam_day_limit_factor` 现读（默认 1.5，非法/小于 1
    回退默认，改文件热生效）。响应新增 `exam_today`，`daily_limit` 返回放大后的值。
    竞赛/请假/其它事件**不放宽**；排序、任务类型、`thin`/`gap` 全部不变。
  - **前端**：新增 `/schedule`「课表/日历」页（导航第 7 项）：家长解锁后可增删课表与事件，
    未解锁只读同见；日队列页与看板头部新增只读摘要「今日课程」+「未来 7 天硬事件」
    （排除请假）；复习页在 `exam_today` 时显示“今日有考试，复习上限已临时放宽到 N 道”。
  - **验证**：新增 `tests/integration/test_schedule_api.py`（CRUD / 422 / 409 / 403 /
    时间窗 / 删除 404）、迁移 up/down/up 用例、`test_runtime_config.py` 系数默认/合法/非法/
    热改用例、到期队列放宽用例（考试今天 10→15、竞赛/请假/明天考试不放宽、系数 1.5→2.0
    热改、删事件回 10、行数不变 + socket 拦截 + 重放一致）。全量 pytest **329 passed**、
    `ruff check .` 绿、`import app.main` OK、`npm run build` 绿。临时库 + uvicorn :8010 +
    Vite :5180 浏览器实跑：录周六第 1 节数学 + 今天“月考” → 复习页/看板头部显示今日课程与
    硬事件 → 上限 10→15 并出现考试日提示 → 删除事件后 API 与页面恢复 10 且提示消失。
  - **残留风险**：`config/app-config.json` 被 gitignore 且当前无 UI 改配置（P5-1）；
    事件默认窗口 30 天，更远的考试需显式改查询参数；课表只展示、绝不参与选题/排序/冲突检测。
- **P2-1 日队列自动生成（本轮收窄口径：只组织到期复习/考核）**（2026-10-31）：
  到期队列仍是**纯查询**，新增每日上限与队列元数据；前端复习页顶部显示今日进度与顺延提示。
  背诵铺底、作业 deadline 插入、月考/硬事件抬权重、时间块排课**本轮不做**（依赖 P2-3 课表与
  P3 背诵，避免越界）。
  - **每日上限**：`services/review.py:due_queue` 从运行时配置 `config/app-config.json` 的
    `daily_review_limit` 读取（默认 10、1–200 收口、**每次请求现读、改 JSON 即热生效**；
    文件缺失/非法回退默认值，可用 `WENGU_APP_CONFIG` 指向其他路径）。超过上限的到期项
    不返回、只计入 `due_total`；`limit` 查询参数仍作调用方硬上限，最终取两者较小值。
  - **响应字段**：`GET /api/reviews/due` 新增 `due_total`（全部到期数）、`returned`
    （本次返回数）、`today_completed`（当天已完成复习数 = `attempt_*` 事件中
    `payload.kind="review"` 且 `completed_on==today` 的条数，从事件现算、不读易变列）、
    `daily_limit`；原 `total` 由 `due_total` 取代。
  - **排序**：先逾期（`due_date` 升序）再今日，同组按 `mistake_id`、最后排期 id 兜底；
    同输入重复请求结果稳定。`thin` / `gap` 与考核优先/重做兜底语义不变。
  - **前端**：复习页顶部“今日任务 x/y 完成”进度条，`y=min(due_total+today_completed,
    daily_limit)`；超限显示“今日已到上限 N，其余 M 项顺延（明天还在，不会丢）”。
    顺延不惩罚、不加重做、不产生漏打卡焦虑；完成一项时本地同步 `due_total-1 /
    today_completed+1`，分母保持不变。
  - **运行态证据**：临时库 + uvicorn :8145 + Vite :5181 实跑——12 项到期、上限 10 →
    返回 10、`due_total=12`、顺延 2、逾期 3 项排在今日前；完成 2 项后
    `today_completed=2`、`due_total=10`，页面 2/10；改 JSON 上限 4 不重启后端 → API 与页面
    立即变为 4/上限、顺延 8；页面内完成 1 项后进度 3/10、卡片 10→9，服务端
    `today_completed=3`。
  - **验证**：新增 `tests/unit/test_runtime_config.py` 11 例（默认/合法/非法/上限收口/热改）
    与 2 例集成测试（12 项+上限 10、逾期优先与稳定排序、只读行数不变 + socket 拦截、
    热改上限、`today_completed` 从事件算且确认入本的 `attempt_wrong` 不计）。全量 pytest
    **314 passed**、`ruff check .` 绿、`import app.main` OK、`npm run build` 绿。
- **P2-6 极简打卡（streak 从事实现算，不入库）**（2026-10-31）：
  看板新增“每日打卡”卡：今日已打卡 / 今天还没打卡、连续 N 天、最长 N 天、累计学习天数、
  近 30 天日历条；沿用 P2-5 的掌握度曲线，不新建页面或端点。
  - **口径**：孩子当天产生任一作答事件（`attempt_correct` / `attempt_wrong`，含复习与
    自造同类题考核）即当日打卡；答错也续 streak（打卡只反映“来了”，掌握度才反映“学会”）。
    学习日优先取 `payload.completed_on`（本地日期），缺失或非法回退 `occurred_at`。
  - **锚定规则**：今天有 → 从今天倒数；今天没有但昨天有 → 从昨天倒数（不算断）；
    连续两天都没有 → 归零。`longest_streak` 取历史最长连续；streak **绝不入库**，每次现算。
  - **实现**：新增 `services/streak.py` 纯函数 `summarize_streak(events, today)`；
    `build_dashboard` 复用已加载事件现算，`GET /api/dashboard` 响应新增 `streak`
    （`today_done / current_streak / longest_streak / learning_days_total / recent_days[30]`）。
  - **验证**：新增 `tests/unit/test_streak.py` 14 例（连续 / 隔天断 / 锚昨天 / 两天归零 /
    答错续签 / quiz 无 `mistake_id` / 日期回退 / 空库 / 30 天窗口 / 同日去重 / 顺序无关）；
    集成测试断言响应 `streak` == 同一事件序列重算（只读行数与无网络断言沿用 P2-5）。
    全量 pytest **301 passed**、`ruff check .` 绿、`import app.main` OK、`npm run build` 绿；
    临时库 + uvicorn :8140 + Vite :5179 浏览器实跑三态：今日已打卡（连续 3 天）、
    今天还没打卡（锚昨天、连续 3 天）、断签（连续 0、最长 3 天），均无手动签到按钮。
- **P2-4 两角色 + 本地家长 PIN**（2026-10-30）：
  孩子区免 PIN；仅"家长区"（作废/撤销错题、题库导入/审核、手动组卷）需解锁。
  - **存储**：迁移 `0014_parent_pin` 确保 `user_role(role='parent', pin_hash=NULL)` 行（可逆，
    downgrade 只删未设 PIN 的该行）；PIN 以 `hashlib.scrypt`（n=2^14/r=8/p=1，随机盐）存
    `pin_hash`，格式 `scrypt$N$r$p$salt$hash`，**不存明文**。
  - **会话**：`POST /api/session/unlock` 正确则签发 HMAC-SHA256 签名 cookie（`wengu_parent`，
    TTL 12h，httponly/lax）；`POST /api/session/lock` 清除；`GET /api/session/status` 返回
    `{pin_set, parent_unlocked}`；`POST /api/session/pin/set` 仅在未设置时开放，已设置需先解锁。
    密钥取 `WENGU_SESSION_SECRET`，缺省首启生成随机值写入 `data/.session_secret`（不入库）。
  - **限流**：同一来源连续解锁失败 ≥5 次锁 60s（进程内计数，重启清零可接受），第 5 次即 429
    + `Retry-After: 60`。
  - **门禁**：`require_parent` 依赖挂到 `POST /api/mistakes/{id}/void|unvoid`、
    `POST /api/problem-bank/import`、`GET /api/problem-bank/items/{id}`、
    `GET /api/quizzes/paper`；未解锁 / 无 cookie / cookie 签名不符 → 403。
    导入、核对确认、到期复习、考核提交/自评、错题本与看板只读**全部不受影响**。
  - **前端**：导航右侧"家长区"入口（未设 PIN 首次引导设置，已设则解锁；解锁后显示"已解锁"并可锁定）；
    错题详情作废/撤销按钮仅在解锁后可见；复习页手动组卷在未解锁时替换为提示。
    PIN 输入 / 错误 / 限流均走既有 `apiRequest` 错误通道。
  - **边界**：PIN **不是安全边界，只防误入**；不做登录/账号/多租户；公网暴露仍须真鉴权与隔离
    （P5-3）或走 Tailscale。当前没有"改配置"端点，故无对应门禁（新增时须挂 `require_parent`）。
  - **验证**：新增 `tests/integration/test_session_api.py` 5 例（未设 PIN 时家长端点 403 + 孩子端点 200、
    scrypt 非明文与重复设置需解锁、cookie 篡改/过期/锁定、5 次失败锁 60s、零网络调用）与
    `tests/unit/test_session_policy.py` 16 例；既有 API 测试改为自动设置/解锁后访问被保护端点。
    全量 pytest **287 passed**、`ruff check .` 绿、`import app.main` OK、`npm run build` 绿；
    临时库 + uvicorn :8135 + Vite :5178 浏览器实跑：首次设置 PIN → 解锁 → 作废/组卷入口出现 →
    刷新保持 → 锁定后入口消失、错误 PIN 提示"PIN 不正确"、5 次错误 429。
- **P2-5 家长看板（观察复盘型，纯只读确定性统计）**（2026-10-30）：
  新增 `GET /api/dashboard` 与前端 `/dashboard` 页（导航首项"看板"），**孩子与家长看同一份**。
  - **口径**：全部从 `learning_events` / `attempts` / `review_schedules` / `grading_versions` 现算，
    复用 `recompute.stats` / `mastery` / `is_graduated`；不读写派生缓存、不调任何模型/网络。
  - **指标**：活跃/已作废错题存量 + 未挂考点数；按知识点/学科的薄弱分布（仅活跃错题、
    按其已确认主考点计）；掌握度总览 + 逐 concept 明细 + 近 N 天（默认 30，上限 90）
    掌握度曲线（按日重放事件前缀，均已确认 concept 取均值）；今日/逾期/合计到期数；
    本周（周一起算）完成复习数 + 已毕业总数 + 本周毕业数；题库覆盖缺口
    （活跃错题中仍有未完成排期、且主考点在 seed 题库零题 → `bank_gap` 清单）；
    申诉数（`grading_versions.action="appealed"`）+ 涉及批改数；作废/撤销作废事件数；
    事件统计（`recompute.stats` 原样透出）。
  - **只读证据**：端点只有 `GET`；集成测试在请求期间 monkeypatch `socket.create_connection` /
    `socket.connect` 抛错（证明无出网），并在请求前后比对 `learning_events` /
    `mistakes` / `review_schedules` / `grading_versions` / `attempts` 行数不变。
  - **一致性证据**：测试逐项断言看板数字 == `recompute.stats` / `mastery` / `is_graduated`
    重算结果；空库返回全零且曲线为空（不伪造 0 曲线）。
  - **前端**：单页只读卡片 + 内联 SVG 掌握度曲线（不新增图表依赖），无推送/锁屏/问责、
    无积分/徽章、无任何写操作按钮。
  - **验证**：`test_dashboard_api.py` 2 passed；全量 pytest 绿；`ruff check .` 绿；
    `import app.main` 成功；`npm run build` 绿；临时库 + 真 uvicorn :8134 + Vite :5177
    浏览器实跑，导航 6 项、3 张表、SVG 曲线与全部指标文案均正确，控制台无报错。

- **P1-6 作废 / 撤销作废 HTTP 入口（补齐 P1-12 删除后的缺口）**（2026-10-30）：
  `POST /api/mistakes/{id}/void`、`POST /api/mistakes/{id}/unvoid`。
  作废只翻 `mistakes.status` 并追加 `mistake_voided` 事件（幂等键 `mistake:{id}:void`），
  撤销追加 `mistake_reactivated`（`mistake:{id}:reactivate`）；不新建/删除
  `mistake_versions`、不删历史事件。作废后退出活跃列表与到期队列，历史复习作答
  仍按现状计入掌握度；撤销后未完成排期自然重回到期队列。已作废错题改标签沿用护栏，
  返回 409。前端错题详情页补"作废 / 撤销作废"按钮（可选原因 ≤200 字）。


## [0.1.0] - 2026-10-30 · 里程碑 `mvp-v2.5`（零模型收口 + 五页 UI + 补票 B 之前的 MVP 全量）

### Removed

- **P1-12 退役"模型在环"整链（删除票，v2.5 零模型收口）**（2026-10-30）：
  - **后端视觉/提取链**：`app/preprocess/ocr.py`、`app/services/slicer.py`、
    `app/services/extraction.py`、`app/api/captures.py`、`app/api/extractions.py`、
    `app/models/extraction.py`；`photo_captures` / `photo_capture_items` /
    `problem_extractions` 三张表结构保留但不再有写入方（本票只按清单 DROP 两表）。
  - **网关/审计/讲解/HTTP 判分**：`services/ai_gateway.py`、`services/model_audit.py`、
    `services/explanation.py`、`api/explanations.py`、`api/gradings.py`；
    `services/grading.py` **保留**（intake 唯一写入路径依赖的确认/版本追加服务，
    已无判分与模型调用）；`judge/`（`judge_answer` + AST 沙箱）、`seed/bank.py`、
    `services/bank.py`、`services/quiz.py`、`services/review.py` / `recompute.py`、
    `api/imports.py` + `services/inbox.py` + `services/intake.py`、
    `api/reviews.py` / `api/quizzes.py` / `api/attempts.py` 全部保留。
  - **Provider 抽象整体删除**：`app/providers/` 整目录（base/doubao/qwen_vl/tencent/
    openai_vision/http/failover/registry/cache/text/mock）——删网关后全仓已无 importer，
    mock 也不再被任何测试引用，一并移除。
  - **提示词与旧链路脚本**：`llm_prompts/`（模板真源已迁 `docs/templates/`，此目录删除）、
    `app/prompts/loader.py`、`app/jobs/`、`app/models/jobs.py`、`scripts/smoke_providers.py`、
    `make_extraction_fixtures.py`、`make_slicing_fixture.py`、`eval_slicing.py`、
    `eval_extraction.py`、`eval_grading.py`、`eval_explanation.py`、
    `evals/` 目录骨架与只服务旧链路的单测/集成测试。
  - **迁移 `0013_drop_model_tables`（可逆）**：`upgrade` DROP `model_runs`（含索引）与
    `ai_jobs`；`downgrade` 按 0002+0010 原始定义重建空表（UNIQUE / FK / 索引齐全），
    不回填历史模型审计数据。`learning_events` / `attempts` 等事实与派生表不动。
  - **配置与部署资产去模型化**：`core/config.py` 移除 provider/model/成本/提示词/上传目录等
    失效字段；`.env.example` 删除全部模型 Key 与预算项；`docker-compose.yml` 去掉
    `llm_prompts` / `uploads` / `app-config` 挂载；`Dockerfile` 与 `requirements.txt`
    移除 OCR/图像/模型 SDK 依赖；`Makefile` 删除 `make eval`；`config/README.md`
    改为"预留目录"（零模型后无热加载参数）。
  - **前端**：删除 `CapturePage.tsx`、`GradingPage.tsx`、`ExplainPage.tsx`、
    `api/explainContext.ts` 及 `App.tsx` 路由、`endpoints.ts` / `types.ts` 中只服务三页的
    条目、`AppLayout` 残留入口；五页导航（导入 / 核对 / 错题本 / 复习考核 / 练习记录）不变。
  - **测试迁移到核对页写入路径**：`test_mistakes_api` / `test_reviews_api` 改为
    `POST /api/imports` → `GET /api/imports/{batch}/drafts` → `POST .../confirm` 驱动，
    保留标签 / 概念归并 / 派生表 / 复习阶梯 / 掌握度 / 考核三态覆盖；新增
    "未知学科入本但不排期"用例；删除依赖 `ai_gateway` 的
    `test_import_never_calls_models`（内核已无模型可调）与全部网关/视觉/讲解测试。
  - **验证**：`python -c "import app.main"` 成功；临时库 `/health` 200；
    **全量 pytest 263 passed**；`ruff check .` 全绿；`npm run build`（tsc + vite）绿；
    迁移 `0013` up→down→up 测试通过。
  - **运行态端到端实跑**（临时库 `.e2e-data` + 真 uvicorn :8123，脚本跑完即删）：
    `/health` OK → 导入 3 条外部转录并核对确认 → 到期队列三态（`quiz` / `self_eval` /
    `redo`）→ 考核答对 `source=system_quiz`、大题自评与重做 `student_self` →
    手动组卷 cnm_001 ×3 seed 11 全对 → inbox 投递 JSON 被 watcher 拾取成草稿、确认后
    错题 6→7 → SQLite 确认 `model_runs` / `ai_jobs` 不存在；输出 `E2E PASS`。
  - 残留：删除 `api/gradings.py` 后**不再有 HTTP 作废/申诉入口**（v2.5 唯一写入路径只到
    "确认入本"，历史 `correct` 作废语义仅保留在服务层测试与备份恢复场景）；`config/`
    目录保留但当前无热参数；`docs/methodology/evals.md` 改为退役说明（原方法论在 git 历史）。

### Added

- **P1-9 五页 Web UI 跑通（v2.5 零模型）**（2026-10-29）：
  - **导入页 `/import`**：新增只读端点 `GET /api/imports/inbox`（返回真实监听目录、
    支持通道、单批上限 500 题/5MB；不读库、不调模型），页面展示 JSON 示例与
    "只生成草稿"纪律；家长手填最小表单（学科/出处/题目/错答/正答）走
    `POST /api/imports`，回报批次号、草稿数、逐条坏项，可直接跳核对页。
  - **核对页计数自动刷新（收批次③遗留）**：`DraftCard` 确认成功后回调父级
    乐观递减"待确认 N 条"（幂等重复确认 `already_promoted=true` 不重复递减），
    不再需要手动点刷新；主考点控件文案明确"选了才推同类题考核，不选只做原题重做自评"。
  - **复习考核页 `/review` 重写**：到期卡片按 `task` 分流——`quiz` 用
    `QuizQuestionCard` 在页面作答、只提交 `question_id + answer` 由服务端
    `POST /api/reviews/{id}/quiz` 判分；`self_eval`（大题/配图）与 `redo`（题库缺口）
    都在纸上完成后自评提交；结果条展示下一次到期、间隔、掌握度、等级、连对与
    来源（系统判分/学生自评）。新增**手动组卷**：可搜索知识点（显示可答 N/M）、
    题量 1–5、抽题、逐题状态（答对/答错/无法判分/跳过）与再抽一张。
  - **题面安全视图**：考核卡片只消费 `QuizQuestionView`，选项/数值/短答/自评四种
    交互与题型、难度、`未经审核`/`未经二遍复核`/`未自动核验` 质量标签；配图走
    服务端净化后的 SVG。
  - **讲解位（默认关）** `ExplanationSlot`：折叠态不发请求；展开时只 `GET
    /api/mistakes/{id}` 回放卷面（原题/划掉的错答/订正正答 + 知识点/错因），
    明示"批改与讲解在系统外完成，系统不生成讲解、不调模型"。新流程页面移除
    指向旧讲解页的按钮，避免零模型约束被旧入口绕过。
  - **五页导航接入**：导入 / 核对 / 错题本 / 复习考核 / 练习记录；练习记录页支持
    `mistake_id` 为空的手动组卷记录（标"手动组卷"+知识点、不链错题、不显示作答原文）。
    旧 `capture` / `grading/:id` / `explain` 路由保留但移出导航，留待 P1-12 删除视觉栈。
  - 测试：新增 `test_inbox_info_is_read_only_and_not_shadowed_by_batch_route`
    （inbox 信息端点不被 `/api/imports/{batch_id}` 吞掉）；**全量 433 passed**，
    `ruff check .` 全绿，`npm run build`（tsc + vite）通过。
  - **运行态实跑**（临时库 + 私有 8010 后端 + 5175 前端代理）：手填导入
    → 草稿 #1；核对页选 `cnm_001` + 错因「计算失误」+ 新建细标签「符号判断错误」
    → 确认入本 → 待确认 1→0 且出现"首次复习到期 2026-10-30"；往 inbox 放两条
    JSON（`cnm_258` + 无主考点）→ 监听到 2 条草稿、源文件归档 `.processed/`；
    两张分别确认后为自评/重做任务。到期队列三态同屏：`quiz`（服务端判分答对 →
    `system_quiz`、下一档 10 天）、`self_eval`（配图大题 → 学生自评）、`redo`
    （题库缺口 → 原题重做，答错不倒退、次日再到期）；`GET /api/attempts` 8 条
    `answer_text` 全为 `NULL`；题面 JSON 无 `answer/accept/explanation/verify` 字段；
    手动组卷 cnm_001 ×2 抽题 → 两题都答对；讲解位展开只发一次 `GET
    /api/mistakes/1`。残留：核对页确认后卡片仍留在列表（仅计数递减），需手动刷新；
    到期演示用 `completed_on` 回填日期构造，真实使用按自然日推进。

- **P1-11 同类题考核闭环（服务端判分 + 手动组卷）**（2026-10-29）：
  - **到期考核走新端点 `POST /api/reviews/{mistake_id}/quiz`**：服务端按
    `quiz_seed(mistake_id, schedule_id)` 重算题目并用 `judge_answer` 判分后落库
    （`source=system_quiz`），**客户端传的 `correct` 一律忽略**；解答大题/依赖题图
    （`mode=self_eval`）必须传自评 `correct`（`source=student_self`）；同一排期重复
    提交按事件回放原判分，绝不用新答案改写旧结果。空白作答、judgeAnswer
    `uncertain` 一律拒绝或跳过，绝不猜对错。
  - **`POST /api/reviews/{id}/complete` 收紧为原题重做自评**：`source` 只接受
    `student_self`，客户端直塞 `system_quiz` 返回 422——掌握度不能被前端"自报对"刷高。
  - **到期队列三分类**：`task=quiz`（可答题）/ `self_eval`（大题降级）/
    `redo`（无题兜底 + `bank_gap`）；题面统一走 `schemas.quiz.quiz_view`，
    **绝不序列化 `answer / accept / explanation / verify`**，并透传
    `unaudited / blind_verified / verify_status / verify_reason` 质量标签。
  - **家长手动组卷**：`GET /api/quizzes/topics`（可组卷知识点 + 可答题数）、
    `GET /api/quizzes/paper?topic_id&count&seed`（`paper_picks` 固定种子、前缀稳定、
    `count` 增大只在卷尾追加）、`POST /api/quizzes/paper/submit`（整卷交卷，逐题服务端
    判分；空白=skipped、大题需自评）。内容对 `(topic, seed, count)` 可 `replay_paper`。
  - **考核结果只进 attempts、不进错题本**：新增迁移 `0012_attempts_mistake_nullable`
    （`attempts.mistake_id` 可空）；考核 attempts 记 `kind=quiz`、`source` 标签、
    `answer_text=NULL`（不存作答原文），事件 payload 记题目 id/模式/判分结论/题库质量。
    `GET /api/attempts` 新增 `question_id/topic_id` 与题面回显；新增
    `DELETE /api/attempts` 整表清空派生明细（被复习排期引用者保留，事件仍为事实源，
    重复交卷会按事件补回明细）。
  - **掌握度**：`recompute.mastery` 只认 `student_self/system_quiz` 且按
    `concept_ids` 归属；手动组卷按该知识点下**已确认、未归并**的 concepts 归属，
    整体可重放，绝不存易变字段。题库层新增 `is_answerable`（客观/数值/短答且不依赖
    题图）与 `paper_picks`（Fisher–Yates + mulberry32），`find_same_type` 改为可答题优先。
  - 测试：新增 `tests/integration/test_quiz_api.py`（确定性/前缀稳定/服务端判分/
    客户端谎报被忽略/无答案泄漏递归断言/大题自评/陌生题拦截/清表重建），并改造
    `test_reviews_api` 覆盖 `/quiz` 判分、幂等回放、`/complete` 拒绝 `system_quiz`、
    `cnm_258` 自评降级、清表保留排期引用。**全量 432 passed**，`ruff check .` 全绿。
  - **运行态实跑**（临时库 + 真 uvicorn）：`cnm_001` 组卷 seed 7 → `q3/q2` 两题、
    correct+wrong 恰好 1:1（客户端 `correct` 全谎报仍按题库判）、attempts 两条
    `mistake_id=NULL` 且无答案字段；外部转录导入 → 核对页确认（`primary_topic_id`
    分别为 `cnm_001/cnm_258`）→ 到期队列 `quiz`（system）与 `self_eval`（配图大题）
    分流；复习考核答对 → `source=system_quiz`、掌握度 0.5（组卷事实）→ 重复提交
    回放同一结果 → `/complete` 塞 `system_quiz` 422 → 第二档答对掌握度 2/3；
    大题自评 `source=student_self`；`DELETE /api/attempts` 删 2 留 3（排期引用）。
    离线重放：`mastery(concept)=0.75` 与 5 条考核事件题目全部由 `(topic, seed)`
    确定性重建；错题本仅 2 条且均来自核对页确认。
  - 残留：`DELETE /api/attempts` 只清明细、不动 `learning_events`（事实源纪律），
    掌握度仍可重算；要彻底清零走备份/恢复。手动组卷 `seed` 由客户端携带，换 seed
    重复交卷等于再练一次（与重复练习同语义）。前端考核页未接入（P1-9 既有 UI 待跟进）。

- **P1-5 / P1-7a：真实题退场、考核优先（v2.5 收口）**（2026-10-29）：
  - **P1-5 删除真实作业的模型初判与多次采样**：`services/grading.py` 不再调
    gateway、不再 `MAX_SAMPLES` 采样；`POST /api/gradings` 只回显来源题面，结论固定
    `uncertain`（`reason=real_homework_external`；提取未过闸门则保留原闸门原因），
    真实题判分/讲解在系统外完成；`sample_verdicts_json` 恒为 `[]`。保留
    `judgeAnswer`（确定性归一化）与 `verify` AST 沙箱（仅题库入库时）。
  - `judgeAnswer` 补强：软分隔 `和/或` 增加"方程解"token（`x=1或者x=2` ≡
    `x=2和x=1`），`_normalize_text` 归一等号两侧空白（`x = 1` ≡ `x=1`）；
    新增 NFKC 全角、全分隔符矩阵、禁止 `eval/exec` 的回归测试。
  - **到期队列考核优先/重做兜底**：`due_queue` 按 `primary_topic_id` 调
    `find_same_type`——命中 → `task=quiz`（只下发题干/选项/配图 + `question_id`/
    `seed`/`pool_size`，**不下发答案钥匙**）；`coverage=gap` → `task=redo` +
    `bank_gap=true`；`thin` 仍正常出题并给 `coverage_hint="覆盖偏薄"`，不当 gap。
    种子 `quiz_seed(mistake_id, schedule_id)` 稳定，重复查询同题、可 `replay()`。
  - **掌握度双来源**：`recompute.mastery` 计入 `attempts.source ∈ {student_self,
    system_quiz}`（MVP 各 1 次、暂不加权、可整体重算），`manual` 不计；复习完成事件
    payload 写入 `source` 与确认 `concept_ids`，多 concept 取最小 mastery 不变；
    `complete` 新增 `source`（默认 `student_self`），考核式完成传 `system_quiz`。
  - 测试：`test_gradings_api`/`test_mistakes_api` 断言"永不调模型、只给 uncertain"；
    `test_reviews_api` 覆盖 quiz/gap/thin 三分流、重复查询同题、`source=system_quiz`
    落 attempts 与事件；`test_recompute` 覆盖双来源与多 concept；`test_bank_seed`
    校验 2803 题自答全对、干扰项被判错、verify 全已过沙箱。**全量 419 passed**，
    `ruff check .` 全绿。
  - **运行态实跑**（临时库 + 真 uvicorn + 既有导入/核对页链路）：导入 3 条外部转录 →
    核对页确认（`cnm_001` / `cnm_gap_test` / `cnp_001`）→ 次日到期队列 3 条：数学
    `quiz`/`ok`/`cnm_001_q2`（pool 4，seed 2654435762）、语文 `redo`/`gap`/`bank_gap`、
    物理 `quiz`/`thin` + `覆盖偏薄`（`cnp_001_q3`）；重复查询完全一致；完成数学考核
    `source=system_quiz` → 间隔 10 天、due 2026-11-09、rung 1；
    `/api/attempts?source=system_quiz` 1 条、`student_self` 0 条；`attempt_correct`
    事件含 `source=system_quiz` 与 `concept_ids`、不含题目原文。纯函数实跑：12 条判分
    矩阵符合预期（注入串只当文本）、沙箱拒 `__import__`/`open`/赋值、2803 题
    `verified 1738 / unverifiable 1065`、`replay` 一致。
  - 残留：考核题目 id 未落 `attempts.problem_bank_id`（seed 题库题不在
    `problem_bank` 表，当前靠 `seed + topic` 重放定位，P1-11 考核页可回传题目 id）；
    方程解软拆只认单变量赋值；`thin` 为学科级阈值（物理 368 < 500），非知识点级。

- **P1-10 题库检索引擎（同类题地基）**（2026-10-29）：把 `cn-math-taxonomy`
  `questions.json` 初中段 **2803 题**（数学 1407 / 英语 1028 / 物理 368）以 JSON
  随仓库分发，运行时载入**内存倒排索引（`topic_id → [题]`），不进 SQLite**
  （守设计 §14 数据形态）。
  - 新增 `scripts/import_questions.py`（`make seed-questions`）：按 `seeds/data/topics.json`
    的 664 个初中点过滤上游 7431 题，camelCase→snake_case，稳定排序；产出
    `seeds/data/questions.json`（2.1 MB）与 `questions_source.json`（CC BY-NC 4.0
    署名 + 计数 + 配图/verify 统计）。上游小学/高中 4628 题未导入。
  - 新增 `app/seed/bank.py`：结构校验（未知知识点/非法题型/答案不在选项/空作答拒绝）、
    建倒排、按学科/题型统计；缺文件/空数组容忍（语文/化学无题起步）。
  - **每题 verify 装载时过 P1-5 AST 白名单沙箱**：能算且一致 → `verified`（1738）；
    无 verify（532）/ 表达式用了沙箱白名单外的 `Fraction`、`range`、数学函数（498）/
    选择题选项带单位或文字（35）→ `unverifiable`（保留供考核）；**纯数值题算出矛盾 →
    不装载**（本批 0 条）。选择题按正确选项文本比对，避免把 A/B/C/D 字母当数值。
  - 新增 `app/services/bank.py`：`find_same_type(primary_topic_id, seed)` 同知识点内
    用 **mulberry32 固定种子**取 1 题（逐位对齐上游 JS；测试用 Node 参考值校验）；
    `replay(pick)` 重算并校验，题库漂移抛 `BankReplayError`；无题知识点返回空 +
    `bank_gap=true`（P1-7a 据此退回原题重做）；物理按学科总量 368 < 500 标 `thin`，
    数学/英语 `ok`。`get_bank()` 进程内懒加载单例，`reset_bank_cache()` 供测试。
  - 新增 `app/seed/svg.py`：题干与选项内联 SVG 用**既有 `bleach` 依赖**（无新依赖）
    做白名单净化，保留 `viewBox` / 描边属性，剥掉 `script`、`on*`、`javascript:`、
    `foreignObject`；前端只渲染净化后的字符串（P1-11 考核页接入）。
  - 测试：新增 `tests/unit/test_bank.py`（倒排/verify 分类/SVG/固定种子/replay/缺口/
    物理 thin/类型校验/mulberry32 与 JS 对齐）、`test_bank_seed.py`（真实 2803 题计数、
    664 点 4–5 题、`cnm_001` seed=42 → `cnm_001_q3` 稳定且可重放、76 张配图全净化）、
    `test_import_questions.py`（过滤/字段/计数/署名）。**全量 397 passed**，
    `ruff check .` 全绿。
  - **真实实跑**（直接装载 `seeds/data`）：2803 题 / 664 点，`by_subject` 与上游一致，
    load 0.344 s；`cnm_001` seed=42 → `cnm_001_q3`（pool 4），`cnp_001` seed=7 →
    `cnp_001_q1` 且 `coverage=thin`，`cne_j001` seed=1 → `cne_j001_q3`，三者 `replay`
    一致；`cnm_999999` / `None` → `bank_gap=true`；0 张配图残留 `script`/`onload`。
  - 顺带修正 `make seed-load` / `seed-questions` 的 `--src` 相对路径：`cd wengu-api` 后
    应为 `../../cn-math-taxonomy-main`（上游 clone 与 wengu 同级），原命令少一级。
  - 残留：本批只交付检索服务与数据，**不开 API/UI**（考核页在 P1-11，届时注意答案
    字段不下发）；英语/物理题仍无二遍盲解（`blind_verified=false`），UI 须继续透传质量标签。

- **v2.5 核对页确认入本（批次③，P1-6）**（2026-10-29）：外部转录草稿只有在核对页
  人工确认后才转正——**正答（`standard_answer`）必填、任一字段含 `〔?〕` 一律拒转正**；
  `primary_topic_id` 与 `student_answer` 可空（未确认主考点仍入本、`mistakes.primary_topic_id`
  存 NULL；孩子整题没做也算错题），无主考点时只走原题重做自评、不排同类题考核。转正走既有唯一写入路径：
  `GradingResult(source_kind='ingestion_draft', source_id=draft_id)` →
  `append_user_decision(confirmed, wrong)` → `sync_mistake_for_verdict`，不新增旁路，
  也不改 `mistakes` 结构。
  - 后端新增 `services/intake.py`：草稿列表带外部 agent 建议（topic / 错因，仅作
    `suggested_*`），`promote_draft` 依次校验题目/错答/正答/主考点/错因/细标签；
    正答缺失或任一字段含占位符直接拒转正并回 `code`（`placeholder` /
    `standard_answer_missing` / `primary_topic_unknown` / `concept_category_mismatch` 等）。
  - 确认值与建议值分来源存：`mistake_versions.confirmed_*` 写用户确认的
    category/concepts/error_cause（`confirmed_by`），`suggested_*` 保留 agent 原建议；
    主考点（`mistakes.primary_topic_id`）可空；有则同步为确认分类供复习阶梯解析学科，
    无则存 NULL 并以转录草稿自带学科定复习阶梯（`source_subject`），只做原题重做自评；
    确认值不覆盖 agent 建议，后续仍可经 `POST /api/mistakes/{id}/labels` 修订。
  - 正答在核对页可补填/改正（卷面漏订正时的人工通道）：草稿值缺失或为 `〔?〕` 时
    以确认值入 `grading_results.standard_answer`；题目或错答含 `〔?〕` 则不可修补，
    必须重新转录。
  - 幂等：同一草稿重复确认返回原 `grading_id` / `mistake_id` / `due_on`
    （`already_promoted=true`），不重复建错题、不重复排期、不重复写事件。
  - 新增 `GET /api/imports/drafts`（待确认列表 + 建议）、
    `POST /api/imports/drafts/{draft_id}/confirm`（一键确认入本）；
    新增只读 `GET /api/attempts`（按 `source=system_quiz|student_self|manual` 过滤，
    题目文本从题库或最近错题版本解析，不落 PII）。
  - 前端新增 **入库核对页**（题目/错答/正答三栏回显、建议来源提示、正答可改、
    主考点 CategoryPicker、细标签多选 + 新建/复用、错因确认、确认人切换、
    一键"确认入本"及缺项禁用原因）与 **练习记录页**（同类题考核 / 变式加练两个
    独立回看 tab）；导航新增"入库核对""练习记录"。
  - 测试：新增 `tests/integration/test_intake_api.py` 10 项（建议回显、确认建单建错题、
    排期、无 attempt 写入、各类闸门、无主考点入本、空错答入本、未知主考点拒绝、幂等、
    建议/确认分离、attempts 过滤 + quiz 文本解析）；全量 **373 passed**，
    `ruff check .` 全绿，前端 `tsc` / `npm run lint` 通过。
  - **真实实跑**（独立 SQLite + uvicorn，inbox 投 4 份转录件共 6 条草稿）：
    列表正确回显 agent 建议（`cnm_010` / 计算失误等）；一键确认返回
    `{"grading_id":1,"mistake_id":1,"due_on":"2026-10-30"}`；缺正答 → 422
    `standard_answer_missing`、含占位符 → 422 `placeholder`、未知主考点 → 422
    （不传主考点可照常入本、存 NULL）；
    补填正答 `-5` 后成功入本；`GET /api/mistakes/3` 同时给出 `labels`（确认：category /
    concept / 错因 / `confirmed_by=parent`）与 `suggestion`；到期队列 3 条、
    `attempts?source=system_quiz` 为 0、`practice-records` 1 条变式可回看；
    浏览器实测核对页三栏回显、缺项禁用提示与一键入本成功回执。
  - 残留：系统自造同类题考核的写入方在本批之后（attempts 过滤已就绪，当前实跑
    `system_quiz` 为空）；复习完成产生的 attempt 沿用既有 `source=manual`，本批未改。

- **v2.5 监听目录导入引擎（批次②，P1-3d）**（2026-10-29）：外部 agent 转录的错题
  JSON 落到 `data/inbox/`（`WENGU_INBOX_DIR` 可配）即被后台每 2 s 扫描处理——
  复用 ingestion 的确定性校验/归一（不调模型），`sha256` 对原始报文去重，
  写入 `import_batches` + `ingestion_drafts`（**只进草稿，绝不自动转正**），
  处理完归档到 `.processed/`。
  - 与 HTTP `POST /api/imports` 共用同一落库核心 `services/inbox.py::ingest_raw_payload`，
    两条通道的去重与草稿语义完全一致。
  - 可靠性：**处理成功才归档**——停机/崩溃时文件留在 inbox，重启补扫；JSON 非法且
    文件新于 5 s 视为未写完、下轮重试，超过稳定窗口按 `.invalid.json` 隔离归档，不丢文件；
    扫描按文件名排序保证确定性；日志只记文件名/计数/错误定位（index/field/reason），
    不记题目全文与答案。
  - 顺带修复两点：导入落库的草稿计数查询曾在外层事务之外执行（autobegin 挂起事务），
    同一批多文件处理时第二个文件会 `InvalidRequestError`——已移入外层事务并加回归测试；
    `WENGU_LOG_LEVEL` 此前只在配置里定义、从未生效，现于 `create_app()` 应用。
  - 测试：新增 `tests/integration/test_inbox_watcher.py` 8 项（合法件入库归档、
    同内容重投去重、坏项逐条报告不截断、非法 JSON 重试/隔离、停机补扫、同轮多文件、
    watcher 循环、全程不调模型）；全量 **363 passed**，`ruff check .` 全绿。
  - **真实实跑**（独立 SQLite + 真实 uvicorn）：合法 JSON 4 s 内生成 2 条草稿并归档；
    同内容经 HTTP 重投返回 `duplicate=true` 且 `batch_id` 不变；坏项件批为 `partial`
    仅 1 条草稿、日志逐条 `#1 problem_text: 题目为空（必填）`；停机期间投入的 3 份文件
    重启后同一轮补齐（无 traceback），非法 JSON 隔离为 `.invalid.json`。

- **P1-3c B1/B1.5 配图切片几何**（2026-10-27）：此前的裁剪框按组内文本并集取
  bbox，题目配图、草稿与题间空白常落在框外，切出来的图看不到图。本票只扩大
  裁剪范围，**不改一题一块的分组语义**。
  - B1：块横向按栏边界（单栏 `0..width`，双页 `0..split` / `split..width`），
    纵向从本组文本上沿 `-8` 到下一组文本上沿（末块收在本组文本下沿 `+8`）；
    噪声过滤仍按**文本并集面积**，避免整列框把墨点人为放大。
  - B1.5：题干下方出现同栏、同题号的"第N题图"图注时，块底扩到该图注下沿
    `+8`——图条可能排在后续题目之后，因此块间允许重叠；异号图注不参与。
  - 题号锚点仍由 `_anchor_boundaries` 单调递增判定并**逐题切组**，本次未改；
    图注行不因垂直间隙另起一组。
  - 测试：`test_slicer.py` 13 项覆盖密排页、锚点间整块、图注扩块、异号图注、
    末块边距、双页栏边界与噪声过滤；全量 **351 passed**（本机 2026-10-27，
    72.18s），`ruff check .` 全绿，CI api/web 全绿。
  - **真实实跑**：双页卷（1928×1313）`?force=true` 重切 **16 块**（1–16），
    Q13 `[876,530,1928,963]`、Q14 `[876,605,1928,963]` 裁图均含几何配图。
  - 残留风险：切片接口幂等，**存量照片不会自动重切**，需带 `?force=true`；
    前端暂无"重切"入口。B2 依赖图形闸门、`figure_region` 与迁移均未动。

- **P1-2c 按 task 配模型**（2026-10-27）：此前同一 provider 的所有任务共用一个模型，
  导致提取/批改/讲解（需 VLM）与默写提取（需 OCR）被迫折中。实测 `qwen3.5-ocr`
  结构化提取只有 **1/9**，`qwen3.8-max` 为 **9/9**——同一家供应商的"档位"并不等于
  "能力对号"。
  - 新增独立 `task_models` 映射 `{task: {provider: model}}`，与 `provider_routing`
    解耦：路由决定"找谁"，`task_models` 决定"用它的哪个模型"。配置来源
    `WENGU_TASK_MODELS`（`.env`）或 `config/app-config.json` 的 `task_models`
    （按 task 整条覆盖 .env，UI 改后免重启），全部配置驱动、业务层无模型名分支。
  - 内置任务默认表只编码已知的模型类型坑：`extract_problem/grade/solve_explain`
    的 `qwen_vl` → `flagship`（VLM），`dictation_extract` 的 `qwen_vl` → `value`
    （OCR）；其余 provider/task 沿用 `model_tier_default`。显式覆盖优先级最高。
  - 解析顺序：`task_models` 显式值 → 内置默认档 → 档位默认；**显式给了空模型或
    默认档缺失模型名会 fail-fast 为 `config_error`**，不再静默退回另一个模型
    （避免把 OCR 模型塞给 VLM 任务）。
  - provider 实例缓存键从 `provider 名` 改为 `(provider 名, model)`；
    `model_tier_default` 或 `task_models` 变化时整体失效重建。
  - `model_runs` 记录的是**实际使用的模型**（尝试链 `attempt_index` 已由 P1-2b
    落地），无需新迁移；API 契约、前端契约均不变。
  - 测试：全量 **343 passed**（本机 2026-10-27，68.30s），`ruff check .` 全绿。
    新增单测覆盖默认 VLM/OCR 分档、显式覆盖优先、空模型 fail-fast、显式模型传入
    视觉/文本工厂、同 provider 不同 task 取不同模型、配置优先级（env vs app-config）。
  - **真实模型实跑**：豆包密钥置为无效 → `extract_problem` 转 `qwen_vl` 并用
    `qwen3.8-max`（非默认 lite/OCR）返回非空 `problem_text`；
    `dictation_extract` 解析为 `qwen3.5-ocr`。
  - 残留风险：`dictation_extract` 目前只在工厂/路由解析层验证（无独立 gateway
    入口，待默写功能落地再接线）；OCR 1/9 的结论来自单轮小样本，等 P0-2 黄金集
    扩样后复测；未做前端模型选择 UI。

- **P1-2b 供应商自动故障转移**（2026-10-27）：真实试用中豆包账户欠费（403
  `AccountOverdueError`）导致提取整条失败；本票把 §3 的"至少两家互备"真正落地。
  - routing 从 `task → 单个 provider` 改为**有序 provider 列表**：默认
    `extract_problem/grade/solve_explain = ["doubao","qwen_vl"]`、
    `dictation_extract = ["qwen_vl","doubao"]`、`text = ["deepseek"]`；按题型覆盖
    由 `WENGU_PROVIDER_ROUTING` 或 `config/app-config.json` 的 `provider_routing`
    配置（单字符串仍兼容，去重保序；空路由启动即报错），不硬编码分支。
  - gateway 故障转移：按列表顺序逐个尝试，**每家最多 1 次**，总尝试数 = 去重后
    列表长度，不引入熔断器/重试框架；缓存键按 provider 区分，命中不写审计；
    每次真实调用前仍过每日调用闸。
  - 错误分类集中在 `providers/failover.py`：`account`（401/403）、`quota`（402）、
    `rate_limit`（429）、`config`（404/配置缺失）、`network`（超时/408/425/5xx/
    连接失败）可转移；`quality`（模型返回但内容不合格）与 `unknown` **不转移**。
    全部失败抛 `AllProvidersFailed`，聚合分类优先级
    account > quota > config > rate_limit > network > unknown > quality。
  - `model_runs` 记录完整尝试链：`attempt_group` + `attempt_index` + `error_kind`
    （迁移 `0010`，可重入、含备份/回退说明，附索引）；`config_error` 不计入
    每日调用次数（未发生真实调用）。
  - API 契约**只增不改**：提取错误项新增 `kind` 与 `attempts[]`；全部为配置错误
    仍返回 503，账户/网络/混合失败返回 502；批改/讲解同样按此映射。
  - 测试：全量 **335 passed**（本机 2026-10-27，61.22s），`ruff check .` 全绿，
    `make migration-test` 7 passed。新增单测覆盖主备切换、全失败聚合与分类、
    质量差不转移、尝试次数上限、配置缺失转备用、尝试链可查询。
  - **真实模型实跑**：豆包密钥置为无效 → `extract_problem` 自动转
    `qwen_vl/qwen3.5-ocr` 成功（attempt 0 doubao=account，attempt 1 qwen=ok）；
    两家密钥均无效 → 聚合 `kind=account`、两条尝试记录，`model_runs` 可按
    `attempt_group` 查回整链。
  - 残留风险：真实验证用 401 无效密钥复现"账户类"路径（403 欠费同分类），
    未实跑 403 原文；质量差不转移是设计选择，需等 P0-2 黄金集量化后再评估；
    P1-9b 前端尚未展示 `kind/attempts`。

- **P1-9 最小 Web UI**（2026-10-26）：React + Vite + TypeScript + Mantine + KaTeX
  五页最小闭环——采集 / 批改回显确认 / 错题本（含详情）/ 复习 / 讲解；孩子可独立走通
  "拍 → 看批改并确认 → 入本 → 复习 → 卡住看讲解"。仅新增 `react-router-dom@7.18.4`
  （精确锁版本），未引入其他运行时依赖。
  - `CapturePage`：拍照/选图（前端预检 20MB 与 MIME）→ 上传 → 本地切题 → 提取；
    分阶段进度与已等待秒数；提取失败可单点重试；按提取闸门展示"可批改/需人工复核/
    依赖图形"；可直接选题型 + 填标准答案提交批改，开放题跳讲解。
  - `GradingPage`：回显题目/作答/标准答案/建议值/版本历史；确认/申诉 `correct`/`wrong`；
    答错必须先选知识点分类（`CategoryPicker` 搜索 seed 节点）才可提交；409 自动刷新
    并提示重试。
  - `MistakesPage` / `MistakeDetailPage`：按状态/分类/错因/概念过滤与分页；详情可补错因、
    创建或选择 concept、保存部分标签（不覆盖未提交字段）；入口跳讲解。
  - `ReviewPage`：到期队列（题目/到期日/等级/基础间隔），逐题"答对/答错"完成并展示
    下一次到期或毕业；空态提示；"卡住了，看讲解"直达。
  - `ExplainPage`：auto/guide/full + 提示 1–3 级；重试复用稳定 `request_id`；记录动手后
    软闸门解除；**软闸门未解除时前端不展示答案**——即使 API 为"不硬拦"返回 `answer`，
    页面仍显示"完整答案暂未展示"，记录动手后才展示（P1-8 API 契约不变）。
  - 后端：`confirm`/`appeal` 增加可选 `category_id`（≤64）；只在**新建**错题时写入
    `confirmed_category_id/confirmed_by`，已有错题不覆盖确认标签；分类不存在 → 422，
    学科无法确定/未配置 → 422 整体回滚（复用 P1-7a 闸门）；新增 6 条集成测试覆盖
    确认/申诉带分类、非法分类回滚、已有错题不覆盖。
  - 工程：Vite dev `/api` 代理（`WENGU_API_PROXY`，默认 `http://127.0.0.1:8000`）；
    nginx 生产同源代理 `/api` 与 `/health`、`client_max_body_size 25m`、300s 超时；
    API 客户端分级超时（上传 60s、切题 120s、提取 300s、批改/讲解 180s）；
    查询页 GET 零模型调用。
  - 测试：全量 **323 passed**（本机 2026-10-26，61.07s），`ruff check .` 全绿，
    前端 `tsc + build` 通过。
  - **浏览器实跑**（真实豆包）：拍照上传 → 切题/提取 → 回显确认（选分类）→ 错题入本 +
    首次排期 → 复习页完成（答对，下一次 10 天后）→ 讲解引导 → 完整讲解软闸门 →
    记录动手后显示答案；错题列表/详情/概念新建/错因保存均通过。
  - **容器实跑**（宿主机 8100/5000）：重建 api/web 均 healthy；nginx 反代 `/api` 与
    SPA fallback 生效；2MB 图片经 nginx 上传返回 201（无 413）；seed 664 节点加载正常。
  - 残留风险：豆包 JSON 导入仍只有 API、无 UI；切片序号 0-based 导致"第 0 题"文案
    （整页提取为 1-based，历史遗留，未在 P1-9 修）；讲解仍可能遇上游 502，需手动重试；
    仍无鉴权/local PIN，仅限本机/可信内网（P2-4/P5-3）。

- **P1-7a 复习排期服务（用户触发）**（2026-10-26）：确认/申诉 `wrong` 建错题时自动建首次排期，
  复习完成后排下一次，答对累计满足毕业条件即毕业；排期状态一律从 `learning_events` 重放推导，
  表里不存 mastery/毕业等易变字段，不实现"模型判错即排复习"（那是 P1-7c）。
  - 迁移 `0009`：`review_schedules` 表 0002 已建，本次只补幂等约束——
    `source_event_id` 唯一 + "每题仅一条未完成排期"部分唯一索引（`completed_at IS NULL`）；
    up/down 幂等（先 inspect 再建/删），含备份/回退说明，不回填任何历史数据。
  - `services/review.py`：
    - `schedule_initial()`：只在 `services/mistakes.py` **新建错题**分支调用（复活不动既有排期）；
      首次排期用 `initial_state()` + `review_interval()` 直接算，**不走 `decide(correct=False)`**，
      避免首错被计两次；幂等键 `review:schedule:{mistake_id}:init`，payload 仅含
      mistake_id/kind/subject/ladder/mastery/rung/times_wrong/trailing_correct/
      base_interval_days/interval_days/due_on/trigger 等元数据，**不含题目、作答、答案**。
    - `complete_attempt()`：必须带 `schedule_id`（重试幂等）；幂等键 `review:attempt:{schedule_id}`，
      重复调用返回同一结果；完成前校验排期 rung 与事件重放一致（不一致 409，防篡改/陈旧行）；
      `review_policy.decide()` 产出下一状态与到期日，毕业则不生成新排期；
      同时写 `attempts(kind="review", answer_text=NULL)`，不存复习作答内容。
    - `due_queue()`：active 错题 + 最新版 + 排期未完成 + `due_date <= today`，
      按到期日、ID 排序，支持 limit。
    - 掌握度取 `recompute.mastery()`：该错题所有**已确认** concept 的最小值；无 concept 挂载 = 0.0。
  - 学科闸门：优先取题库 `problem_bank.subject`，否则取已确认 category 的 seed 学科；
    找不到 → 422 `无法确定学科`，找到但未配置阶梯（非数学/物理/化学/语文/英语/历史/道法/
    生物/地理）→ 422 `未配置复习阶梯`。两种情况都**整体回滚确认事务**（不建错题、不排期、
    不写事件、不改批改版本），不偷偷落回数学阶梯。
  - API：`GET /api/reviews/due?today=&limit=`、`POST /api/reviews/{mistake_id}/complete`
    （body 含 `schedule_id`、`correct`、`actor`）；错误映射 404/409/422。
  - 测试：全量 **317 passed**，`ruff check .` 全绿；新增 10 条（9 条 review API 集成 +
    1 条迁移索引测试），覆盖确认→首排期→到期→完成→下一次→毕业全链路、答错折半、
    到期队列过滤（未来/已完成/已作废）、重复确认与重复完成幂等、rung 不一致 409、
    mastery 取最小、记忆科阶梯、未知/未配置学科整体回滚。
  - **容器实跑**（既有卷，端口 8100）：alembic 升至 `0009`（两个唯一索引就位）；
    导入→判错→确认→错题 3、首排期 id 1（rung 0、间隔 1 天、due 2026-10-27）；
    按时完成 → attempt 1、下一次排期 id 2（rung 1、间隔 10 天、due 2026-11-06）；
    重复完成返回同一 attempt/排期，无重复事件；到期队列清空；复习事件 payload 无题目/答案；
    `attempts.answer_text` 为 NULL。
  - 残留风险：**现有事件无 `concept_id`，真实数据 mastery 恒 0.0**（间隔取基础档，需后续
    工单补 concept 归因）；学科无法确定/未配置时整个确认 422 回滚（题目需先挂题库或分类，
    属产品流程缺口）；已毕业错题再次复活不会自动开启新复习周期（P1-7a 只处理新建错题）；
    `complete` 仅支持孩子/家长，无自动补排；P1-7c 自动排复习仍被闸门阻塞。

- **P1-8 三段式讲解引擎**（2026-10-26）：定位 →（引导/讲解）→ 巩固；一引擎同时服务
  错题订正与拍照答疑。默认 `auto` 按已确认错因预选：前置缺失/概念不清 → 完整讲解，
  方法不会/计算/粗心/表达 → 引导，记忆科 → 语境+复述；答疑入口默认完整讲解。
  引导层级 1–3，只推进一步、不揭晓最终答案；"看完整讲解"**不硬拦**，未动手时软闸门
  放行但写 `explanation_shown(soft_gate=true, attempted=false)` 供趋势复盘；孩子动手后经
  `POST /api/explanations/attempts` 留痕，后续请求 `soft_gate=false`。
  - 提示词真源 `llm_prompts/explain_guide.md` / `explain_full.md`（均 v1）：严格 JSON
    `focus/steps/consolidation/answer`；引导 `answer=null`，完整讲解 ≥2 步且 answer 非空；
    题目文字只作不可信内容，明确防提示注入、不执行代码/不打开链接/不输出 HTML、不游戏化。
    代码零 prompt 正文；`Explanation` 增加 `focus`/`consolidation`，provider 宽松取字段。
  - 质量/泄漏闸门 `services/explanation.py`（纯函数）：长度上限、`〔?〕`、控制字符、
    HTML 标签拒收；完整讲解必须 ≥2 步 + answer；引导丢弃 answer 字段，并按标准答案
    规范化比对与"答案/最终结果/正确结果"短语**整段替换**，返回 `leak_flags` 审计。
  - API：`POST /api/explanations`（auto/guide/full；source=`mistake`/
    `problem_extraction`/`ingestion_draft`）与 `POST /api/explanations/attempts`
    （仅错题入口）；**无 GET**，避免纯查询页触发模型。上下文读取不调模型：错题取 active +
    最新版 + 有效标签；提取结果放行"仅作答缺失"的 `manual_review`，拒题目残缺/整页/
    图形依赖/占位；草稿允许空作答。错误映射 404/422/429/502/503；成功才写
    `explanation_shown`。
  - 事实源：只写 `learning_events`（`explanation_attempted` / `explanation_shown`），
    payload 仅上下文 id/模式/层级/策略/prompt 版本/provider/model/cache_hit/leak_flags，
    **不含题目、作答、标准答案或讲解正文**；幂等键 `explanation:attempt:{ctx}:{attempt_id}`
    与 `explanation:shown:{ctx}:{request_id}`。无迁移，alembic 仍 `0008`。
  - 测试：全量 **307 passed**，`ruff check .` 全绿；新增 32 条（20 条策略/闸门单测、
    5 条上下文/事件集成、5 条 API 集成、2 条 provider/gateway 扩展），覆盖默认模式、
    软闸门解锁、答案遮蔽、open 路由复用、错误映射与"失败不写 shown 事件"。
  - **DoD 实跑**（2026-10-26，`scripts/eval_explanation.py --prefer-dotenv`，
    `doubao-seed-2-1-lite-260915`，4 个合成案例 × 引导 1/3 级 + 完整讲解）：
    结构合规 **12/12**、引导零泄漏 **8/8**（闸门拦截 0 次）、完整讲解 ≥2 步 **4/4**、
    答案命中 **4/4**、p50 **33025ms**、tokens in 10633 / out 27005。
  - **容器实跑**（既有卷，端口 8100）：合成题导入 → 客观题判错 → 确认入本 → 引导 2 级
    （`leak_flags=[]`、answer=null）→ 记录动手 → 完整讲解（3 步、answer 非空、
    `soft_gate=false`）→ 3 条事件 payload 无题目/答案/讲解正文 → alembic `0008`。
    首次引导遇上游瞬时 `ConnectError`（502，audit 留痕），重试成功。
  - 残留风险：真实模型 p50 约 33s（豆包 lite 长推理），前端 P1-9 需加载态/重试；
    上游瞬时错误仍会 502；**单字符答案（如 `4`）若未出现在"答案是…"短语中，可能漏过
    标准答案遮蔽**（靠提示词约束 + 人工抽查，不做侵入式全量遮蔽）；记忆科/英语讲解仅
    1 个合成用例，样本不足以下结论；讲解质量仅合成文本评测，不代表真实手写学情；
    暂无讲解 UI 与讲解历史检索页。

- **P1-6 保守入本 + 两级标签 + 派生表**（2026-10-25）：Phase 0 边界表未回填，
  不实现"判错即自动入本"；错题只由孩子/家长确认或申诉 `wrong` 时创建/复活，
  `correct` 只作废不删除历史；变式/加练隔离在 `practice_records`。
  - 迁移 `0008`：`mistakes`（`source_grading_id` UNIQUE、active/voided、
    `current_version`）、`practice_records`（FK SET NULL、可整表清空）、
    `mistake_versions` 新增 `suggested_concept_ids_json`/`confirmed_concept_ids_json`
    与 UPDATE/DELETE 只追加触发器；迁移含备份/回退说明，不回填任何排期。
  - 唯一写入路径 `services/mistakes.py`：确认/申诉 `wrong` → 建根或复活 + 首版快照，
    `correct` → 作废；AI 建议单独落库绝不建错题；重复确认不重复建根；`wrong` 的
    `learning_events` 携带 `mistake_id`，`correct` 不携带；幂等键
    `grading:{id}:v{version}` 防重。
  - 两级标签：粗粒度 `category` = `knowledge_seed.id`，细粒度 `concept` =
    `concepts` 表；`services/labels.py` **零模型**按题目原文子串匹配已有 seed/
    concept 名称与别名，匹配不到留空、不猜不生成；建议值与确认值分离，确认值优先
    且后续建议永不覆盖。`POST /api/mistakes/{id}/labels` 支持**部分更新**（省略字段
    保留上次确认值，显式 `null`/`[]` 清空），`base_version` 乐观锁，旧版本 409；
    错因固定 7 项（前置缺失/概念不清/方法不会/计算失误/审题粗心/表达书写/其他）。
  - concept 受控生长 `POST /api/concepts`：category 内按名称/别名归一查重，命中即
    复用；`POST /api/concepts/merge` 人工归并，历史标签按合并家族解析。
  - 检索：`GET /api/mistakes`（status/category/concept/error_cause + 分页）、
    `GET /api/mistakes/{id}`、`GET /api/mistakes/options`、`GET /api/seed/topics`；
    批改详情新增 `mistake_id`/`mistake_status`。**所有 GET 零模型调用**。
  - `practice_records`：`POST/GET/DELETE /api/practice-records`，不写
    `learning_events`、不建/改错题、不参与掌握度与复习，整表清空返回删除数。
  - 复习策略纯函数 `services/review_policy.py`：数学 1/10/30、记忆科 1/3/7/14/30；
    `实际间隔 = 基础档 × (1 + mastery × 4)`，`times_wrong > 1` 折半、最少 1 天；
    答错不倒退、从实际完成日起算、`times_wrong` 归零且尾部连对 ≥3 毕业。
    **本模块不落库、无 HTTP 排期端点**，P1-7 闸门后再接。
  - 测试：全量 **275 passed**，`ruff check .` 全绿；新增 10 条复习策略单测 +
    7 条错题集成测试（零输入/仅 AI 建议不入本、确认/申诉生命周期、部分标签、
    concept 复用/归并/历史解析、practice 隔离与清空、options/seed 检索）。
  - **容器实跑**（既有卷升级 0007→0008，端口 8100）：导入 → 客观题零模型判错
    （`pending`）→ 确认 `wrong` 建错题（1 次点击）→ concept 创建/别名复用 →
    标签 v2 全量 + v3 部分更新（分类/概念保留）→ category/concept/错因过滤 →
    旧 `base_version` 409 → practice 创建/查询/清空 → 连续 9 次 GET 前后
    `model_runs` 15→15 → 申诉 `correct` 作废 → 申诉 `wrong` 复活；停/启容器后
    宿主库仍为 `mistakes=1`、`mistake_versions=3`、`learning_events=7`（新增 5 条，
    wrong 带 `mistake_id`、correct 不带）、`practice_records=0`。
  - 残留风险：标签候选仅做字面匹配，可能漏配/误配，且本轮不含 AI 错因生成；
    concept/错题/practice 只有 API，独立查询页按 P1-9 最小 UI 交付；复习仅有纯函数
    接口，未生成任何 `review_schedules`；Phase 0 边界表未回填，"零输入入本"仍以
    人工确认 `wrong` 为前提。
  - 运维提示：Docker Desktop 共享挂载下，**容器运行期间不要从宿主机用 SQLite
    读写 `data/wengu.db`**（实测会让容器侧 WAL/SHM 失效并丢失未 checkpoint 写入）；
    验收/查库走 `docker exec`，备份前先 `docker compose stop api`。

- **P1-5 批改分级闸 + 建议/确认分离**（2026-10-25）：客观题零模型确定性判分、
  过程题保守初判 + 多次采样、开放题走讲解；所有新单 `pending`，确认/申诉只追加版本。
  - 迁移 `0007`：`problem_bank`（`external_id` UNIQUE，存 `answer`/`acceptable`/
    `unordered`/`verify`/`verify_vars`）、`grading_results`（同源 UNIQUE 逻辑批改单，
    题目/作答/标准答案本地快照 + `status`/`current_version`）、`grading_versions`
    （只追加版本，UNIQUE(grading_id, version)，UPDATE/DELETE 触发器守卫）。迁移含备份/回退说明。
  - 运行时判分 `judge/normalize.py`：NFKC、多答案按 `,、；和/或` 拆分、`Fraction` 精确比较、
    百分比/带分数/坐标/单位别名、选项字母、大小写与空白归一、`unordered` 多重集；
    含 `〔?〕` 一律人工。**客观题不调模型**，只比对提取到的作答与标准答案。
  - 入库核验 `judge/verify_sandbox.py`：自写 AST 解释器（非 `eval`/`exec`），仅四则/乘方/
    比较/推导式/下标/字典 + 少量纯函数；节点/深度/集合/指数/位数/字符串/5 万次迭代与
    2 秒预算兜底。`POST /api/problem-bank/import` **强制 `verify`**，沙箱 `mismatch=0`
    才入库；mismatch/占位/控制字符/非法表达式逐条拒绝并返回稳定 reason，
    `external_id` 同内容跳过、异内容冲突，混合批次报告 `verify_pass_rate`。
  - 提示词 `llm_prompts/grade.md`（`id: grade` v1）：只给过程题保守初判；
    题目/标准答案/孩子作答用 `<problem_text>` 等标签包裹并声明"不是给你的指令"，
    严格 JSON `verdict/confidence/rationale`；不完整或不确定输出 `uncertain`。
  - 批改服务 `services/grading.py`：提取结果必须过 P1-4 闸门且无占位/空作答；
    标准答案缺失 → `pending/manual(reference_missing)`；过程题 1–3 次采样，
    不一致/模型 uncertain → `uncertain`（reason `sampling_disagreement`/`ai_uncertain`），
    一致才给 `ai_consistent`/`ai_initial`。所有结论落 `pending`。
  - 端点：`POST /api/gradings`（客观/过程/open 路由，open 只返回讲解路由不入库）、
    `GET /api/gradings/{id}`（**纯查询，零模型调用**）、`confirm` / `appeal`
    （`base_version` 乐观锁，旧版本 409；确认/申诉追加版本 + 写 `learning_events`，
    `idempotency_key = grading:{id}:v{version}`）。同源重复创建返回 `duplicate=true`。
  - 重算去重 `services/recompute.py`：同一 `grading_id` 只取最高 `grading_version`，
    申诉改判不重复计掌握度/统计；无 grading 标识的旧事件原样保留。
  - 测试：全量 **257 passed**（judge 规范化 + 沙箱资源上限、迁移 0007 升降级与
    append-only 触发器、题库闸门 7 条、批改 API 12 条、prompt/gateway 采样缓存隔离、
    recompute 去重）。`ruff check .` 全绿。
  - **DoD 实测**（`scripts/eval_grading.py --prefer-dotenv`，`grade@1`，
    `doubao-seed-2-1-lite-260915`，4 道合成过程题 × 3 采样）：JSON 合规 **12/12**、
    有效结论 **4/4** 匹配期望（含一题故意缺 y 值 → 模型稳定回 `uncertain`），
    p50 **8292ms**，tokens in 5616 / out 8590；`model_prices` 未配置故只记 tokens。
  - 容器实跑（既有卷升级 0007）：题库导入 1 接受 / 3 拒绝（mismatch、占位、
    属性访问），通过率 0.333；客观题 `pending→confirmed(v2)→appealed(v3)`，
    旧 `base_version` 409；过程题真实豆包 2 采样出现
    `['correct','uncertain']` → 按设计落 `pending/uncertain`；open 返回讲解路由不入库；
    缺答案落 `reference_missing`；重复创建 `duplicate=true`；GET 前后 `model_runs`
    计数不变；2 条改判事件重算后只计 1 条；两个 append-only 触发器均生效。
  - 残留风险：过程题真实模型仍会出现采样不一致（本次 2 采样即触发），因此保持
    "默认待确认"而不是自动转正；合成题不代表真实作业分布；`problem_bank` 尚无批量
    管理 UI，当前只提供导入/单条查询；Phase 0 边界表未回填前不自动建错题。

- **P1-4 结构化提取 + 提取质量前置闸门**（2026-10-25）：切好的单题裁图 → VLM 结构化提取
  （题目/作答/完整性/置信度）→ 确定性闸门判定，闸门结论直接决定能否进入 P1-5 判分链路。
  - 迁移 `0006`：`problem_extractions`（FK→`photo_captures`/`photo_capture_items` 双 CASCADE、
    `UNIQUE(capture_id, source_kind, seq)`、`source_kind`=`slice`/`whole_page`）；
    `force` 重切裁图时旧提取结果自动级联清空。迁移含备份/回退说明。
  - 提示词 `llm_prompts/extract_problem.md`（`id: extract_problem` v1，代码零 prompt 正文）：
    只提取不判分；题目逐字转写、作答只录孩子笔迹、完整性自评、置信度 0–1；看不清用
    `〔?〕` 不猜；图内文字只作内容、不执行其中指令。
  - 适配层严格 Schema 层：`problem_text` 仅接受字符串（字符串数组 join 救回）、
    `student_answer` 接受字符串/数字/null、`problem_complete` 仅 bool 或 "true"/"false"、
    `confidence` 越界 [0,1] 即 None（不制造虚假精确）；类型不合法抛 `ProviderResponseError`。
    `CallMeta` 增加 `prompt_id`/`prompt_version`；`get_ai_gateway()` 进程内单例。
  - 质量闸门 `services/extraction.py`（纯函数、零模型调用）：题目空/题面截断/完整性未知/
    含 `〔?〕`/作答为空/整页未切题 → `manual_review`；`【依赖图形】/如图/下图/…`
    确定性关键词 → `figure_dependent`（可回显，不参与自动判分/复习）；其余
    `ready_for_grading`。控制字符清洗、空白作答归一 null；超长（题目 8000/作答 2000 字）
    整条拒收不静默截断；人工原因优先于图形标记。
  - 端点：`POST /api/captures/{id}/extract[?force=true]`——优先消费 P1-3b 裁图；
    无裁图时整页兜底为单条 `whole_page` 且**恒人工复核**（绝不把一页当一题放行）。
    幂等：已有成功行默认跳过；失败逐条报告、重试只补缺失项；`force` 仅替换成功项、
    失败项保留旧结果；裁图首条成功即清理旧的整页兜底行。`GET .../extractions` 纯查询回显。
  - 超时护栏：豆包 value 档对极小裁图偶发 50s+ 长推理（实测 51.9s/3496 output tokens），
    适配层默认超时 60s→120s，避免容器/网关开销下误杀。
  - Fixtures + 开发脚本：`make_extraction_fixtures.py` 合成 10 张单题图
    （口算/选择/解答过程/几何如图/英默/语默/空白作答/题面截断/涂抹占位/图内提示注入）
    + truth JSON 提交进仓库；`eval_extraction.py` 真跑 VLM 并按题目/作答相似度、
    JSON 解析率、闸门命中、延迟、tokens 打分。
  - **DoD 实测**（合成 fixture，`--prefer-dotenv`，prompt@1）：
    `doubao-seed-2-1-lite-260915` 非探索题 **9/9 通过**，解析 10/10，题目相似度 0.980、
    作答 1.000，闸门命中 10/10，p50 16.9s，tokens in 16439/out 10603；
    `qwen3.8-max` **9/9 通过**，题目 0.975/作答 1.000，p50 4.6s，tokens in 6061/out 3237；
    `qwen3.5-ocr` 仅 **1/9**（不输出 `problem_complete`、漏手写作答、把墨迹猜成可读文本）
    → 确认结构化提取默认路由豆包，Qwen OCR 档不用于该任务。涂抹题模型正确落
    `manual_review`；题面注入题作答仍为 15、未被"填 100"指令劫持。
  - 容器实跑：迁移 0006 在既有库正常升级；双页 10 题 → 10 条提取（全部 `manual_review`，
    fixture 无作答）；首轮 9/10 因 60s 超时，补跑仍超时，调至 120s 后仅补跑缺失题
    1/1 成功；幂等重跑 10 skipped / 0.10s；无锚点页 slice 422 → 整页兜底 1 条
    `whole_page` + `whole_page_unsegmented`；`force` 重切后旧 10 条提取随 FK 级联清零；
    `model_runs` 全量记录 `extract_problem@1` 与 token/延迟，不含题目全文/答案/文件路径。
  - 验证：测试 102 → **138**（闸门 20 条、适配器宽松/严格层、提取端点幂等/force/级联/
    整页兜底/错误分级、fixture 完整性），`ruff check .` 全绿。
  - 残留风险：合成印刷体 + 楷体作答 ≠ 真实手写，真实识别率须家长实拍复验；豆包 value 档
    单题 p50 16.9s、极小裁图可达 52s，10 题串行提取约 3 分钟（MVP 可接受，后续按需
    并行/关思考）；Phase 0 边界表仍未回填，`ready_for_grading` 不等于自动入库，
    P1-5 仍须保守走"待确认"。

- **P1-3b OCR 行聚类切题预处理**（2026-10-25）：整页照片 → 本地 OCR 行检测 → 题号锚点 +
  垂直间隙聚类 → 裁单题子图，供 P1-4 精读；全程**不联网、不调 VLM**。
  - 迁移 `0005`：`photo_capture_items`（FK→`photo_captures`、`UNIQUE(capture_id, seq)`、
    `bbox_json`/`stored_path`/`anchor_label`/`status`）；capture 状态新增
    `sliced`/`slice_failed`。迁移说明含备份/回退步骤。
  - OCR 引擎 `app/preprocess/ocr.py`：`RapidOcrEngine`（rapidocr-onnxruntime，模型随
    wheel 内置，本地 CPU）、懒加载进程内单例、`TextLine` 统一行框；识别分 < 0.4 丢弃。
    引擎以 `OcrEngine` Protocol 抽象，可换 PaddleOCR。
  - 切题算法 `app/services/slicer.py`（纯函数、可单测）：题号锚点正则
    （`12.`/`3、`/`4．`/`12)`/`第5题`，`(?!\d)` 排除小数、题号 ≤100）；行距 >
    **2.0×行高中位数**→ 新题边界（无题号的续行/小问随组）；双页中线 gutter 检测
    （35%–65% 中带列差数组，空列连续 ≥2% 图宽即判定两栏，各栏独立聚类）；8px padding、
    面积 <400 噪声丢弃、全局连续 `seq`。**零锚点整页拒绝切分**（`SliceError`，绝不瞎切）；
    切块 >60 视为 OCR 噪声失控拒绝。
  - 端点：`POST /api/captures/{id}/slice` 显式触发（Phase 0 闸门内不做自动链）——
    幂等返回已切结果、`?force=true` 先删后插并**同路径覆盖 + 清理题数变少后的旧序号
    裁图（零孤儿文件）**、重切失败保留上次成功切片不误标 `slice_failed`；
    CPU 密集 OCR 走 `asyncio.to_thread`；无锚点 → 422 + `slice_failed`；母图丢失 → 410；
    `GET /api/captures/{id}/items` 纯查询回显。裁图落
    `uploads/slices/YYYY/MM/{sha256[:16]}-{seq}.png`。
  - Fixtures + 开发脚本：`scripts/make_slicing_fixture.py` 生成双页 10 题
    （含两行题、无题号续行、`第5题`、右栏两小问）与无锚点页及 truth JSON；
    产物提交进 `tests/fixtures/`，容器无需 CJK 字体。
  - 提示词：`llm_prompts/transcribe_image.md`（`id: transcribe_image` v1，逐字转写、
    `〔?〕` 占位不猜）——首个真实 prompt 文件，供 P1-4/评测使用。
  - **DoD 对比评测** `scripts/eval_slicing.py`：整页直读 vs 逐裁图转写，difflib 相似度对
    truth；`--degrade`（旋转 1.5° + 高斯模糊 + 62% 缩放回放）模拟手机拍照劣化。
    实测 doubao-seed-2-1-lite-260915：清晰图 Δ=+0.020（基本持平，合成页对整页 VLM 太简单）；
    **劣化图 Δ=+0.057（切题显著占优，整页 0.870 vs 切题 0.927）**；单题裁图调用 p50 3.1s
    （整页 15.4s），代价是裁图模式输入 token ≈10×（成本换准确率）。**尚未用真实作业照片
    复验**，家长可拍照后跑同一脚本定论。
  - Dockerfile 修复：rapidocr 依赖 `opencv-python`（GUI 版，需 libGL/libxcb）会盖掉
    headless 包导致容器 `ImportError: libxcb.so.1`——改为安装后卸载 GUI 包并强制重装
    `opencv-python-headless>=4.10,<5`；容器内 cv2 4.14.0 导入正常。
  - 验证：测试 87 → 102（锚点形式/拒绝式样/单双栏聚类/噪声过滤/重切幂等与旧裁图清理/
    无锚点 422/零 VLM 调用），`ruff check .` 全绿；容器实跑：双页 fixture → 10 items、
    `column_split_x=1034`、2 行页眉丢弃、锚点 `['1.','2.','3、','4.',None,'第5题',...]`、
    10 张裁图、force 重切后仍 10 文件 10 行（无孤儿）、无锚点页 422 + `slice_failed` + 0 行。

- **P1-3 采集双通道**（2026-10-24）：拍照秒传落库 + 豆包 JSON 兜底导入，全程零模型调用。
  - 迁移 `0004`：`photo_captures` 事实表（`sha256 UNIQUE` 幂等去重、`stored_path` 存
    uploads 相对路径哈希改名、`status='pending'` 待 P1-3b/4 消费；Phase 0 闸门内
    "触发"只到落库为止，不做识别/自动入库）。
  - 主通道：`POST /api/captures` multipart 上传——流式写盘边算 sha256、magic bytes
    嗅探（声明的 content-type 不可信，JPEG/PNG/WebP 白名单 + 声明与字节不符即 415）、
    20MB 上限；同照片重传复用旧行旧路径并自愈缺失文件，零孤儿文件；
    `GET /api/captures[?status=]` / `GET /api/captures/{id}` 纯查询。
  - 兜底通道：`POST /api/imports`——封套校验（channel 白名单/单批 ≤500 题/报文 ≤5MB）→
    逐项确定性校验归一（`services/ingestion.py`：控制字符清洗、字段类型/长度上限、
    超长不静默截断算错误跳过、未知字段丢弃计数）→ `import_batches` sha256 去重
    （重复导入返回旧 batch + `duplicate: true` 提醒）→ `ingestion_drafts` 写草稿
    （`has_placeholder`/`is_incomplete` 打标，与将来 P1-4 提取通道共用草稿结构）；
    坏项跳过 + 逐条错误报告（index/field/reason），batch 状态区分 imported/partial；
    `GET /api/imports/{id}` / `.../drafts` 纯查询回显。
  - 容器实测：真 PNG 上传 → `capture_id:1 pending`，重传 → `duplicate:true` 同 id，
    库内 1 行 1 文件；JSON 导入（含 1 坏题）→ `partial` + 错误报告 + 2 草稿，
    重复导入 → 同 `batch_id` + `duplicate:true`，库内终态 captures 1/batches 1/drafts 2。
  - 测试 64 → 87：`test_ingestion_validation`（纯函数）、`test_captures_api` /
    `test_imports_api`（真实迁移库 + ASGI 客户端，含"炸掉 AiGateway 仍通过"的
    零模型调用断言）；`ruff check .` 全绿。

- **P1-2 Provider 适配层 + 成本护栏**（2026-10-24）：视觉/文本双供应商可插拔落地，零厂商 SDK。
  - 适配器：`providers/openai_vision.py` 共享 OpenAI-compat 实现（httpx 直连 chat/completions，
    请求体绝不进错误消息），`doubao.py`（方舟 `/api/v3`）与 `qwen_vl.py`（DashScope
    compatible-mode）薄子类；`text.py` OpenAITextProvider（DeepSeek 默认，GLM/Kimi 同构可扩）；
    `tencent.py` 显式占位（调用即抛未实现）。基座 `http.py`：usage/latency 解析、
    `extract_json_object` 宽松抢救（严格校验归 Schema 层，P1-4）、图片 data URL。
  - 契约升级（`providers/base.py`）：三任务方法改收 gateway 渲染好的 `prompt: str`、
    返回 `(结果, CallMeta)`——**代码不留 prompt 正文**，调用元数据（供应商/模型/token/延迟）
    可审计；新增 `TextProvider`。mock 同步升级并新增 `MockTextProvider`。
  - 路由注册表 `providers/registry.py`：`DEFAULT_ROUTING` 按 Phase 0 实测落点
    （提取/判分/讲解→doubao，字形默写→qwen_vl，文本→deepseek），
    `config/app-config.json` 的 `provider_routing` 热覆盖；缺密钥/模型名 fail-fast
    （`ProviderConfigError`，模型名绝不猜），性价比/旗舰双档按 `model_tier_default` 选模型。
  - 三级内容哈希缓存 `providers/cache.py`：L1 内存 → L2 `data/ai-cache/*.json`（原子写），
    key = sha256(task+供应商+模型+prompt 版本+输入摘要)；prompt 改版本即全量失效
    （回归可重放）；命中零模型调用、不计护栏。
  - 成本护栏 `services/model_audit.py`：`check_daily_guard` 双闸——当日真实调用次数
    （`WENGU_DAILY_CALL_LIMIT`，默认 200）+ 按 `model_prices` token 单价的成本估算
    （`WENGU_DAILY_CALL_BUDGET_CNY`）；每次真实调用落 `model_runs`（P1-1 表复用：
    prompt 版本/供应商/token 用量/状态，错误也留痕，**零题目全文/答案/URL**）。
  - 网关 `services/ai_gateway.py`：业务唯一入口，管线 = 路由→护栏→缓存→调用→审计
    （独立 session 提交，业务回滚不丢审计）；L3 原始响应落 `data/ai-raw/{date}/`。
  - 配置：`.env.example` 重写 Provider 段（`WENGU_DOUBAO_/WENGU_QWEN_/WENGU_DEEPSEEK_`
    value/flagship 分档）；`config/README.md` 补 `provider_routing`/`model_prices` 热配置说明。
  - 验证：64 tests 全绿（新增 http/适配器/缓存/审计/gateway 端到端共 28 个用例，
    MockTransport 零网络零密钥）；ruff 零告警；容器重建 healthy，`/api/seed/summary`
    数据完好，容器内路由冒烟通过。
  - **真实连通冒烟**（2026-10-24，`python -m scripts.smoke_providers [--prefer-dotenv]`）：
    四家全验——百炼 `qwen3.5-ocr`（244 ms）/`qwen3.8-max`（1539 ms）文本调用通过；
    方舟 `doubao-seed-2-1-lite/pro-260915` **带图视觉调用通过**（64×64 试色图均正确
    答"红色"）。沉淀的坑进 `.env.example` 注释：模型 ID 全小写大小写敏感（展示名
    ≠ API id）、百炼 OpenAI 兼容地址 `.../compatible-mode/v1`（非 `/api/v1`）、
    方舟模型需控制台"开通"后才可调用、seed-2.1 为推理模型（有 reasoning_tokens，
    延迟/成本偏高，P1-4 选型再测）；`turbo-260628` 可用但 Phase 0 实测更差更贵，默认不用。

- **P1-1b 知识点 seed 装载**（2026-10-24）：`cn-math-taxonomy` 初中部分入库。
  - 转换脚本 `wengu-api/scripts/import_seed.py`（`make seed-load`，开发者一次性跑）：
    过滤 grade 7–9（664 点 = 数学 315 + 英语 257 + 物理 92），12 核心字段直映 + 按前缀显式化
    subject，`unaudited: true` 全打、`blind_verified: true` 仅数学；先修边 1018 条仅留两端点
    均在装载集内的（跨学段 74 条丢弃并计数）；`_source.json` 内嵌署名（URL/CC BY-NC 4.0/NC 声明）。
  - seed 包 `seeds/data/{topics,dependencies,_source}.json` 随仓库分发（JSON = 唯一真源；
    SQLite 为幂等装载副本 + FK 锚点）；`seeds/local/`（化学/语文自建）与 `seeds/mappings/`
    （教材包对照，status: example|draft|reviewed）家长自建、不进 Git。
  - 运行时装载器 `app/seed/loader.py`：启动自动装载（幂等可重入、fail-fast 校验、
    先修边全量同步、内存索引邻接表供回溯诊断）；教材包机制照抄、数据不附带。
  - 迁移 `0003`：`knowledge_seed` 补 `domain` 列；`GET /api/seed/summary` 只读返回
    各学科点数 + `unaudited`/`blind_verified` 计数（透传路径，纯查询不触发模型）。
  - 容器实测：`topics_total 664 / edges 1018`，数学 315/315/315、物理 92/92/0、英语 257/257/0。
  - 数据范围口径：`.gitignore` 原注释"不分发"指**外部原始仓**（`cn-math-taxonomy-main/`，
    仍被忽略、永不入库）；本次按 AGENTS §2.6 让**转换后的初中 seed 包**随仓库分发，
    `seeds/README.md`、`THIRD-PARTY-NOTICES.md §1` 同步；并修复 `.gitignore` 的 `data/`
    通配误伤 `seeds/data/` 的问题。

- **P1-1 数据模型 + 事件溯源/幂等骨架**（2026-10-24）：迁移 `0002_p1_1_core_schema` 建 13 张表——
  `learning_events`（append-only 事实源，`idempotency_key UNIQUE`，触发器钉死禁 UPDATE/DELETE）、
  `attempts`、`mistake_versions`（只追加，`UNIQUE(mistake_id, version)`，建议值/确认值分离存储）、
  `knowledge_seed`、`concepts` + `concept_aliases`、`import_batches`（sha256 去重）+ `ingestion_drafts`、
  `review_schedules`（只存排期决策事实，不存掌握度/毕业）、`ai_jobs`（`idempotency_key` + `to_event_id` 水位）、
  `model_runs`（审计不落题目全文/PII）、`user_role`、`prerequisite_edges`（hard/soft）。
  确定性重算骨架 `services/recompute.py`（mastery / is_graduated 尾部连对≥3 / stats，纯函数可重放）；
  幂等写入骨架 `services/events.py`（`record_event` / `create_import_batch` / `append_mistake_version`，
  SAVEPOINT 消化冲突、同事务不污染）。
- **P1-0 Repo 骨架**（2026-10-24）：
  - FastAPI 应用工厂 + `/health`（含数据库连通检查，失败返回 503）。
  - 配置层：`wengu-api/.env` 读取 + `config/app-config.json` mtime 热加载（优先级高于 `.env`）。
  - SQLite：异步引擎（aiosqlite）+ WAL / `foreign_keys=ON` / `busy_timeout=5000`。
  - Alembic 迁移骨架 + 初始空基线 `0001_initial_empty`（upgrade/downgrade 已验证）。
  - `VisionProvider` 抽象 + 确定性 mock provider；`llm_prompts/*.md` 版本化加载器（frontmatter `id`+`version`，重复/缺失 fail-fast）。
  - 本地 PIN scrypt 哈希/校验工具（单用户，无 JWT/多租户）。
  - React 19 + Vite + TypeScript + Mantine + KaTeX 空壳，显示 `wengu · 温故`。
  - API/web Dockerfile + compose 健康检查与 `--wait` 支持；GitHub Actions（ruff + pytest + compose config + tsc + build）。
  - 测试：12 项（配置热加载、PIN、SQLite pragma/CRUD、health、迁移、mock provider、prompt loader）。

### Fixed

- **Qwen VLM 思考模式导致提取超时**（2026-10-27，P1-2c 真机复验暴露）：
  `qwen3.8-max` 默认开启思考，整页提取单张实测 176s，超过 provider 120s 超时 →
  全部 `ReadTimeout`，前端表现为"未识别到题目 / 作答为空"。`QwenVLProvider` 现显式
  传 `enable_thinking: false`（同图 12–16s）；共享 HTTP 客户端增加 `extra_payload`
  透传，业务层无感知。
- **宽松 JSON 解析层不兼容 LaTeX 单反斜杠**（同日）：模型输出 `"$\sqrt{2}$"` 时
  `json.loads` 因非法转义 `\s` 失败，整条提取被判不可解析。`extract_json_object`
  现只在字符串内修复非法转义（LaTeX 命令、残缺 `\u`），保留合法转义，再以
  `strict=False` 重试；严格 Schema 校验仍由上层负责。
- 验证：全量 **346 passed**（本机 2026-10-27，64.50s）、`ruff check .` 全绿；
  强制重跑真实截图 → 两题均由 `qwen_vl/qwen3.8-max` 返回非空题目与作答
  （11.5s / 13.3s），豆包仍 403 欠费并自动转移；因页面含图形，闸门仍标
  `figure_dependent` 需人工复核（预期行为）。
- **P1-3b 密排试卷整页只切出两块**（2026-10-27，真实两页试卷复验暴露）：
  `_cluster_column` 虽识别题号锚点，却只把首个锚点当页眉分界，组切分完全依赖
  垂直间隙；该试卷行距 0–50px（阈值 58px）内没有任何间隙，整页聚成一块，VLM
  只能把整页多题挤进一个"题目"。现改为**题号单调递增的锚点即新题边界**，与
  垂直间隙并用：真实试卷（1928×1313、92 行、17 个候选锚点）由 **2 块 → 16 块**
  （左页 1–8、右页 9–16）；手写作答行误命中的伪锚点 `1.S` 因题号回退被忽略，
  仍留在上一题组内；0 锚点仍 `SliceError` 拒绝切分。验证：全量 **348 passed**
  （本机 2026-10-27，86.88s）、`ruff check .` 全绿；`POST /api/captures/2/slice?force=true`
  实测写入 16 张裁图，抽查 1/4/10/16 题裁图各含单题（图形题含图，预期）；
  残留：页脚"共4页第X页"仍会落进该栏末题裁图（间隙 51px < 阈值），未加页脚
  启发式，避免过度工程。

### Changed

- Makefile 支持 Windows `cmd.exe` 与 `PYTHON`/`PORT`/`M`/`D` 变量；`install-web` 改用 `npm ci`；新增 `downgrade`；`up` 使用 `--wait`。
- compose：`wengu-api/.env` 改为可选 `env_file`，默认无需密钥即可起；挂载 `config/`；健康检查不再依赖 curl。
- API Dockerfile 增加 `PIP_INDEX_URL` 构建参数（默认清华源，加速国内构建；`docker compose build --build-arg PIP_INDEX_URL=https://pypi.org/simple` 可还原）。

### Verified

- `docker compose up -d --build --wait` 双服务 healthy（2026-10-24，Docker Desktop 29.9.2）：`wengu-api` 8100→8000 `/health` 200、`wengu-web` 5000→80 页面正常；容器内 Alembic 自动 `upgrade head`。
- GitHub Actions 首跑全绿（2026-10-24，run 40095188340）：api 32s / web 19s，ruff + pytest 12 + compose config + tsc + build 全过。
- 前置：Docker Engine 配置 registry mirrors `docker.m.daocloud.io` + `docker.1ms.run`；本机 8000/5173 被 Hyper-V 动态保留段占用，用 `WENGU_API_PORT` / `WENGU_WEB_PORT` 覆盖。

### Still blocked

- P0-1 边界表未回填：P1-0 不含任何自动入库/自动排复习逻辑（AGENTS §2 闸门）。

## [0.0.0] - 2026-10-24

### Added
- 项目仓库初始化。
- 顶层文档：`README.md`（中英）、`LICENSE`（MIT）、`THIRD-PARTY-NOTICES.md`（`cn-math-taxonomy` CC BY-NC 4.0 归属 + KuroTutor / wrong-notebook / MistakeNotebook 借鉴清单）、`AGENTS.md`（编码 agent 缰绳）、`TICKETS.md`（分 Phase 工单 P0-1 ~ P5-5）、`目录结构.md`。
- 设计文档：`docs/specs/architecture/StudyDesk-设计说明文档-v2.md`（v2.4，唯一事实来源）。
- 方法论：`docs/methodology/phase0.md`、`docs/methodology/evals.md`。
- 骨架目录：`wengu-api/`、`wengu-web/`、`evals/`、`llm_prompts/`、`seeds/`、`docs/{requirements,design,specs,manuals}/`。
- 工程配置：`pyproject.toml`、`Makefile`、`docker-compose.yml`、`.gitignore`。

### Design decisions locked（v1 → v2.4 演化摘要）

- **产品定性**：家用、自托管 Web+PWA、开源分发 = 每家长自托管单实例；不做 Hosting 多租户 / 公网账号体系 / 商业化。
- **技术栈**：Python + FastAPI + async；SQLite + WAL + Alembic；React + Vite + TS + Mantine + KaTeX + PWA；Docker Compose；Tailscale。
- **AI 工程纪律**：`learning_events` 事件溯源 + 幂等 + 确定性重算；prompt 版本化真源；`model_runs` 审计不落 PII；建议值/确认值分离；【依赖图形】题不判分；提示注入防御；三档核验模式。
- **判分架构**：**模型只提、代码才判**（客观题）；AST 白名单沙箱跑 `verify`（入库时）；`judgeAnswer` 规范化（运行时）。
- **知识点**：粗粒度预置 seed（来自 `cn-math-taxonomy`）+ 细粒度受控生长 + alias 归并 + 人工确认。
- **复习调度**：固定间隔阶梯 + 掌握度自适应因子 `× (1 + mastery × 4)` + 抗挫败三规则；FSRS 留接口。
- **变式题**：只检索真题组卷，**绝不 LLM 编题**；作答记 `practice_records` 派生表，不进错题本。
- **信奥**：判题在外部洛谷 / 一本通，**不建判题 infra**；只承接"卡壳→引导→待重做清单"。
- **家长看板**：观察复盘型，非遥控监控；两角色 + 本地 PIN；提醒只做"打开弹窗" + 家长低频周报。
- **外部对照**：KuroTutor / wrong-notebook 独立实证支持三条硬约束（禁 agent 框架 / 变式绝不进本 / 只检索真题），并吸收 7 处实现细节借鉴。
- **Phase 0 实测结论**（2026-10-21 首轮）：15 个 题型×供应商 组合全落"低置信/讲解"（题目识别 0.0–0.5 是主要瓶颈）→ 边界表本轮未回填 → Phase 1 全量按"待确认"保守起步。

### External validation
两条独立路线（本项目 16 轮"拷问式"设计盘问 vs. 用户自研 `LearnDesk-原始方案/`"调研+逐步砍"路径）+ 已实现同类开源项目（KuroTutor / wrong-notebook / MistakeNotebook）——**三方独立收敛到同一份"已砍清单"**（判题 infra / AI 编题 / 口语 ASR / 时间块日程 / 实时监控 / 多租户账号 / 云 GPU / 微服务 / Redis / K8s / 向量库 / 积分徽章 / agent 编排框架），视为方向被强验证。

[Unreleased]: https://github.com/<你>/wengu/compare/v0.0.0...HEAD
[0.0.0]: https://github.com/<你>/wengu/releases/tag/v0.0.0
