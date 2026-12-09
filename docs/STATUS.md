# STATUS.md — 开发计划与完成情况

   > 快照日期：2026-12-09（**P9-4 诊断题题库检索补位已合并 PR #133 → main `1d7651b`**（2026-12-09，交付分支 `feat/p9-4-diagnostic-bank-fallback`，基线 `7e0fecf`；含后端·零迁移；`diagnosis.py` 在 seed 诊断题为空时按 topic 检索 `problem_bank` **active** 现成题（id asc 确定性取 1 条，voided 不进池），返回题干 + `diagnostic_source=bank` + `bank_item_id` + `unaudited`/`blind_verified` 透传；seed 有则 seed 优先（source=seed）；双空维持 None 不猜题；答案四字段绝不进响应；`concepts.py` 前置节点视图扩展来源/标签字段（向后兼容）；PrerequisiteTree 来源徽标（内置诊断题/题库题）+ unaudited/未二遍提示；P8-40 BFS/掌握度/_diagnostic_text 零碰；后端全量 1167、前端 218/0、tsc 0、ruff 绿、守卫 25；换靶 seed 优先/voided 过滤各红字节还原；scratch 三场景 3 截图）**）（**P9-3 家长周报叙述已合并 PR #132 → main `0622b34`**（2026-12-09，交付分支 `feat/p9-3-parent-reports`，基线 `1e0570a`，交付 `8de241b` + 退回修复 `3ef63ed`；含后端·迁移 0032；新增 `parent_reports` 表（week_start 唯一、narrative、source 固定 ai、created_at；业务表 24→25）；**退回新口径**：同 week_start **覆盖更新** narrative/created_at（source 仍 ai、UNIQUE 保留、不再 409，IntegrityError 兜底转 UPDATE）；`GET` 去 `require_parent`（孩子只读可见 200）、`POST` 保持门禁（孩子 403）；ParentPage 家长区展示不变 + DashboardPage 共见区新增「最新家长周报」纯文本卡；叙述不进判分/排期/掌握度/消息盒子（review/recompute/judge/MessageTray diff=0）；五处 head 锚点 + seed 闸门 + test_migrations（EXPECTED_TABLES/表数 25）/test_docs_current_state 同步 0032；后端全量 1166、前端 217/0、tsc 0、ruff 绿、守卫 25；换靶覆盖分支/POST 门禁各红字节还原；scratch 迁移副本 24→25 + 运行态 5 截图）**）（**P9-2 作业 deadline 录入 + 临近置顶已合并 PR #131 → main `00046ed`**（2026-12-09，交付分支 `feat/p9-2-deadline-pin`，基线 `0e85fd8`；含后端·迁移 0031；`calendar_events.kind` CHECK 四值→五值（新增 `deadline`，batch recreate 保索引/旧行零改、表数仍 24）；`CALENDAR_KINDS`/创建校验/视图透传同步；`due_queue` 置顶集合并入 deadline（exam ∪ deadline 同窗 union、稳定排序、subject 空不驱动），`exam_day_limit_factor`/due_date/排期零改；SchedulePage 新增「作业截止（deadline）」固定 kind 录入 + 事件列表作业截止徽标；五处 head 锚点 + seed 闸门 + test_migrations/test_docs_current_state 同步 0031；后端全量 1162、前端 213/0、tsc 0、ruff 绿、守卫 25；换靶 kind 校验/置顶集合各红字节还原；scratch 迁移副本旧行零改 + 运行态 2 截图）**）（**P9-1 毕业复活 UI 触发入口已合并 PR #130 → main `154bc88`**（2026-12-08，交付分支 `feat/p9-1-revive-entry`，交付提交 `35a67e9`，基线 `3177933`；含后端·零迁移；新增只读 `GET /api/reviews/{mistake_id}/revive`（毕业态判定/state/确定性同类题）与 `POST` 同名端点（student_self 自评不会 / system_quiz 服务端 judgeAnswer 判错两类写入）；复用 `decide` 毕业窄例外（rung=0/times_wrong=1/尾对清零），不新建错题、作答不入库、答案不外泄；幂等键 `review:revive:{mistake_id}:{毕业完成事件 id}` 不绑排期，重复提交回放同一结果；未毕业 / 答对（自评谎报或 system_quiz 判对）均 409 零落库；MistakeDetailPage 毕业态复活卡 + 成功提示，ReviewPage 队列按新排期再现；后端全量 1158、前端 212/0、tsc 0、ruff 绿、守卫 25；换靶毕业态校验/幂等重放各红字节还原；运行态 4+1 截图 scratch）**）（**P8-43 U3 毕业/复活复习周期已合并 PR #129 → main `db66df3`**（2026-12-08，交付分支 `feat/p8-43-graduation-revive`，基线 `f398241`；**PR #129 → main `db66df3`**；含后端·零迁移；`decide` 毕业边界窄分支：毕业态再错 → 重置 initial_state（rung=0/times_wrong=1/尾对清零）并产首档排期；`replay_review_state` 毕业后仅允许答错（复活），毕业态遇答对仍抛；两类来源同一 correct=False 分支；不新建错题；后端全量 1154、前端 210/0、tsc 0、ruff 绿、守卫 25；换靶复活分支/毕业遇对守卫各红字节还原）**）（**P8-41 U5 考试日临近置顶已合并 PR #128 → main `fcfc70f`**（2026-12-08，交付分支 `feat/p8-41-exam-pin-top`，基线 `f92fbc1`；**PR #128 → main `fcfc70f`**；含后端·零迁移；`due_queue` 新增 `_upcoming_exam_subjects`（today..today+3 含端点、subject 非空）+ 稳定排序置顶；不改 due_date/排期/事件，保留 exam_today 放宽上限；无 subject 考试不驱动；后端全量 1149、前端 210/0、tsc 0、ruff 绿、守卫 25；换靶窗口边界/置顶全体各红字节还原）**）（**P8-42 U6 消息盒子已合并 PR #127 → main `972b798`**（2026-12-08，交付分支 `feat/p8-42-message-tray`，基线 `4aa39ab`；**PR #127 → main `972b798`**；前端为主·零迁移·后端 diff=0；AppLayout 左下角常驻 `MessageTray`：聚合复习逾期/今日到期/今日背诵/专注剩余四类，数据复用 `getDashboard` + 现有 `getActivePomodoro` remind 阈值，禁新端点；三类全空折叠隐藏、无打断弹窗；前端 210/0、tsc 0、ruff 绿、守卫 25、后端全量 1147 不变；换靶逾期聚合/空态护栏各红字节还原）**）（**P8-40 U1 前置回溯诊断已合并 PR #126 → main `db5b5ad`**（2026-12-08，交付分支 `feat/p8-40-prerequisite-diagnosis`，基线 `6f439ba`；**PR #126 → main `db5b5ad`**；含后端·零迁移；新增只读 `GET /api/knowledge/{topic_id}/prerequisites`（默认只回直接前置，depth/limit 懒加载；visited+深度/节点上限防环防爆炸；掌握度复用 `review._mastery_for`；diagnostic_question 只给题干、答案不外泄）；错题详情/复习页前置树两触发 + 低掌握度「根可能在这」；后端全量 1147、前端 203/0、tsc 0、ruff 绿、守卫 25；CI api 6m33s/web 25s/transcribe 11s 全绿；审核方独立复验定向8/前端203-0、自造换靶破掌握度同源→2测红字节还原；#3无信号也提示/#7私有import经决策人保持现状追认；换靶环防护/默认浅层各红字节还原）**（**P8-29 备份包只读校验 + 恢复链接 + J1 已合并 PR #125 → main `da1633e`**（2026-12-08，交付分支 `feat/p8-29-backup-verify`，基线 `7d2ca06`；**PR #125 → main `da1633e`**；含后端·零迁移；新增只读 `GET /api/backup/verify/{name}`（zip testzip + manifest 文件清单/哈希/表计数/head 与实际一致，校验前后包 sha256 必须一致）；BackupPage 恢复文档/restore.ps1 链接化、J1 写明不含 PIN/音频/退役缓存、列表行可触发校验；打包排除逻辑零改；后端全量 1139、前端 198/0、tsc 0、ruff 绿、守卫 25；换靶禁表计数比较 → 篡改包校验测试红字节还原）**）（**P8-26 知识点覆盖浏览 + I4 版本可见已合并 PR #124 → main `6fdffb4`**（2026-12-08，交付分支 `feat/p8-26-knowledge-browse`，基线 `5a06e8f`；**PR #124 → main `6fdffb4`**；含后端·零迁移；GET /api/seed/coverage 学科→年级→册→章层级、分母唯一 grade_scope_condition 与 P8-21 同源、学科 derive_subject_manifest 同源、I4 只读 pinned _source.json 运行时零联网、unaudited 透传；红线 migrations/models/recompute/review_policy/judge diff=0、_source.json 未改；后端全量 1138 passed、前端 195/0、tsc 0、ruff 绿、守卫 25；CI api 6m16s/web 20s/transcribe 6s 全绿；审核方独立复验定向5/前端195-0、自造换靶破学科同源→test红字节还原；nav 孩子组/覆盖页更准归属 A 经决策人确认；App.tsx 路由漏项记第 82 次缺陷 §7 第 67 条）**（P8-23 日历整天顺延窄版已合并 PR #123 → main `7e88094`**（2026-12-08，交付分支 `feat/p8-23-calendar-defer`，基线 `7b80f44` rebase 至 `742ee70`；**PR #123 → main `7e88094`**；含后端·零迁移；defer-day 写 review_deferred 事件、replay_due_date 可重算、idempotency_key 幂等、review_deferred 不入 calendar done 白名单；红线 migrations/models/recompute/review_policy/judge/requirements diff=0；后端全量 1136 passed、前端 192/0、tsc 0、ruff 绿、守卫 25；CI api 6m37s/web 27s/transcribe 8s 全绿；退回补 D6 边界用例后审核方换靶 ==target→<=target 现红 assert2==1 字节还原缺口已闭；门禁孩子可达经决策人确认；第 81 次卡面缺陷登 §7 第 66 条）**（P8-39 U2-A 上游考点/概念关联引导已合并 PR #122 → main `eede90c`**（2026-12-08，交付分支 `feat/p8-39-topic-required-guidance`，基线 `2e08ff6`；**PR #122 → main `eede90c`**；含后端·零迁移；转正确认无主考点 → `DraftGateError topic_required`（仅新确认，列仍 nullable、老行不回填）；IntakePage 主考点未选禁用「确认入本」并提示；选定考点后默认预选该考点下细概念（可清空，软引导）；suggested_topic 预填主考点；后端全量 1131、前端 191/0、tsc 0、ruff 绿、守卫 25；换靶删 topic 必填闸 → 无考点转正红字节还原）**）（**P8-27 U4 申诉改判入口已交付待审**（2026-12-07，交付分支 `feat/p8-27-appeal-entry`，基线 `86cc066`；**PR→SHA 锚点待合并后回填**；含后端·零迁移；`POST /api/mistakes/{id}/appeal` 复用 `append_user_decision(action="appealed", verdict="wrong")`，只追加决策版本与事实、不改判分结论/错题状态；MistakeDetailPage 新增「申诉改判」按钮+理由弹窗；看板 `appeal_count` 计版本数、`appealed_gradings` 按 grading DISTINCT 不重复；后端全量 1130、前端 190/0、tsc 0、ruff 绿、守卫 25；换靶 DISTINCT→普通 count 两测试同红字节还原）**）（**P8-38 语文挖空默写已合并 PR #120 → main `6f66e50`**（2026-12-07，交付分支 `feat/p8-38-chinese-cloze-dictation`，基线 `ed0480c` rebase 至 `a5b36d6`；**PR #120 → main `6f66e50`**；纯前端·后端改动=0·零迁移；kind=passage 出挖空（buildPrintRows 增 kind/cloze/clozeMissing、印上句留空默下句），非 passage 保持原形态；定案⑤源码守卫禁 answer 上卷面、施工方自检修复退格控制符恒绿 bug；前端 186/0、tsc 0、守卫 25；CI api 7m17s/web 21s/transcribe 9s 全绿；审核方独立复验后端 diff=0、自造换靶引入 .answer→includes(.answer)==false 红字节还原）**（P8-37 英语双向互译 + 纯标准库词形归一已合并 PR #119 → main `0242156`**（2026-12-07，交付分支 `feat/p8-37-english-lemma-bidirectional`，基线 `ed0480c` 实取复核；**PR #119 → main `0242156`**；零迁移；词形归一 rules+IRREGULAR（runs/ran/running→run 合并计数）、英语复习卡片双向（看英默中/看中默英，打印卷保持无 answer）、context 展示、词卡复用零改；requirements/VocabDetail 零 diff；后端全量 1128 passed、前端 186/0、tsc 0、ruff 绿、守卫 25；CI api 5m4s/web 28s/transcribe 8s 全绿；审核方独立复验定向35/前端186-0、后端红线 requirements/词卡/review-judge-grading/migrations diff=0、自造换靶中和lemma→12 failed含merge_verb_forms字节还原；双向落点卡面误写默写卷与定案⑤冲突经决策人直接通道裁定改复习卡片审核方追认记第 79 次缺陷 §7 第 64 条）**（P8-36 背诵分科数据模型 + tab 骨架 + 数理化通用形态已合并 PR #118 → main `5b66aec`**（2026-12-07，交付分支 `feat/p8-36-recitation-kind-tabs`，基线 `5316938` 实取复核；**PR #118 → main `5b66aec`**；迁移 0030 给 `recitation_items` 加 `kind`/`context`（表数仍 24、head=0030_recitation_kind_context）；分科 tab（全部+学科）、kind 形态驱动、formula/concept 可维护且都入默写卷；自评二档/rung/判分/排期零改动；后端全量 1124 passed、前端 182/0、tsc 0、ruff 绿、守卫 25；CI api 4m10s/web 31s/transcribe 8s 全绿；审核方独立复验定向74/前端182-0、后端红线 review/mistakes/judge/grading diff=0、kind双闸(Pydantic Literal+服务层_clean_kind)、无kind等值过滤NULL旧行不丢、head锚点五处+闸门0030、自造换靶A(kind NOT NULL→迁移红)靶B(剔formula→校验+默写红)各字节还原；测试文件名臆断记第 78 次缺陷 §7 第 63 条）**（P8-35 导入/录入 tab 化 + 说明提示词进产品已合并 PR #117 → main `064fe5a`**（2026-12-07，交付分支 `feat/p8-35-import-tabs`，基线 `7096ebd` 实取复核；**PR #117 → main `064fe5a`**；批量导入/家长手填真 Tabs；产品内可复制「使用说明+提示词 v4」（内嵌常量 + 模板逐字守卫）；data/audio 首启创建且不进备份包；后端改动仅 main.py 一处 mkdir + 备份断言测试；后端全量 1121 passed、前端 180/0、tsc 0、ruff 绿、守卫 25；CI api 6m45s/web 28s/transcribe 8s 全绿；审核方独立复验 test_backup_api 8/守卫2、后端越界红线 wengu-api/app 仅 main.py 且契约/迁移/校验器/模板/transcribe diff=0、手填提交逻辑不在 diff=零回归、自造换靶常量侧漂移一字→守卫红字节还原；详卡 D4 纯前端 vs 投单块 audio 一处后端口径矛盾记第 77 次缺陷 §7 第 62 条）**（P8-34 错题入库 list 已合并 PR #116 → main `3f118b6`**（2026-12-07，交付分支 `feat/p8-34-intake-unified-list`，基线 `7cf421b` 实取复核；**PR #116 → main `3f118b6`**；迁移 0029 给 `import_batches` 加 `entry_kind TEXT NULL`（表数仍 24、head=0029_import_entry_kind）；手填 manual / 导入 agent、NULL 旧行按 agent；drafts 列表加途径+时间范围；nav 双菜单并一「错题入库」+ /import 重定向；promote 与 /mistakes 与 SUPPORTED_CHANNELS 零改动；后端全量 1120 passed、前端 177/0、tsc 0、ruff 绿、守卫 25；CI api 4m32s/web 16s/transcribe 6s 全绿；审核方独立复验定向46+回归59、2闭环红=§7第32条污染双向复现、自造换靶NULL=agent与日期含当天各见红字节还原、备份sha逐字一致；必改清单写入面落点错+README止点臆断记第 75/76 次缺陷 §7 第 61 条）**（P8-19 课表按学期日期区间制已合并 PR #115 → main `e7d1c2e`**（2026-12-06，交付分支 `feat/p8-19-timetable-term-range`，基线 `70ddca7` 实取复核；**PR #115 → main `e7d1c2e`**；迁移 0028 重建 `timetable_slots`（date_start/date_end、period 1–16、UNIQUE 含 date_start、date_end>=date_start），表数仍 24、head=0028_timetable_term_range；list?date 生效学期 + copy 两模式 + 备份随表含新列；无 feature flag；后端全量 1116 passed、前端 174/0、tsc 0、ruff 绿、守卫 25；靶 1–7 各自见红）**（P8-22 套卷持久实体已合并 PR #114 → main `7f798c9`**（2026-12-06，交付分支 `feat/p8-22-paper-entity`，rebase 基线 `0722da8` 实取复核；**PR #114 → main `7f798c9`**；迁移 0027·D23=B/D33=A；papers 七字段不存题面·seed 重放·完成写 paper_completed 事件·孩子选套按学科·家长组卷入口·D33 两禁令；后端全量 1112 passed、前端 167/0、tsc 0、ruff 绿、守卫 25；靶 1–8 各自见红、rebase 补回 STATUS head 锚点）**（P8-24 番茄钟中断事件+tick可配+时长现算/服务端校验+分档配色已合并 PR #113 → main `da20db9`**（2026-12-06，交付分支 `feat/p8-24-pomodoro-interrupt`，基线 `36c3e20` 实取复核；**PR #113 → main `da20db9`**；D30=B 零迁移；abandon 写 `pomodoro_abandoned` 事件、actual_seconds 服务端现算 cap planned；complete 按 started_at 校验超差 409 不重算；中断率仅家长看板（D26=A）；tick {1,5,15,60} 默认 60 + 阈值 50/20 热加载；到点仅提示不自动提交；后端全量 1106 passed、前端 167/0、tsc 0、ruff 绿、守卫 25；靶 1–7 各自见红、靶 8 迁移 diff 空）**（P8-18 背诵到期队列单元优先排序已合并**（2026-12-06，交付分支 `feat/p8-18-due-unit-order`，基线 `fd6182a` 实取复核；**PR #112 → main `af1fff5`**；纯逻辑零迁移零数据变更；due.sort 键=unit 为空、unit 数值感知自然序、scheduled_next、id；is_due/排期零改动；后端全量 1098 passed、前端 163/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3/4 各自见红）**（P8-25 看板总—分可展开学科表已合并**（2026-12-06，交付分支 `feat/p8-25-dashboard-subject-table`，基线 `ebb0429` 实取复核；**PR #111 → main `bc6a32b`**；原卡「零后端改动」与「concepts 带 subject」前提互斥，经决策人 AskUserQuestion 裁定**允许最小后端补 subject**（services/api 视图各加一字段、复用同一 categories 查询、无新增聚合/参数）；学科区改可展开 Table；展开行按 subject 过滤现有 concepts；K3 三窗口零变动；后端全量 1097 passed、前端 163/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3 各自见红 + 后端 diff 门禁）**（P8-30 白名单入 API（eligible manifest 派生）已合并 PR #110 → main `af160c6`**（2026-12-06，squash；交付 `f12e9f5`；基线 `8fe025a`；CI 三 job 全绿 api 4m42s / web 32s / transcribe 7s，日志实取 api 1097 passed in 260.57s、web 160/0；审核方独立复验：24 文件无脏、模型/迁移/requirements 零碰 diff 0（零迁移）；eligible 从 derive_subject_manifest 派生（vocab_import_eligible=sources非空、local_seed_eligible=SOURCE_SEED∈sources、local_seed_subject_names 禁第二份清单）；四处硬编码全收编（LocalSeedPage/ParentPage/MEMORY_SUBJECTS/第四处 LOCAL_SUBJECTS loader+local_seed+export_topics_junior）；道法 canonical_subject 归并、科学纳入；前端 useEligibleSubjects；node --test 160/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 38 passed；换靶 local_seed_eligible SOURCE_SEED→SOURCE_LOCAL → 6 failed 判据有牙字节还原；漏第四处 LOCAL_SUBJECTS 记第 70 次缺陷 §7 第 56 条、白名单扩展追认；含后端改动零迁移；`local_seed_eligible`=manifest 含 SOURCE_SEED、`vocab_import_eligible`=sources 非空；LOCAL_SUBJECTS/MEMORY_SUBJECTS 两处后端硬清单同步收编；道法归并道德与法治、科学纳入；前端两处镜像改吃 API；后端全量 1097 passed、前端 160/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3/4 各自见红）**（P8-21 练习效果聚合（每知识点 + 每学科两维）已合并 PR #109 → main `341d905`**（2026-12-06，squash；交付 `94c58f3`；基线 `7cb2b68`；CI 三 job 全绿 api 4m43s / web 28s / transcribe 6s，日志实取 api 1095 passed in 257.62s、web 156/0；审核方独立复验：交付 commit 干净（无 .commit-msgs 临时补丁入库）、后端仅 practice.py+test_practice_stats_api.py 新建、模型/迁移零碰 diff 0；聚合公式 objective=system_quiz/manual、self_eval=student_self 含 fallback 单计、practice_records 单列不混两列（无 source 列）、覆盖率 visible_by_subject via grade_scope_condition（D20=B 作用域分母非全量）、D19 is_correct None 跳过、知识点键 quiz_topic_id→mistake 回退、全 select 只读；formula_fallback 既有归属坐实非臆断；node --test 156/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 1 passed；换靶 objective 漏 manual 不红发现测试覆盖小缺口（实现正确、客观列由 system_quiz 代表有牙）；卡面 D27 未预见 practice_records 无 source 记第 69 次缺陷 §7 第 55 条；含后端改动零迁移；每知识点+每学科两维聚合；D27=A 客观/自评分两列、D20=B 覆盖率分母=`grade_scope_condition()` 作用域内可见集、D19=A 未判行不入分母；formula_fallback 降级行 source=`student_self`+payload 标记归自评列；后端全量 1095 passed、前端 156/0、tsc 0、ruff 绿、守卫 25；靶 1/2/3 各自见红）**（P8-20 练习记录学科过滤 + 搜索已合并 PR #108 → main `d47c74d`**（2026-12-05，squash；交付 `22156e5`；基线 `7782311`；CI 三 job 全绿 api 6m6s / web 21s / transcribe 6s，日志实取 api 1094 passed in 339.31s、web 155/0；审核方独立复验：attempts/practice_records 无 subject 列、学科三路派生 coalesce(seed_subject[mistake→primary_topic→seed], bank_subject[problem_bank→subject]) seed 优先 bank 正确、换靶 coalesce 反序→test_attempts_subject_derivation_filter_and_search 红字节还原；attempts q 三源 _problem_text 内存对齐 total 筛后重算、practice q SQL ilike；未分科 COALESCE NULL 不丢行（D18=A）；presentation 连带 compact-sm 66→68 零删；node --test 155/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 8 passed；test_attempts_api.py 臆断存在记第 68 次缺陷 §7 第 54 条；含后端改动零迁移；attempts/practice 学科**三路 SQL 派生取先命中**（attempts：mistake→primary_topic→seed 优先于 problem_bank；practice：topic→seed 优先于 problem_bank；三路全空 None 显「未分科」**不丢行**）——scalar 子查询 + COALESCE 实现；attempts 的 q 按列表**实际展示口径**（题库正文→事件 payload 运行时题面→当前版本题干，经既有 `_problem_text` 内存对齐，total 按筛后重算）；practice 的 q SQL ilike 且通配符转义；前端两表各加「按学科筛选」Select（useSubjects）+ 关键词搜索（Enter/搜索）+ 学科列（未分科灰徽标）、导出含筛选；后端全量 1094（1092+2）、前端 155/0（154+1）、tsc 0、ruff 绿、守卫 25、presentation 连带 compact-sm 66→68（预纳入）；换靶 1/2/3/4 各自见红、DoD 三张 headless CDP 截图并入人工验收六单并一）；**P8-33 复习考核队列学科筛选已合并 PR #107 → main `42a5e4d`**（2026-12-05，squash；交付 `2cb67a0`；基线 `9e833ec`；CI 三 job 全绿 api 5m23s / web 19s / transcribe 7s，日志实取 api 1092 passed in 295.68s、web 154/0；审核方独立复验：Mistake 模型零碰 diff 0、migrations/requirements diff 0（零迁移派生不存列）；due_queue 删全局 SQL count 改 due_total=len(items) 筛后计 + items[:effective] 截断（due_total 与筛后一致、错配风险解决）、逐行 _resolve_subject 派生覆盖 self_eval/redo 无 quiz；端点 subject Query 透传、DueReviewItem view subject: str|None；前端 getDueReviews 加 subject query、ReviewPage 筛时另取未筛 globalDueTotal、goal 分母全局、removeDue 递减；node --test 154/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 test_reviews_api 16 passed；换靶筛方向 !=→== → test_due_subject_filter_derived_and_due_total 红字节还原；R2 subject 类型标注 str→str|None 记第 67 次缺陷 §7 第 52 条、到期查询全量取回派生筛记 §7 第 53 条架构边界非缺陷；含后端改动零迁移；`due_queue` 加 keyword-only `subject`、`DueReview.subject` 由 `_resolve_subject` 权威派生（self_eval/redo 无 quiz 也覆盖）、筛后 `due_total = len(筛后 items)` 重算（不再用无法 where subject 的 SQL count）；端点加 subject Query + `DueReviewItem.subject`；前端 `getDueReviews(today, subject)` + 「按学科筛选」Select（useSubjects），**进度分母仍全局**（筛选时另取未筛 due_total，实测「到期 1 道 / 今日任务 0/2」）；后端全量 1092（1091+1）、前端 154/0（151+3）、tsc 0、ruff 绿、守卫 25；换靶 1/2/3/5 各自见红（靶 4 只读证明）、DoD 两张 headless CDP 截图并入人工验收六单并一）；**P8-32 背诵 due 分科参数已合并 PR #106 → main `5ffd637`**（2026-12-05，squash；交付 `dedf554`；基线 `ed6a0b7`；CI 三 job 全绿 api 5m55s / web 29s / transcribe 6s，日志实取 api 1091 passed in 325.73s、web 151/0；审核方独立复验：后端改动面严格限于 due 端点+due_items+测试、list_recitations 零碰、migrations/requirements diff 0；due_items keyword-only subject + `if subject is not None and subject.strip(): stmt.where(RecitationItem.subject == subject.strip())` 等值+strip、due_total 筛后、遍历/状态逻辑不变（纯 SELECT 过滤不写库不改排期）；前端 getDueRecitations query + RecitationsPage dueSubject/Select/effect/空态双文案、goal 取全局 dashboard；node --test 151/0、tsc 0、ruff 全仓绿、守卫 25；后端定向 test_recitations_api 10 passed + 1 failed=test_dashboard_and_streak_include_recitation（main 对照坐实既有 config 污染非本票，CI 全量 1091 无红）；自造换靶过滤方向 ==→!= → test_due_subject_filter_counts_and_literals 红字节还原；纯筛选边界登记 §7 第 51 条非缺陷；无新审核方卡面缺陷（卡假设投单前已复核，施工与卡一致，未复现 R5 式臆断）；含后端改动零迁移；`get_due_recitations` 加 `subject` 查询参数（max_length 80）、`due_items` 按 `RecitationItem.subject` 等值过滤（due_total 按筛后计）、`list_recitations` 零碰；前端 `getDueRecitations(today, subject)` + 孩子页到期复习「按学科筛选」Select（useSubjects，纯筛选）；**边界**：进度 goal 仍取全局 `recitation_limit`（实测筛选后仍 0/5），due_total 显示筛后数；后端全量 1091（1090+1）、前端 151/0、tsc 0、ruff 绿、守卫 25；换靶 1/2/3 各自见红、DoD 两张 headless CDP 截图并入人工验收六单并一）；**P8-17 学科筛选控件落地（4 页·R5 按裁定收窄）已合并 PR #105 → main `2f67133`**（2026-12-05，squash；交付 `9294890`；基线 `68dcf1b`；CI 三 job 全绿 api 5m25s / web 23s / transcribe 7s，日志实取 api 1090 passed in 297.48s、web 150/0；审核方独立复验：零后端改动红线 wengu-api/migrations/requirements diff 0、R1 BankPage handSubjectFilter→CategoryPicker subject 接线且 createBankItem payload 不含 subject 仍 topic_id、R2 MistakesPage writeSubject URL 真源、R3 SchedulePage visibleSlots/visibleEvents 派生不改数据、R4 ReviewCalendarPage bySubject 派生 done 照实不筛、categoryPicker.test 透传普查 5→7 连带、presentation 零变动、node --test 150/0、tsc 0、ruff 全仓绿、守卫 25、审核方自造换靶接线改 undefined→R1 红/渲染绕派生→R3 红字节还原；R5 前提失实记第 65 次缺陷 §7 第 49 条、categoryPicker 漏预记第 66 次缺陷 §7 第 50 条、三处裁定经决策人 AskUserQuestion 施工方直接通道审核方追认；纯前端零后端改动零迁移；R1 BankPage 手填「学科（筛选考点）」Select→CategoryPicker `subject`（纯筛选，入库 payload 无 subject、仍 topic_id）；R2 MistakesPage「按学科筛选」Select 以 URL 为真源（writeSubject）+ 主考点同步收窄 + 学科徽标并存；R3 SchedulePage 学科筛选同时收窄 slots/events 展示；R4 ReviewCalendarPage 学科筛选收窄 planned/events 与格内计数；**R5 复习队列筛选按盘上收窄不做**——`DueReviewItem` 无 subject 字段（卡面引用的 types.ts:184 实为 QuizQuestionView），经决策人 AskUserQuestion 裁定另登记 **P8-33**（含后端 subject）；`ReviewCalendarDone` 同样无 subject，done 照实不筛；presentation 分布**零变动**；P8-3 接线普查随 MistakesPage 转传机械连带（8 实例、透传 7）；后端全量 1090、前端 150/0、tsc 0、ruff 绿、守卫 25；换靶 1/1b/2/3/4/5 各自见红、DoD 四张 headless CDP 截图并入人工验收六单并一）；**P8-14 悬浮操作区（操作列 sticky）+ 番茄钟全局浮层已合并 PR #104 → main `97cea32`**（2026-12-05，squash；交付 `3f37f3b`；基线 `53e548b`；CI 三 job 全绿 api 3m54s / web 32s / transcribe 16s，日志实取 api 1090 passed in 214.97s、web 146/0；审核方独立复验：零后端改动红线 wengu-api/migrations/requirements 零命中、AppLayout Affix 全局番茄钟+ReviewPage 移除局部挂载含 mistakeId、各列表页 STICKY_OPERATION 只操作列禁整条头部、stickyPomodoro.test 双向断言、test_subject_source/presentation 预先纳入零连带核验成立、node --test 146/0、tsc 0、ruff 全仓绿、守卫 25、换靶整条头部 Thead 加 style→test1 禁整条头部红字节还原；D11=A 全局化已知边界 mistake_id 不关联首题 + ReviewPage 统计刷新延迟登记 §7 第 48 条非缺陷；第 64 次固化教训本票生效未再漏预；纯前端零后端改动零迁移；五个已表格化列表页（Bank/Mistakes/Records×2/Intake/Parent×2）操作列 `position: sticky; right: 0`（D10=A 只操作区、非整条头部，运行态计算样式实测 `sticky/0px`）；PomodoroTimer 自 ReviewPage 局部挂载迁至 AppLayout 全局 `Affix` 浮层（D11=A，可展开/收起、任何页可开；ReviewPage 零残留；跨页进行中轮次经 active 端点保持，运行态实测「开始专注→切看板→仍计时」）；presentation 分布表连带（sm155→156、compact-xs2→3，预先纳入）；四个既有列头测试的 Td 计数随 sticky 属性机械连带；**大字档 × sticky 挤压并入人工验收（D10=A 明示，不列靶）**；后端全量 1090、前端 146/0、tsc 0、ruff 绿、守卫 25；换靶 2–5 各自见红、靶 1/6 零 diff 证明；DoD7 三张 headless CDP 截图并入人工验收六单并一）；**P8-13 家长维护归位（背诵手填/灌库/组卷迁 ParentPage）已合并 PR #103 → main `d8b19ae`**（2026-12-05，squash；交付 `0702e48`；基线 `d5d400f`；CI 三 job 全绿 api 5m4s / web 24s / transcribe 6s，日志实取 api 1090 passed in 277.38s、web 143/0；审核方独立复验：后端 app/ 零命中门禁不变、迁移完整性双向（RecitationsPage 维护函数零命中+复习保留、ParentPage 三区 unlocked 门控+RecitationMaintenance 承接+SeedVocabPanel 随迁）、test_subject_source 映射 RecitationsPage[66]→ParentPage[56] 内容未变守卫25绿、parentPage.test 定义形态+双向不重复断言、node --test 143/0、tsc 0、ruff 全仓绿、守卫 25、换靶定义改名→迁入完整+不重复双红字节还原；4866 误列迁移记第 63 次缺陷 §7 第 46 条、白名单连续第二票漏预 test_subject_source 记第 64 次缺陷 §7 第 47 条；纯前端 UI 搬迁零迁移、后端门禁零改动（除白名单裁定 1 处守卫映射）；ParentPage 三区（背诵维护/默写卷/练习记录清理，unlocked 三元式门控内）承接 addItem/runImport/候选抽词/条目状态/组卷/回录全链；RecitationsPage 仅留到期复习自评卡片流（A 形态护栏）；presentation 分布表零变动、SimpleGrid 落点 RecitationsPage→ParentPage（预先纳入）；**白名单 9→10 裁定**（test_subject_source 数组映射随迁 RecitationsPage→ParentPage、行号 56，经决策人 AskUserQuestion 裁定、待审核方确认入留痕，§7 第 32 条）；TICKETS 4866 已在出卡提交 `d5d400f` 纠正（P8-13/14 移出含迁移列表）；后端全量 1090、前端 143/0、tsc 0、ruff 绿、守卫 25；换靶 1–4 各自见红；DoD9 五张 headless CDP 截图并入人工验收六单并一）；**P8-12 背诵列表（P1）+ 默写卷按学科（P8）落地已合并 PR #102 → main `cbeebbc`**（2026-12-05，squash；交付 `0fdf181`；基线 `b3b5ac4`；CI 三 job 全绿 api 5m42s / web 25s / transcribe 8s，日志实取 api 1090 passed in 315.21s、web 142/0；审核方独立复验：后端改动面仅 recitations/dictation+3 测试、migrations/requirements 零碰、presentation 零变动核验成立、后端 sheets subject 双 stmt total 正确零迁移、activePool 组卷池独立供给防分页毁组卷、到期复习卡片流保留 A 护栏、学科复用 useSubjects 计数2、node --test 142/0、tsc 0、ruff 全仓绿、守卫 25、test_recitations+test_dictation 29 passed、换靶删 subject 与自评 forgot 改坏各红字节还原；test_dashboard 红=本机 config 污染非缺陷 CI 全量 1090 坐实；卡面白名单漏预 test_subject_source 连带记第 62 次缺陷 §7 第 45 条；含后端改动零迁移；后端 `list_dictation_sheets`+`list_sheets` 加 subject 等值过滤 + 两测试文件用例；前端背诵条目表 `PAGE_SIZE=20`+Pagination+学科筛选（useSubjects 复用）、默写卷区学科筛选、**到期复习卡片流与记得/没记住自评原样保留（A 形态）**、已选态清空沿用、空态双态；**白名单 12 + 1 裁定**（presentation.test 预先纳入但**零变动**；`test_subject_source.py` 行号机械连带 65→66，经决策人 AskUserQuestion 裁定、待审核方确认入留痕，§7 第 32 条）；后端全量 1090、前端 142/0、tsc 0、ruff 绿、守卫 25；换靶 1–7 各自见红；DoD10 十张 headless CDP 截图并入人工验收六单并一）；**P8-11 错题本（N1）+ 练习记录（S3）列表化落地已合并 PR #101 → main `61c3cab`**（2026-12-05，squash；交付 `af41cc1`；基线 `7780081`；CI 三 job 全绿 api 4m49s / web 16s / transcribe 9s，日志实取 api 1088 passed in 264.06s、web 136/0；审核方独立复验：零后端改动红线 wengu-api/migrations/requirements/print.css/PrintMistakesPage 零命中、范围 9 文件=白名单8+presentation 裁定扩面、N1 表格列头6列+CSV BOM/CRLF+limit200拉全量+PII+保留导出打印、S3 attempts5列不摆作答空列+practice6列含作答+Td计数11+双导出计数2+未判态结构正则 null 分支内、node --test 136/0、tsc 0、ruff 全仓绿、守卫 25、换靶 attempts 加作答列红字节还原；白名单 8→9 扩面审核方追认入留痕 §7 第 44 条渠道纪律第五例；纯前端零后端改动零迁移；N1 卡片→表格（六列头 `LIST_COLUMNS`）+ 新增「导出当前筛选全部」CSV（BOM/CRLF）+ PII 提醒，**保留「导出打印」PDF 跳转两按钮并存**；S3 attempts（五列，**不摆作答空列**，保留「作答不入库」说明）/practice（六列含作答）双列表各加 CSV 导出+PII；未判态 `CorrectnessBadge` null→「未判」回归、answer_text null 不摆空列；`PAGE_SIZE=20`+Pagination 保持；空态双态；**白名单 8→9 裁定**（presentation 分布表机械连带 sm148→155/sub103→100/compact-sm63→66/md7→9，经决策人 AskUserQuestion 裁定、待审核方确认入留痕，§7 第 32 条）；后端全量 1088 不变、前端 136/0、tsc 0、ruff 绿、守卫 25；换靶 1–6 各自见红、DoD9 七张 headless CDP 截图并入人工验收六单并一）；**P8-10 核对列表（M2/IntakePage）落地 + 后端补 subject/q 已合并 PR #100 → main `7aa15c8`**（2026-12-05，squash；交付 `5630e53`；基线 `2da5610`；CI 三 job 全绿 api 4m23s / web 27s / transcribe 7s，日志实取 api 1088 passed in 242.76s、web 126/0；审核方独立复验：范围 12 文件=白名单11+presentation 裁定扩面、后端 json_extract subject 等值+problem_text ilike 通配符转义 SQL 层 total/offset 正确 test_intake_api 16 passed、前端 subject/q 函数体内贯通+IntakePage A 双层（表格5列头+展开三列并排回显保留+PAGE_SIZE=20+Pagination+筛选+空态双态）、intakePage.test 三列回显恰3span 特异性断言、node --test 126/0、tsc 0、ruff 全仓绿、守卫 25、换靶错答label与subject错key各红字节还原；白名单 11→12 扩面审核方追认入留痕、规范§2.5 Pagination 失实记第 60 次缺陷 §7 第 42 条、卡面⑤测试文件失实记第 61 次缺陷 §7 第 43 条；含后端改动零迁移；后端 `list_intake_drafts`+`list_drafts` 加 `subject`（normalized 等值）与 `q`（normalized.problem_text ilike、通配符转义，json_extract 只读不动存储）+ 集成用例；前端 A 双层（表格队列 5 列头 + 点行展开保留 题目｜错答｜正答 三列并排回显）、`PAGE_SIZE=20` + 补 Pagination、学科筛选 + 关键词搜索（与 CategoryPicker 考点筛选并存）、空态双态；**白名单 11→12 裁定**（presentation 分布表机械连带 sm145→148/xs27→28/compact-sm60→63，经决策人 AskUserQuestion 裁定、待审核方确认入留痕，§7 第 32 条）；规范 §2.5 IntakePage 行纠正；后端全量 1088、前端 126/0、tsc 0、ruff 绿、守卫 25；换靶 1–7 各自见红；DoD9 五张 headless CDP 截图并入人工验收六单并一）；**P8-9 题库列表（H1/BankPage）落地 + 后端补 q 关键词已合并 PR #99 → main `7434396`**（2026-12-04，squash；交付 `ccb633b`；基线 `21191cc`；CI 三 job 全绿 api 5m55s / web 28s / transcribe 8s，日志实取 api 1087 passed in 329.06s、web 121/0；审核方独立复验：范围 10 文件=白名单9+presentation 裁定扩面、施工疏漏本地/远端 main 均 21191cc 未污染、后端 q 转义 AND 并存 test_bank_api 5 passed、前端 q 贯通+列表化七要素、显示内容零删、node --test 121/0、tsc 0、ruff 全仓绿、守卫 25、换靶 q 错 key 与 PAGE_SIZE 改 50 各红字节还原；白名单 9→10 扩面审核方追认入留痕、卡面⑤导出先例失实记第 59 次缺陷 §7 第 41 条；含后端改动零迁移；后端 `list_bank_items` 加 `q`（problem_text ilike、通配符转义、与 status/topic_id AND 并存）+ 集成用例 q 命中/不命中/组合；前端 `BankItemFilters.q` + BankPage 列表化（`LIST_COLUMNS` 七列头、`PAGE_SIZE=20` 字面 + Pagination、题目关键词搜索框与考点筛选并存、导出当前筛选全部 CSV(BOM/CRLF) + PII 提醒与 BackupPage:125 同口径、空态双态）；**白名单 9→10 裁定**（presentation.test 分布表机械连带更新 sm141→145/sub106→103/xs24→27/compact-sm57→60，经决策人 AskUserQuestion 裁定、待审核方确认入留痕，§7 第 32 条）；后端全量 1086+1、前端 121/0、tsc 0、ruff 绿、守卫 25；换靶 1–7 各自见红、DoD9 四张 headless CDP 截图并入人工验收六单并一）；**P8-8 列表规范设计票已合并 PR #98 → main `c8438c2`**（2026-12-04，squash；交付 `b4fa84d`；基线 `790cc6c`；CI 三 job 全绿 api 6m0s / web 21s / transcribe 6s，日志实取 api 1086 passed in 329.24s、web 116/0；审核方独立复验：范围 5 文件白名单、后端/迁移/依赖/src/typography 零碰、node --test 116/0、tsc 0、ruff 全仓绿、守卫 25、规范文档七维度+两坑+D07/D08+六页清单实读准确；§四-1 坐实规划 G5「五处已在」失实记第 58 次缺陷；纯文档零代码零迁移零后端改动；新增 `docs/frontend-list-spec.md`——七维度（列头/行高/操作列 sticky 只操作区 D10=A/空态/分页 D08=C 统一 20 每页/已选反馈/未判态）各含应然值+现状差异+落地票验法，两坑（answer_text 恒 NULL、is_correct 可 NULL）显式，六页覆盖清单 H1/M2/N1/P1/P8/S3 实读矩阵（盘上备注：H1 缺 q、M2 缺 subject/q 后端参数，归落地票），三页导出 PII 提醒与 BackupPage:125 同口径，落地 6 票拆分建议（P8-9…12+P8-13+P8-14）；后端 1086、前端 116/0、tsc 0、ruff 绿、EOL 6+docs 13 不受牵连）；**P8-31 大字档字号随 scale 放大修复已合并 PR #97 → main `852e689`**（2026-12-04，squash；交付 `ebccb79`；基线 `e29d8a6`；CI 三 job 全绿 api 6m24s / web 28s / transcribe 7s，日志实取 api 1086 passed in 354.28s、web 116/0；审核方独立复验：node --test 116/0、tsc 0、ruff 全仓绿、守卫 25、换靶裸px/calc不含scale各红字节还原、运行时 CDP 探针独立跑 normal 13/16/18/14/20/24+computedScale=1、large ×1.25 六档比值1.25；纯前端零迁移零后端改动；fontSizes 六档改 `calc(px * var(--mantine-scale))`，正常档逐档 13/16/18/14/20/24px 不变、大字档逐项 ×1.25（CDP 探针实取，真实 Text 16→20px），静态守卫改版（钉 calc 形态逐档字面 + 禁裸 px），三处自述对齐（theme 注释/typography.md/CHANGELOG 勘误注）；前端 116/0、tsc 0、后端全量 1086 不变、换靶 1/2 静态各红 + 3/4 运行时红演示、靶 5 零改动面 diff；**§7 第 39 条盘上已存在**（`e29d8a6` 落盘，任务 D 该项无需重复添加）；DoD8 探针前后截图并入人工验收六单并一）；**P8-6 导航命名三改 + 家长组加「设置」+ 家长区页壳与清空按钮落位已合并 PR #96 → main `0ab9e8d`**（squash；交付 `2602e6e` + 审核方折入 `1e2e4ca`（recordsPage.test.ts 末行换行，前端 116/0 与守卫 25 复跑无回归）；基线 `2250df2`；CI 三 job 全绿 api 5m41s / web 22s / transcribe 7s，日志本体实取 api **1086 passed in 315.44s**、web **116 tests / 0 fail** + tsc + vite build ✓；纯前端零迁移零后端改动；NAV 12→14（9 孩子 + 5 家长：/setup「设置」/parent「家长区」追加），三改 label（错题导入/错题入库核对/自建知识点），新路由 `/parent` + ParentPage 页壳（未解锁提示不渲染操作区，清空链路自 RecordsPage 整体迁移，RecordsPage 回归纯展示），分布表实取重钉 sm141/xs24 总数 347，前端 116/0、tsc 0、后端全量 1086 不变、换靶 1/2/3/4a/4b/5 各单独见红、DoD8 五张 headless CDP 截图（scratch 隔离实例）并入人工验收六单并一；**第 56 次审核方卡面缺陷**（卡面⑥ head 写静态 SHA 未随落盘提交更新、③路由计数含 `<Routes>` 包裹口径）与**施工方交付报告数字精度缺陷三处**（不存在的 commit `6a25a6`、diffstat +244/−79 实为 +235/−89、聊天口径「sub 24→34」实为 sub 106 不变）登 §7 第 38 条；审核方独立复验：前端 116/0、tsc 0、ruff（venv pinned）绿、守卫 25、分布表独立重算吻合（基线对照仅 sm+2、零删 UI）、换靶 5 枚新靶（家长组顺序互换/孩子组 label 漂移/锁定提示摘除/路由摘除/档位漂移）各自见红后字节还原、截图 3/5 目检、生产库 attempts=5/practice=0 只读核对确认 scratch 隔离属实）；**P8-5 破坏性端点门禁已合并 PR #95 → main `b385a8a`**（squash；交付 `c4bb175` + 审核方折入 `ea5ea3b`；零迁移；三 DELETE 挂 require_parent、/api/attempts 清空端点删除（表与数据未动）、RecordsPage 清空按钮挂 unlocked 门控（过渡态，完整落位 P8-6）、新守卫普查挂禁∪白名单；**第 55 次审核方卡面缺陷**（405 未实读 + 连带判定失准）与 recordsPage 断言漏口折入补强登 §7 第 36 条；image 删除端点裁定留孩子区；CI 三 job 全绿 api 5m59s / web 21s / transcribe 8s；全量 1086、前端 113/0；换靶四枚三红一漏口；DoD8 三张截图并入人工验收**六单并一**）；**P8-4 排版规范表 + 基准字号 + 大字档 1.25 + 绝对 px 清零 + 普查守卫改版已合并 PR #94 → main `366da20c`**（squash；交付 `956e2c5` + 审核方折入 `a3d7427`；纯前端零迁移零后端改动；theme.fontSizes xs13/sm16/md18/lg20/xl24 + sub14 说明档一处生效全站、大字档 1.25、屏显绝对 px 三处清零改 rem（打印域豁免）、341 总数断言改版为各档分布字面表、compact-xs 18 处审计 16 改 2 保留、题干显式 md、`docs/frontend-typography.md` 七档规范表；**第 54 次审核方卡面缺陷**（R6 波及约 24 文件超必改清单枚举——必改清单漏连带第五次复发）记 §7 第 35 条；CI 三 job 全绿 api 5m00s / web 26s / transcribe 8s；前端 112/0、tsc 0、换靶两枚新靶各自见红后字节还原；DoD9 六张截图并入人工验收）；**P8-3 CategoryPicker 一次修全站已合并 PR #93 → main `03c3ffac`**（squash；交付 `88c836f` + 审核方折入 `66f73ab`；纯前端零迁移零后端改动；接线「7/1」随盘上裁定收窄为「5/3」（BankPage 手填/详情的 subject 由后端按考点回填、无绑定约束，假收窄——**第 53 次审核方卡面缺陷**记 §7 第 35 条）；副标题 topicLabel 纯函数（10–16 册后缀 / 文本透传）、limit 50、空态双态；CI 三 job 全绿 api 6m07s / web 22s / transcribe 9s；前端 109/0、tsc 0、换靶两枚新靶各自见红后字节还原；DoD8 五张截图并入人工验收**四单并一**）；**P8-2 前端学科收编 5 处通用清单已合并 PR #91 → main `a6c8106`**（squash；交付 `aa9198f` + 审核方折入 `a3d7427`；零迁移零后端改动；R2「TSV 补第 10 科」与 R1「7 处」两口径随盘上裁定收窄、审核方已复核追认（§7 第 33 条，第 51 次卡面缺陷记审核方）；CI 三 job 全绿 api 5m49s / web 19s / transcribe 9s；**推送/合并期间 DevSidecar 对 git-over-HTTPS 通道持续 TLS 故障，分支推送与 main 同步改走 SSH 别名 `github-beiyunanpeng`，API/PR 通道正常**；DoD5 真机截图转人工验收与 P7-1 十三项并单）；**P8-1 学科清单单一真源·后端已合并 PR #90 → main `89db54f`**（squash；交付 `46c4fdd`；零迁移零新依赖零前端改动；R2 严格校验连带修 5 个既有测试补 seed——该裁定由决策人经施工方 AskUserQuestion 直接做出、审核方未在环，内容经审核方验收追认，**渠道纪律登 §7 第 32 条**；**第 48 / 49 / 50 次审核方卡面缺陷同族三连登 §7 第 32 条**；本机 `data/app-config.json` 试用残留污染测试基线经双向复现确认为 main 既有问题，同条登记）；**P5-23 部署指引禁令扫描面扩到 agent-ops.md 与 DEPLOY.md 已合并 PR #89 → main `1890a4f`**（squash；交付 `89957c3` + 审核方 R2 空档自证折入 `84042e7`；纯守卫 + 治理留痕，零生产代码/迁移/新依赖/前端；**第 46 / 47 次审核方缺陷与"自证天花板"定性登 §7 第 31 条**）；**P5-22 发布现状对账 + 守卫改为自派生已合并 PR #88 → main `0efacdfe`**（squash；交付 `6dbb5a2` + 审核方事实修正折入 `18c7756`；覆盖面外留账与**第 45 次卡面缺陷**登 §7 第 30 条及交付区新条）；**v0.9.0 已定版发布：annotated tag `v0.9.0` → `d4f2dd8` 指向 commit `94b9a45`**（CHANGELOG 定版小节已补，发布纪律见 §7 第 29 条；GitHub Release 已发布 2026-12-02，id `465662934`，发布动作逐次授权）；2026-12-01 批次：**P4-7 部署脚本假失败根治已合并 PR #87 → main `762f6fb`**（squash，交付 `9a883e1`；守卫覆盖面外留账登 §7 第 28 条，**真机验收已于同日结案**）；**P7-1 界面呈现适配已合并 PR #86 → main `c69e6be`**（squash；交付 `9bc23fa` + 审核方漏口折入 `ee95859`；**真机人工验收 13 项欠账保留**，登 §7 第 27 条）；**P5-21 部署文档对账与守卫加固已合并 PR #85 → main `d0e8330`**；P6-7 只读词表详情端点与背诵页展开卡已合并 PR #84 → main `69af37f`**；P4-2 Windows 原生单进程部署已合并 PR #83 → main `61de803`，PowerShell 脚本人工验收欠账已于 2026-12-01 结案（见 §7 第 24 条括注；原生单进程 P6-6 按钮/预览 UI 回验仍留试用窗口）；P6-6 背诵页灌库入口与只读预览已合并 PR #82 → main `848cb3d`，界面人工验收转 12-01 试用首日执行；P6-5 家长灌库触发端点已合并 PR #81 → main `c23480c`；P6-4 课标词表灌库服务已合并 PR #80 → main `cdf90fe`，Phase 6 背单词数据层收官；P6-3 已合并 PR #79 → `a46b4a8`，P6-1 已合并 PR #78 → `118c7e8`，P5-20 已合并 PR #77 → `da2a718`，P6-2 已合并 PR #76 → `10f731b`）
> 基线：发布标签点 `v0.9.0`（tag 对象 `d4f2dd8`）→ commit `94b9a45`；main 在其后只追加治理文档提交，本行不再逐个记录这些 SHA（避免自漂），逐笔见 `git log`；P8-30 / PR #110 → `af160c6`、P8-21 / PR #109 → `341d905`、P8-20 / PR #108 → `d47c74d`、P8-33 / PR #107 → `42a5e4d`、P8-32 / PR #106 → `5ffd637`、P8-17 / PR #105 → `2f67133`、P8-14 / PR #104 → `97cea32`、P8-13 / PR #103 → `d8b19ae`、P8-12 / PR #102 → `cbeebbc`、P8-11 / PR #101 → `61c3cab`、P8-10 / PR #100 → `7aa15c8`、P8-9 / PR #99 → `7434396`、P8-8 / PR #98 → `c8438c2`、P8-31 / PR #97 → `852e689`、P8-6 / PR #96 → `0ab9e8d`、P8-5 / PR #95 → `b385a8a`、P8-4 / PR #94 → `366da20c`、P8-3 / PR #93 → `03c3ffac`、P8-7 / PR #92 → `65b3157`、P8-2 / PR #91 → `a6c8106`、P8-1 / PR #90 → `89db54f`、P5-22 / PR #88 → `0efacdfe`、P4-7 / PR #87 → `762f6fb`、P7-1 / PR #86 → `c69e6be`、P5-21 / PR #85 → `d0e8330`、P6-7 / PR #84 → `69af37f`、P4-2 / PR #83 → `61de803`、P6-6 / PR #82 → `848cb3d`、P6-5 / PR #81 → `c23480c`、P6-4 / PR #80 → `cdf90fe`、P6-3 / PR #79 → `a46b4a8`、P6-1 / PR #78 → `118c7e8`、P5-20 / PR #77 → `da2a718`、P6-2 / PR #76 → `10f731b`、P5-19 / PR #75 → `e951e80`、P3-5 / PR #74 → `1478476` 已合并；现行已发布标签为 `v0.9.0` → `94b9a45`（tag 对象 `d4f2dd8`）
> 全量测试：**1086 passed**（2026-12-04 P8-6 合并后：后端零改动，CI api 日志实取 1086 passed in 315.44s，前端 **116/0**（113 + nav 1 + recordsPage 2）、tsc 0、wengu-web 76 文件 CR 普查 0；P8-5 合并后：1084 − 1（attempts 清空端点用例随退役删除）+ 3（test_destructive_endpoints 新守卫）；审核方分块实跑闭合 unit 745 + integration/e2e 341，3 红均已知定性（2 eol 环境 + 1 harness 受害，覆盖外补跑绿）；前端 `node --test` **113/0**（P8-4 后 112 + P8-5 recordsPage 1）、tsc 0、CR 普查 branch tree 387/0；P8-4 合并后：后端 1084 不变（纯前端）、前端 112/0、tsc 0、CR 普查 385/0；P8-3 合并后后端口径不变——本票纯前端、后端 diff 实取 0 行；前端 `node --test` **109/0**（99 + 10）、tsc 0、接线普查 8 实例 5 传 3 不传钉死；P8-7 验收：审核方分块实跑闭合 unit 742 + integration/e2e 342，3 红均定性——2 个 eol git-subprocess 环境性假红 + 1 个 harness 已知用例，覆盖外补跑均绿；CR 普查 branch tree **380 文件违规 0**；ruff 全仓绿；前端 `node --test` **99/0**（94 + 5）、守卫文件 5/5、`test_docs_current_state` 13 passed；此前 P8-2 合并后 1079（本票后端零改动、仅守卫断言翻转，前端 94/0，CR 普查 377/0）；P8-1 验收：施工方全量 649.55s = 1073 + 6；审核方复跑 1077 + 2，两败为 `WENGU_APP_CONFIG` 全局覆盖恰好打破"测配置路径解析本身"的两条用例、去覆盖后定向批跑消失，算术闭合；`ruff check --no-cache .` 全仓绿；前端 92/0；EOL 6 passed；head `0026_recitation_source`、23 表不变）；此前 1061 passed in 486.20s（2026-12-01，P5-21 开工基线 1057 + 新增 4；前端沿用 P6-7 **75 tests / 0 fail**，本票零前端改动）；PR #85 CI 三 job 全绿 api 5m1s；审核方实跑的 `654c809` 与合并树 `d0e8330` tree 同为 `594c253`，即合并后 main 复跑同数（审核方分三批实跑 733 + 319 + 9 = 1061、collect 恰 1061）；P5-21 十个文档变异靶 + 两处旧洞探针全部 RED→GREEN / 旧洞放行→新守卫红，字节还原 SHA-256 一致；审核方另 5 探针换靶（其中两条我方预期错误已如实记，见交付区复验条）；P6-7 人工验收证据见其交付条；P6-6 渲染层与 P4-2 PowerShell/原生 UI 人工验收欠账继续保留（2026-12-01 括注：其中 P4-2 **脚本**人工验收已结案，见 §7 第 24 条括注；P6-6 渲染层界面人工验收仍留试用窗口）；P7-1 已合并（2026-12-01，PR #86 → `c69e6be`）：后端零改动，审核方 `--collect-only` 实取仍 **1061 collected**（施工方全量 591.08s）、前端 **92 tests / 0 fail**（P6-7 基线 75 + 新增 17，含折入的 `toPresentationMode` 优先级守卫）、PR #86 CI 三 job 全绿（api 5m41s / web 15s / transcribe 11s）、施工方 13 探针全 RED→GREEN；审核方另 5 探针换靶——4 红、**1 绿**（`toPresentationMode` 优先级翻转不响），该漏口已折入 `ee95859` 后重跑同靶变红；合并树与分支树同为 `98499ea`，远端分支已删并 `ls-remote` 复核；人工验收截图 17 张存仓库外 `p71-shots/`，**系 headless + CDP 模拟视口，真机 13 项未结**；P4-7 已合并（2026-12-01，PR #87 → `762f6fb`）：审核方实取 collect **1069**（1061 基线 + 新增 8）、静态守卫 **8 passed**、文档守卫 **16 passed**、前端零改动仍 **92/0**；施工方全量 **1069 passed in 512.04s**、Ruff 全仓绿、14 靶全 RED→GREEN（字节还原 SHA-256 一致）、迁移/EOL/文档当前态/部署脚本静态守卫合计 **23 passed**（9 + 6 + 8）；PR #87 CI 三 job 全绿（api 5m43s / web 24s / transcribe 13s）；审核方 3 探针换靶——2 红、**1 绿（deploy 新增裸 `git fetch origin` 不响 = 守卫覆盖面外）**，已登 §7 第 28 条；合并树与分支树同为 `e0421314`，远端分支已删并 `ls-remote` 复核；**P5-23 已合并**（2026-12-02，PR #89 → `1890a4f`）：守卫文件 12 → **13 passed**（实取）、全量 `pytest -q` = **1073**（开工基线 1072 + 新增 1）、`ruff check --no-cache .` 全仓绿、静态守卫 8 + EOL 6 不受牵连、前端零改动 `node --test` **92/0**、四份部署指引正文零改动、零迁移（head `0026_recitation_source`、23 表）；PR #89 CI 三 job 全绿（api 5m46s / web 19s / transcribe 7s）；审核方 4 探针换靶——两条禁令整段删掉 红、只注释一条禁令 红、缩进破坏 红（收集期语法错）、**把自证块本身删掉 绿**（定性为源码级自证的固有天花板，非返工点，见 §7 第 31 条）；合并树与分支树同为 `c4c9dd1`，远端分支已删并 `ls-remote` 复核
> `ruff check --no-cache .` 全仓绿；`wengu-api/tests/unit/test_repo_eol.py` **6 passed**；迁移/EOL/文档当前态守卫合计 **39 passed**；P5-21 改动文件 LF / UTF-8 / 无 BOM；P7-1 改动文件同样 LF / UTF-8 / 无 BOM（审核方全仓普查 **371 个跟踪文本文件 CR 违规 0**，只豁免钉死 TSV；`test_repo_eol.py` 里两个走 git subprocess 的用例在审核方沙箱因 `dubious ownership` 失败，属环境性，已用普查替代取证；`test_docs_current_state.py` 审核方实跑 **9 passed**）；P6-6 渲染层与 P4-2 原生单进程 **UI** 人工验收均未完成（P4-2 **脚本**部分已于 2026-12-01 结案，见 §7 第 24 条括注），**P7-1 真机人工验收同样未结**；P4-7 两份 `.ps1` 保持 UTF-8 带 BOM + CR=0，新增守卫 `test_deploy_scripts_static.py` LF / UTF-8 / 无 BOM
> Alembic head：`0032_parent_reports`（P9-3 新增 parent_reports 表，业务表 24→25）；业务表 **25 张**（当前态由 `wengu-api/tests/unit/test_docs_current_state.py` 字面守卫钉住）

本文件是**状态快照**，不替代以下事实源；冲突时以它们为准：

- 计划与验收标准：[`TICKETS.md`](../TICKETS.md)
- 逐项交付记录与实测证据：[`CHANGELOG.md`](../CHANGELOG.md)
- 设计与硬约束：[`docs/specs/architecture/StudyDesk-设计说明文档-v2.md`](./specs/architecture/StudyDesk-设计说明文档-v2.md)（v2.5，§16 为准）、[`AGENTS.md`](../AGENTS.md)
- 代码与提交：`git log`

---

## 1. 结论摘要

- **v2.5 零模型内核已完成**：wengu 后端不再调用任何云端 VLM/OCR/文本模型；真实作业的
  识别、批改、讲解全部移到系统外（卷面红笔 + 外部 agent 转录）。
- **入本链路**：外部 agent 整页拍 → 按 `docs/templates/` 版本化模板转录 → `data/inbox/`
  监听导入 → `ingestion_drafts` → **核对页人工确认** → 错题 + 首次复习排期。
  正答（`standard_answer`）必填，任一字段含 `〔?〕` 拒转正；主考点/错答可空。
- **系统内唯一判分场景 = 自造同类题考核**：`judgeAnswer` 确定性归一化 + 题库 `verify`
  AST 沙箱；到期三态 `quiz` / `self_eval` / `redo`；家长可手动组卷，固定 seed 可重放。
- **P1-12 删除票已交付**：视觉栈、gateway、provider 抽象、讲解服务、HTTP 模型判分端点、
  `model_runs` / `ai_jobs`（迁移 0013）、`llm_prompts/`、旧链路脚本与测试、前端旧三页
  全部退役；保留 intake / grading 确认服务 / judge / bank / quiz / review / inbox。
- **P3-1 家长录题已交付**：家长拍空白真题 → 外部 agent 按
  `docs/templates/doubao_bank_transcribe_v1.md` 转录 → `data/inbox/` 按 channel 分派进
  `bank_drafts` → 家长「题库审核」页逐条确认 → SQLite `problem_bank`（**不写 seed JSON**）；
  手填表单兜底。**红线：模型不得自行解题生成答案**，`answer` 只从卷面/答案册转录，
  否则留空由家长补填，缺答案拒入库。入库统一过长度/枚举/choice key/topic 存在性校验 +
  AST `verify` 沙箱（非法表达式、`__import__`、赋值、属性访问、纯数值矛盾全拒），
  固定标 `unaudited=true` / `blind_verified=false`。四个端点全挂 `require_parent`，
  孩子区导航不可见；迁移 `0016`（可逆）。
- **P3-1b 家长题接入检索池已交付**：审核入库的 `problem_bank` 题现在与 seed 题库合并为
  运行时题池，**参与到期考核与手动组卷**；seed 索引仍只读、家长题只存 SQLite。
  approve/手填提交后清缓存，下一条到期任务即见新题；统计从合并题集重算，
  `coverage`/`thin`/`bank_gap` 随池更新。`BankPick.pool_ids` 随池增长，旧记录在新池下
  `replay` 显式抛 `BankReplayError`（绝不静默换题），旧记录仍可用只读 seed 池复现。
- **P3-8 家长自建章级 seed 已交付**：语文/化学不再只能"空 seed 起步"——家长在
  `/local-seed`「学科 seed」页按教材目录建章级点（语文/化学统一 `loc_` 前缀，P5-15），
  **文件真源 = `<data_dir>/seeds_local/topics_<学科>.json`**，装载器按
  `仓库 seeds/data/topics.json → seeds/local/*.json → data/seeds_local/*.json` 多源合并、
  按 id upsert 幂等；本地行固定 `source='local'` / `unaudited=true` / `blind_verified=false`，
  id 冲突拒绝、坏文件只告警。语文/化学错题因此可挂主考点、题库可挂 `topic_id`，
  到期考核与手动组卷闭环打通；删除知识点会从文件与 `knowledge_seed` 移除并解绑
  错题/题目（置 NULL，历史不动），响应返回受影响计数。无迁移。
- **P3-1c 题库条目修订/软作废已交付**：`problem_bank` 增加 `status ∈ {active, voided}`
  + `updated_at`（迁移 `0017` 可逆，既有行回填 `active`）；运行时题池只合并 `active`，
  作废题**即刻退出检索池**，撤销作废后回池。家长 `/bank` 页新增「已入库题目（可修订）」区：
  列表/筛选、行内编辑（**合并后重跑同一套审核闸门**，稳定错误码）、作废/撤销（幂等）。
  **不做物理删除**；编辑不改 `external_id`，历史 attempts/事件/排期一律不改写，
  `replay`/`replay_paper` 按题 id/`pool_ids` 判定身份——内容修订不回溯，题离开池才重放失败。
- **P3-2 主动加练变式已交付**：错题详情新增「加练同类题」，按主考点从**运行时题池**
  用固定种子抽 1–10 题（可重放、答案不下发）；客观题服务端 `judge_answer` 判分、
  解答/依赖图题由孩子自评。结果**只写 `practice_records`（`kind='variant'`）**：
  **不写 attempts、不产生作答事件、不新建错题、不计入掌握度/排期/打卡**，可整表清空；
  无主考点或题池为空时入口置灰并提示「该知识点暂无同类题」，不报错、不硬凑。
  `/api/practice/*` 全部孩子区免 PIN。新增 4 条集成测试（不变量快照、防客户端谎报、
  自评/跳过、家长题 `problem_bank_id` 回填）。
- **P2-2 番茄钟执行已交付**：复习页带专注计时器，完成才追加 `pomodoro_completed` 事件
  （幂等键按 `started_at`，错题可空）；看板与复习页头部显示今日番茄 / 本周专注，
  `GET /api/dashboard` 新增 `pomodoros_today`、`focus_minutes_this_week`。
  **不规划、不排程、不自动连跑、无后台计时/通知**；番茄**不计入掌握度、不计入打卡 streak、
  不进错题本、不完成复习任务**。
- **P2-2b 计时器服务端续走 + 时长可设已交付（v2.7 D7）**：进行中轮次存 `pomodoro_sessions`
  （迁移 `0021`，可逆），挂载 `GET /api/pomodoros/active` 续走，刷新/切页/换设备接着走；
  时长 5–120 可选（默认 25），保留提前完成记实际分钟；complete 复用旧打点语义
  （payload 键与幂等键不变、两次不重复），abandon 只翻状态不写事件；续走时已到点不自动打点。
- **P2-7 打印导出已交付**：错题本“导出打印”与复习页组卷“导出练习卷”进入**无导航壳打印视图**，
  浏览器“打印 → 另存为 PDF”（零 PDF 库、零服务端文件）。错题按知识点页组输出四区块
  （原题 / 作答 / 正答 / 错因批注，KaTeX），支持知识点/错因/日期筛选；练习卷默认不含答案，
  家长答案页走 `require_parent` 单独分页、可不打印。唯一后端增量是家长答案钥匙端点；无迁移。
- **P2-5 家长看板已交付**：`GET /api/dashboard` + 前端 `/dashboard`，纯只读确定性统计
  （错题存量、薄弱分布、掌握度曲线、到期/完成/毕业、`bank_gap`、申诉/作废计数），
  全部从事实现算、与 `recompute` 一致；端点只读、无模型/网络调用，孩子与家长看同一份。
- **P2-6 极简打卡已交付**：看板新增“每日打卡”卡（今日状态、连续、最长、累计、近 30 天
  日历条）；当天有任一作答事件即打卡（答错也算），学习日取 `completed_on`、缺失回退
  `occurred_at`；今天缺席但昨天有 → 锚昨天不清零，连续两天缺席才归零。streak **绝不入库**、
  每请求现算，**不用于学习效果结论**；无手动签到按钮、无积分/徽章/等级。
- **P2-3 课表/日历约束层已交付**：导航第 7 项「课表/日历」录入每周课表（一节一科，周一=1、
  第 1–12 节，不做 A/B 周）与日历硬事件（考试/竞赛/请假/其它）；家长解锁可增删，孩子只读同见；
  日队列页与看板头部显示“今日课程 + 未来 7 天硬事件”。**唯一队列规则**：今天有 `kind='exam'`
  事件时复习上限 ×`exam_day_limit_factor`（默认 1.5、热生效、200 收口）并返回 `exam_today`；
  竞赛/请假/其它不放宽。**不自动排课、不做时间块、不做考试科目↔知识点重排序、不做冲突检测、
  不从课表生成任务**；迁移 `0015_timetable_calendar` 可逆。
- **P2-1 日队列（收窄口径）已交付**：到期队列仍纯查询，每日上限 `daily_review_limit`
  （`<data_dir>/app-config.json`，默认 10、改文件/调 `PUT /api/config` 热生效）截断返回、只计数；响应新增
  `due_total / returned / today_completed / daily_limit`，排序“逾期 `due_date` 升序 → 今日、
  同组 `mistake_id`”；复习页显示今日进度与顺延提示，**顺延不惩罚、不加重做、不做焦虑 UI**。
  背诵铺底 / 作业 deadline / 硬事件抬权重 / 时间块排课**未做**（依赖 P2-3、P3）。
- **P2-4 两角色 + 本地家长 PIN 已交付**：孩子区免 PIN；作废/撤销错题、题库导入/审核、
  手动组卷需在导航"家长区"解锁（scrypt 哈希 + HMAC 签名 cookie，12h，连续 5 次错误锁 60s）。
  PIN **只防误入、不是安全边界**，不做登录/账号/多租户；公网暴露仍须鉴权隔离或 Tailscale。
- **Phase 1 剩余**：P1-7b 前置回溯诊断（未开始）；~~P1-6 遗留的知识点归并 UI~~ **已完成
  （P1-13，2026-11-04）**。
  ~~P1-3e 移动端投递入口~~ **已完成（2026-11-04）**。~~P1-7c 自动排复习~~ **已于 v2.5 作废**
  （入本一律经核对页人工确认，"未确认自动入库"场景消失）——本行此前写"仍受 Phase 0 闸门
  阻塞"与 `TICKETS.md` 作废清单不一致，2026-11-02 修正。
- **P0-3 端到端回归已交付**：v2.6 审计发现 `e2e` marker 声明了却 0 条用例，端到端只在批次⑧
  手工验过一次。本票新增 `wengu-api/tests/e2e/test_closed_loop.py` 三条：①投递 2 题
  `agent_transcribe_v1` JSON → 草稿 → 核对页确认 → 到期队列出 `quiz` → 服务端判分写
  `attempts(source=system_quiz)` → 看板/streak 与手工推导逐项相等；②作废 → 退出活跃与到期队列
  → 撤销 → 回来；作废前历史事件与 `mistake_versions` 一行不改，只追加两条审计事件；③家长解锁
  → 导出备份 → 快照 `integrity_check=ok` → manifest 计数与快照库/业务库三方逐项相等。
  **全程真实 ASGI（`ASGITransport`）+ 临时 SQLite + 真迁移到 head**，不 mock 服务层、不调模型、
  无浏览器栈。同时强化 `test_migrations.py`：0018（`batch_alter_table` 重建，按去引号/默认值
  括号归一后逐项比列定义与约束）与 0019（**7 个 DDL 对象逐字节相等**）的可逆迁移 DDL
  before/after 对比，已用"改坏 0019 `server_default` → 用例变红 → 改回变绿"证明断言有效。
- **P3-3a 英语背诵（家长手填）已交付**：迁移 0020 新增 `recitation_items` /
  `recitation_reviews`（可逆，CHECK/UNIQUE/FK 齐备）；**背诵条目不是错题**，全链路不写
  `mistakes` / `mistake_versions` / `attempts` / `review_schedules`，不计掌握度。纯函数复用
  `MEMORY_LADDER=(1,3,7,14,30)`：`remembered` 进一档、`forgot` 保持当前档（不倒退）、到期日从
  实际自评日起算、最高档再记住即毕业；每次自评追加 `recitation_reviewed` 事件（幂等键
  `recitation:{item_id}:{reviewed_on}`，同日重复不产生第二条事实）。新增热配置
  `daily_recitation_limit`（默认 5、上限 20），到期队列按此截断、在复习页排在考核之后；
  看板加"今日背诵 x/N"。打卡口径**显式变更**为"有学习动作的日子"（含背诵）。
  `/recitations` 页孩子可自评、家长解锁后可增改退役；窄屏单列可用。
- **P3-3b 教材词表批量导入已交付**：家长在 `/recitations` 上传或粘贴 CSV/TSV，服务端
  `POST /api/recitations/import`（`require_parent`）解析入库；逐行报告成功 / 重复 /
  错误，坏行与重复行不阻断好行、不覆盖已有条目；限额（500 行 / 256KB / 字段长度）
  超限整批 422；UTF-8（含 BOM）唯一编码。无迁移、未改 0020 表结构、未引入新依赖。
- **P3-3c 从错题抽词已交付**：`/recitations` 家长区「从错题抽词（英语）」从 active 英语错题
  当前版本题面现算候选词（lowercase、去尾 `'s`、长度 ≥2），排除停用词与任何状态下的已有
  条目，按出现错题数降序取前 50；**候选只读，必须勾选才入库**，入库 `answer` 留空、不自动
  配释义；`GET /api/recitations/candidates` 与 `POST /api/recitations/candidates/batch`
  均挂 `require_parent`；撤销 = 前端逐条 `PATCH retired`。零迁移、零新依赖、未改错题链语义。
- **P5-1a Docker 热配置修复已交付**：旧解析以 `PROJECT_ROOT/config` 为准，Docker 里
  `PROJECT_ROOT=/` → 指向未打包也未挂载的 `/config/app-config.json`，三个运行时参数**静默走默认**。
  现改为 `WENGU_APP_CONFIG` → **`<data_dir>/app-config.json`**（随 data 卷持久、无需额外挂载）→
  仓库根 `config/app-config.json` **只读兼容回退**（`GET /api/config` 标 `legacy` + 迁移提示，
  不自动搬运/删除）；写入一律落 data_dir，同目录 tmp + fsync + `os.replace` + 进程内锁。
  新增 `GET/PUT /api/config`（均 `require_parent`，白名单三键 + 区间校验，非法 422 不写盘，
  未知键与布尔值一律拒绝）；备份包纳入 `<data>/app-config.json`（manifest 记 sha256），
  `restore.ps1` 恢复时替换、旧包无此文件则保留现状。无迁移、无新依赖；`/setup` UI 当时未做，
  已由 P5-1b 补齐。
- **P5-1b 首次运行向导已交付**：`/setup` 单页 + `AppLayout` 顶部横幅，**不采集年级、不做学科勾选**
  （seed 全学段收录、按学段作用域收窄（P5-10）；一个孩子、全部学科），只做三件事：① 按数学/英语/物理/语文/化学展示
  `GET /api/seed/summary` 的 `topics`，**`group_by` 缺席学科按 0 展示**并引导 `/local-seed`；
  ② `GET/PUT /api/config` 回填与保存三个上限，成功提示“已生效，无需重启”；③ 完成/跳过都写
  `setup_completed=true`，不新增第二标记键。写配置复用 `ParentGate`（未解锁只读 seed 覆盖并提示解锁）；
  横幅仅在未完成时出现、**不劫持路由**，完成后消失。`setup_completed` 按字段独立校验：布尔键只认
  真布尔，数值键继续拒绝布尔；新增公开只读 `GET /api/setup/status`（只返回该布尔，供未解锁横幅）。
  无迁移、无新依赖。
- **P1-3e 移动端投递入口已交付**：`/import` 新增「粘贴转录 JSON」卡——Textarea 粘贴与
  本地 `.json` 文件读取（`file.text()`，UTF-8）二选一，共用同一提交函数与
  `POST /api/imports`；新增 `importRawText(text)` 以**原文**为 body 直发（不复用
  `requestJson`，避免二次序列化）。成功渲染 `batch_id / status / duplicate / draft_count /
  accepted_count / dropped_unknown_fields`，重复投递显示「重复导入已跳过」并给核对页跳转；
  失败按 400 / 413 / 422 渲染，422 `{message, errors[]}` **逐行**显示 `index/field/reason`。
  后端零改动、无迁移、无新依赖；e2e 第 8 条走原文路径（部分坏项 → 重投去重 → 确认入本）。
- **P1-3f 投递侧显式剥离 BOM 已交付**：`submitRaw` 改为先 `text.replace(/^\uFEFF+/, "")`
  再 `trim()`，粘贴与文件路径共用，保证带/不带 BOM 的同一报文得到**同一 sha256**。
  实测后端收到 bytes 时 CPython 会按 `utf-8-sig` 识别 BOM（不是必然 400），但未剥离会让
  重复导入不命中；显式剥离消除了对 `trim()` 空白语义的隐式依赖。e2e 第 9 条覆盖
  「双 BOM 201 → 无 BOM 同内容 `duplicate=true` 同批次」；无迁移、无新依赖、后端零改动。
- **P1-13 知识点归并 UI 已交付**：`POST /api/concepts/merge` 与只读
  `GET /api/concepts/merge-preview` 均挂 `require_parent`，**建点/列表仍留孩子区**；
  `affected_mistakes` 实扫当前版本确认标签含源点的 active 错题；错题详情标签卡新增
  "归并知识点"（仅家长解锁可见），两个选择器限定同一 category，确认框显示
  "源 → 目标 · 将并入 N 个别名 · 影响 M 道错题"，成功后提示历史标签与事件未改动。
  集成测试断言 `mistake_versions` 全表快照逐行不变、解析走合并家族、2 active + 1 voided
  只计 2、错误分支稳定码；零迁移、无新依赖。
- **P1-13b 归并弹窗取消预选已交付**：弹窗打开时源/目标均为空（含只有 1 个 concept 的错题），
  未选齐不发 `merge-preview`、确认按钮禁用；选择器与顶部提示明示"源=将被并入消失、
  目标=最终保留"。前端抽 `src/pages/mergeSelection.ts` 纯函数，用 Node 内置 test runner
  覆盖 5 条断言（`npm test`），CI web job 增加该步骤；后端、权限、预览契约零改动。
  零迁移、无新依赖。
- **P4-1 默认只绑回环 + Tailscale 可达性已合并**（PR#39 → main `170b5da`）：compose 的 api/web 端口改为
  `${WENGU_BIND_ADDR:-127.0.0.1}:…`，默认只有部署机能访问；原生 Vite `server.host` 同步改
  `127.0.0.1`（LAN 调试须显式 `--host`）。新增 `deploy/tailscale/serve.json`
  （官方 `TS_SERVE_CONFIG` 格式、`AllowFunnel=false`）、分平台注释块（Linux/群晖 sidecar vs
  Windows/macOS 宿主机 `tailscale serve`）、只读 `scripts/remote-check.ps1`
  （监听/端口映射/tailscale/health + 三态判定）与 `docs/deploy/mobile-access.md`。
  远程访问口径统一为只认 tailnet；CF Tunnel / 公网反代须先真鉴权与用户隔离，未支持。
  无迁移、无新依赖、业务 API 与权限未改。审核证据：`pytest` **526 passed**、
  `ruff check --no-cache` 绿、`npm run lint`/`build` 绿、`docker compose config` 渲染出
  `host_ip: 127.0.0.1`、CI `41954176088` success。
  **待试用机实测（不当已完成）**：`tailscale serve --bg http://127.0.0.1:5173` 的 CLI 形式
  （以 `tailscale serve --help` 为准）、sidecar 路径 A 在 Linux/群晖的运行时验证。
- **P4-1b 部署面命令体检已合并**（2026-11-05，PR#40 squash → main `6f6c4cf`）：删掉调用不存在模块的 `backup:`
  目标与 `.PHONY` 里无规则的 `restore`（**不新造 CLI 备份实现**），`help` 备份段改指家长区
  「备份」页 + `docs/deploy/backup-restore.md`；`make dev-api` 新增 `HOST ?= 127.0.0.1`
  （局域网调试显式 `HOST=0.0.0.0`，README 已写明风险）；`make lint` 加 `--no-cache`；
  `seeds/README.md` 的 `--src` 改为 `../../`；删除 `docs/manuals/` 空骨架并按磁盘重写
  `目录结构.md`；顺带修正 `docs/deploy/backup-restore.md` 里 `run-trial.ps1` 的错误参数。
  实测：`make help` 列出的 15 个 target 逐个存在、`make upgrade` 空库跑到 `0020_recitation
  (head)`、`make dev-api` 后 `remote-check.ps1` 判「仅本机可达」/ `HOST=0.0.0.0` 时判「局域网
  可达」、`pytest` **526 passed**、`ruff check --no-cache` / `npm run lint` / `npm run build` 绿。
  零迁移、无新依赖、业务 API 与权限未改。
- **P4-1c 命令行备份入口已合并**（2026-11-05，PR#41 squash → main `8bbef94`）：补上
  `wengu-api/scripts/backup_cli.py`（`--data-dir` / `--dry-run`），**纯参数壳**——只调
  `app.services.backup.create_backup`，与家长区「备份」页同落 `<data_dir>/backups/`、同命名、
  同 `KEEP_BACKUPS=10` 轮转（integration 用例连跑 11 次只留 10 份证明共用），不构成第二个写入路径。
  四问按定案执行：产物与轮转同一套、**不加 PIN/伪鉴权**（能跑命令 = 能导出全部错题/答案/原图，
  已写进 `--help` 与文档）、给出**实测通过**的 Windows 计划任务示例（含 `/TR` 里
  `set PYTHONUTF8=1` 会带尾随空格导致 Python 拒绝启动这条真坑）、失败只给退出码 + 一行原因。
  `make backup`（`DATA_DIR` 按仓库根解析）随之加回。审核证据：`pytest` **530 passed**（526 基线 +
  新增 4）、`ruff check --no-cache` 绿、`npm run lint`/`build` 绿、`--dry-run` 实测能按参数在
  `0011/mistakes=2` 与 `0012/mistakes=3` 两份平行库之间正确切换、缺库退出码 1；两组证伪（忽略
  `--data-dir`、让 dry-run 落盘）都能让新用例变红。审核方另修掉一处文档缺陷：§2.1 第一条命令照抄
  跑不通（缺 `cd wengu-api`、`--data-dir` 基准错）。零迁移、零新依赖。
- **P8-43 U3 毕业/复活复习周期（含后端·零迁移）已合并 PR #129 → main `db66df3`**（2026-12-08，交付分支 `feat/p8-43-graduation-revive`，基线 `f398241`；**PR #129 → main `db66df3`**）
  **复活落点=decide 窄边界**（报审核方）：`review_policy.decide` 仅在「state 已毕业（times_wrong==0 且尾部连对≥3）且 correct=False」时重置 `initial_state()`（rung=0/times_wrong=1/trailing=0）并直接给首档间隔；普通答错仍「不倒退」（D6 回归）。`replay_review_state` 删除旧「毕业后仍有事件」后置守卫，改为逐 fact 前置守卫：毕业态 + **答对**仍抛 `ReviewStateError`（数据完整性），毕业态 + 答错走 decide 复活；`derive_review_state` 走同一重放，天然对称。
  `:864-869` 逐事件不变式未改：复活事件 `graduated=False` 且有 next_schedule、毕业事件 `graduated=True` 且无排期，双侧仍自洽。两类来源（system_quiz 判错 / student_self 不会）同为 correct=False，复活判定不看 source；复活不新建 mistakes、learning_events 仅追加。验证：后端全量 **1154**（+5：策略单测 4 + 集成 1）、前端 **210/0**、`tsc` 0、`ruff` 绿、守卫 25、migrations/models/judge diff=0；换靶复活分支与毕业遇对守卫各见红后字节还原（policy sha `212b5198…` / review sha `7aa3b021…`）。
  scratch 实测：API 完成 3 连对毕业（graduated_total=1）→ 落一条 student_self 错答事实 → `due` 于 2026-12-21 重现该题（schedule rung=0）、`graduated_total` 回 0、active 仍 1；复习页实拍「复习 #1 · 等级 1 · 基础间隔 1 天」。

- **P8-41 U5 考试日临近→该学科到期复习置顶窄版（含后端·零迁移）已合并 PR #128 → main `fcfc70f`**（2026-12-08，交付分支 `feat/p8-41-exam-pin-top`，基线 `f92fbc1`；**PR #128 → main `fcfc70f`**）
  `due_queue` 新增 `_upcoming_exam_subjects`：today..today+`EXAM_PIN_WITHIN_DAYS`（常量 3，含端点）内 kind='exam' 且 subject 非空的学科集合；命中时把该学科到期项以**稳定排序**移到队列最前（同组内保持原到期升序），学科级匹配（CalendarEvent 无 topic_id，据盘上修正为「该学科」）；无 subject 考试不驱动；多考试取并集。
  **只改展示顺序**：`due_date`/排期算法/learning_events/上限逻辑零改，`due_total` 语义不变；exam_today 放宽上限回归绿。
  验证：后端全量 **1149**（+2）、前端 **210/0**（无前端改动）、`tsc` 0、`ruff` 绿、守卫 25、migrations/models diff=0；
  换靶窗口边界（`<= window_end`→`<= today`）与置顶全体（`subject in pinned`→`pinned` 非空）各见红后字节还原 sha `83b28e1a…`；scratch 隔离实例：有考试时队列 [语文#2, 数学#1]，删考试事件后回 [数学#1, 语文#2]，due_total 恒 2。

- **P9-4 诊断题题库检索补位（含后端·零迁移·第 9 批末票）已合并 PR #133 → main `1d7651b`**（2026-12-09，交付分支 `feat/p9-4-diagnostic-bank-fallback`，交付提交 `60ed839`，基线 `7e0fecf`；**PR #133 → main `1d7651b`**）：
  `services/diagnosis.py` 新增 `_bank_diagnostics`：seed `diagnostic_question` 为空的前置知识点，按 `topic_id` 从 `problem_bank` 检索 **status='active'** 现成题补位，`order_by(topic_id, id)` 确定性取第一条（禁随机；空白题干跳过顺延下一条）；**答案四字段（answer/acceptable_answers_json/verify/verify_vars_json）根本不进 SELECT**；seed 有则仍 seed 优先（`diagnostic_source='seed'`、bank 字段 None），双空维持 None 不猜题（P8-40 语义零碰：BFS/visited/深度上限、`_mastery_for` 掌握度同源、`_diagnostic_text` seed 解析）。`PrerequisiteNode`/端点视图新增 `diagnostic_source`/`diagnostic_bank_item_id`/`diagnostic_unaudited`/`diagnostic_blind_verified` 四可选字段（`diagnostic_question` 原字段保留向后兼容）；`PrerequisiteTree.tsx` 「题库题 / 内置诊断题」徽标 + `unaudited` 提示 + `blind_verified===false` 明示「未经二遍复核」（AGENTS §2 外部数据标签透传纪律）；未新增 `size=`，presentation 分布表零变动。验证：CI 三 job 全绿，日志实取 api **1167 passed in 334.23s**（基线 1166+1）/ web 19s / transcribe 6s；前端 **218/0**（+1）、tsc 0、ruff 绿、守卫 25；综合用例夹具带牙（voided 题故意 id 更小、第三条 id 更大不应选、seed 与题库并存证优先级、双空节点、8 个秘密串断言）。审核方自造换靶 2 枚——① `order_by` 改 id 倒序 → 综合用例红（确定性有牙）；② `answer` 塞进 SELECT 并拼进返回题干 → 综合用例红（不外泄断言真有牙）；字节还原 sha `2defa0dc…` diff=0。零迁移零新依赖，`migrations/`/`models/`/`requirements.txt`/`main.py` diff=0（投单包预核「无新路由/表连带」成立）。偏差裁定：题库题只取题干不展示题型/选项（卡面未要求，认可）；空白题干顺延仅运行态验证无独立用例（卡面 DoD 未要求，登记观察项）。**第 9 批四票全部合并部署收官，转批末统一真机人工验收。**

- **P9-3 家长周报叙述（含后端·迁移 0032·含退回改口径）已合并 PR #132 → main `0622b34`**（2026-12-09，交付分支 `feat/p9-3-parent-reports`，交付 `8de241b` + 退回修复 `3ef63ed`（rebase 后），基线 `1e0570a`；**PR #132 → main `0622b34`**）：
  迁移 `0032_parent_reports` 新表 `parent_reports`（`week_start` Date UNIQUE 一周一报、`narrative` Text 非空、`source` server_default `'ai'`、`created_at`；**业务表 24→25**，`test_migrations` EXPECTED_TABLES/表数断言 + `test_p5_6` 当前表数断言同步、历史固定版本用例 24 保留；可重入守卫 + down 只 drop 新表）。端点 `GET/POST /api/parent/reports`（新 `api/parent_reports.py` + `models/parent_report.py`；`main.py` include_router、`models/__init__.py` 导出两处机械连带经决策人授权、审核方追认并登 §7 第 68 条第 84 次卡面缺陷）。**决策人 2026-12-09 退回裁定覆盖原卡 D2/D4**：① 同周**覆盖更新**（预检查存在→`_apply_update` UPDATE `narrative`/`created_at`；`IntegrityError` SAVEPOINT 兜底转 UPDATE，无 409 死分支；`source` 服务端固定 `ai` 客户端 spoof 无效；空正文 422 保留）；② **孩子只读可见**（GET 去 `require_parent`、POST 保持门禁；`DashboardPage` 共见区新增 `<LatestParentReport />` 最新一条卡——空不渲染、读取失败静默降级、纯文本无 `dangerouslySetInnerHTML`、未新造页面/路由）。零模型红线：叙述只存家长手动粘贴的外部 agent 产物，`review.py`/`recompute.py`/`judge/`/`MessageTray.tsx` diff=0。验证：CI 三 job 全绿，日志实取 api **1166 passed in 419.33s**（1162+4）/ web 26s / transcribe 6s；前端 **217/0**、tsc 0、ruff 绿、守卫 25。审核方独立复验：定向 `test_parent_reports_api` 3 + `test_dashboard_api` 7 passed；五处 head 锚点 + seed 闸门逐处实取 0032；自造换靶 2 枚——① GET 加回 `require_parent` → `child_reads_but_write_requires_parent` 红；② 覆盖分支正文不落库 → `roundtrip_and_weekly_uniqueness` 红；字节还原 sha `1589a1a9…` diff=0。**施工方 CRLF 事故申报核实**：退回时脚本误用 `Path.write_text` 致三份文档 CRLF，已按字节回 LF，提交内 blob CR 字节数实取 = 0。审核方**折入**：`test_parent_reports_api.py` 模块 docstring 旧口径自述（「读与写都挂 require_parent」）按新裁定改正（文档自述与盘上一致纪律）。部署前生产库备份 `VACUUM INTO D:/MyProducts/StudyDesk/.backups/p93-deploy-pre0032.db`。

- **P9-2 作业 deadline 录入 + 临近置顶（含后端·迁移 0031）已合并 PR #131 → main `00046ed`**（2026-12-09，交付分支 `feat/p9-2-deadline-pin`，交付提交 `11a02ee`，基线 `0e85fd8`；**PR #131 → main `00046ed`**）：
  迁移 `0031_deadline_kind`：`calendar_events` CHECK 四值→五值（`batch_alter_table(recreate="always")` 反射重建，`ix_calendar_events_date` 与旧行逐列保留，可重入守卫双 return，表数仍 24；down 限制如实写 docstring——库中存在 deadline 行回退会被旧 CHECK 拒，需先删/改回，与 0028 同类）。`EXAM_PIN_WITHIN_DAYS` 更名 `PIN_WITHIN_DAYS=3`（常量不变），`_upcoming_exam_subjects` 泛化为 `_upcoming_pin_subjects(kinds)`，due_queue 置顶集合 = exam ∪ deadline 同窗口含端点、稳定排序；**上限不放宽**（`_has_exam_today`/`exam_day_limit_factor` 零改，D3）；SchedulePage 截止录入区（date/title/subject/note，kind 固定 deadline）+ 列表「作业截止」徽标。白名单扩展 2 处（决策人 2026-12-09 授权、审核方追认入留痕）：`api/reviews.py:276` `CalendarEventItemView.kind` 五值（否则 deadline 进复习日历响应 500）、`ScheduleBrief.tsx` KIND_LABELS/COLORS 扩值（Record 类型 tsc 必炸）。验证：CI 三 job 全绿，日志实取 api **1162 passed in 349.21s**（基线 1158+4）/ web 24s / transcribe 13s；前端 **213/0**（+1）、tsc 0、ruff 绿、守卫 25；迁移 up/down/up 单测 + scratch 生产库副本实测 events_unchanged=true；窗口边界断言手写字面 days=3/4（边界常量纪律）。审核方独立复验：定向复跑（0031 迁移 1、schedule_api 7、pin/exam 5）+ 宿主守卫 25（沙箱 EOL 2 红经 main 对照坐实为 git 所有权环境性假红）；五处 head 锚点 + seed 闸门逐处 grep 全 = 0031；自造换靶 2 枚——①窗口 `<=`→`<`（含端点变排他）→ `test_due_queue_does_not_pin_outside_window_or_unmatched_subject` 红；②deadline 混入 `_has_exam_today` → limit 放宽用例（循环纳入 deadline）+ deadline 置顶用例 2 红；均字节还原 sha `845559dd…` diff=0。`endpoints.ts` 实 diff=0（已按 CalendarKind 泛化，如实）。**观察项**：ReviewCalendarPage 对未知 kind 走「原文+灰徽标」兜底未改（非本票范围，deadline 现为已知 kind 后该页显示口径待下票或人工验收核对）。部署前生产库备份 `VACUUM INTO D:/MyProducts/StudyDesk/.backups/p92-deploy-pre0031.db`（head 0030 时点，3.4MB 实取）。

- **P9-1 毕业复活 UI 触发入口（含后端·零迁移）已合并 PR #130 → main `154bc88`**（2026-12-08，交付分支 `feat/p9-1-revive-entry`，交付提交 `35a67e9`，基线 `3177933`；**PR #130 → main `154bc88`**）：
  `services/review.py` 纯新增 322 行（decide/replay 本体零碰、零删除行）：`revive_info`（只读判毕业态+确定性同类题）/ `revive_mistake`（毕业态写 wrong 事件 + Attempt + rung=0 新排期，复用 decide 毕业窄例外）/ `_revive_seed`（种子绑毕业完成事件 id）/ `_revive_result`（幂等回放）；幂等键 `review:revive:{mistake_id}:{毕业完成事件id}` 不绑新排期/可变字段；payload `schedule_id=None` + `revived_from_schedule_id`/`revived_from_event_id` 溯源；`student_self` 谎报 correct=true 拒绝、`system_quiz` 服务端 `judge_answer` 判分且答对拒绝（毕业态保持不变）、uncertain/formula_fallback 退回自评；不新建错题。端点 `GET/POST /api/reviews/{mistake_id}/revive`（复用既有 `quiz_view`，答案不下发）；`MistakeDetailPage` 毕业态复活卡（提示置于卡片外免随毕业态卸载；`fz="sm"` 不新增 size=，presentation 分布表零变动）。验证：CI 三 job 全绿，日志实取 api **1158 passed in 396.73s**（基线 1154+4）/ web 18s / transcribe 6s；前端 **212/0**（+2）、tsc 0、ruff 绿、守卫 25；审核方独立复跑定向 40 passed；自造换靶 2 枚——①失效 student_self 谎报拒绝分支 → `test_revive_endpoint_system_quiz_judges_and_rejects_correct_answer` 红；②payload `graduated` 硬编 True → 全绿，查明该字段在复活路径无消费方（不变式 :895-900 只在 `_completed_result` 完成回读路径、重放 graduated 从 state 推导 :497），登记观察项非缺陷；两靶字节还原 sha `b3024e6e…` 吻合、diff=0。5 复核点裁定全部认可。零迁移（migrations/models/requirements diff=0）。

- **P8-42 U6 消息盒子（前端为主·零迁移）已合并 PR #127 → main `972b798`**（2026-12-08，交付分支 `feat/p8-42-message-tray`，基线 `4aa39ab`；**PR #127 → main `972b798`**）
  新增 `components/MessageTray.tsx` 并在 `AppLayout` 以 `Affix position={{ bottom: 16, left: 16 }}` 挂载（番茄钟保持 bottom-right）：折叠/展开的左下角消息盒子，聚合 ①复习逾期 ②今日到期复习 ③今日背诵进度 ④专注剩余（`getActivePomodoro` 的 `remind_below_pct`/`urgent_below_pct`，无进行中轮次则该类不显示）。数据全部复用 `getDashboard()` 与现有番茄 active 端点，**未新增任何端点/事件类型/排期改动**；条目按需跳转 `/review`、`/recitations`，**无 Modal/打断弹窗**；三类全空且折叠时整盒不渲染，展开才显示「暂无提醒」；路由变化与展开时刷新。验证：前端 **210/0**（+7）、`tsc` 0、`ruff` 全仓绿、守卫 25；后端全量 **1147 passed in 734.38s**（diff=0 无回归）；换靶逾期聚合分支与空态护栏各见红后字节还原 sha `13b01187…`；scratch 隔离实例 CDP 实测四类条目、无弹窗、与番茄钟左右不重叠。

- **P8-40 U1 前置回溯诊断（含后端·零迁移）已合并 PR #126 → main `db5b5ad`**（2026-12-08，交付分支 `feat/p8-40-prerequisite-diagnosis`，基线 `6f439ba`；**PR #126 → main `db5b5ad`**）：
  新增 `services/diagnosis.py`：沿 `prerequisite_edges` 迭代 BFS 递归前置链，visited + 深度上限（5）+ 节点上限（50）
  防环防爆；端点 `GET /api/knowledge/{topic_id}/prerequisites` 默认只回直接前置（depth=1），depth/limit 逐层懒加载；
  每节点掌握度复用 `review._mastery_for`（已确认 concept 的 min mastery，P8-21 同源），无信号 = 0.0；
  `diagnostic_question` 只透出题干文本、空/异常不给、答案绝不外泄；`low_mastery` 与 `weakest_topic_id` 由后端算。
  `MistakeDetailPage` / `ReviewPage` 挂 `PrerequisiteTree`：手动「回溯前置」+ 低掌握度「根可能在这」自动提示（两触发），
  点节点懒加载下一层；零迁移（edges 表复用）、判分/排期/掌握度公式零碰。验证：后端全量 **1147**（+8）、前端 **203/0**
  （+5）、`tsc` 0、`ruff` 绿、守卫 25；换靶环防护（去 visited）与默认浅层（`DEFAULT_DEPTH` 1→5）各见红后字节还原
  sha `33dd6968…`；scratch 隔离实例 CDP 实测两页按钮/提示/逐层展开。

- **P8-29 备份包只读校验 + 恢复步骤链接 + J1 文案（含后端·零迁移）已合并 PR #125 → main `da1633e`**（2026-12-08，交付分支 `feat/p8-29-backup-verify`，基线 `7d2ca06`；**PR #125 → main `da1633e`**）：
  `verify_backup` 只读打开包：`testzip` 完整性 + manifest 版本/文件清单（逐文件 size、sha256）与实际 zip 条目双向一致 + 解出 `wengu.db` 到临时目录核对 alembic head 与表计数；校验前后包字节 sha256 必须一致，否则判失败。新增家长专属 `GET /api/backup/verify/{name}`（400/404 沿用下载防护，损坏/篡改返回 200 ok=false + problems）。BackupPage 恢复步骤改为文档与 `scripts/restore.ps1` 可点链接；备份页写明不含 PIN / 音频（data/audio）/ 退役缓存；列表行新增「只读校验」。打包排除逻辑、`_add_tree`/`_add_inbox`、`restore.ps1` 零改。验证：后端全量 **1139 passed**（基线 1138 + 新增 1）、前端 **198/0**、`tsc` 0、`ruff` 全仓绿、守卫 25；换靶「禁用 manifest 表计数比较」→ 篡改包测试红、字节还原 sha256 一致；P9 audio 既有断言保持绿；migrations diff=0。DoD 截图存工作区外 `.scratch-p829/shots/`。

- **P8-26 知识点覆盖浏览 + I4 版本可见（含后端·零迁移）已合并 PR #124 → main `6fdffb4`**（2026-12-08，交付分支 `feat/p8-26-knowledge-browse`，基线 `5a06e8f`；**PR #124 → main `6fdffb4`**）：
  新增只读 `GET /api/seed/coverage`：学科→年级→册→章层级 + 每层可见/已覆盖/覆盖率；分母唯一复用
  `grade_scope_condition()`，学科唯一复用 `derive_subject_manifest`（与 `/api/subjects` 同源）；覆盖口径复用
  P8-21（attempt `quiz_topic_id`/错题主考点 + 已判 practice_record），不新造掌握度公式。I4 只读
  `seeds/data/_source.json` 的 pinned commit/日期/许可/commit_evidence，运行时零联网；文件缺失降级为版本不可用。
  前端新页 `CoveragePage`（学科 Select + 年级/册/章层级 + 未审核横幅/徽标 + 版本卡）；nav 归属经决策人
  AskUserQuestion 裁定放**孩子组**，`App.tsx` 路由经决策人批准作机械连带项纳入。验证：后端全量 **1138**（+2）、
  前端 **195/0**（+3）、`tsc` 0、`ruff` 绿、守卫 25；换靶「去分母作用域」→ 可见 4≠3 红、
  「版本读取运行时联网」→ 离线 socket 守卫红，均字节还原；`migrations/`/`models/`/`recompute.py`/
  `review_policy.py`/`judge/`/P8-21 覆盖率算法 diff=0，`_source.json` sha256 不变。
  注：P8-21 对无错题手工考核按 resolved_subject=null 归属，per-subject covered 会低估；本页按知识点自身
  学科归属，测试以「逐科分母严格相等 + 已覆盖知识点集合与 P8-21 相同」对账，不复制其分科归属缺陷。

- **P8-39 U2-A 上游考点/概念关联引导（含后端·零迁移）已合并 PR #122 → main `eede90c`**（2026-12-08，交付分支 `feat/p8-39-topic-required-guidance`，基线 `2e08ff6`；**PR #122 → main `eede90c`**）：
  `promote_draft` 仅在新转正确认路径加 `cleaned_topic is None → DraftGateError("topic_required")`，空白串同样拒绝；已转正重试仍先走幂等早退，不受影响。`primary_topic_id` 列仍 nullable、migrations/models diff=0，老数据 NULL 不回填、详情/列表照常展示「未挂考点」。IntakePage：主考点未选时「确认入本」禁用并显示必填提示；转录 suggested_topic 预填；选定考点后 `listConcepts({categoryId})` 返回的细标签默认全选，可增减/清空，概念不阻断确认；无细标签时提示可留空或先新建。验证：后端全量 **1131 passed**（基线 1130 + 新增 1）、前端 **191/0**、`tsc` 0、`ruff` 全仓绿、守卫 25；换靶「删 topic 必填闸」→ 无考点转正测试红、字节还原 sha256 一致；判分/掌握度/排期与 `recompute.py`/`review_policy.py` diff=0。连带：7 个既有测试夹具改为「先建有效考点，再直接落库模拟老 NULL 行或按需清空」，仅测试侧适配，产品接口面未扩大。DoD 截图存工作区外 `.scratch-p839/shots/`。

- **P8-27 U4 申诉改判入口（含后端·零迁移）已合并 PR #121 → main `7009b47`**（2026-12-07，交付分支 `feat/p8-27-appeal-entry`，基线 `86cc066`；**PR #121 → main `7009b47`**）：
  `POST /api/mistakes/{mistake_id}/appeal` 复用 `append_user_decision(action="appealed", verdict="wrong")`：只追加 GradingVersion 与 `grading:{id}:v{n}` 事实事件，**不改原判分结论、错题状态、标签与复习排期**（`append_user_decision` 本体零改）；已作废错题 409、来源批改缺失 404。MistakeDetailPage 新增「申诉改判」按钮 + 理由弹窗（孩子/家长可达，actor 按家长区解锁态区分），endpoints 接线 `appealMistake`。看板口径不动：`appeal_count` = 追加版本数，`appealed_gradings` = `count(distinct grading_id)`，同题重复申诉不二次累加。验证：后端全量 **1130 passed**（基线 1128 + 新增 2）、前端 **190/0**、`tsc` 0、`ruff` 绿、守卫 25；换靶「DISTINCT→普通 count」两测试同红、字节还原 sha256 一致；`judge/`、`services/grading.py::append_user_decision`、掌握度/排期 diff=0。DoD 截图（scratch 隔离实例）存工作区外 `.scratch-p827/shots/`。

- **P8-38 语文挖空默写（前端打印链·零后端·零迁移）已合并 PR #120 → main `6f66e50`**（2026-12-07，交付分支 `feat/p8-38-chinese-cloze-dictation`，基线 `ed0480c` rebase 至 `a5b36d6`；**PR #120 → main `6f66e50`**）：
  kind=passage 默写卷出挖空（buildPrintRows 增 kind/cloze/clozeMissing，印上句留空默下句），非 passage 保持原默写形态；挂音频听写卷仍不出 prompt/挖空（定案⑥）；定案⑤红线：SheetItem/孩子可达 API/打印 HTML 无 answer（源码守卫禁 `.answer`），缺上句 passage 不出挖空并卷尾如实报告。审核方独立复验后端 diff=0、自造换靶引入 `.answer`→`includes(".answer")==false` 红字节还原；施工方自检修复退格控制符恒绿 bug。前端 186/0、tsc 0、守卫 25；CI api 7m17s/web 21s/transcribe 9s 全绿。

- **P8-37 英语双向互译 + 纯标准库词形归一（收编 P8-16）已合并 PR #119 → main `0242156`**（2026-12-07，交付分支 `feat/p8-37-english-lemma-bidirectional`，基线 `ed0480c` 实取复核；**PR #119 → main `0242156`**；含后端·零迁移）：
  A/Q5 词形归一（纯标准库）：`lemma()` 规则（ies→y、ing/ed 去缀+辅音双写回退、es/s、len 下限）
  + `IRREGULAR_LEMMAS`（ran→run、went→go、bought→buy…）+ `LEMMA_PROTECTED`（news/series 等防误归）；
  `extract_word_candidates` 按归一形聚合计数（题内仍只算一次）、已有条目同时按原文与归一形排除；
  未命中/过短一律保留原形（不猜不抛）。B 双向：按决策人 AskUserQuestion 裁定落在**复习卡片**
  （看英默中/看中默英 SegmentedControl；`directionFront/Back` + `splitMeanings` 按「；/;/、」多义），
  **打印卷保持无 answer（定案⑤）**——与卡面「默写卷出两方向」字面差异已裁定并留痕。
  C context 例句展示（P8-36 字段）；维护表单提示「一词一条；多义用；分隔」。D 词卡复用 P6-7
  `VocabDetailItem/VocabRootView`：**结构零 diff**。`requirements.txt` **零 diff**（未引 nltk/spacy/inflect）。
  验证：`test_recitation_candidate_tokens` 增规则/例外/合并/已有条目排除用例；`test_recitation_candidates`
  增集成合并计数（runs/ran/running → run=3）；前端新增 `recitationDirections.test.ts`（多义解析/双向 front-back）
  与两页静态断言。后端全量 `pytest -q` **1128 passed**、前端 **186/0**（182+4）、`tsc` 0、`ruff` 全仓绿、
  守卫 25；presentation sm169→170、xs28→29。蕴含靶 1（删 lemma 调用→tokens 分裂）/2（删例外 ran）/
  3（看中默英 front 不翻译）各单独见红后字节还原（sha256 一致）；requirements 与 VocabDetail 结构由
  diff 空证明。DoD 截图（scratch 隔离实例）存工作区外 `.scratch-p837/shots/`。
  残留：无词典的词形规则有边界（如 making→mak、axes→ax 这类不做 e 恢复/词典校正），确定性保留原形或规则形、
  不抛错；P8-16 词卡展示部分正式作废、归一纯函数无迁移/无反查表。
- **P8-36 背诵分科数据模型 + tab 骨架 + 数理化通用形态已合并 PR #118 → main `5b66aec`**（2026-12-07，交付分支 `feat/p8-36-recitation-kind-tabs`，基线 `5316938` 实取复核；**PR #118 → main `5b66aec`**；含迁移 0030）：
  R1 模型/迁移：`RecitationItem` 加 `kind TEXT NULL`（word/phrase/passage/formula/concept，NULL=未分类）与
  `context TEXT NULL`（可选例句）；迁移 `0030_recitation_kind_context`（down_revision=0029）只加两列、
  **不新增表（表数仍 24）**、无 CHECK/无 feature flag；列物理顺序与模型一致（DDL 守卫）。
  R2 服务：`create_item`/`update_item` 透传 kind/context，`_clean_kind` 白名单校验（非法 422；API
  Pydantic Literal 为上游同口径）、context ≤500 字；**自评二档 remembered/forgot、rung 阶梯、
  不建错题/不计掌握度/判分/排期零改动**（diff 取证）。R3 API：`ItemView`/`SheetItemView` 与创建/更新
  请求加 kind/context；seed-vocab 闸门前移 0030。R4 前端：孩子到期复习与家长维护列表均改**学科分 tab**
  （全部 + useSubjects 派生各科，纯筛选）；卡片/表格按 kind 显示形态徽标（公式「看公式」/概念「看定义」），
  例句 context 展示；家长维护新增「形态」「例句」字段并透传。R5/Q4 数理化通用形态：formula/concept
  可维护，默写卷投影带 kind 且**两类都能入卷**（同科一张卷测试双形态）。
  验证：`test_recitations_api` 增 kind 五值/非法 422/更新/null 旧行仍显示且 due_total 不丢；`test_dictation_api`
  增 formula+concept 同卷投影（无 answer 泄漏）；`test_migrations` head=0030 + 表数 24 + 0030 up/down/up
  （旧行 kind NULL 保留）；`test_migrations` 既有 DDL 用例按新列顺序更新。后端全量 `pytest -q`
  **1124 passed**、前端 **182/0**（180+2）、`tsc` 0、`ruff` 全仓绿、守卫 25；presentation sm168→169、
  sub102→103、compact-sm 74 不变。蕴含靶 1（kind 白名单双删放行）/2（NULL 旧行被列表丢弃）/
  3（formula/concept 被排除默写）/4（head 锚点漏同步→docs 守卫红）各单独见红后字节还原（sha256 一致）。
  **迁移前生产库新鲜备份**：`VACUUM INTO D:\MyProducts\StudyDesk\.backups\p836-wengu-pre0030.db`
  （3,420,160 字节，sha256 `18701cbd3238623cd021f7f00fbcdcc39692de0a28c9b1aa44317184f4af39cb`）。
  迁移实录：up@0029 24 表无 kind/context → up@0030 24 表两列齐备、旧行 NULL → down@0029 两列删、行保留 →
  re-up 可重入。DoD 截图（scratch 隔离实例）存工作区外 `.scratch-p836/shots/`。
  卡面与盘上差异（如实报）：卡面写 `recitationPage.test.ts`，盘上实为 `recitationsPage.test.ts`（按盘上）；
  README 现状"止于 0029"实读成立。残留：tab 含「全部」总览；默写卷对 formula/concept 仍只投影
  prompt（挖空版归 P8-38）；kind 表未做按科默认值（手填可选）。
- **P8-35 导入/录入 tab 化 + 说明提示词进产品已合并 PR #117 → main `064fe5a`**（2026-12-07，交付分支 `feat/p8-35-import-tabs`，基线 `7096ebd` 实取复核；**PR #117 → main `064fe5a`**；纯前端为主 + audio 首启一处后端）：
  A) IntakePage 入口容器改**真 Tabs**：批量导入 = 使用说明/提示词卡 + 粘贴 JSON + 监听目录；家长手填 =
  现有表单原样迁入（`ImportPage` 增加 `section?: "batch" | "manual"` 分流，手填字段/校验/提交行为零改动）。
  B) 新增 `wengu-web/src/lib/transcribeHelp.ts`（**生成期常量**，版本 4，逐字取自
  `docs/templates/doubao_transcribe_v1.md` 的「使用方法」节与两锚点间「发给模型的指令」段）+
  `components/TranscribeHelpCard.tsx`：展示 v4、可复制提示词/使用说明、运行时**不 fetch docs**。
  C) 新守卫 `tests/transcribeHelp.test.ts`：按两锚点提取模板指令段与前端常量**逐字比对**，并断言提取段
  非空且长度 ≥1000（存在性防空集恒真）；改模板任一字即红。D) `main.py` 首启块加
  `settings.audio_dir.mkdir(parents=True, exist_ok=True)`（与 dictation_audio 同一 settings 路径）；
  `test_backup_api` 增「首启建 audio 目录」探针 + 导出 zip namelist 断言「无 audio 目录/文件」
  （P9 红线保持，不改排除逻辑）。**P8-15 剩余范围（audio 首启 + 空态文案 + 禁入备份）已由本票收编登记。**
  验证：后端全量 `pytest -q` **1121 passed**、前端 `node --test` **180/0**（177+3）、`tsc` 0、`ruff`
  全仓绿、守卫 25；presentation 连带 sm=168 不变、sub 101→102、compact-sm 72→74。
  **后端改动面**：`wengu-api/app` 仅 `main.py` 一处 mkdir，另 `test_backup_api.py` 测试；不碰
  SUPPORTED_CHANNELS/校验器/迁移（diff 取证）。蕴含靶 1（模板改一字守卫不红→红）/2（手填面板被禁）/
  3（删 audio mkdir→首启探针红）/4（audio 被加进备份包→P9 断言红）各单独见红后字节还原（sha256 一致）。
  DoD 截图两张（scratch 隔离实例：批量 tab 含 v4 提示词与复制成功提示、家长手填 tab；另实查 scratch
  `data/audio/` 首启已建空目录）存工作区外 `.scratch-p835/shots/`。卡面口径差异（如实报）：详卡 D4 写
  「纯前端零后端改动」，投单块为准允许 audio 首启后端一处（main.py）+ 备份断言；按投单块执行。
  残留：使用说明与提示词按模板原文展示（含 Markdown 记号），复制内容与模板逐字一致。
- **P8-34 错题入库 list（含后端·迁移 0029）已合并 PR #116 → main `3f118b6`**（2026-12-07，交付分支 `feat/p8-34-intake-unified-list`，基线 `7cf421b` 实取复核；**PR #116 → main `3f118b6`**）：
  R1 `ImportBatch` 加 `entry_kind TEXT NULL`（应用层校验 'agent'|'manual'；**NULL 历史行按 agent 解释**），
  迁移 `0029_import_entry_kind`（down_revision=0028）只加列、不新增表（表数仍 24）、无 CHECK/无 feature flag。
  写入面：`POST /api/imports` 新增 `entry_kind` 查询参数（Literal，默认 agent）→ 手填 `importTranscribe`
  带 `entry_kind=manual`；监听目录/粘贴 JSON/文件导入默认 agent；sha256 去重命中旧批时保留首见途径。
  查询面：`list_drafts` 加 `entry_kind`（manual 只见录入；agent=agent∪NULL）/`created_from`/`created_to`
  （UTC 自然日闭区间含当天），view 增 `entry_kind`。**闸门红线**：promote 端点与
  `draft.status='promoted'` 路径、`/mistakes` 页与 API **零改动**（git diff 实取仅本票白名单）。
  前端：nav `/import`+`/intake` 合并为「错题入库」（child 10→9 项），`/import` 旧路由 `<Navigate replace>`
  到 `/intake`；IntakePage 标题统一「错题入库」，列头=草稿/途径/状态/学科/题目/时间/出处/操作，筛选加
  状态（未核对/已核对/全部）、途径（导入/录入）、起止日期；顶部「批量导入」「家长手填」两 tab 容器
  （内容拆分归 P8-35，本票为保证功能不回退暂时内嵌既有 ImportPage，交付报告注明）。
  验证：`test_intake_api` 增 3 用例（manual/agent 写入口径存在性断言、筛选三态+非法值 422、日期闭区间、
  NULL 旧行按 agent、manual 确认转正后记录保留且途径不变）；`test_migrations` head=0029 + 表数 24 +
  0029 up/down/up（旧行 NULL 保留）；seed-vocab head 闸门前移 0029。后端全量 `pytest -q` **1120 passed**、
  前端 `node --test` **176/0**（174+2）、`tsc` 0、`ruff` 全仓绿、守卫 25；presentation sm 165→166、
  sub 100→102；nav 16→15。蕴含靶 1（手填不落 manual）/2（筛选方向反）/3（非法途径放行）/
  4（head 锚点漏同步→docs 守卫红）/5（加 feature flag）各单独见红后字节还原（sha256 一致）。
  **迁移前生产库备份**：`VACUUM INTO D:\MyProducts\StudyDesk\.backups\p834-wengu-pre0029.db`
  （3,420,160 字节，sha256 `5c5ee670ca3942718b81c7bbdc78f97e72cef23c6d61fe6492a65599805ea243`）。
  迁移实录（scratch）：up@0028 24 表无 entry_kind → up@0029 24 表且列存在、旧行 NULL → down@0028 列删、
  业务行保留 → re-up 可重入。DoD 截图（scratch 隔离实例）存工作区外 `.scratch-p834/shots/`。
  残留：tab 内容为过渡内嵌 ImportPage（P8-35 拆分）；手填同报文若先被 agent 导入，去重命中旧批保留 agent。
- **P8-19 课表按学期日期区间制 + period 16 + copy 端点 + 两消费点已合并 PR #115 → main `e7d1c2e`**（2026-12-06，交付分支 `feat/p8-19-timetable-term-range`，基线 `70ddca7` 实取复核；**PR #115 → main `e7d1c2e`**；含后端改动·迁移 0028·SQLite 重建表）：
  R1/D15=B：`TimetableSlot` 加 `date_start`/`date_end`（Date NOT NULL，学期生效区间，含两端）；
  UNIQUE (weekday, period) → (weekday, period, date_start)（同学期同节唯一、跨学期可并存）；新增
  `date_end >= date_start` CHECK。R2/D17=16：period CHECK 1–12 → 1–16。R3 copy 端点
  `POST /api/timetable/copy` 两模式：`term`（source_date 定位源学期 → target_date_start/end）与
  `week`（源周 → 目标周，周一为界复制整周课表），冲突行**跳过计数不覆盖**，返回 copied/skipped/目标区间。
  R4 两消费点：`GET /api/timetable?date=` 只返回该日落在 `[date_start, date_end]` 的课表（前端传今天）；
  backup 原样带出 timetable_slots 新列（测试对导出库 PRAGMA/行值断言）。R5/D16=B：无 feature flag/
  旧模式开关，区间制直接生效。R6 迁移 `0028_timetable_term_range`（down_revision=0027）
  batch_alter_table(recreate="always") 重建，**不新增表**（表数仍 24）：两趟 recreate（加列带临时默认 →
  去默认）解决 SQLite batch 复制遗漏新列问题；既有行保留并取哨兵 1970-01-01（不会被生效过滤命中）。
  `test_migrations` head=0028 + 表数 24 + 0028 up/down/up（含旧行保留、约束集合、再升级）。
  验证：`test_schedule_api` 全面改按学期载荷并新增日期过滤/period16/跨学期唯一/copy 两模式/无 flag
  用例；`test_backup_api` 增课表列与行值；`test_migrations` 连带；`/api/recitations/seed-vocab` 的
  head 闸门随迁移前移 0028（迁移票必然连带）。后端全量 `pytest -q` **1116 passed**、前端
  `node --test` **174/0**（盘上基线实为 171，卡面 167 少算 P8-24 合并；本票 +3）、`tsc` 0、`ruff`
  全仓绿、守卫 25、docs_current_state 13 passed（head 锚点三处 0027→0028 已同步）。蕴含靶
  1（新增表）/2（list 不按 date 过滤）/3（period 仍 1–12）/4（UNIQUE 仍不含 date_start）/
  5（copy 不落库）/6（head 锚点漏同步→docs 守卫红）/7（加 feature flag）各单独见红后字节还原
  （sha256 一致）。迁移实录：up@0027 24 表无区间列 → up@0028 24 表、timetable_slots 七列、period16/
  UNIQUE/区间 CHECK 齐备、旧行保留（哨兵日期）→ down@0027 五列旧约束、数据行仍在 → re-up 可重入。
  DoD 截图（scratch 隔离实例）存工作区外 `.scratch-p819/shots/`。残留：既有行升级后落 1970 哨兵区间、
  需家长重录学期；周复制以周一为界生成单周区间（卡面未细化周界，按此实现并测试）；回退时若跨学期同节
  已并存，旧 UNIQUE 会冲突需先删重复行（迁移 docstring 已写明）。
- **P8-22 套卷持久实体（不存题面·完成写事件）+ 孩子选套 + 家长组卷已合并 PR #114 → main `7f798c9`**（2026-12-06，交付分支 `feat/p8-22-paper-entity`，rebase 基线 `0722da8` 实取复核；**PR #114 → main `7f798c9`**；迁移 0027·D23=B/D33=A）：
  见 CHANGELOG P8-22 条目与 build-plan 合并留痕块；审核方独立复验 24 文件、0027 down_revision=0026、papers 七字段无题面、dictation diff 0、test_paper_api+test_migrations 30 passed、rebase 补回 head 锚点守卫 13 passed；必改清单 test_migrations 路径臆断记第 73 次缺陷 §7 第 59 条。
- **P8-24 番茄钟中断事件 + tick 可配 + 时长现算/服务端校验 + 分档配色已合并 PR #113 → main `da20db9`**（2026-12-06，交付分支 `feat/p8-24-pomodoro-interrupt`，基线 `36c3e20` 实取复核；**PR #113 → main `da20db9`**；D30=B 零迁移·纯逻辑）：
  **R2/D31=A**：`abandon_session` 改为一事两写——`pomodoro_abandoned` 事件（payload `planned_minutes /
  actual_seconds / mistake_id / cause="abandoned"`，`actual_seconds` 服务端按 `occurred_at − started_at`
  现算并 **cap planned_minutes**；idempotency_key=`pomodoro_abandon:{开始秒}`，重放 `created=False`）+
  session→abandoned；不做切走检测/暂停恢复。**R4/D28=A**：`complete_session` 在轮次 active 时按
  `started_at` 服务端校验上报分钟（容差 5 分钟＝最低记账粒度，上限再受 planned_minutes 收口），超差
  抛 `PomodoroDurationMismatch` → 409 且不写事件、不改状态；已完成轮次的重复提交仍走幂等键重放。
  **R3/D26=A**：dashboard 从 `pomodoro_abandoned` 事件派生 `pomodoros_abandoned_today` 与
  `pomodoro_interrupt_rate`（今日 中断/(完成+中断)）；前端仅在家长解锁后显示「专注中断率」卡片，
  孩子页不出现。**R4/R5/D28/D32**：`runtime_config` 新增 `pomodoro_tick_seconds ∈ {1,5,15,60}`（默认 60）
  与三档阈值 `pomodoro_remind_below_pct=50` / `pomodoro_urgent_below_pct=20`（ur 必须 < remind），
  全部热加载并在 `describe_config` 暴露；`/api/pomodoros/active` 向孩子区下发三个展示值。前端
  PomodoroTimer 的 `setInterval` 改按 tick、到点改用独立 `setTimeout` **仅把显示归零并提示**（移除
  原自动提交），配色按剩余百分比三档（>50 蓝 / ≤50–20 黄 / <20 红，信息色非问责色）。
  验证：`test_runtime_config` 增字面守卫（tick 60/choices、阈值 50/20）+ 热加载/非法回退/describe/
  validate；`test_pomodoro_api` 增 abandon 事件+cap/replay、complete 超差拒绝（20>10+5 分钟）、
  5 分钟下限可用、planned 上限、看板中断率 0.5；`test_pomodoro_sessions` 按新口径更新（abandon 事件化、
  完成用例回拨 started_at）；前端 `pomodoro.test` 增 tick/配色/到点不提交三条静态守卫、`dashboard.test`
  增家长门控一条。后端全量 `pytest -q` **1106 passed**、前端 **167/0**（163+4）、`tsc` 0、`ruff`
  全仓绿、守卫 25。蕴含靶 1（abandon 事件类型错）/2（actual_seconds 未 cap）/3（服务端不校验采信客户端）/
  4（孩子页显示中断）/5（tick 硬编码 1000ms）/6（配色阈值硬编码）/7（到点自动 submit）各单独见红后
  字节还原（sha256 一致）；靶 8（加 ended_at/迁移）由 `git diff -- migrations` 空证明。
  **白名单扩展（经决策人 AskUserQuestion 裁定，待审核方追认）**：`test_pomodoro_sessions.py`
  （旧「abandon 不写事件」断言翻转 + 完成用例回拨 started_at）与 `DashboardPage.tsx`（家长门控展示
  中断率）两文件；另 `test_config_api.py` 的 `/api/config` values/sources 精确字典断言补三字段（机械连带）。D30=B：无 ended_at 列、session 表结构零变。DoD 截图五张 headless CDP（scratch 隔离
  实例：正常蓝/剩余 28% 黄/剩余 8% 红、孩子页无中断率、家长页有中断率）存工作区外
  `.scratch-p824/shots/`。残留：校验容差取 5 分钟（卡面未给数值，按最低记账粒度）；`complete` 提前
  完成仍以客户端上报分钟为准（只要 ≤ 已用时+5 分钟）；tick=60 时倒计时按分钟跳变（到点由 setTimeout
  精确归零）。
- **P8-18 背诵到期队列单元优先排序（收窄版）已合并**（2026-12-06，交付分支 `feat/p8-18-due-unit-order`，基线 `fd6182a` 实取复核；**PR #112 → main `af1fff5`**；纯逻辑·零迁移·零数据变更）：
  R1 只改 `due_items` 的 `due.sort` 键为 `(unit 为空, unit 数值感知自然序, scheduled_next or date.min, item.id)`：
  有单元聚组排前并按数字块数值比较（Unit 2 < Unit 10），**NULL 排最后**（现网 1775 条全 NULL → 仍按原
  id 序，无破坏性变更），单元内再按到期日、同到期按 id。自然序实现 `_unit_sort_key`：casefold + 数字块
  `(0,int)`/文本块 `(1,str)` 分型比较（防 "1a"/"a1" 混排 TypeError）。**R3** `is_due` 判定、排期写入、
  `due_total` 口径零改动——只顺序变。零迁移：unit 列定义/索引/数据零碰，无 backfill。
  验证：`test_recitations_api` 并入排序用例（5 条：Unit 1 / Unit 2×2 / Unit 10 / NULL；跨单元不同到期日；
  先断言每条 `scheduled_next` 字面与 `due_total`，再断言新序，确保"仅顺序变"），本文件 **12/12**；
  后端全量 `pytest -q` **1098 passed**、前端 `node --test` **163/0**（零前端改动）、`tsc` 0、`ruff`
  全仓绿、守卫 25。蕴含靶 1（去掉 unit 键）/2（NULL 排最前）/3（单元纯字典序致 Unit10<Unit2）/
  4（排序改动误伤 is_due：丢弃 NULL 行致集合少一条）各单独见红后字节还原（sha256 一致）；靶 5（新增
  迁移/backfill）由 `git diff -- migrations` 空证明。DoD 两张 headless CDP 截图（scratch 隔离实例：
  ability(Unit1) → apple/benefit(Unit2) → abandon(Unit10) → zero_unit_word(NULL)）存工作区外
  `.scratch-p818/shots/`，A 形态卡片流保持，真机观感并入人工验收六单并一。**排序前后对照**（测试口径）：
  旧 `(scheduled_next,id)` = abandon(Unit10,10-27) → apple(Unit2,10-28) → benefit(Unit2,10-29) →
  ability(Unit1,11-01) → NULL；新 = ability → apple → benefit → abandon → NULL。
  残留：只剩 NULL 单元的旧数据行为完全不变；同单元+同到期回退 id 序；无数字的单元按 casefold 文本序
  排在有数字单元之后/之前的自然位置（自然序边界，人工验收观感）。
- **P8-25 看板总—分可展开学科表已合并**（2026-12-06，交付分支 `feat/p8-25-dashboard-subject-table`，基线 `ebb0429` 实取复核；**PR #111 → main `bc6a32b`**）：
  D24=B：DashboardPage 学科区由「每科一张卡片」改为**一张可展开学科表**（学科/收录/已掌握/未掌握/
  掌握率/操作；行尾「展开/收起」+「错题本」两个行内按钮，跳转深链保留）。R2 单开手风琴展开行
  （colSpan 整行）按 `concept.subject === item.subject` **前端过滤现有 concepts** 后复用 `ConceptTable`
  单元格形态渲染（知识点/分类/掌握度）；无该科 concepts 给专属空态。R3 行 data 取 `data.subjects`，
  看板零学科字面数组。K3 三窗口与看板其余指标零改动。
  **前提失实与裁定（如实报）**：卡面称 "ConceptMasteryView 带 subject，dashboard.py 已返回"，
  实读 **services/dashboard.py:119 / api/dashboard.py:52 均无 subject**，与「零后端改动」互斥；经决策人
  AskUserQuestion 裁定**允许最小后端补 subject**：`ConceptMastery`/`ConceptMasteryView` 各加
  `subject: str | None`，值取同函数已加载的 category→`KnowledgeSeed.subject` 映射（无新查询/新聚合/
  新参数/迁移），前端 `DashboardConceptMastery` 同步加字段。**因此 `wengu-api/**` diff 不为 0**
  （4 文件：两处视图 + test_dashboard_api/e2e 字面断言），与票面原红线不符，待审核方追认。
  验证：前端全量 `node --test` **163/0**（160+3）、`tsc` 0；后端全量 `pytest -q` **1097 passed**
  （config 移开→跑→字节还原 sha256 一致）；`ruff` 全仓绿；守卫 25；presentation 连带
  sub 101→99、compact-sm 68→70、DashboardPage SimpleGrid 4→3（卡片改表格，预先纳入）。
  蕴含靶 1（学科区改回 `SubjectEntryCard` 卡片）/2（展开不过滤、取全量 concepts）/3（看板注入学科字面
  数组）各单独见红后字节还原；**靶 4（后端）由 diff 门禁证明**：`git diff --name-only -- wengu-api`
  恰为裁定授权的 4 文件（视图×2 + 测试断言×2），无聚合/端点/迁移文件。DoD 三张 headless CDP 截图（scratch 隔离实例：
  学科表 2 行 → 展开数学仅 2 条数学概念 → 展开英语仅 1 条英语概念、数学自动收起）存工作区外
  `.scratch-p825/shots/`，窄视口/大字档观感并入人工验收六单并一。残留：category 解析不到的 concept
  无 subject，不进任何学科展开行（既有 category_name 为空的同族边界）；展开仅覆盖看板 concepts
  前若干条（弱项排序沿用后端口径，不新增分页）。
- **P8-30 白名单入 API（eligible manifest 派生）已合并 PR #110 → main `af160c6`**（2026-12-06，squash；交付 `f12e9f5`；基线 `8fe025a`；CI 三 job 全绿 api 4m42s / web 32s / transcribe 7s，日志实取 api 1097 passed in 260.57s、web 160/0；审核方独立复验：24 文件无脏、模型/迁移/requirements 零碰 diff 0（零迁移）；eligible 从 derive_subject_manifest 派生（vocab_import_eligible=sources非空、local_seed_eligible=SOURCE_SEED∈sources、local_seed_subject_names 禁第二份清单）；四处硬编码全收编（LocalSeedPage/ParentPage/MEMORY_SUBJECTS/第四处 LOCAL_SUBJECTS loader+local_seed+export_topics_junior）；道法 canonical_subject 归并、科学纳入；前端 useEligibleSubjects；node --test 160/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 38 passed；换靶 local_seed_eligible SOURCE_SEED→SOURCE_LOCAL → 6 failed 判据有牙字节还原；漏第四处 LOCAL_SUBJECTS 记第 70 次缺陷 §7 第 56 条、白名单扩展追认；含后端改动零迁移）：
  R1 `/api/subjects` SubjectItem 加 `local_seed_eligible`/`vocab_import_eligible` 并从 manifest 派生：
  **vocab_import_eligible = entry.sources 非空**（卡面判据）；**local_seed_eligible = SOURCE_SEED in sources**
  ——坐实：LocalSeedPage 业务 = 家长自建章级点，原 `["语文","化学"]` 来自"两科空 seed 起步"旧假设，
  manifest 无字段可还原；按决策人 AskUserQuestion 裁定**以 manifest 为准**扩到全部有 seed 学科
  （白名单扩展 `loader.py`/`local_seed.py`/`export_topics_junior.py` 三文件，待审核方追认）。R2 删除
  `MEMORY_SUBJECTS`/`SUBJECT_LADDERS`：阶梯改 `ladder_for(subject, subjects)` 由调用方传 manifest 派生集合
  （数学类固定 MATH_LADDER、其余 MEMORY_LADDER），`_resolve_subject` 提示学科走同一集合；`recitation_import`
  校验改 `valid_subject_names`；**道法→道德与法治别名归并**（`canonical_subject`，不再作独立学科）、
  **科学随 manifest 自动纳入**；`LOCAL_SUBJECTS` 第四处后端硬编码同步收编（装载器按上游 seed 学科派生、
  创建/列表按 manifest 派生、导出脚本按上游 topics 派生）。R3 前端 `LocalSeedPage.SUBJECTS` 与
  `ParentPage.IMPORT_SUBJECTS` 删除，改吃 `useEligibleSubjects("local_seed"/"vocab_import")`；
  `toEligibleSubjectOptions` 纯函数过滤；`LocalTopicCreatePayload.subject` 由 `"语文"|"化学"` 收宽为 string。
  验证：`test_subject_source` 增 eligible 三源字面断言（数学 True / 化学 False / 英语 False + 第 11 科 True）
  且前端硬编码普查白名单**翻转为空集**；`test_review_policy` 增道法归并 + 科学 memory 阶梯；
  `test_recitation_import` 增"科学纳入 + 道法归并落库"；`test_local_seed` 补上游夹具并验证数学可本地自建、
  非真源学科仍 422；`test_local_namespace` 改为断言两模块不再有 `LOCAL_SUBJECTS`；前端新增
  `localSeedPage.test.ts`（**新建**，盘上原无）与 `subjects.test.ts` eligible 用例。后端全量 `pytest -q`
  **1097 passed**、前端 **160/0**、`tsc` 0、`ruff` 全仓绿、守卫 25。蕴含靶 1（eligible 改回硬清单）/
  2（道法独立保留）/3（科学漏纳入）/4（前端恢复硬编码）各单独见红后字节还原（sha256 一致）。
  DoD 两张 headless CDP 截图（scratch 隔离实例：自建知识点 10 个派生学科标签、家长区导入下拉 10 项无道法）
  存工作区外 `.scratch-p830/shots/`，真机观感并入人工验收六单并一。残留：local_seed_eligible 不含仅
  SOURCE_LOCAL 的学科（上游若移除某科，既有本地点下次装载会被跳过——manifest 派生口径边界，如实报）；
  背诵"新建条目"端点保持严格真源校验，道法别名仅在批量导入侧归并。
- **P8-21 练习效果聚合（每知识点 + 每学科两维）已合并 PR #109 → main `341d905`**（2026-12-06，squash；交付 `94c58f3`；基线 `7cb2b68`；CI 三 job 全绿 api 4m43s / web 28s / transcribe 6s，日志实取 api 1095 passed in 257.62s、web 156/0；审核方独立复验：交付 commit 干净（无 .commit-msgs 临时补丁入库）、后端仅 practice.py+test_practice_stats_api.py 新建、模型/迁移零碰 diff 0；聚合公式 objective=system_quiz/manual、self_eval=student_self 含 fallback 单计、practice_records 单列不混两列（无 source 列）、覆盖率 visible_by_subject via grade_scope_condition（D20=B 作用域分母非全量）、D19 is_correct None 跳过、知识点键 quiz_topic_id→mistake 回退、全 select 只读；formula_fallback 既有归属坐实非臆断；node --test 156/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 1 passed；换靶 objective 漏 manual 不红发现测试覆盖小缺口（实现正确、客观列由 system_quiz 代表有牙）；卡面 D27 未预见 practice_records 无 source 记第 69 次缺陷 §7 第 55 条；含后端改动零迁移）：
  R1 后端新增只读聚合端点 `GET /api/practice/stats`（`subject`/`topic_id`/`days` 可选；挂在 `api/practice.py`，
  未建新模块）：可见集 = `grade_scope_condition()`（与 `api/subjects.py` 同口径，D20=B 分母）；attempts 与
  practice 聚合为**每 (学科, 知识点键)** 桶。**D27=A**：`source ∈ {system_quiz, manual}` 计客观列、
  `student_self` 计自评列（含 formula_fallback 降级行），两列不混算；**D19=A**：practice_records
  `is_correct IS NULL` 未判行跳过、不入已答分母（空白作答本就不建 attempt，正确率仅反映已作答）。
  **attempts 知识点键** = 事件 payload `quiz_topic_id` → 回退 `Mistake.primary_topic_id`（交付报告注明）；
  **formula_fallback 归属实读判分链路**：降级行写入 `attempts.source="student_self"`、事件 payload 带
  `"formula_fallback": true`（review.py:1142-47/1164/1168-1180），故计入自评列 + `fallback` 计数；
  attempts 学科走 P8-20 既有 `_subject_expr` 三路派生。**practice_records 处理（如实报）**：计入「已答 /
  练习（加练）」计数与覆盖率，**不混入两列正确率**（表无 source 列，无法可靠分客观/自评）。
  覆盖率 = seen 知识点键（attempts+practice）∩ 可见集 / 可见集；分科无可见点或零作答时正确率/覆盖率返回
  `None`、前端显「—」。R2 前端 `types.ts` 加两维响应类型、`endpoints.ts` 加 `getPracticeStats(filters)`，
  **展示落点 = RecordsPage**（看板仅全局事件统计，无分科/分知识点结构）顶部新增「练习效果聚合」卡：
  `useSubjects` 学科筛选 + 两表（学科×6 列 / 知识点×6 列：已答、客观正确率、自评正确率、练习（加练）、
  覆盖率）+ 反虚假精确注记（D19=A：仅已作答部分 / 样本不足 3 条仅供参考 / D20 分母口径）。
  验证：`test_practice_stats_api.py` **新建**（盘上原无 `*_stats_api` 测试）：可见集作用域 1/2（grade 17
  出作用域）、coverage 字面 1.0/0.0、数学客观 {2,1} / 自评 {1,1} / 练习 {2,2} / 已答 5 / fallback 1、
  未判行不入分母、topic 仅两行、`?subject=数学` 收窄、聚合前后 attempts/practice/events 行数不变（只读）；
  后端全量 `pytest -q` **1095 passed**（1094+1）；前端 `node --test` **156/0**（155+1）；
  `tsc` 0；`ruff` 全仓绿；守卫 25；presentation sm157/sub101/compact-sm68（预纳入）。蕴含靶 1（覆盖率
  分母改全量）/2（自评混入客观）/3（未判行入分母）各单独见红后字节还原。DoD 两张 headless CDP 截图
  （scratch 隔离实例：全学科 10 行 + 数学/英语数据、选英语收窄至 1 行）存工作区外 `.scratch-p821/shots/`，
  真机观感并入人工验收六单并一。残留：「每套卷」维度等 P8-22；practice_records 无 source 列故加练正确率
  单列不拆；覆盖率按知识点计数、分母为学段作用域内可见集（scratch 实测数学 870）。
- **P8-20 练习记录学科过滤 + 搜索已合并 PR #108 → main `d47c74d`**（2026-12-05，squash；交付 `22156e5`；基线 `7782311`；CI 三 job 全绿 api 6m6s / web 21s / transcribe 6s，日志实取 api 1094 passed in 339.31s、web 155/0；审核方独立复验：attempts/practice_records 无 subject 列、学科三路派生 coalesce(seed_subject[mistake→primary_topic→seed], bank_subject[problem_bank→subject]) seed 优先 bank 正确、换靶 coalesce 反序→test_attempts_subject_derivation_filter_and_search 红字节还原；attempts q 三源 _problem_text 内存对齐 total 筛后重算、practice q SQL ilike；未分科 COALESCE NULL 不丢行（D18=A）；presentation 连带 compact-sm 66→68 零删；node --test 155/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 8 passed；test_attempts_api.py 臆断存在记第 68 次缺陷 §7 第 54 条；含后端改动零迁移）：
  R1/R2 attempts + practice 列表加 `subject`/`q`：学科为**三路派生**（attempts：`mistake_id→Mistake.primary_topic_id→KnowledgeSeed.subject` **优先于** `problem_bank_id→ProblemBankItem.subject`；practice：`topic_id→seed` 优先于 `problem_bank_id→bank`），以 scalar 子查询 + `COALESCE` 在 SQL 侧派生后 `where`，**三路全空为 NULL（前端显「未分科」，过滤时绝不丢弃行，D18=A）**；`q` 对 practice 为 SQL `ilike`（`%`/`_` 转义），对 attempts 按**列表实际展示口径**——Attempt 无 problem_text 列，经既有 `_problem_text`（题库正文 → 事件 payload 的运行时 bank 题面 → 当前版本题干）在内存匹配，total 按筛后重算；两 view 加 `subject: str | None`。R3 前端 `listAttempts`/`listPractice` 加 subject/q；RecordsPage 两表各加「按学科筛选」Select（`useSubjects`）+ 关键词搜索（Enter/搜索）+ 学科列（None 显「未分科」灰徽标），导出沿用当前筛选。验证：后端改动限两 API（无 services diff）+ 两测试；`test_attempts_api.py` **新建**（盘上原无该文件，如实上报）：全部 4 / 英语 2 / 数学 1 / 不存在 0 + 优先级（挂错科题库仍取 mistake 路）+ 未分科不丢 + q 展示口径（题库正文/版本题干）+ `%` 字面；`test_practice_api.py` 新增同族用例（4/2/0 + 优先级 + 未分科 + q 转义）；后端全量 `pytest -q` **1094**；前端 `node --test` **155/0**（+1 接线断言、双表列头 6+7 与 Td 计数更新）；`tsc` 0；`ruff` 全仓绿；守卫 25；presentation compact-sm 66→**68**（两枚搜索按钮，预纳入）；蕴含表靶 1（三路优先级错）/2（丢弃未分科）/3（删 subject where）/4（q 不转义）各单独见红后字节还原；DoD 三张 headless CDP 截图（scratch 隔离实例：attempts 4 行含 2 未分科 → 英语 1 行；practice 数学筛选）存工作区外 `.scratch-p820/shots/`，真机观感并入人工验收六单并一。残留：attempts 的 q 为内存对齐（事件 payload 运行时题面无法 SQL 化，total/分页按筛后重算）；未命中三路派生的行学科为空、按学科筛选时被排除（未分科仅在未筛选时展示）。
- **P8-33 复习考核队列学科筛选已合并 PR #107 → main `42a5e4d`**（2026-12-05，squash；交付 `2cb67a0`；基线 `9e833ec`；CI 三 job 全绿 api 5m23s / web 19s / transcribe 7s，日志实取 api 1092 passed in 295.68s、web 154/0；审核方独立复验：Mistake 模型零碰 diff 0、migrations/requirements diff 0（零迁移派生不存列）；due_queue 删全局 SQL count 改 due_total=len(items) 筛后计 + items[:effective] 截断（due_total 与筛后一致、错配风险解决）、逐行 _resolve_subject 派生覆盖 self_eval/redo 无 quiz；端点 subject Query 透传、DueReviewItem view subject: str|None；前端 getDueReviews 加 subject query、ReviewPage 筛时另取未筛 globalDueTotal、goal 分母全局、removeDue 递减；node --test 154/0、tsc 0、ruff 全仓绿、守卫 25、后端定向 test_reviews_api 16 passed；换靶筛方向 !=→== → test_due_subject_filter_derived_and_due_total 红字节还原；R2 subject 类型标注 str→str|None 记第 67 次缺陷 §7 第 52 条、到期查询全量取回派生筛记 §7 第 53 条架构边界非缺陷；含后端改动零迁移）：
  R1 `due_queue` 加 keyword-only `subject`；`DueReview` 加 `subject: str | None`，逐行调 `_resolve_subject`
  （权威源，problem_bank→category seed→hint）派生——**self_eval/redo 无 quiz 任务同样命中**；subject 非空按
  派生值等值筛 items，**`due_total` 按筛后 `len(items)` 重算**（不再用 SQL `count().where(due_filter)` 的全局数，
  避免 items 筛了而 due_total 仍全局的错配）；R2 `due_reviews` 端点加 `subject` Query（max_length 80）透传 +
  `DueReviewItem.subject`（`str | None`，派生可能失败时置空——以盘上为准）；R3 前端 `getDueReviews(today,
  subject)` + ReviewPage「按学科筛选」Select（useSubjects、clearable）。**纯筛选边界**：不改排期
  （review_scheduled/due_date/rung 筛前后一致，用例断言）、不改掌握度/每日上限；**进度分母仍全局**——
  筛选时前端另取一次未筛 `due_total` 保持 goal 不变（实测「到期 1 道 / 今日任务 0/2 完成」）。
  验证：后端改动严格限于 `services/review.py` + `api/reviews.py`；`test_reviews_api.py` **16/16**（新用例：
  全部 2 / 英语 1 / 数学 1 / 不存在 0，字面钉死；英语用例 quiz=None 的 self_eval/redo 任务靠派生 subject
  命中；筛前后 rung/due_date 不变）；前端 `node --test` **154/0**（151+3 reviewPage 新）；`tsc` 0；`ruff`
  全仓绿；守卫 25；presentation 零变动；蕴含表靶 1（删 subject 筛）/2（只筛 items 不改 due_total）/3（只取
  quiz.subject 致无 quiz 漏筛）/5（前端不接线）各单独见红后字节还原；靶 4（不改排期）由只读设计 + 用例
  断言证明；DoD 两张 headless CDP 截图（scratch 隔离实例：全部 2 道 → 英语 1 道、进度 0/2 不变）存工作区外
  `.scratch-p833/shots/`，真机观感并入人工验收六单并一。残留：未命中派生（无 bank/无考点/无 hint）的题
  subject 为空、按学科筛选时被排除（如实报）；逐行派生使到期查询从 SQL 截断改为全量取回后内存筛+截断
  （家庭数据量级可接受）。
- **P8-32 背诵 due 分科参数已合并 PR #106 → main `5ffd637`**（2026-12-05，squash；交付 `dedf554`；基线 `ed6a0b7`；CI 三 job 全绿 api 5m55s / web 29s / transcribe 6s，日志实取 api 1091 passed in 325.73s、web 151/0；审核方独立复验：后端改动面严格限于 due 端点+due_items+测试、list_recitations 零碰、migrations/requirements diff 0；due_items keyword-only subject + `if subject is not None and subject.strip(): stmt.where(RecitationItem.subject == subject.strip())` 等值+strip、due_total 筛后、遍历/状态逻辑不变（纯 SELECT 过滤不写库不改排期）；前端 getDueRecitations query + RecitationsPage dueSubject/Select/effect/空态双文案、goal 取全局 dashboard；node --test 151/0、tsc 0、ruff 全仓绿、守卫 25；后端定向 test_recitations_api 10 passed + 1 failed=test_dashboard_and_streak_include_recitation（main 对照坐实既有 config 污染非本票，CI 全量 1091 无红）；自造换靶过滤方向 ==→!= → test_due_subject_filter_counts_and_literals 红字节还原；纯筛选边界登记 §7 第 51 条非缺陷；无新审核方卡面缺陷（卡假设投单前已复核，施工与卡一致，未复现 R5 式臆断）；含后端改动零迁移）：
  R1 后端 `get_due_recitations` 加 `subject: str | None = Query(default=None, max_length=80)` 并透传；
  R2 `due_items` 加 keyword-only `subject`：查询在 `status==ITEM_ACTIVE` 基础上按 `RecitationItem.subject`
  等值过滤，`due_total` 按筛后计；零迁移（查询参数不动 schema）；`list_recitations` 零碰；R3 前端
  `getDueRecitations(today, subject)` 拼 query；R4 孩子页「按学科筛选」Select（`useSubjects`、clearable）
  → `load` 调 `getDueRecitations(today, dueSubject ?? undefined)`，清除回全部。**纯筛选边界（报告明示）**：
  subject 只收窄到期展示子集，不改排期（rung/scheduled_next/graduated）/掌握度/任何写入；**进度条 goal
  仍取全局 `recitation_limit`**（实测筛选后仍显示 0/5），「今日到期 N 条」显示筛后 due_total。验证：后端
  改动面严格限于 `app/api/recitations.py` + `app/services/recitation.py`（＋对应测试）；
  `pytest tests/integration/test_recitations_api.py` **11/11**（新增 due 用例：无筛选 3/英语 2/语文 1/不存在
  0，字面钉死）；前端 `node --test` **151/0**（150+1）；`tsc` 0；`ruff` 全仓绿；守卫 25；presentation
  **零变动**；蕴含表靶 1（后端 due 过滤删）/2（端点不透传）/3（前端不接线）各单独见红后字节还原；DoD
  两张 headless CDP 截图（scratch 隔离实例：全部学科 3 条 → 选英语 2 条、进度 0/5 不变）存工作区外
  `.scratch-p832/shots/`，真机观感并入人工验收六单并一。残留：due_total 筛后计使「筛后计数/全局进度」
  并存（按票面边界，如实报）；P8-33（复习队列 due 分科）为姊妹票，另行开工。
- **P8-17 学科筛选控件落地（4 页·R5 按裁定收窄）已合并 PR #105 → main `2f67133`**（2026-12-05，squash；交付 `9294890`；基线 `68dcf1b`；CI 三 job 全绿 api 5m25s / web 23s / transcribe 7s，日志实取 api 1090 passed in 297.48s、web 150/0；审核方独立复验：零后端改动红线 wengu-api/migrations/requirements diff 0、R1 BankPage handSubjectFilter→CategoryPicker subject 接线且 createBankItem payload 不含 subject 仍 topic_id、R2 MistakesPage writeSubject URL 真源、R3 SchedulePage visibleSlots/visibleEvents 派生不改数据、R4 ReviewCalendarPage bySubject 派生 done 照实不筛、categoryPicker.test 透传普查 5→7 连带、presentation 零变动、node --test 150/0、tsc 0、ruff 全仓绿、守卫 25、审核方自造换靶接线改 undefined→R1 红/渲染绕派生→R3 红字节还原；R5 前提失实记第 65 次缺陷 §7 第 49 条、categoryPicker 漏预记第 66 次缺陷 §7 第 50 条、三处裁定经决策人 AskUserQuestion 施工方直接通道审核方追认；纯前端零后端改动零迁移）：
  D29/B4 纯筛选模式落地：R1 BankPage 手填区「学科（筛选考点）」Select（`useSubjects`）→ 主考点
  `CategoryPicker` 传 `subject` 收窄候选，**入库 payload 无 subject、仍只 topic_id**（第 53 次裁定延伸）；
  R2 MistakesPage「按学科筛选」Select 以 **URL 为真源**（`writeSubject` 照 `writeErrorCause` 模式）+
  主考点同步传 subject（删旧「无学科状态」注释）+ 与学科徽标/清除并存；R3 SchedulePage 视图筛选 Select
  同时收窄 `visibleSlots`/`visibleEvents` 展示（不改数据、不与添加表单混淆）；R4 ReviewCalendarPage
  筛选 Select 收窄 `planned`/`events` 与格内计数（`bySubject` 派生；**`ReviewCalendarDone` 无 subject，
  done 照实不筛**）。**R5 按盘上收窄（经决策人 AskUserQuestion 裁定）**：`DueReviewItem`（types.ts:151-164）
  **无 subject**（卡面引用的 types.ts:184 实为 `QuizQuestionView.subject`），纯前端无法筛复习队列；本票
  不做，另登记 **P8-33**（复习考核队列学科筛选，含后端 subject 查询参数）。**机械连带（经裁定）**：
  P8-3 接线普查 `categoryPicker.test.ts` 随 MistakesPage 由不传转传更新（8 实例、透传 5→**7**）；presentation
  分布表**零变动**（本票未新增 size=）。验证：`wengu-api/**` diff 全空、全量 `pytest -q` **1090** 不变、
  前端 `node --test` **150/0**（146+4）、`tsc` 0、`ruff` 全仓绿、守卫 25；蕴含表靶 1/1b/2/3/4/5 各单独
  见红后字节还原；DoD 四张 headless CDP 截图（scratch 隔离实例）存工作区外 `.scratch-p817/shots/`，真机
  观感并入人工验收六单并一。残留：默认列表偏科根治归 P8-26；筛选控件窄视口/大字档观感人工验收。

- **P8-14 悬浮操作区（操作列 sticky）+ 番茄钟全局浮层已合并 PR #104 → main `97cea32`**（2026-12-05，squash；交付 `3f37f3b`；基线 `53e548b`；CI 三 job 全绿 api 3m54s / web 32s / transcribe 16s，日志实取 api 1090 passed in 214.97s、web 146/0；审核方独立复验：零后端改动红线 wengu-api/migrations/requirements 零命中、AppLayout Affix 全局番茄钟+ReviewPage 移除局部挂载含 mistakeId、各列表页 STICKY_OPERATION 只操作列禁整条头部、stickyPomodoro.test 双向断言、test_subject_source/presentation 预先纳入零连带核验成立、node --test 146/0、tsc 0、ruff 全仓绿、守卫 25、换靶整条头部 Thead 加 style→test1 禁整条头部红字节还原；D11=A 全局化已知边界 mistake_id 不关联首题 + ReviewPage 统计刷新延迟登记 §7 第 48 条非缺陷；第 64 次固化教训本票生效未再漏预；纯前端零后端改动零迁移）：
  R1 五个已表格化列表页操作列 sticky（D10=A 只操作区）：BankPage / MistakesPage / RecordsPage（attempts+
  practice 双表）/ IntakePage / ParentPage（条目表+默写卷表）统一 `STICKY_OPERATION`（`position: sticky;
  right: 0; backgroundColor: var(--mantine-color-body)`）应用于「操作」列 Th/Td；标题与其余列随滚动走、
  **非整条头部 sticky**（静态断言 `<Table.Thead style=` 零命中；运行态实测计算样式 `sticky/0px`）；
  R2 PomodoroTimer 自 ReviewPage 局部挂载迁至 AppLayout 全局 `Affix` 浮层（D11=A）：右下角「专注计时」
  可展开/收起，**任何页可开**；ReviewPage 移除局部挂载与导入（零残留）；进行中轮次经服务端 active 端点
  跨页保持（运行态实测：非复习页开始专注 → 切看板 → 浮层仍显示倒计时/完成/放弃）；`PomodoroTimer.tsx`
  组件本身零改动；R3 大字档 × sticky 挤压为**人工验收项**（D10=A 明示不列靶）；R4 后端零改动（active
  端点已跨页）、零迁移。**机械连带（预先纳入）**：presentation 分布表 sm 155→**156**、compact-xs 2→**3**；
  bankPage/intakePage/mistakesPage/recordsPage 四个既有列头测试的 `<Table.Td>` 计数随 sticky 属性更新为
  「带 STICKY_OPERATION 属性的 Td 也计入」（保持列头增删的牙）。验证：`wengu-api/**` diff 全空、全量
  **1090** 不变（config 移开字节还原 sha256 一致）；前端 `node --test` **146/0**（143+3 stickyPomodoro）；
  `tsc` 0；`ruff` 全仓绿；守卫 25；蕴含表靶 2（操作列无 sticky）/3（整条头部 sticky）/4（番茄钟两处都挂）/
  5（都没挂）各单独见红后字节还原；靶 1/6（后端/迁移）零 diff 证明；DoD7 三张 headless CDP 截图存工作区外
  `.scratch-p814/shots/`，真机与 sticky×大字档观感并入人工验收六单并一。残留：760px 窄视口下 verify 徽标
  文案被裁（表格宽度挤压观感）、全局浮层默认收起（展开后固定右下）。
- **P8-13 家长维护归位（背诵手填/灌库/组卷迁 ParentPage）已合并 PR #103 → main `d8b19ae`**（2026-12-05，squash；交付 `0702e48`；基线 `d5d400f`；CI 三 job 全绿 api 5m4s / web 24s / transcribe 6s，日志实取 api 1090 passed in 277.38s、web 143/0；审核方独立复验：后端 app/ 零命中门禁不变、迁移完整性双向（RecitationsPage 维护函数零命中+复习保留、ParentPage 三区 unlocked 门控+RecitationMaintenance 承接+SeedVocabPanel 随迁）、test_subject_source 映射 RecitationsPage[66]→ParentPage[56] 内容未变守卫25绿、parentPage.test 定义形态+双向不重复断言、node --test 143/0、tsc 0、ruff 全仓绿、守卫 25、换靶定义改名→迁入完整+不重复双红字节还原；4866 误列迁移记第 63 次缺陷 §7 第 46 条、白名单连续第二票漏预 test_subject_source 记第 64 次缺陷 §7 第 47 条；纯前端 UI 搬迁零迁移、零后端门禁改动）：
  R1 ParentPage 扩为三区（`unlocked` 三元式门控内）：**背诵维护**（手填 addItem / 批量导入 runImport /
  候选抽词 addSelectedCandidates+undoBatch / 条目状态 toggleStatus / 条目表 20 页+学科筛选）→ **默写卷**
  （组卷 generateSheet、回录 openRecording/submitRecording、sheets 学科筛选）→ **练习记录清理**（现状保留）；
  R2 RecitationsPage **仅留到期复习自评**（due 卡片流 + mark 记得/没记住 + 词卡，A 形态护栏），维护类函数
  与 UI **零残留**（grep 断言）；R3 迁移完整性：维护功能**不在两处重复、不在两处皆无**（结构断言）；
  R4 后端零改动（门禁 require_parent 已在）；R5 迁入后列表规范随迁（PAGE_SIZE=20/Pagination/两处
  useSubjects 派生/已选态「N 词+清空」/四空态文案）；R6 presentation 预先纳入：**分布表零变动、零删显示**，
  SimpleGrid 落点 RecitationsPage→ParentPage（机械连带）；R7 TICKETS 4866 已在出卡提交 `d5d400f` 纠正
  （含迁移列表仅 P8-16/19/22/24，P8-13/14 标注 UI 搬迁票零迁移、票表为准）。**白名单 9→10 裁定**：
  `test_subject_source.py` 白名单数组映射随迁（`pages/RecitationsPage.tsx:[66]` → `pages/ParentPage.tsx:[56]`，
  数组内容未变），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。验证：`wengu-api/**`
  除该守卫映射外 diff 全空；后端全量 `pytest -q` **1090**（config 移开字节还原 sha256 一致；首轮唯一红即
  该守卫映射、更新后复跑全绿）；前端 `node --test` **143/0**（142−6+2+5：recitationsPage 6→2、parentPage 5 新）；
  `tsc` 0；`ruff` 全仓绿；守卫 25；蕴含表靶 1（两处重复）/2（两处皆无）/3（自评按钮删）/4（门控移除）各
  单独见红后字节还原；靶 5/6（后端门禁/迁移）零 diff 证明；靶 7 以 4866 盘上行证明；DoD9 五张 headless CDP
  截图（scratch 隔离实例：孩子页仅复习+迁出提示、家长页锁定提示、三区渲染）存工作区外 `.scratch-p813/shots/`，
  真机观感并入人工验收六单并一。**守卫自检**：靶 2 首轮未红（调用点同名掩蔽函数删除，子串陷阱第四次）→
  改「async function addSelectedCandidates(」定义形态断言后红，如实上报。残留：家长区页篇幅较长（三区纵向
  堆叠），观感人工验收；`SeedVocabPanel`（课标词表灌库）随查迁移至家长区。
- **P8-12 背诵列表（P1）+ 默写卷按学科（P8）落地已合并 PR #102 → main `cbeebbc`**（2026-12-05，squash；交付 `0fdf181`；基线 `b3b5ac4`；CI 三 job 全绿 api 5m42s / web 25s / transcribe 8s，日志实取 api 1090 passed in 315.21s、web 142/0；审核方独立复验：后端改动面仅 recitations/dictation+3 测试、migrations/requirements 零碰、presentation 零变动核验成立、后端 sheets subject 双 stmt total 正确零迁移、activePool 组卷池独立供给防分页毁组卷、到期复习卡片流保留 A 护栏、学科复用 useSubjects 计数2、node --test 142/0、tsc 0、ruff 全仓绿、守卫 25、test_recitations+test_dictation 29 passed、换靶删 subject 与自评 forgot 改坏各红字节还原；test_dashboard 红=本机 config 污染非缺陷 CI 全量 1090 坐实；卡面白名单漏预 test_subject_source 连带记第 62 次缺陷 §7 第 45 条；含后端改动零迁移）：
  R1 后端 `list_dictation_sheets` + `list_sheets` 加 `subject`（`DictationSheet.subject` 等值、与 status
  AND 并存）；R2 前端 `listDictationSheets(status, subject)` + 默写卷区学科筛选（`useSubjects`）；R3 背诵
  条目管理表加 `PAGE_SIZE = 20` 字面 + Pagination + limit/offset（原 limit 200 一次取改为独立分页 effect；
  组卷选择池改由独立 `activePool`（status=active, limit 200）供给，**组卷功能零丢失**）+ 学科筛选；R4 **A 形态
  护栏**：到期复习卡片流与「记得/没记住」自评原样保留（不表格化）；R5 已选态沿用（selectedWords +
  「入库选中的 N 个词」+「清空勾选」）；R6 空态双态（条目表/默写卷各「没有匹配的…/还没有…」）；R7
  **presentation.test.ts 预先纳入白名单且零变动**（本票未新增 size= 声明，分布表原样绿、零删显示）。
  **白名单 12 + 1 裁定**：`test_subject_source.py` 的 RecitationsPage 学科字面数组行号随本票插入
  `PAGE_SIZE` 常量漂移（65→**66**，数组内容未变），经决策人 AskUserQuestion 裁定机械连带更新、待审核方
  确认入留痕（§7 第 32 条）。**盘上备注**：无卡面失实；`test_dashboard_and_streak_include_recitation`
  在未移开本机 config 的定向跑中红属已知配置污染（全量跑/移开后均绿，本票全量 1090 无红）。验证：后端全量
  `pytest -q` **1090**（1088+2 新用例）；前端 `node --test` **142/0**（136+6 recitationsPage 静态守卫）；
  `tsc` 0；`ruff` 全仓绿；守卫 25；蕴含表靶 1/2（后端 subject）/3/4（分页）/5（自评按钮）/6（已选态清空）/
  7（另建学科清单）各单独见红后字节还原；DoD10 十张 headless CDP 截图（scratch 隔离实例：到期卡片流 23 条、
  条目表分页 1/2、语文筛选 1 条、数学筛选空态、默写卷学科筛选/空态、空库三空态）存工作区外
  `.scratch-p812/shots/`，真机观感并入人工验收六单并一。**守卫自检**：靶 5 首轮未红（「没记住」在说明文案
  同字样，子串断言第三次同类失准）→ 改「mark(...,\"forgot\")→按钮文案」结构断言后红，如实上报。
  残留：背诵表与 sheets 筛选为两个独立状态（未联动），观感人工验收。
- **P8-11 错题本（N1）+ 练习记录（S3）列表化落地已合并 PR #101 → main `61c3cab`**（2026-12-05，squash；交付 `af41cc1`；基线 `7780081`；CI 三 job 全绿 api 4m49s / web 16s / transcribe 9s，日志实取 api 1088 passed in 264.06s、web 136/0；审核方独立复验：零后端改动红线 wengu-api/migrations/requirements/print.css/PrintMistakesPage 零命中、范围 9 文件=白名单8+presentation 裁定扩面、N1 表格列头6列+CSV BOM/CRLF+limit200拉全量+PII+保留导出打印、S3 attempts5列不摆作答空列+practice6列含作答+Td计数11+双导出计数2+未判态结构正则 null 分支内、node --test 136/0、tsc 0、ruff 全仓绿、守卫 25、换靶 attempts 加作答列红字节还原；白名单 8→9 扩面审核方追认入留痕 §7 第 44 条渠道纪律第五例；纯前端零后端改动零迁移）：
  R1 N1 `MistakesPage` 卡片流 → 表格行 + 六列头（`LIST_COLUMNS`：编号/题目/知识点/错因/入本时间/操作，
  表头与单元格同源、排序键 id 倒序注释；题干列显式 `size="md"`），`PAGE_SIZE=20`/Pagination 保持；
  R2 N1 新增「导出当前筛选全部」CSV（客户端按 200/页拉全量、UTF-8 BOM/CRLF）+ PII Alert
  「导出含全部题目与作答全文，请勿上传到任何外部服务。」；**保留「导出打印」PDF 跳转**（两按钮并存）；
  R3 S3 `RecordsPage` attempts（`ATTEMPT_COLUMNS`：时间/结果/来源/题目/操作，**考核行 answer_text 恒 NULL，
  不摆作答空列**，表下保留「作答不入库（考核只记对错）」说明）与 practice（`PRACTICE_COLUMNS`：时间/类型/
  结果/题目/作答/操作）双列表各表格化 + 分组合并保留 + 各加 CSV 导出+PII；R4 未判态回归：`CorrectnessBadge`
  null→「未判」结构断言 + answer_text 不摆空列；R5 空态双态（N1「没有匹配的错题/还没有错题」；S3 practice
  「没有匹配的变式/加练记录/还没有变式/加练记录」，attempts 无筛选仅单态，如实说明）；R6 零后端零迁移。
  **白名单 8→9 裁定**：`presentation.test.ts` 分布表机械连带（sm 148→**155**、sub 103→**100**、
  compact-sm 63→**66**、md 7→**9**（两页题干显式 md wrap），其余五档不变、**零删显示内容**），经决策人
  AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。验证：后端零改动（`wengu-api/**` diff 全空，
  全量 `pytest -q` **1088** 不变，config 移开字节还原 sha256 一致）；前端 `node --test` **136/0**
  （126+10：mistakesPage 5 新 + recordsPage 5 新）；`tsc` 0；`ruff` 全仓绿；守卫 25；蕴含表靶 1/2/3（N1）、
  4a/4b（S3 导出/PII）、5（未判分支）、6（PAGE_SIZE）各单独见红后字节还原；靶 7 零后端 diff 证明；
  DoD9 七张 headless CDP 截图（scratch 隔离实例：N1 表格 3 行、N1 筛选空态、S3 考核表 2 行、S3 变式表含
  「未判」、S3 加练筛选空态、N1/S3 空库无筛选空态）存工作区外 `.scratch-p811/shots/`，真机观感并入人工验收
  六单并一。残留：列宽未设提示（观感人工验收）；attempts 无筛选故空态单态；practice 空行（skipped）不入库。
  **守卫自检**：靶 5 首轮未红（「未判」在 CSV 助手同字样，子串断言失准）→ 改 null 分支内结构正则后红，如实上报。
- **P8-10 核对列表（M2/IntakePage）落地 + 后端补 subject/q 已合并 PR #100 → main `7aa15c8`**（2026-12-05，squash；交付 `5630e53`；基线 `2da5610`；CI 三 job 全绿 api 4m23s / web 27s / transcribe 7s，日志实取 api 1088 passed in 242.76s、web 126/0；审核方独立复验：范围 12 文件=白名单11+presentation 裁定扩面、后端 json_extract subject 等值+problem_text ilike 通配符转义 SQL 层 total/offset 正确 test_intake_api 16 passed、前端 subject/q 函数体内贯通+IntakePage A 双层（表格5列头+展开三列并排回显保留+PAGE_SIZE=20+Pagination+筛选+空态双态）、intakePage.test 三列回显恰3span 特异性断言、node --test 126/0、tsc 0、ruff 全仓绿、守卫 25、换靶错答label与subject错key各红字节还原；白名单 11→12 扩面审核方追认入留痕、规范§2.5 Pagination 失实记第 60 次缺陷 §7 第 42 条、卡面⑤测试文件失实记第 61 次缺陷 §7 第 43 条；含后端改动零迁移）：
  R1 后端 `list_intake_drafts` + `list_drafts` service 加 `subject`（`normalized.subject` 等值）与 `q`
  （`normalized.problem_text` ilike、`%`/`_` 转义按字面），经 SQLite `json_extract` 只读查询、**不改
  normalized 存储**，与 status AND 并存；R2 前端 `IntakeDraftFilters.subject/q` + 函数体内传参 + IntakePage
  学科 Select（`useSubjects`）与关键词搜索框（Enter/搜索，与 CategoryPicker 考点筛选并存）；R3 **A 双层**
  （决策人裁定）：队列改表格行 + 五列头（`LIST_COLUMNS`：草稿/学科/题目（卷面原文）/出处/操作，表头与
  单元格同源、排序键 id 倒序注释），点行/「展开核对」在行下方展开 **DraftCard 原样保留 题目｜错答｜正答
  三列并排回显** + 确认表单（核对功能零丢失）；R4 `PAGE_SIZE = 20` 字面 + **补 Pagination**（现状无）；
  R5 空态双态（有筛选/搜索「没有匹配的草稿」/ 无「还没有待核对草稿」）；R6 不做导出（M2 不在 D08 三页）；
  R7 规范 §2.5 IntakePage 行纠正为「20/页，有 Pagination（P8-10 落地）」。**白名单 11→12 裁定**：
  `presentation.test.ts` 分布表机械连带（sm 145→**148**、xs 27→**28**、compact-sm 60→**63**，其余六档不变、
  **零删显示内容**），经决策人 AskUserQuestion 裁定、待审核方确认入留痕（§7 第 32 条）。**盘上备注**：
  卡面⑤「find 无 *intake*/*import* 命名测试文件」失实——盘上既有 `tests/integration/test_intake_api.py`
  （q/subject 用例并入该文件第 16 个用例）与 `test_imports_api.py`。验证：后端全量 `pytest -q` **1088**
  （1087+1 新用例，config 移开字节还原 sha256 一致）；前端 `node --test` **126/0**（121+5 intakePage 静态
  守卫）；`tsc` 0；`ruff` 全仓绿；守卫 25（EOL 6+docs 13+subject 6）；蕴含表靶 1–7 各单独见红后字节还原；
  DoD9 五张 headless CDP 截图（scratch 隔离实例：队列 5 列头/20 行/分页、展开三列回显、学科+关键词筛选
  命中 12 条、筛选未命中空态、空库无筛选空态）存工作区外 `.scratch-p810/shots/`，真机观感并入人工验收
  六单并一。残留：展开内容较高（DraftCard 全表单）——观感人工验收；`q` 仅题干全文。
- **P8-9 题库列表（H1/BankPage）落地 + 后端补 q 关键词已合并 PR #99 → main `7434396`**（2026-12-04，squash；交付 `ccb633b`；基线 `21191cc`；CI 三 job 全绿 api 5m55s / web 28s / transcribe 8s，日志实取 api 1087 passed in 329.06s、web 121/0；审核方独立复验：范围 10 文件=白名单9+presentation 裁定扩面、施工疏漏本地/远端 main 均 21191cc 未污染、后端 q 转义 AND 并存 test_bank_api 5 passed、前端 q 贯通+列表化七要素、显示内容零删、node --test 121/0、tsc 0、ruff 全仓绿、守卫 25、换靶 q 错 key 与 PAGE_SIZE 改 50 各红字节还原；白名单 9→10 扩面审核方追认入留痕、卡面⑤导出先例失实记第 59 次缺陷 §7 第 41 条；含后端改动零迁移）：
  R1 后端 `list_bank_items` 加 `q`（`problem_text` ilike、`%`/`_` 转义按字面、与 status/topic_id/subject
  AND 并存）；R2 前端 `BankItemFilters.q` + `listBankItems` 传参 + BankPage 题目关键词搜索框（Enter/搜索
  提交，与 CategoryPicker 考点筛选并存互不替换）；R3 `BankItemCard` 卡片流 → 表格行 + 七列头
  （`LIST_COLUMNS` 字面集合、行单元格与列头同源、列宽提示、排序键 id 倒序注释）；R4 `PAGE_SIZE=20` 字面
  + Pagination + limit/offset（移除 limit 200 一次性取数）；R5 导出当前筛选全部（按当前筛选分页拉全量 →
  CSV UTF-8 BOM/CRLF 客户端下载）+ PII Alert「导出含全部题目与作答全文，请勿上传到任何外部服务。」与
  `BackupPage.tsx:125` 同口径；R6 空态双态（有筛选/搜索「没有匹配的题目」/ 无「还没有题目」）；R7 操作列
  行尾编辑/作废（sticky 归 P8-14 未做，学科筛选归 P8-17 未加）。**白名单裁定**：`presentation.test.ts`
  分布表机械连带更新（sm 141→**145**、sub 106→**103**、xs 24→**27**、compact-sm 57→**60**，其余五档不变；
  源于卡片→表格与搜索/导出控件，**零删显示内容**），经决策人 AskUserQuestion 裁定、待审核方确认入留痕
  （§7 第 32 条），白名单 9→10 文件。验证：后端全量 `pytest -q` **1087**（1086+1 新 q 用例，config 移开
  字节还原 sha256 一致）；前端 `node --test` **121/0**（116+5 bankPage 静态守卫）；`tsc` 0；`ruff` 全仓绿；
  守卫 25（EOL 6+docs 13+subject 6）；蕴含表靶 1–7 各单独见红后字节还原；DoD9 四张 headless CDP 截图
  （scratch 隔离实例：表格 7 列头/20 行/分页、搜索命中共 18 条、搜索未命中空态、空库无筛选空态，均含 PII
  提醒）存工作区外 `.scratch-p89/shots/`，真机观感并入人工验收六单并一。残留：列宽提示为百分比启发式、
  长题干行高较高——观感人工验收；`q` 仅题干全文，不含答案/考点名（考点名走 CategoryPicker）。
- **P8-8 列表规范设计票已合并 PR #98 → main `c8438c2`**（2026-12-04，squash；交付 `b4fa84d`；基线 `790cc6c`；CI 三 job 全绿 api 6m0s / web 21s / transcribe 6s，日志实取 api 1086 passed in 329.24s、web 116/0；审核方独立复验：范围 5 文件白名单、后端/迁移/依赖/src/typography 零碰、node --test 116/0、tsc 0、ruff 全仓绿、守卫 25、规范文档七维度+两坑+D07/D08+六页清单实读准确；§四-1 坐实规划 G5「五处已在」失实记第 58 次缺陷；纯文档零代码零迁移零后端改动）：
  G5 六页列表形态不统一。按 D07=A 一次定规范：新文档 `docs/frontend-list-spec.md`（与
  `frontend-typography.md` 并列的呈现真源，**不另立字号/行高**，全部引用 typography 七档）。
  **七维度**（每维含应然值 + 现状差异实读 + 落地票验法）：列头（命名/对齐/排序键声明）、行高
  （字号档联动、禁手写 px、大字档随 scale）、操作列（sticky 只操作区 D10=A、主操作 compact-sm）、
  空态（统一文案+位置+筛选双态）、分页（D08=C 统一 20/页、Pagination 统一、打印域豁免）、
  已选反馈（批量选中「已选 N 项+清空」）、未判态（`is_correct` NULL 显式「未判」）。**两坑**：
  组卷行 `answer_text` 恒 NULL 不摆空列；`is_correct` 可 NULL 不默认判对。**D08=C 导出**：错题本/
  题库/练习记录三页「导出当前筛选全部」+ PII 提醒与 `BackupPage.tsx:125` 同口径（建议文案
  「导出含全部题目与作答全文，请勿上传到任何外部服务。」）。**六页清单**：H1 `BankPage` /
  M2 `IntakePage` / N1 `MistakesPage` / P1 `RecitationsPage` / P8 `PrintDictationSheetPage`+
  `pages/dictationPrint.ts` / S3 `RecordsPage`，附后端参数实读矩阵。**落地 6 票建议**：P8-9（H1）、
  P8-10（M2）、P8-11（N1+S3）、P8-12（P1+P8）、P8-13（家长维护归位）、P8-14（sticky 操作区）。
  **盘上备注两处**：① H1 后端 `GET /api/bank/items` 有 status/topic_id/subject/limit/offset 但
  **无 `q`**，关键词查询归落地票 P8-9 补参；② M2 缺 `subject`/`q`，归 P8-10 补参（票表已列）。
  验证：零代码改动（`src/**`、`wengu-api/**`、`migrations/**`、`requirements.txt`、`print.css`、
  `frontend-typography.md` diff 全空）；后端全量 `pytest -q` **1086**、前端 `node --test` **116/0**、
  `tsc` 0、`ruff` 全仓绿、EOL 6 + docs 守卫 13 全绿。残留：规范可执行性与落地切分靠人工评审
  （蕴含表靶 1/2/4 人工、靶 3 文档内判据直查、靶 5 不列靶）。
- **P8-31 大字档字号随 scale 放大修复已合并 PR #97 → main `852e689`**（2026-12-04，squash；交付 `ebccb79`；基线 `e29d8a6`；CI 三 job 全绿 api 6m24s / web 28s / transcribe 7s，日志实取 api 1086 passed in 354.28s、web 116/0；审核方独立复验：node --test 116/0、tsc 0、ruff 全仓绿、守卫 25、换靶裸px/calc不含scale各红字节还原、运行时 CDP 探针独立跑 normal 13/16/18/14/20/24+computedScale=1、large ×1.25 六档比值1.25；纯前端零迁移零后端改动）：
  P8-4 回归 T5（§7 第 39 条）：`theme.fontSizes` 裸 px，Mantine 自定义档按字面输出、不吃 `--mantine-scale`，
  大字档间距/圆角放大而字号不动。R1 六档改 `calc(<px> * var(--mantine-scale))`（非 rem 形态：以 px 锚定，
  正常档不受根字号影响）；R2 正常档逐档 **13/16/18/14/20/24px 不变**；R3 大字档每档 = 正常档 ×1.25；
  R4 守卫双层：`typography.test.ts` 静态改版（`fontSizes` 块解析后逐档钉 calc 形态字面 + 形态断言禁裸 px，
  两侧字面）＋ CDP 运行时探针（scratch 隔离实例：六档 CSS 变量 span + 真实 Text 各测正常/大字档，
  比值逐项 1.25，真实 Text 16→20px）；R5 三处自述对齐（theme.ts 注释 / `docs/frontend-typography.md`
  §一§四 / CHANGELOG P8-31 条目 + P8-4 条目**勘误注**）。**盘上备注**：任务 D 所列「§7 第 39 条」盘上
  已存在（`e29d8a6` 落盘），无需重复添加（以盘上为准）。验证：后端零改动（`wengu-api/**` diff 全空，
  全量 `pytest -q` **1086** 不变）、前端 `node --test` **116/0**（条数不变）、`tsc` 0、`ruff` 全仓绿、
  EOL 6 + docs 守卫 13 全绿；蕴含表靶 1/2 静态各 RED→GREEN（字节还原 sha256 一致）、靶 3/4 运行时红演示
  （注入裸 px → 正常/大字档比值恒 1.0；注入 sm 17px → 正常档断言红）、靶 5 零改动面 diff 证明；
  DoD8 探针前后（正常档/大字档）截图存工作区外 `.scratch-p86/shots/`，真机观感并入人工验收六单并一。
  残留：calc 形态依赖 `--mantine-scale` 在 :root 定义；小数计算值（16.25/17.5/22.5px）观感人工验收。
- **P8-6 导航命名三改 + 家长组加「设置」+ 家长区页壳与清空按钮落位已合并**（2026-12-04，**PR #96 → main `0ab9e8d`**（squash；交付 `2602e6e` + 审核方折入 `1e2e4ca`；基线 `2250df2` 实取复核；CI 三 job 全绿 api 5m41s / web 22s / transcribe 7s；远端分支已删并 ls-remote 复核；纯前端零迁移零后端改动）：
  R1 `lib/nav.ts` 三改 label（导入→**错题导入**、核对→**错题入库核对**、学科 seed→**自建知识点**）+ 家长组追加
  /setup「设置」与 /parent「家长区」（NAV 12→14：9 孩子 + 5 家长）；R2 新路由 `/parent` + `pages/ParentPage.tsx`
  页壳（未解锁显示「需家长解锁」提示不渲染操作区；首个落位 = 清空练习记录：按钮、确认弹窗、`clearPractice`
  调用链自 RecordsPage 整体迁移，成功后显示已清空条数）；R3 设置仅加 NAV 项，AppLayout 横幅逻辑一字未动；
  R4 `nav.test` 14/9/5 + 家长组 to 五项 + label 全表钉死、`presentation.test` 分布表实取重钉（sm 139→**141**、
  xs 24→**24**（−1+1）、其余七档不变、总数 345→**347**）、`recordsPage.test.ts` 改写为 RecordsPage 三关键字
  零命中 + ParentPage 三件套/门控/反反转 + /parent 路由静态断言（保名未改名，覆盖率口径不变）。
  **盘上备注一处**：卡面⑥ head `1d6f85f` 系治理提交前 SHA，盘上 `origin/main` = `2250df2`（以盘上为准）；
  实现备注：未解锁提示用三元式渲染以保 §7 第 36 条反反转断言字面（全文无 `{!unlocked && (`），操作区仍为
  `{unlocked && (` 门控。验证：后端零改动（`wengu-api/**` diff 全空，全量 `pytest -q` **1086** 不变）、前端
  `node --test` **116/0**（113 + nav 1 + recordsPage 2）、`tsc` 0、`ruff` 全仓绿、EOL 6 + docs 守卫 13 全绿；
  蕴含表靶 1/2/3/4a/4b/5 各 RED→GREEN（字节还原 sha256 一致）、靶 6 零改动面 diff 证明；DoD8 五张 headless CDP
  截图（scratch 隔离实例 8100/5174 + 独立 SQLite，非真机）存工作区外 `.scratch-p86/shots/`，真机项并入人工验收
  **六单并一**。残留：家长区页在 P8-13 前内容单薄（壳+清空）；清空按钮不再以列表空态置灰（ParentPage 不持有
  列表，空表清空为无害 no-op 返回 deleted:0）。
  **审核方复验（2026-12-04）**：前端 116/0、tsc 0、ruff（venv pinned）绿、docs13+EOL6+subject6=25 全复跑；11 文件=白名单、后端/迁移/requirements diff 零、LF/UTF-8/无 BOM、wengu-web 76 文件 CR 0；分布表独立重算吻合（sm141/sub106/xs24/total347，基线对照仅 sm+2、零删 UI）；换靶 5 枚新靶（家长组顺序互换、孩子组 label 漂移、锁定提示字样摘除、/parent 路由摘除、档位漂移 sm→xs）各自见红后字节还原；截图目检 3/5（锁定/解锁/记录页），生产库 attempts=5、practice_records=0 只读核对确认真 DELETE 仅落 scratch 实例；折入 `1e2e4ca` 补 recordsPage.test.ts 末行换行（EOL 守卫不覆盖此项）。六点裁定：三元式门控接受（反反转断言仍有效）、保名接受、disabled 空态消失+条数反馈接受（缺口记 P8-13）、分布表核实、headless 截图接受（真机并入六单并一）、第 56 次卡面缺陷登 §7 第 38 条。
- **P8-5 破坏性端点门禁已合并**（2026-12-04，**PR #95 → main `b385a8a`**（squash；交付 `c4bb175` + 审核方折入 `ea5ea3b`；基线 `09ca9a4` 实取复核；CI 三 job 全绿 api 5m59s / web 21s / transcribe 8s；远端分支经 API 删除并 ls-remote 复核；零迁移）：
  三个破坏性端点此前无 `require_parent`。R1 `DELETE /api/practice`/`/api/practice-records` 挂门禁（未解锁
  403）；R2 删 `DELETE /api/attempts` 端点 + 模型 + 函数（不删 attempts 表与数据）；R3 RecordsPage 清空按钮/
  弹窗仅解锁渲染（P8-6 过渡态）；R4 新守卫 `test_destructive_endpoints.py`（静态普查 + 403 存在性 + 405 不存在）。
  **盘上修正两处**：① 删端点后 `DELETE /api/attempts` 实为 **405**（GET 仍在，卡面 404 有误）；② 卡面
  「三测试文件解锁连带」实为 test_mistakes_api 零改动、test_practice_api 补 unlock、test_reviews_api 删端点测试。
  验证：全量 `pytest -q` **1086**（1084 −1 +3）、`ruff` 绿、前端 `node --test` **113/0**（112+1）、`tsc` 绿；
  靶 1/3/4/5 各 RED→GREEN、靶 2/6 diff/断言证明。
- **P8-4 排版规范表 + 基准字号 + 大字档 1.25 + 绝对 px 清零 + 普查守卫改版已合并**（2026-12-03，**PR #94 → main `366da20c`**（squash；交付 `956e2c5` + 审核方折入 `a3d7427`；基线 `666f17c` 实取复核；CI 三 job 全绿 api 5m00s / web 26s / transcribe 8s；远端分支经 API 删除并 ls-remote 复核；纯前端零迁移零后端改动）：
  全站此前无基准字号（Mantine 默认）。R1 `theme.fontSizes` = `xs13/sm16/md18/sub14/lg20/xl24`（新增
  自定义档 `sub`），题干渲染处（ReviewPage 原题重做 / QuizQuestionCard / ExplanationSlot / RecordsPage）
  显式 `size="md"`；R2 大字档 1.15→**1.25**；R3 屏显绝对 px 3 处改 rem（打印域豁免）；R4 `presentation.test`
  「341 总数断言」改版为各档分布字面表 + 新增 `typography.test.ts`；R5 compact-xs 18 处审计（16 主 CTA→
  compact-sm、2 次要切换保留）；R6 关键提示 xs→sub（106 改 / 24 保留）；R7 新文档
  `docs/frontend-typography.md`。**连带项（必改清单枚举之外，均限 size/compact/px/theme 变更行、以 diff
  为准）**：R6 xs→sub 波及约 24 文件。验证：后端零改动（`wengu-api/**` diff 全空，全量 1084 不变）、前端
  `node --test` **112/0**（109 + 3）、`tsc` 绿；靶 1–5 各 RED→GREEN、靶 4/6 diff 证明。残留：全局抬升字号
  观感变化、`sub` 自定义档、暖/深色可读性——靠三档截图人工验收。
- **P8-3 CategoryPicker 一次修全站已合并**（2026-12-03，**PR #93 → main `03c3ffac`**（squash；交付 `88c836f` + 审核方折入 `66f73ab`；基线 `36ea40d` 实取复核；CI 三 job 全绿 api 6m07s / web 22s / transcribe 9s；远端分支经 API 删除并 ls-remote 复核；纯前端零迁移零后端改动）：
  核对页主考点不按草稿学科过滤、空输入整页化学（B1）。R1 `CategoryPicker` 增 `subject?: string` 透传
  `searchTopics(query, limit, subject)`；R2 label 改新纯函数 `lib/topicLabel.ts`（`名称 · 学科 · 年级/册`，
  10–16 加「册」、1–9「N 年级」、文本原文、空省略、semester 附后）；R3 `limit` 默认 20→50；R4
  `nothingFoundMessage` 双态。接线**随盘上裁定**（决策人 AskUserQuestion，待审核方确认）：8 实例 5 传
  （BankPage 详情/编辑、IntakePage、MistakeDetailPage×2）+ 3 不传（BankPage 手填/筛选、MistakesPage，
  各注释指回 P8-17）——卡面「7 传 1 不传」盘上实读有误（手填表单/已入库筛选区无学科状态）。
  新增 `tests/topicLabel.test.ts` + `tests/categoryPicker.test.ts`。验证：后端零改动（`wengu-api/**` diff 全空，
  全量 1084 不变）、前端 `node --test` **109/0**（99 + 10）、`tsc` 绿；靶 1–6 各 RED→GREEN（字节还原）。
  残留：空输入默认集仍按 `(subject,id)` 排序（顺序未改，通览归 P8-26）；搜索型选择器无分页（P8-26）。
- **P8-7 日历硬事件投影 + 计划行学科/题干 + /review?date= 参数面已合并**（2026-12-03，**PR #92 → main `65b3157`**（squash；交付 `d847bed` + 审核方折入 `5cd8295`；基线 `cc14eb1` 实取复核；CI 三 job 全绿 api 6m04s / web 24s / transcribe 6s；远端分支经 API 删除并 ls-remote 复核；零迁移）：
  考试日放宽复习上限此前在日历上「看不见」。R1 `build_calendar` 增硬事件投影（`CalendarDay.events` =
  `{title,kind,subject}`，**不含 note**）；R2 计划行增 `subject`/`problem_text`（学科复用
  `services.subjects.subject_for_topic`+`load_topics` 唯一口径，映射不到 → `None` 前端显「未分科」；
  题干取当前版本、服务端截断 ≤60 字，>60 取前 59 字 + `…`）；R3 前端日历格事件徽标（exam 红/competition 黄/
  leave 灰/other 蓝，有 leave 日「N 道」标灰）、选中日详情卡列事件（标题+学科无 note）、计划行学科徽标 +
  题干截断；R4 `ReviewPage` 读 `?date=`（纯函数 `lib/reviewDate.ts`，非法/空/越界年回今天），透传
  `getDueReviews`/`getDueRecitations`，非今日页头投影提示，日历「去复习」改 `navigate(/review?date=…)`。
  新守卫 `tests/unit/test_calendar_projection.py`（5 条）+ `tests/reviewDate.test.ts`（5 条）。
  **连带项（卡面必改清单漏列，如实上报）**：`types.ts`（响应模型新字段）、`presentation.test.ts`
  （size= 普查 332→341 机械漂移）；`endpoints.ts` 卡面写「透传 today」实为已支持、零改动。
  验证：全量 `pytest -q` **1084 passed**（1079 + 5）、`ruff` 全仓绿、前端 `node --test` **99/0**（94 + 5）、
  `tsc` 绿、EOL 6 / docs 守卫 13 不受牵连；蕴含表靶 1–7 各 RED→GREEN（字节还原）。残留：done 侧仍全量
  扫 9 类事件；历史日期 `exam_today` 反映「该日有无 exam」而非当年放宽结果；`?date=` 越界由后端 422 兜底。
- **P8-2 前端学科收编 5 处通用清单已合并**（2026-12-03，**PR #91 → main `a6c8106`**（squash；交付 `aa9198f` + 审核方折入 `a3d7427`；基线 `origin/main` `e340d69` 实取复核；CI 三 job 全绿 api 5m49s / web 19s / transcribe 9s；远端分支经 API 删除并 `ls-remote` 复核；零迁移零后端改动）：
  前端学科清单 5 处写死/自由文本（ImportPage / SetupPage 数组、RecitationsPage 手填 TextInput、
  SchedulePage 科目与事件 TextInput）统一收编到 P8-1 的 `GET /api/subjects`：新增 `listSubjects()`、
  `SubjectInfo`/`SubjectsResponse`、纯函数 `toSubjectOptions()`（字典序派生）+ `useSubjects()` hook，
  5 处一律改 Select/展示消费该 hook。守卫 `test_subject_source.py` 前端普查由「登记 4 处数组」翻转为
  「通用学科字面数组零命中、2 处后端白名单镜像豁免」；前端新增 `tests/subjects.test.ts`（Select 数据源 =
  mock `/api/subjects` 派生，靶：改回硬编码 → 红）。**口径随盘上裁定两处（决策人 AskUserQuestion 做出、
  待审核方确认入留痕）**：① R2「TSV 补第 10 科（科学）」作废——科学仅小学内容（grade 1–6、无初中 7–9，
  盘上逐学科统计证实），`docs/templates/topics_junior.tsv` 保持 9 科（= seed 全部初中学科）不补，
  「9 vs 10」作作用域差异记录不修；② R1「7 处一律 /api/subjects」收窄为「5 处通用清单」，
  LocalSeedPage（`LOCAL_SUBJECTS` 语文/化学）与 RecitationsPage IMPORT（`MEMORY_SUBJECTS` 背诵导入白名单）
  两处后端白名单本票不动、留待 §7 第 32 条欠账统一收编。**BankPage 本就动态、无需改动**（卡面「7 处/7 文件」
  计数有误，实际 5 文件 7 处）。验证：后端零改动（`wengu-api/app/**` diff 全空）、全量 `pytest -q`
  **1079 passed**（P8-1 基线不变，仅守卫断言翻转）、`ruff` 全仓绿、前端 `node --test` **94/0**（92 + 2）、
  `tsc --noEmit` 绿；靶 1/3 各 RED→GREEN（字节还原）。残留：LocalSeedPage / RecitationsPage IMPORT 两处
  白名单仍硬编码（等后续票统一收编）。**审核方独立复验（2026-12-03 折入时）**：全量 1079 宿主机
  复跑闭合；换靶两枚施工方未跑过的新靶各自见红后字节还原（SetupPage 注入通用数组→红、
  删豁免条目→红）；TSV 直读 1268 CRLF/0 LF-only 且 diff 空；白名单两处常量逐字未动（前端真名
  `SUBJECTS`/`IMPORT_SUBJECTS`，施工方报告写后端名 `LOCAL_SUBJECTS`/`MEMORY_SUBJECTS`——语义对、
  名字指代需按 §7 第 33 条为准）；CR 全仓普查 377 文件违规 0 替代 git-subprocess 环境性假红；
  前端 94/0、守卫 6/6、docs_current_state 13 passed。
- **P8-1 学科清单单一真源·后端已合并**（2026-12-03，**PR #90 → main `89db54f`**（squash；交付 `46c4fdd`；基线 `origin/main` `4c97890` 实取复核；CI 三 job 全绿 api 3m59s / web 26s / transcribe 9s；远端分支本次真删并 `ls-remote` 复核；零迁移零新依赖零前端改动）：
  学科清单此前在 7 处各自写死/自由文本（TSV 9 科 vs seed 10 科）。按 D01=A 立单一真源：
  R1 新增 `GET /api/subjects`（孩子可读免 PIN）返回 `{subjects:[{name,topic_count,in_scope_count,
  sources}],derived_at}`，`derive_subject_manifest()` 动态派生 = `knowledge_seed` 实际学科 ∪
  `source='local'` 自建 ∪ 词表覆盖「英语」，`name` 字典序、`sources ⊆ {seed,local,vocab}`、
  作用域计数复用从 `api/seed.py` 抽取的 `grade_scope_condition()`（同一把尺，仅抽取不改语义）。
  R2 受控校验：`create_item`（背诵）与课表/日历事件 `subject` 写入必须 ∈ 真源集合，否则 422
  `subject_not_in_source`（校验集合与 R1 同一函数派生，禁止第二份清单）；历史行不回填不归一。
  R3 新守卫 `tests/unit/test_subject_source.py`（6 条：三源并集 + 存在性防空集恒真、插第 11 科
  立即出现证明无硬编码、三条写入路径拒绝、历史自由文本行不动、作用域边界字面 9/16、前端 4 处
  学科字面数组登记，P8-2 合并后翻转为零命中）。**与卡面的偏差（已上报决策人）**：① `app/main.py`
  注册路由未列必改清单（必要越界）；② R2 严格校验与「明确不改其余测试文件」冲突——空库真源只有
  「英语」，5 个既有测试（schedule 3 + dictation 1 + recitations 1）在空库写「数学/语文/化学/物理」
  会 422，经决策人裁定补 `KnowledgeSeed`（条数不变仅 setup 改动）（2026-12-03 审核方注：该裁定经
  施工方 AskUserQuestion 由决策人直接做出、审核方未在环，交付报告写作"经你裁定"与补记"经决策人
  裁定"两种表述不一，以本注为准；内容经审核方验收追认，渠道纪律见 §7 第 32 条）；③ DoD3「写入第 11 科 → 201」
  与盘上不符：`POST /api/recitations` 返回 **200**、课表/事件返回 201，守卫按盘上；④ R3c「现有
  7 处命中」与盘上不符：学科字面数组实为 **4 处**（卡面「7 处」含手填/科目 TextInput 自由文本点，
  非数组，由后端 R2 兜底）。验证：全量 `pytest -q` **1079 passed in 649.55s**（1073 + 6）、`ruff check --no-cache .`
  全仓绿、前端零改动 `node --test` **92/0**、`test_repo_eol.py` 6 passed 不受牵连；零迁移
  （head `0026_recitation_source`、23 表）。残留：真源含 vocab 覆盖 ⇒ 英语恒在（D01 并集口径必然
  结果，记录不修）；`sources` 供 UI 标注自建/词表来源。**审核方独立复验（2026-12-03）**：全量算术
  闭合 1073+6=1079；换靶三枚施工方未跑过的新靶各自见红、字节还原（只删日历事件校验→红 / 只删
  词表并入→红 / 作用域尺去 cast→红）；`grade_scope_condition` 抽取为逐字搬家、语义未动；
  `SubjectNotInSource` 挂 `RecitationInvalid` 之下且 except 顺序正确，批量导入逐行收敛。
- **P5-23 部署指引禁令扫描面扩到 agent-ops.md 与 DEPLOY.md 已合并**（2026-12-02，**PR #89 → main `1890a4f`**，squash；交付 commit `89957c3` + 审核方 R2 空档自证折入 `84042e7`；基线实取 `origin/main` = `c47aac1`；纯守卫 + 治理文档，零生产代码、零迁移、零新依赖、零前端改动）：
  `test_docs_current_state.py` 新增 `GUIDANCE_SCOPE_DOCS = (*MANAGED_DEPLOY_DOCS, "docs/deploy/agent-ops.md", "DEPLOY.md")`
  （四份部署指引的超集），把"旧指引值必须等于派生现行版本"（`_OLD_GUIDANCE_RE`）与"未来式锁标签句禁令"
  （`_FUTURE_LOCK_RE`）两条检查从 `test_managed_deploy_guidance_has_tag_self_check` 的 `MANAGED_DEPLOY_DOCS`
  循环移出，放进新测试 `test_tag_guidance_rules_hold_across_guidance_scope()` 遍历四份——覆盖面由超集接管，
  不重复也不留空档。新测试自带防空集三件（恰四份 + 逐字含两新面；与 `HISTORY_EXEMPT_PATHS` 无交集；
  每份先断读到非空且 >200 字符）与 R4 反向对照（写成派生现行版本放行、`v0.8.0` 拒绝）。**不扩
  `MANAGED_DEPLOY_DOCS`**：它另牵动 Docker 安装命令相等与版本段自查两条规则，扩它会误红 `agent-ops.md`。
  验证：守卫文件 **13 passed**（12 → 13）、全量 `pytest -q` **1073 passed**（1072 + 1）、`ruff check --no-cache .`
  全仓绿、静态 8 + EOL 6 不受牵连、前端零改动 **92/0**；7 靶各自 RED→GREEN（字节还原 SHA-256 一致）。
  四份部署指引正文与零改动面 diff 全空；零迁移。残留：扫描面清单式（新增第五份仍需手工入面）；只禁两种句式。
  审核方复验（不采信施工方自述）：守卫文件 **13 passed**、`--collect-only` **1073 collected**、
  静态 8 + 英文 README 7 = 15 passed、`ruff` 全仓绿、前端 `node --test` **92/0** 复跑、
  CHANGELOG 四个钉住串仍 `[4, 1, 1, 1]`、五文件 CR=0 / 无 BOM、四份指引正文与其余 12 个测试
  逐行证明未动；审核方 4 探针换靶（字节还原全部一致）——两条禁令整段删掉 **红**、只注释掉
  未来式那一条 **红**（注释剥离有效）、禁令缩进改深一层 **红**（收集期语法错）、
  **把自证块本身删掉 绿**。
  **记审核方两笔**：**第 46 次卡面缺陷**——卡面 R2 写了"不许两边都删（空档）"却**没配任何可证伪断言**
  （折入前整段删禁令可全绿），折入 `84042e7` 补的源码级自证即为此；**第 47 次指示缺陷**——审核方给的
  三行自证写法**实测恒绿**：`src[src.index("def test_tag_guidance…"):]` 切到文件末尾，把自证断言自身的
  字面量也包进 `body`，使 `in` 检查永远为真；施工方按原样加上后跑破坏态发现"13 passed 没抓到缺口"，
  才收窄成"`def` → 自证块之前 + 剔除整行注释"。教训（新纪律出处见 §7 第 31 条）：**凡自证/元断言，出指示时必须自带
  "在什么变异下必须红"，并自己先在盘上跑一遍**。另注一处审核方数字笔误：折入指示写"还原后 14 passed"，
  实为 13 passed / 13 collected（只加断言不加测试），施工方按盘上如实记 13、未跟随错误数字。
  **自证天花板定性**：探针"把自证块本身删掉"仍全绿——源码级自证的极限就是"自证自身可被删除"，
  再套一层自证仍可删，最终兜底只能是 git 历史与评审；这不是返工点。哨兵函数式
  （`_assert_tag_guidance_clean()` 用文本双向真实调用，约 10 行）解决的是另一件事——防重构导致的
  **误红**（如把禁令里的 `text` 改名，字面匹配即失效而假红，此点由字面匹配逻辑直推、未实测）
  与让断言检验语义而非写法——仍留作注意项，不在本票面。
- **P5-22 发布现状对账 v0.9.0 + 守卫改为自派生已合并**（2026-12-02，**PR #88 → main `0efacdfe`**，squash；交付 commit `6dbb5a2` + 审核方事实修正折入 `18c7756`；基线 `7a7b2cd`；纯文档 + 一个测试文件，零生产代码、零迁移、零新依赖、零前端改动）：
  `test_docs_current_state.py` 不再把现行发布版本写死——新增 `current_release()` 从
  `CHANGELOG.md` 自上而下第一个 `## [x.y.z] - YYYY-MM-DD` 小节派生（存在性断言 + 紧跟
  `## [Unreleased]` 且中间不许夹其他 `## [` 小节的位置断言），`from-zero.md` 现行段与 STATUS 头部
  「现行已发布标签」分句都改断派生值；提交号只做 7–40 位十六进制**格式**断言；旧指引禁令扩面为
  「凡 `现在请跟 \`vX.Y.Z\`` 必须等于派生现行版本」（原只抓 `v0.[1-7]`，`v0.8.0` 漏网）；STATUS 三处
  历史发布句只断"恰 3 行 + 含 `9bbcb6b`"，删掉版本/提交号/日期三元组硬编码；元守卫禁止三种写死
  形态并断言派生函数有调用点。今后发布只需 CHANGELOG 定版小节 + 文档翻现行句，**不再需要改守卫**。
  文档翻正：`from-zero.md` 现行标签 → `v0.9.0` → `94b9a45`（tag 对象 `d4f2dd8`）、GitHub Release
  已发布（2026-12-02，id `465662934`），历史成因句原样保留；STATUS 头部与 §7 第 30 条同步。
  审核方复验：文档守卫 **12 passed**（9 → 12）、静态守卫 8 + 英文 README 7 = 15 passed、
  `--collect-only` = **1072 collected**（1069 + 3）、`ruff check --no-cache .` 全仓绿、CHANGELOG
  四个钉住串计数仍 `[4, 1, 1, 1]`、六文件 CR=0 / 无 BOM、明确不改面 diff 全空；审核方 5 探针换靶
  ——非现行段插旧指引 红、`current` 赋常量 红、小节夹位 红、合法但错误的提交号 **绿**（证实"只做
  格式断言、不保证发布事实"的残留风险表述准确）、`agent-ops.md` 写旧指引 **绿**（覆盖面外，
  已登 §7 第 30 条留账）；交叉引用 §7 第 29 条不落空。折入一笔（`18c7756`）：CHANGELOG `[0.9.0]`
  定版说明原写"标签点 `cc9437b`"是重打标签前的旧事实，改为现行值并把旧值以括注保留
  ——**审核方指出的事实修正，非施工方自查发现**；该错由审核方在重打前写下，同记本条。
  **另记第 45 次卡面缺陷（审核方）**：本卡任务 C 只要求"STATUS 头部现行句 + §7 追加一条"，
  **没要求交付区新增本票条目**，导致合并留痕时无处可写、由审核方补此条——与 §8 中 P5-15
  补严条款点名的缺口同族，属复发，不记施工方。
- **P4-7 部署脚本假失败根治已合并**（2026-12-01，**PR #87 → main `762f6fb`**，squash，交付 commit `9a883e1`；基线 `c405805`；只改两份根目录启动脚本 + 新增一个纯文本静态守卫 + 五处文档，零生产代码、零迁移、零新依赖、零前端改动）：
  ① **stderr 合并假失败**：`deploy-local.ps1` / `run-trial.ps1` 各自内联 `Invoke-NativeText`
  （照 `scripts/remote-check.ps1` 样板四步：存旧值 → 临时 `Continue` → 只取 `$LASTEXITCODE` →
  `finally` 还原；输出逐行 `Write-Host` 上屏），pip / `npm install` / `npm run build` /
  `alembic upgrade head` 全部接入（4 + 2 处），四条中文失败文案与 `Start-Process` 后台起服不变。
  ② **旧 pip 编码**：`deploy-local.ps1` 在首次 pip 前自设 `$env:PYTHONUTF8 = "1"`、pip 加
  `--disable-pip-version-check`（未加 `pip install -U pip`）；`run-trial.ps1` 按定案不设
  （反向断言钉住）；`requirements.txt` 一字未动。③ **守卫**：新增
  `wengu-api/tests/unit/test_deploy_scripts_static.py`（8 条：helper 四步齐备、逐文件被调用、
  调用全覆盖与裸调用禁行、PYTHONUTF8 位置与 run-trial 反向、pip 静默与禁自升级、参数/端口/URL/
  文案逐字、BOM+CR 字节、`2>&1` 只许在 helper 内；只读文本与字节，绝不执行 PowerShell）。
  验证：后端全量 **1069 passed in 512.04s**（1061 基线 + 8）、Ruff 全仓绿、迁移/EOL/文档/
  部署脚本静态守卫 **23 passed**、前端零改动 **92/0**；14 靶全部 RED→GREEN、字节还原
  SHA-256 一致。**真机验收（施工方，独立副本 + 新建 venv，日志在仓库外）**：Run1 全流程
  （建 venv → pip 装 50 包 → dist 存在跳过构建 → 空库 alembic 升至 `0026_recitation_source` →
  停旧 8000 → 起服）`SCRIPT_RC=0`、`/health` 200；`-Stop` 停服并释放端口；Run2 幂等重跑
  RC=0、health 200；Run3 把 Node 移出 PATH（`node_found=False`、`npm_found=False`）仍 RC=0、
  health 200；单独复验 `pip_LASTEXITCODE=0`、`alembic_LASTEXITCODE=0`。**假失败因果复现
  （旧脚本副本 + `2>&1` 捕获对照）按卡面留给审核方**；人工验收欠账登 §7 第 28 条。
  **实测残留**：`PYTHONUTF8=1` 下 pip/alembic 的中文输出经 PowerShell 5.1 管道按 GBK 解码
  **呈乱码**（验收日志可见，退出码与功能不受影响）；父会话可先
  `[Console]::OutputEncoding=[Text.Encoding]::UTF8`，是否在 helper 内对齐编码留另票。
  `git grep -n "2>&1" -- "*.ps1"` 命中 5 行：`scripts/remote-check.ps1` 样板 1 + 两脚本 helper
  各 2（1 注释 + 1 调用行），无新增吞错用法。**卡面与盘上不符三处已上报**：基线应为 `c405805`
  而非"P5-21 后的 main"、§7 现最大编号已是 27（新条实取 28）、前端基线已 92 而非 75。
  **合并 ≠ 验收通过**：审核方 3 探针换靶——两脚本同步改名 helper 红、删 `$code = $LASTEXITCODE` 红、
  **deploy 新增裸 `git fetch origin` 绿（守卫覆盖面外）**：裸调用模式只盖 `& $py` / `& $npm.Source` /
  `npm install` 三族，属卡面枚举四类调用的边界，已登 §7 第 28 条并写明「新增原生命令必须同步扩守卫」；
  PS 5.1 `[scriptblock]::Create()` 解析两脚本 OK、四条中文文案 `Select-String -Encoding UTF8` 全可读；
  真机复核与假失败因果复现（旧脚本副本 + `2>&1` 捕获对照）由审核方执行（§7 第 24 条欠账链），
  施工方 4 轮验收日志在仓库外 `Temp\p47-*.log`，验收后已用新脚本还原预览服务（`/health` 200）。
- **P7-1 界面呈现适配已合并**（2026-12-01，**PR #86 → main `c69e6be`**，squash；交付 commit `9bc23fa` + 审核方漏口折入 `ee95859`；基线 `0f7657e`；纯前端，零迁移、零新依赖、零后端改动、零 API 契约改动）：
  顶栏配色改三态分段按钮（浅色 / 护眼暖白 / 深色）；暖档不新增第三种 Mantine scheme——
  `colorScheme` 仍取 `light`，以 `<html data-wengu-warm="true">` 叠加新文件 `src/warm.css`
  （排在 `@mantine/core/styles.css` 之后导入），只覆盖 `--mantine-color-body #f7f2e7` /
  `--mantine-color-text #26211a` / `--mantine-color-default-border #d9d0bd` 三变量，
  语义色板（blue/teal/red/green）实测逐字不变；两存储键正交（内置键仍只写 `light|dark`，
  暖旗标走 `wengu-warm-value`），呈现偏好只进 localStorage，不进 app-config/数据库；
  防闪白内联脚本同批预设 `data-wengu-warm`（只接受合法枚举）。字号两档：正常档逐字等于现状
  （不设 scale），大字档走全局 `--mantine-scale` 字面 **1.15**（键 `wengu-font-scale-value`），
  332 处 `size=` 声明一处未改。全站唯一 Container 按 `resolveContainerSize(viewportWidth)`
  四档取值（767/768、1279/1280、1599/1600 相邻两侧断言），7 处 `SimpleGrid cols`（4 文件）
  补 `lg/xl` 档；`print.css` 对暖档豁免（打印永远白纸深字），既有 hex 与 `@media print`
  白底逐字未改，注释点明 `styles.css` 即 `@mantine/core/styles.css`。
  后端零改动：施工方全量 **1061 passed in 591.08s**、审核方 `--collect-only` 实取 **1061 collected**；
  前端 `node --test` **92 tests / 0 fail**（P6-7 基线 75 + 新增 17，合并后 main 复跑同数）、
  `tsc --noEmit` exit 0 零输出、`vite build` exit 0（index-*.js 990.58kB / index-*.css 236.37kB）；
  施工方 13 个变异探针全部 RED→GREEN（12 有牙靶 + 1 后端配置键白名单探针，字节还原 SHA-256 一致）；
  **审核方 5 探针换靶**：`#f7f2e7`→`#f7f2e8` 红、断点 `1600`→`1601` 红、注释里加一行 `size="sm"` 红、
  `index.html` 枚举校验放宽成 `if (w)` 红、`toPresentationMode` 优先级翻转**绿（漏口）**——该漏口由
  `ee95859` 补两条断言封住，重跑同靶变红、还原 SHA-256 一致；PR #86 CI 三 job 全绿
  （api 5m41s / web 15s / transcribe 11s），合并树与分支树同为 `98499ea`。
  人工验收（截图 17 张，存仓库外 `p71-shots/`，不随仓库提交）：三档各一张（暖档 body 实测
  rgb(247,242,231)、正文不蓝、语义变量不变）；大字档看板/背诵页/打印预览各一张（scale=1.15、
  无页面级横向溢出）；CDP 精确视口 360/412 无溢出、1600/2560 Container 均封顶 1320px 居中、
  指标卡到 5 列；暖档刷新属性先行不闪白、分段按钮选中态与三切往返正确。
  残留：断点表为可调口径（未测屏幕分布）；`--mantine-scale` 同时放大间距/圆角，compact 控件
  观感待真机试用；暖档仅在 light 生效；打印与屏幕白底不一致为有意设计。**P7-1 卡面与盘上
  不符一处已上报**：卡面声称基线 = P5-21 合并后的 main，实际开工时 `origin/main` 已到
  `0f7657e`（多两笔 docs 提交），按盘上为准以 `0f7657e` 为基线。**合并 ≠ 验收通过**：真机人工验收
  13 项一条未结（17 张截图系 headless + CDP 模拟视口，施工方已如实披露，并澄清 360px 右侧裁切是
  headless 最小窗宽钳制的假象）；审核方**第 44 次卡面缺陷**（`size=` 计数代理指标与意图不同构）与
  两条产品级发现（2560 留白仅从 1140 抬到 1320、暖档下卡片内部仍纯白）一并登 §7 第 27 条。
- **P5-21 部署文档标签/发布现状对账 + 装软件步骤补全 + 守卫加固已合并**（2026-12-01，PR #85 → main `d0e8330`，squash，交付单 commit `654c809`；基线 `54a0b04`）：
  纯文档 + 一个测试文件，零生产改动、零迁移、零新依赖。`from-zero.md` 第 1 步改检查→安装→验证，
  四项 winget ID（`Git.Git` / `Docker.DockerDesktop` / `Python.Python.3.12` / `OpenJS.NodeJS.LTS`）
  各配官网兜底、验证命令与重开终端提示；Docker 补 WSL2、虚拟化只查不改、`docker ps` daemon 就绪；
  Node 仅构建期并保留免 Node dist 拷贝路径；`netsh` 保留段不动。第 2 步与文末标签段改跟最新已发布
  标签 + `git describe --tags` 自查，现行 `v0.8.0` → `afe4907`、Release 已发布（2026-11-30，
  `id=463275640`）；`docker.md` 补字面一致安装命令。守卫新增 4 条形态断言并补 P5-20 两处豁免面
  （A/E token 口径对齐、§5.2 扫续行、E 组静默 return 改 assert），原有 5 测试断言未放宽。
  10 文档变异靶 + 2 旧洞探针均红→绿/旧洞放行→新守卫红，SHA-256 还原一致；后端 **1061 passed in
  486.20s**、Ruff 全仓绿、迁移/EOL/文档守卫 **39 passed**。四个 winget ID 只读 show 核实可解析；
  未安装软件、未打 tag/发 Release。**残留**：形态守卫不保证写死值正确；极老 Win10 winget 兜底官网；
  BIOS 改法不写；人工通读评审待审核方。发布/打标签这类审核方侧动作也必须走留痕，本票三处 v0.7.0
  历史句只加时间性括注、不改写。
- **P5-21 审核方复验 + 合并树对账（2026-12-01）**：7 文件恰为白名单（+220/−39），禁改路径
  （`app/**`、`migrations/**`、`requirements.txt`、`wengu-web/**`、`scripts/**`、两份部署脚本、
  `README.md`）diff 全空。读码确认：第 1 步四项标题与 `winget --id` 字面齐、验证命令与"重开终端"
  提示逐项在、虚拟化只给查法、daemon 就绪判据与免 Node 拷贝路径讲清、`netsh` 保留段未动；第 2 步
  改为派生现行标签（审核方用真实输出验：`git describe --tags` = `v0.8.0-2-g654c809` →
  `-replace` 后 `v0.8.0`，逻辑正确且未执行 checkout）；文末标签段保留历史成因；`docker.md` 命令与
  from-zero 字面相等。守卫侧确认 §7 第 20 条两处豁免面**真补掉了**（A 组口径与 E 对齐为 `\d{4}_`、
  `_status_52_sentence` 纳入缩进续行、E 组静默 `return` 改 assert），原有 5 测试断言未放宽，
  豁免清单做成常量并断言与受管面不相交，且自带 `version_paragraphs > 0` 空集防护。
  运行态自跑：守卫 **9 passed**（5 旧 + 4 新）、全量 **1061 passed / 0 failed**
  （733 + 319 + 9，collect 恰 1061）、ruff 绿、EOL + 迁移 30 passed；先核实工作树在交付分支
  `654c809` 才取数。`654c809` 与合并树 `d0e8330` tree 同为 `594c253`。
  **自主 5 探针（机制避开施工方 11 条），其中两条我的预期是错的，如实记**：① 缺 `--source winget`
  → 红（字面锚定有效）；② 未来式句**去反引号**变体 → 我预期漏抓，实际**红**；③ 旧标签指引
  **去反引号**变体 → 同样预期漏抓，实际**红**——②③都被"段落级版本号必配自查命令"这条更硬的规则
  抓住，说明守卫覆盖面优于卡面那两条正则，**是我的探针假设过宽**；④ 自查命令写成
  `git describe --tags --abbrev=0` → 绿（子串包含使语义等价写法仍合格，属设计取舍非漏抓）；
  ⑤ 从豁免清单删掉 `CHANGELOG.md` → 绿（**清单内容无测试钉**，只钉了与受管面不相交），
  记为覆盖面局限。全部变异逐条还原，SHA-256 一致。
  **本票记第 43 次卡面缺陷（口径自相矛盾，归审核方）**：DoD 10 的普查命令写成全仓
  `grep -rn … docs README.md *.md`，**未限定作用面**——而卡面正文与投单块自身就把这些字符串当
  禁令描述引用着，导致该命令必然非 0，与 R1"只管 from-zero / docker 两份"自相矛盾。施工方未迎合
  卡面，按实际处置并在交付中说明命中全在卡面引用行、受管两文件命中 0，处置正确。DoD 10 已就地
  改为限定作用面写法（见 TICKETS P5-21）。
  **人工评审（施工方未代写结论，由审核方执行）**：通读第 1 步四项与第 0 步形态表，形态 A/B 的
  数据目录与 inbox 双路径仍分明；winget ID 只读 `winget show --exact` 可解析（未安装软件）；
  未打 tag、未发 Release。
- **P6-7 词卡富化已合并**（2026-11-30，PR #84 → main `69af37f`，squash，交付单 commit `f044041`）：
  新增孩子区只读 `GET /api/recitations/vocab-detail?prompts=<逗号分隔>`，大小写敏感精确匹配，
  上限 20；空批/批内空串/重复项均按固定契约返回，词表缺失或坏结构 200 降级。响应顶层四键、
  单项十二键，详情只从 JSON seed 内存索引读取，不写 SQLite、不缓存、不常驻；不展示 `pos`、
  中文助记或卡片级语源。背诵页首次展开一次批量获取本页 prompts，之后本地渲染；独立纯函数与
  `VocabCard` 组件负责区块，空字段整块省略、释义默认一行可展开、未审核词显示 Badge + Tooltip。
  后端新增 8 条、前端新增 6 条；后端全量 **1057 passed in 491.32s**，Ruff、迁移/EOL/文档守卫绿；
  前端 **75 tests / 0 fail**、lint 绿、build **5.24s / 810 modules**。十个变异靶 RED→GREEN，
  隔离真实 seed + 临时库人工验收覆盖 Friday/apple/未命中词/缺词表，Badge、Tooltip、字段、折叠释义
  与空区块省略均可见；反复展开仅 1 次详情请求，单次 **402.5ms**，控制台 error/warn 为 0。
  零迁移，head 仍 `0026_recitation_source`、业务表仍 23 张。残留为每次请求重装词表、词形/词根
  缺值与信息密度待孩子反馈；P6-6/P4-2 既有验收欠账不勾销。
- **P6-7 审核方合并前复验 + 合并树复跑（2026-11-30）**：12 文件恰为白名单（+754/−14），基线正是
  卡面落盘后的 `034307d`；`app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、
  `requirements.txt`、`client.ts`、`package.json`、`run-trial.ps1`、`deploy-local.ps1` diff 全空。
  读码确认 R1–R6：端点**无家长门**（孩子可访问）、`by_word` 精确匹配无 casefold、上限校验复用
  `MAX_DAILY_RECITATION_LIMIT`、坏结构 → `index=None` → **200 降级**、恒定 4 键 + 单项 12 键、
  `word_roots` 解包即丢弃 mnemonic、**全程不碰数据库**；前端 `buildCardSections` 空字段整块不出现、
  `unaudited` 提示优先、`collectPagePrompts` 去重截 20、页面 `vocabRequested` ref 保证一次批量。
  自主 **5 探针换靶**（机制避开施工方 1–10）全红：`found_count` 改 `len(items)` → 3 failed、
  顶层漏 `vocab_available` 键 → 8 failed、超限改静默截断 → 1 failed、命中项 `reason` 污染成
  `"ok"` → 2 failed、`word_roots.path` 错位 → 1 failed；源码字节级还原（SHA-256 `2644b94982fd2488`）。
  **真仓独立实测**（非 fixture）：`Friday,apple,miss,Miss,zzz-not-a-word` → 200、`requested=5
  found=4`、单次 **0.4333s**；**`miss` 与 `Miss` 各自命中且 `senior_tier` 分别为「义务教育」与
  null**（精确匹配生效、无串档）；`apple` 的 `word_roots=[]`；未命中项九字段全 null +
  `reason="not_found"`；空批 200 `requested=0`；21 条 422；`prompts=,apple` → `reasons=['empty', None]`；
  缺词表目录 → 200 `vocab_available=false` `reason="vocab_unavailable"`。后端分五批实跑
  **1057 passed / 0 failed**（729+68+99+152+9）、collect 恰 1057、ruff 绿、迁移/EOL/文档守卫
  35 passed；前端 **75/75/0**、tsc 绿、build 6.33s。`f044041` 与合并树 `69af37f` tree 同为
  `8a18444` → 该 1057 即合并后 main 的数。
  **核实边界如实标注**：施工方这次真做了人工验收，其数据面我全部独立复现；但**渲染层本身**
  （折叠交互、Tooltip 视觉、去重后的实际请求次数）无测试框架，只能采信其人工回执、不声称复现。
  审核方探针瑕疵如实披露：首次真仓探针因控制台 GBK 编码崩溃（音标含 `æ`），加
  `sys.stdout.reconfigure` 重跑后才出结论，非产品问题。
- **P4-2 Windows 原生单进程部署已合并**（2026-11-29，PR #83 → main `61de803`，squash，交付单 commit `0942c27`）：
  根级 `deploy-local.ps1` 一条命令准备 venv/依赖、按需构建 dist、迁移后启动单个
  `127.0.0.1:8000` uvicorn；已有 dist 时只需 Git + Python，Node/npm 不参与。FastAPI 在全部
  路由后条件托管 `/assets/*` 与 SPA GET 深链，未知 API/data GET/POST 保持 404 JSON；
  不挂仓库根、不加 CORS、零迁移/零新依赖，compose 因镜像无 dist 而零行为变化。
  部署文档统一 A=5173 / B=8000，保留形态 A `data/` 与形态 B `wengu-api/data/` 双库警告。
  自动验证：后端 **1049 passed**、Ruff/35 守卫绿、前端 **69/0** 与 build 绿、10 靶 RED→GREEN；
  **PowerShell 全流程、Stop/重跑/免 Node、耗时与原生 P6-6 UI 回验仍阻塞**（8000 被既有
  Docker/WSL relay 占用，未停止任何既有进程）。
- **P4-2 审核方合并前复验 + 合并树复跑（2026-11-29）**：12 文件恰为白名单（+513/−44），
  compose/Dockerfile/nginx/`wengu-web/**`/`run-trial.ps1`/`scripts/**` diff 全空。读码确认
  R1–R6 逐条落地：双条件容忍门、挂载在全部路由之后、fallback 排除 `api` **与 `data`** 前缀
  （后者为满足 `/data/wengu.db` 安全断言的合理延伸）、未匹配 POST 回 405+`Allow: GET`
  （语义改善，全量绿证无消费方破坏）、脚本 BOM+LF / 免 Node 分支 / Node≥18 检查 / 拷贝
  dist 提示齐全；**默认路径有两条 Settings 值断言单测**（堵死靶 5 悬空面）。审核方 **4 探针
  换靶**全红：`/assets` 挂错目录、排除集去 `data`、容忍门去 index 检查、`web_dist_dir` 去
  `_resolve`；源码字节级还原。真机 8100 端口单进程实测（真实 dist、不碰 8000 试用栈）：
  `/`、`/recitations`、真实资产 `index-iEfEyur9.js`（985KB）全 200，`/api/nonexistent` 与
  `/data/wengu.db` 均 404 JSON，`/health` 无恙。审核方探针瑕疵如实披露：一条 `$ASSET`
  变量在命令链中途丢失致资产 404 假象，硬编码文件名重测澄清，非产品问题。
  合并树 `61de803` 与交付树 `0942c27` tree 同为 `25f24b0` → 全量 **1049 passed / 0 failed**
  即合并后 main 的数。
  **登记两项欠账（决策人 2026-11-29 照合拍板）**：① PowerShell 脚本人工验收转 12-01 试用
  窗口（§7 第 24 条）；② `Stop-OnPort 8000` 在同机 Docker 运行时会强杀 Docker 端口转发
  进程、殃及 compose 栈可达性——按卡面口径属"照 run-trial 写法"非施工偏差，试用日在 8000
  被 compose 占用时不要跑 `deploy-local.ps1`，隐患登 §7 第 25 条，视反馈随 P4-2b 处置。
- **P4-4 后端健壮性与可观测性小修已合并（PR#51 → `cb6ab4c`）**（2026-11-13，分支 `feat/p4-4-robustness`，设计文档 §19-E）：
  ① **seed 装载失败显式降级**——新增进程内状态 `app/seed/state.py` + `loader.classify_seed_error()`
  把异常映射成安全类别（`format/json/io/unknown`，绝不回传 `str(exc)`/绝对路径/题目/堆栈）；
  `main.py` lifespan 改 `logger.error(类别)` + `set_seed_status`（**不用 `logger.exception`**，其堆栈含
  题目 repr 与路径会泄漏 PII），服务**仍以空 seed 继续启动**（不崩溃、不静默）。公开只读
  `GET /api/setup/status` 增 `seed_loaded`/`seed_error`，前端 `AppLayout` 在 `seed_loaded===false`
  渲染红色横幅「学科 seed 未装载：检查 seeds/data/*.json」。② **迁移 0023（可逆）**给
  `learning_events.occurred_at` 建 `ix_learning_events_occurred_at`（`sa.inspect` 守卫幂等 up/down、
  纯加索引不碰 0008 append-only 触发器、不 batch 重建），head→`0023`。③ **同步 IO 收口**：
  `save_config` 写盘改 `await asyncio.to_thread(_write_json, …)`（含 `os.fsync`），与 `backup.py` 一致，
  原子写 + `asyncio.Lock` 文件锁语义不变。④ `docs/deploy/backup-restore.md` 补 §8「0013/0019 逻辑可逆·
  数据不可回退，升级前备份硬前置」（未改历史迁移内容）。实跑 **610 passed**（unit 369 / integration 230 /
  e2e 11）、`ruff check --no-cache .` 绿、`npm run lint`/`test`(20：16 基线 + 4 新增 seedBanner 纯函数单测)/`build`(6.05s) 绿；
  横幅显隐逻辑抽为 `wengu-web/src/setup/seedBanner.ts` 纯函数 `shouldShowSeedBanner` + 4 条 Node 单测承担 durable 回归保护
  （浏览器截图因环境不支持未做，原 DOM 取证记录保留为历史事实）；浏览器取证坏 seed→
  横幅出现、修复→横幅消失（in-app 浏览器隐藏态截图不可用，改 DOM 断言 + 无障碍快照）；两次可证伪
  RED→GREEN（改坏 0023 downgrade 索引名、`logger.error`→`exception` 各让对应用例变红再改回变绿）。
  **残留**：`occurred_at` 索引为前瞻性——dashboard 仍 `ORDER BY id` 全量加载 + Python 排序，查询计划未变、
  未重构 dashboard（按禁止）；`to_thread` 暴露的模块级锁跨循环脆弱性已用 conftest 每测试换锁隔离（仅测试）。
- **P4-5 掌握度改近期窗口已合并（PR#52 → `c7511cb`）**（2026-11-13，分支 `feat/p4-5-mastery-window`，设计文档 §5.4 / §19-E）：
  `recompute.mastery()` 从「该 concept 全历史正确率」收敛为「**最近 `MASTERY_WINDOW_SIZE`=20 次计入作答**正确率」——
  按 concept 过滤 + 双来源（`student_self`/`system_quiz`，缺 source 旧事件按历史自评）+ 申诉去重（同一 grading 只计最高版本），
  按 `occurred_at + repr` 稳定排序取末尾 20；**样本 < `MASTERY_MIN_SAMPLE`=5 回退全历史**。两常量模块级、不做运行时可配。
  **修的是**：旧实现下「很久以前答对多次、最近连错」的孩子 mastery 仍高，经 `review_interval` 的 `×(1+mastery×4)` 反把复习间隔拉长。
  **影响面**：`review._mastery_for`（多 concept 取最小）、`dashboard._concept_mastery`/`_mastery_curve` 三处消费方
  **仅当 concept ≥20 条计入事件时值才变**，**复习间隔可能整体缩短属预期**；启发式窗口非时间衰减、仍可整体重算。
  **一字未改**：`GRADUATION_STREAK`=3 / `is_graduated` / `stats` / `review_interval` 公式形状 / 多 concept 取最小。
  实跑 **618 passed**（unit 377 / integration 230 / e2e 11，+8 条 DoD 单测）、`ruff check --no-cache .` 绿；零迁移、零新依赖、前端零改动。
  **残留**：N=20>MIN_SAMPLE=5 时回退对 n<20 与 `[-20:]` 同效（按工单显式实现的冷启动守卫）；≥20 条真实存量数据尚未观测（无生产复跑）。
- **P4-6 公式题判分已合并（PR#53 → `6a4346a`）**（2026-11-13，分支 `feat/p4-6-formula-judge`，设计文档 §19-E / §5.2）：
  系统自造同类题考核的**公式类答案**新增确定性等值判断——`judge/latex_subset.py` 把受限 LaTeX 子集
  （`\frac`/`\sqrt`/`^{}`/`\cdot`/`\times`/`\div`/`\left\right`/`\%`/`\pi`/`e^{x}`/四则/括号/等号）纯字符串归一，
  超出子集（积分/求和/矩阵/`\begin`/未知宏）抛 `UnsupportedLatex`；`normalize.formula_equivalent(a,b)->bool|None`
  先走既有 NFKC/有理数/单位规则再试 `sympy`，**sympify 前后双白名单**（变量/运算受限、禁 `eval`/`exec`/属性/下标/任意调用），
  等值只用 `Eq` 与 `simplify(lhs-rhs)==0`（**不用 `.equals()`** 随机数值测试），含自由符号的等式保守返回 `None`。
  **不引入 antlr**；`sympy>=1.13,<2` 原为"已声明未使用"依赖（`grep sympy app` 零命中），**本票首次真正启用**，`requirements.txt` 零变化。
  **不可判 → 降级孩子卷面自评**（`source=student_self`）并标 `formula_fallback`：手动组卷 `quiz`、加练 `practice`、
  到期考核 `review` 三个系统判分面接住，review 抛 `ReviewQuizFormulaFallback` → **HTTP 422 `reason=formula_fallback`**；
  **标签只作展示/审计，不进判分结论、不改掌握度与排期算法**，加练面仍只写 `practice_records`、零 attempts/events。
  仅当作答或参考答案含 LaTeX 标记（`\宏`/`\%`/`^`）时进公式分支，`【依赖图形】` 题二次守卫不启用（上游 `is_answerable` 已排除）。
  **一字未改**：`judge_answer` 非公式路径与既有断言、题库 `verify` 入库 AST 沙箱 `verify_sandbox.py`、真实作业不判分纪律。
  前端 `client.ts` 增 `FORMULA_FALLBACK_MESSAGE` + `isFormulaFallback`，`PracticePage`/`ReviewPage` 对 fallback 题渲染橙色文案 + 做对了/没做对自评按钮。
  实跑 **742 passed**（unit 496 / integration 235 / e2e 11，+124：公式单测 119 + 集成 5）、`ruff check --no-cache .` 绿、
  `npm run build` 绿（5.45s）、`npm test` 26 passed；零迁移、零新依赖。
  **返工（2026-11-13，只补测试与口径、实现一字未动，`normalize.py` sha256 复核一致）**：① `test_judge_formula.py` +10 条白名单承重墙用例（直接测 `_parse_formula_side` 断言精确 reason；`nodes=[]` 变异→10 条全红、还原→全绿）；② `test_formula_fallback_api.py` +1 条惰性断言（先系统判对建立非平凡 mastery，再 fallback 自评，断言 `recompute.mastery()`/下次到期日/判分结论字段与剥 `formula_fallback` 标签的孪生输入逐项一致 + mastery=0 反证；挂确认细标签走 `append_label_version` 追加版本、不违反 append-only）；③ 口径：公式判分**仅标记触发**（`\宏`/`\%`/`^`），`answer_kind==formula` 未实现，纯文本等式不进公式分支（`test_formula_detection_is_narrow_and_excludes_figures` 钉住）。
  **残留**：子集只覆盖初中常见公式（超出即降级，设计预期非缺陷）；无生产存量公式题复跑（集成用自建 `cnm_formula` 考点 + 一道 `\frac{1}{2}` 题）；前端 fallback UI 未做浏览器端到端取证。
- **P0-5 两处 Windows 本地噪音已合并**（2026-11-05，PR#42 squash → main `629d6d7`）：
  ① `conftest.py` 新增 `pytest_configure` 钩子（仅 win32、未给 `--basetemp` 时生效），先移除被 ACL 锁死的
  死 `pytest-current` 链接（`os.rmdir` 是目录符号链接的正确原语），删不动时把整个临时根**改名保留现场**
  为 `pytest-of-<user>.stale-*` 并在 stderr 明写提示——没有吞异常、没调 `tmp_path_retain_count`
  （实测该参数无效，报错早于保留数逻辑）、没换 pytest 版本；② Makefile 新增 `SAY` 宏，Windows 分支走
  `$(info …)`（make 直写 stdout，不经 cmd 的 936 代码页），Unix 分支保持 `@echo`，所有含中文的
  `@echo` 改走 `SAY`，**中文 help 未改英文**。返工补了 5 条全打桩单测（两条修复分支 + 三条守卫用
  计数桩断言"未被调用"），不真建符号链接、不读写真实 `%TEMP%`，故 ubuntu CI 同构通过。
  审核证据：`pytest -q` **535 passed**（530 + 5）、不带 `--basetemp` 三次 **stderr 0 字节 / 0 Traceback**、
  `%TEMP%\pytest-of-roc` 编号目录**收敛到 3**（清理真完成的硬判据）、`make help` 字节级 **0 个 `?`** 且
  `decode('utf-8')` 通过、`make -n OS=1 help` 证明 Unix 分支展开同样完整、三组变异各让相应用例变红、
  CI `42001461379` success。零迁移、零新依赖、业务代码与 pytest 版本线未动。
  **已知限制**：主动修复分支无真机验证（本机非管理员建不出符号链接，噪音消失实为一次性隔离坏根）；
  钩子被 pytest 真实调用过有物证（兜底分支曾打印 `[p0-5] cannot remove …`）。
- **P5-10 全量收录已合并（2026-11-17，PR#63 → main `6edd2b8`）**：同一上游快照 `d58785ce` 全量内置——知识点 **1821**
  （小学 450 / 初中 664 / 高中 707）、先修边 **2917**（跨学段边不再丢弃，初中→小学 74 条回溯复活）、
  题库 **7431**（1800 / 2803 / 2828）。两 import 脚本学段过滤改参数驱动（`--grades`，默认仍 junior
  可复现可回退）；初中子集与扩段前 **byte-identical**；转录目录 `topics_junior.tsv` 改由导出脚本
  自带 grade 7–9 过滤、输出 665 行不变。新增 4628 题：verified 4258 / unverifiable 370 /
  **mismatch 丢弃 0**；`blind_verified` 仍只给初中数学 315 点。实测 `load_bank(7431)` 约 1.3–1.5 s（随机器而异）、
  `load_seed` 冷 ≈0.30 s（阈值 3 s 内）。**初中家庭建议把学段作用域调到 9**（`/setup` ②或家长配置页；
  默认 16 全学段可见，选择器会多出够不到的点；回溯不受作用域限制）。全量 pytest **833 passed**
  （824 基线 + 7 新覆盖守卫 + 2 参数化守卫；连带改对 4 个票面清单外测试文件，见 CHANGELOG）。
  零迁移、零新依赖。
- **P5-12 上游更新检查已合并（PR#65 → `caf3b45`）**：新增 `wengu-api/scripts/check_upstream.py`（纯开发者侧、
  手动跑；只读 GET 无鉴权、对 `seeds/data/` 零写入、无状态不落盘缓存）。从 `_source.json` 读
  `upstream_commit`（不硬编码），对比上游最新触及 `data/` 的 commit：已同步 exit 0 / 有更新 exit 1
  （下载该 sha 三 JSON 只算不写，topics 分带分科、deps、questions delta + 未知前缀点名）/
  检查失败 exit 2（绝不静默当已同步）；`--pinned <sha>` 复检模式、`--json` 可选。实跑自证：
  `--pinned d58785ce…` delta **全 0** 且数字逐字 == source counts；常规模式实跑发现上游已动
  （`8b57f2e3`，2026-11-15：topics 3557 / questions 14375，未知前缀 cnb_/cnc_/cnd_/cng_/cnh_/cnk_/cns_ 点名）。
  新增 42 条单测（两处删检测变异实弹 RED→GREEN），全量 pytest **875 passed**。
  **同步永远是另一票**（重导入 + §19-F-1 重取证 + 重新策展，人工决定）。零应用改动、零新依赖、零迁移。
  顺带清理 seeds/README:11「初中包」残句与本文件 P5-10 bullet 状态行。
- **P5-13 STATUS 状态行对账已合并（PR#66 → `9f78d98`）**：本文件 **19 处**评审/审核类未完结状态词
  逐处最小翻转并补**实查锚点**（P4-1=#39→`170b5da`、P4-4=#51→`cb6ab4c`、P4-5=#52→`c7511cb`、
  P4-6=#53→`6a4346a`、P5-1b=#33→`285fba7`、P5-5=#61→`0928104`、P5-8=#50→`30785d0`、
  P5-12=#65→`caf3b45`），bullet 正文与历史数字一字未动；两处事实过实纠正——首个 Release
  **v0.7.0 已发布**（2026-11-17，tag→`9bbcb6b`）（截至 2026-11-30：`v0.8.0` 已发布，tag→`afe4907`）、description/topics 已设（**homepage 留空、
  Discussions 未做照实保留**），Phase5 行「首次运行向导…未做」→ P5-1b 已合并（#33→`285fba7`）。
  **AGENTS.md §8 新增「合并留痕双写」规则**：每票合并留痕必须同步翻转本文件对应状态行并附
  PR→SHA 锚点，只写 TICKETS 不翻 STATUS 视为留痕不完整——**本条即首次实践**。
  纯文档、零代码、零测试；审核方实跑 875 passed / ruff 全仓绿 / selfcheck 18 OK / CI 三绿。
- **P5-14 英文 README 已合并（PR#67 → `847bc03`）**：仓库根 `README-en.md` 全译 10 个 section，
  首段定位句与 `README.md` **逐字一致**（462 字符，守卫钉死）、数字/命令同源同值
  （`1821 / 2917 / 7431`、`5173 / 8000`、`./data/inbox`）、许可写明 MIT + CC BY-NC 4.0 +
  non-commercial + **not OSI-approved open source**、中文文档链接保留中文标题加英文括注、
  顶部声明 Chinese version is authoritative；`README.md` 顶部加一行互链。
  新建 `tests/unit/test_readme_english.py`（折入后共 7 条字面守卫，含"两侧不得回流已合并项旧口径"的
  漂移守卫）。**AGENTS §7「LICENSE + 中英 README + 隐私声明 + CHANGELOG + .env.example」至此全部达成**，
  P5-5 遗留清零。纯文档 + 守卫，零代码 / 零前端 / 零数据；881 → 882 passed，CI run `44259395949` 三绿。
  过程：卡面两次补强（`c4875a2` 中文侧折入、`6d59c6e` 英文侧镜像折入 + 第 5 次白名单写窄登记）。
- **P5-15 本地自建命名空间解耦已合并（PR#68 → `4f7e101`）**：家长自建统一 **`loc_` 单前缀**
  （学科由 `subject` 字段承载），所有"是否本地"判断改按 **`source='local'`**——旧判据按前缀识别，
  而同步进来的上游语文前缀正是 `cnc_`，会把上游点当本地点绕过 grade 过滤、让转录目录静默膨胀
  （P5-10"借来的过滤"坑的第二次复发形态，本票把它堵死）。legacy `cnl_`/`cnc_` 本地文件装载时
  **硬拒绝 + P4-4 显式降级**（`seed_loaded=false`、`seed_error="format"`、文案给改名指引），
  不写迁移脚本（实测两个运行时目录均无 `seeds_local/`、生产库零 legacy 本地点）。
  新建 `tests/integration/test_local_namespace.py` 5 条守卫；`topics_junior.tsv` 零 diff、仍 665 行。
  887 passed（882 + 5）；审核方另打两个打标侧变异（删 export 打标 → 核心夹具红；删 loader 打标 → 4 红），
  还原 sha256 一致；CI run `44294872213` 三绿。零迁移、零新依赖、`seeds/data/` 未动。
  下一票 = 全量同步扩科（§19-G-3 定案一的后半：判据已就位，现在才允许加数据）。
- **P5-16 全量同步扩科已合并（2026-11-20，PR#69 → main `7ca7014`）**：
  上游快照 `d58785ce` → **`8b57f2e`**（2026-11-15T11:27:27Z），10 学科全量内置——知识点 **3557**
  （小学 1481 / 初中 1267 / 高中 809）、先修边 **5132**（跨学段边全量保留，初中→小学 93 条回溯可达）、
  题库 **14375**（5924 / 5215 / 3236；`out_of_scope=0`、`topics_without_questions=0`）。
  `SUBJECT_BY_PREFIX` 三处（import_seed / import_questions / check_upstream）扩至 10 科；
  `blind_verified` 仍只给初中数学 315 点（复算）。**钉死的是 8b57f2e 而非上游最新**：2026-11-19
  上游触及 `data/` 的最新提交已前进到 `df0879d0`（2026-11-19T08:58:33Z），按决策停钉不动；
  下一轮同步是有意批量动作（人工决定），`check_upstream` 报「有更新」是常态而非故障。
  取证方法变更：git clone（`--filter=blob:none --no-checkout`，新 clone 在 `../cn-math-taxonomy`）
  + detached checkout + `git rev-parse HEAD` 真实探测；四 blob 与 GitHub API 交叉验证
  （topics/questions/README 走 contents API，dependencies 走 git trees API——contents 大响应网络中断，
  改小响应 tree 两段查询实测），旧 zip 目录 `../cn-math-taxonomy-main` 保持原样（d58785ce 取证现场）。
  初中面随上游演进**不再逐字不变**：1267 点 / 1638 边 / 5215 题（9 学科）；7427 道共同题中
  1064 道内容有变、422 道答案有变，cnm_p109 点及其 4 题被上游删除。
  **SVG 路线 B**：净化前移构建期（import_questions 落盘前），逐段 sha256 落 `figures_sha256.json`
  （640 段）；装载期验哈希，不一致或缺哈希 → 丢弃 + `stats.dropped["figure_hash_mismatch"]`；
  家长题装载期净化四处（services/bank.py:265/299、bank_import.py:209/407）一行未动。
  质量：verified 12828 / unverifiable 1547 / **mismatch 丢弃 0**；干净产物 `dropped == {}`。
  转录目录 `topics_junior.tsv` **1268 行**（表头 1 + 初中 1267；CRLF 写死、无 BOM、grade∈7–9；
  删导出过滤变异必红）。**性能闸门**：`load_bank(14375)` 实测 1530–1628 ms ≤ 3000 ms
  （四段分相：json ≈150–180 ms / verify 沙箱 ≈1116–1201 ms / svg 验哈希 ≈18–19 ms / 其余 ≈224–246 ms）；
  `load_seed` 冷 493 ms / 热 490 ms（临时库实测）。**体积涨幅（家长 clone 成本）**：
  `questions.json` 6,117,045 → 13,433,773 字节（盘上缩进+CRLF 口径；同内容紧凑口径
  4,935,301 → 10,912,402，差主要来自内容增长；缩进 vs 紧凑口径差 +2,039,803、CRLF vs LF +481,568；
  净化本身 640 段 +57,273 字节）；`topics.json` 1,617,582 → 3,440,064；`dependencies.json`
  549,045 → 1,012,518；TSV 66,283 → 137,623；新增 `figures_sha256.json` 57,673；
  `seeds/data/` 总量 8,291,040 → 17,955,087 字节（+9.66 MB）。
  测试：29 条失效字面逐条改对（不放宽、不 skip），全量 pytest **899 passed**（870 基线 + 29 修复归零）；
  审核方裁定折入两项后为 **901 passed**（+ 幽灵点语义 2 条：`test_seed_ghost_topics.py`），main 上复验同数。
  零迁移、零新依赖。
- **P5-17 行尾根治已合并（2026-11-20，PR#70 → main `2daa331`）**：全仓文本产物 **LF + UTF-8**，
  生成侧显式钉死（两个 import 脚本的 `_write_json` 改 `open(..., encoding="utf-8", newline="\n")`，
  仓库文本产物禁用 `Path.write_text()`——Windows 平台翻译即 CRLF），仓库侧 `.gitattributes` 兜底
  （`* text=auto eol=lf`；唯一例外 `docs/templates/topics_junior.tsv` 用 `-text` 保 CRLF blob，
  写成 `text eol=crlf` 会在 add 时把 blob 归一成 LF）。普查修正了"只有 1 个 CRLF 文件"的直觉——
  实际 **9 个**（TSV + `seeds/data/` 六个 JSON + 两个 fixture `truth.json`），根因一直在生成脚本，
  P5-10 只治了被断言撞见的那一个。一次性 `git add --renormalize .` 单独 commit（约 62 万行 / 19 MB
  纯换行，人眼不可审，靠"去 CR 后逐字节相等"+ `json.load` 全等机械自证；TSV blob sha `f4939df6…`
  全程未变）。守卫 `wengu-api/tests/unit/test_repo_eol.py` **5 条**：HEAD blob 白名单式例外 /
  工作区字节层同尺 / `.gitattributes` 关键规则 / 源码禁 `write_text(` / 钉死 `newline` 取值
  （含 export 保留 `"\r\n"`）。设计文档 §19-L 纪律⑦ 泛化为"生成侧钉死 + 仓库侧兜底"。
  全量 **906 passed**、零迁移、零新依赖、不动 `app/**`。
  本票登记四笔卡面缺陷（第 24/25/26/27，详见 TICKETS P5-17 卡），其中 27 泛化为 `AGENTS.md §8`
  「重跑生成脚本的覆盖边界」：凡要求重跑生成脚本的卡，必须逐文件区分"可直接覆盖的纯产物"与
  "含人工策展键、只能换行级处理的 source/元数据文件"。
- **P5-18 K12-KGraph 只读对照审计脚本已合并（2026-11-20，PR#71 squash → main `2b8b033`；原分支已删，
  `ls-remote` 复核为空；commit `e555cfa` 脚本+单测、`5aa6775` 文档）**：新增 `wengu-api/scripts/audit_kg.py`
  （check_upstream 三层式；零新依赖、零联网、对仓库零写入；报告 JSON+MD 只落仓外 `kg-audit/`；
  HF / GitHub demo 两布局文件探测 + sha256 锚点校验，缺件/不符 exit 2；仓库内路径拒绝运行）。
  实测复现卡面全部锚点：瘦图 10685/23278/0 evidence；四科富图规模与 evidence 率
  （27.9/34.9/45.9/38.7%）；数学富图缺 verifies；**上游化学 2 个先修环、四边全带 evidence**
  （原文只留仓外报告，不进仓库），瘦图交叉一致；**我们侧 5132 边 cycles=0**；
  数学初中候选 555 名/精确 44/子串 287。gap 按定案三分类：①6 科无对照 ②17 条（全带 evidence）
  ③5150 条（922 条无 evidence 排除）④粒度差异单列；反向 gap 不算问题；不出覆盖率结论。
  读盘纠正三笔（瘦图 tests_* 扁平 / 子串=同学科全学段口径 / evidence 字典形态），
  学科名逐字不等（生物学≠生物，映射写死四科）。新增单测 23 条，全量 **929 passed**、
  ruff 全仓绿、行尾守卫 5 条绿；零写入（git status 前后空 + seeds 7 件 sha256 不变）与
  不进备份（施工方对 `wengu-api/data` 实导出 zip 21 条目、审核方对 `data/` 实导出 41 条目，
  均无 kg-audit/K12 路径——条目数随 uploads 多寡而异，关键断言两目录均成立）均实跑证明。
  审核方复验：两布局各实跑 exit 0、卡面锚点全部复现；自主变异两靶（映射表退化包含式 /
  边类型预种 9 类）对应守卫均红，还原 sha256 一致；无 evidence 原文进仓库（diff 命中 3 处
  均为节点名与定位描述）。零迁移、不动 `app/**`。
- **P3-4 英语默写闭环已合并（2026-11-21，PR#72 squash → main `8da6ddf`；三 commit `19ff8f4` /
  `98ba64c` / `1f72f8d`，原分支已删）**：
  迁移 `0024_dictation_sheets`（可逆，双 CHECK 库层兜底，up/down/up + DDL 逐字一致测试）；
  `dictation_sheets` 只存词序快照 + open→recorded 状态机，不建逐词外键、不预留音频字段。
  新 `services/dictation.py` 纯函数层 + 输入层；回录**逐条复用 `review_item()`/`decide()`**，
  同一 fixture 同一输入批量与单条端点逐项相等（集成对照断言）。四端点：生成/回录挂
  `require_parent`，卷面读接口孩子可读但**响应一律不含 answer**（schema 无字段 + 响应字段/值
  双层断言 + 打印页源码守卫）；重复提交 409 无第二条事实；缺失/停用跳过并在 `skipped` 列明；
  同日已有自评幂等沿用。前端 `/recitations` 家长区「默写卷」（勾选生成 → 跳打印、open 卷列表、
  逐词 对/错 批量回录 → 新档位/下次到期/毕业报告）+ 新 `/print/dictation` 打印页（无答案页）。
  错词只走 `recitation_reviews` 重默循环、不进错题本（错题四表全表不变断言）；系统零判分代码。
  新增单测 11 + 集成 13，全量 **953 passed**、ruff 全仓绿、行尾守卫 5 绿、前端三件套绿；
  浏览器实走生成→打印→回录→到期变化零控制台错误。零新依赖、零联网、不动 `app/judge/**`/
  seeds/错题写入路径。卡面缺陷两笔已上报：`test_migrations.py` 白名单外最小字面更新（22→23）；
  前端无 DOM 测试设施，定案⑤组件断言以源码守卫 + API 断言代替。
  折入轮（`1f72f8d`，审核方变异发现两处"有承诺无守卫"）：200 词上限改手写字面值边界两侧断言
  + API 201 词 422 断言；`COUNT_TABLES` 补 `dictation_sheets` + manifest 真计数断言
  （把 `_table_counts` 改成"键在值恒 0"即红，证明测的是值不是键）。审核方八靶变异全数处置，
  合并后 main 复跑守卫+默写+备份 36 passed、全量 **954 passed**、ruff 绿、行尾守卫 5 绿。
- **P3-4b 听写音频线已合并（2026-11-21，PR#73 squash → main `c24fb8d`；两 commit `7a98b8c` /
  `325bbf7`，原分支已删）**：
  听写 = 默写卷 + 卷级音频挂接。家长手动把课程音频放入 `data/audio/`（mp3/m4a/wav，魔数嗅探与
  扩展名一致才准入，≤64MB；目录缺失 = 空列表非错误）；迁移 `0025_dictation_sheet_audio_ref`
  原生加列（可逆，up/down/up + 9 列手写字面 + DDL 自一致测试），一卷一音频、默写卷留空、不改挂。
  三端点：音频列表（孩子可读，排序 + 500 截断报 truncated）、生成卷可选 `audio_ref`（失败 422
  稳定码）、`GET /api/dictation/sheets/{id}/audio` 播放（孩子可读，字节 + 嗅探 media_type +
  `Cache-Control: no-store`；无卷/未挂接/文件被移走 → 404 稳定码绝不 500）。
  **挂音频的卷面只印序号 + 空行、不印 prompt**（`build_print_rows` 纯函数两侧手写字面断言，
  防听写退化成抄写）；家长回录面板 + 孩子打印页 `<audio controls>` 原生控件，不解析元数据。
  回录/调度完全复用 P3-4，`decide()`/`VERDICTS` 原样不动。**音频绝不进 git、绝不进备份包**
  （§19-G-3 定案二同一理由）：备份守卫测试 + 仓外实导出 manifest 无 `audio/` 条目；
  check-ignore 两形式命中既有 :35/:38，零新增忽略规则、零音频样本进仓库（样本全手写字节头，
  伪装 .mp3=PNG 头两侧断言拒绝）。新增单测 16 + 集成 6 + 前端纯函数 4，全量 **976 passed**、
  ruff 全仓绿、行尾守卫 5 绿、前端三件套绿；浏览器实走选音频生成→听写卷面无提示→控件可播放→
  回录入档零控制台错误。卡面偏差两笔已上报：前端纯函数模块 + 测试 2 件在白名单外（循
  mergeSelection 惯例）；0024 两条迁移测试钉到 0024 修订号，ORM 逐字对照由 0025 列集字面承接。
  审核方复验：全量 **976 passed**（双实跑同数）、ruff 绿、行尾守卫 5 绿、合并后 main 定向六文件
  81 passed、自主变异五靶全红（含"备份打包根加 audio"与"前端 listening 恒 false"两条本票最担心的
  漂移）；仓库零音频样本入库、两形态 check-ignore 命中既有规则、生产库 mtime 未被触碰。
  裁定：两笔偏差分别为**审核方第 30 次卡面缺陷**（白名单漏新前端模块落点，追认保留）与一条遗留
  （ORM 逐字对照降级 → 见 §7 第 19 条）。
- **P3-5 语文客观并入已合并（2026-11-21，PR#74 squash → main `1478476`；三 commit `19ee321` /
  `896e6ed` / `8d7c762`，原分支已删）**：
  题池全收 + 转录侧"不进本"闸门 + 语文闭环证据测试（A3′，§19-M 定案一：原 A3 按 domain 切闸门
  被实测否证——domain 标"阅读理解"的 480 道初中题实为独立短选题）。转录模板 v2→v4
  （作文/续写/仿写/看图写话/需整篇材料的阅读理解大题一律不转录；语文独立短小题照旧），
  契约 `template.version` 同步 4、README 示例同步，`selfcheck --strict` **18 OK / 0 DRIFT / 0 WARN**、
  evals 13/13；Skill 只引用不内嵌、零改动。**运行时零改动**：无 domain/学科代码闸门、
  `CANDIDATE_SUBJECT` 不动、判分器/AST 沙箱不动、不重跑 import（seeds/data 六文件 sha256 前后一致）。
  新增集成测试 `test_yuwen_closed_loop.py` 3 条：语文全链（导入→转正挂 `cnc_`→首排→到期→
  组卷抽真实语文 choice 题→judgeAnswer→事件/掌握度 0.5）与数学同夹具行为逐键相等；
  不进本面零 mistakes 行（靠转录侧不产出）；作文误入报文服务端照常转正（反向锚定闸门位置）。
  前端 `RecitationsPage` 标题改「背诵与默写」+ 抽词卡片语文提示（默认 subject 仍英语、
  抽词逻辑不动）。零新依赖、零迁移。
  新增集成 3 + 折入字面守卫 4，全量 **983 passed**（施工方与审核方双实跑同数）、ruff 全仓绿、
  行尾守卫 5 绿、前端三件套绿；模板已升至 v4（契约与 README 示例同步，selfcheck 见上段口径）。
  审核方六靶变异五红一绿（唯一绿是"换排版重造硬编码清单"，已记为已知局限）。
- **P5-19 迁移与 ORM 结构等价测试已合并（2026-11-21，PR#75 squash → main `e951e80`；
  单 commit `8e679a6`，原分支已删）**：
  清 §7 第 19 条欠账——新增 `test_schema_equivalence.py`（集成 1 条），alembic `upgrade head` vs
  `Base.metadata.create_all()` 双路建库，`dictation_sheets` 六项结构化指纹（列名+类型+可空+默认值 /
  主键 / CHECK 名 / 外键 / 唯一约束 / 索引）相等，不等时打印列名级差集；任一侧缺表即失败并指明哪侧。
  两靶变异（ORM 单侧加列、迁移单侧加列）均 RED→GREEN 且失败指到 `mutant_col`，还原 sha256 逐字节一致。
  零生产改动（不碰 `app/**` 与 `migrations/**`）、零迁移、零新依赖、零联网；全仓 30 处历史差异不扩面。
  全量 **984 passed in 522.61s**（基线 `--collect-only` 实取 983 + 1）、ruff 全仓绿、行尾守卫 5 绿。
  审核方复验：全量 **984 passed / 569.30s / EXIT=0** 双实跑同数；自主变异四靶——ORM 单侧改类型**红**、
  迁移单侧改默认值**红**（证明类型与 `server_default` 真在尺子上，即本票存在理由）、
  删指纹项绿（元守卫不守自己，符合预期）、注释掉 `import app.models` 绿——**根因是审核方靶子设计失误**：
  `tests/conftest.py:33-35` 模块级导入已注册 23 表，"两边都空所以相等"这条假绿路径在本仓测试环境下
  结构上不存在，前置断言属冗余保险而非失效防线。行尾守卫首跑 2 failed 为沙箱 git 抖动假红
  （第四次复发），已用逐文件 CR 计数 + HEAD blob 层 CRLF 普查两种独立方法证实真实状态。
  本票另记**第 33 次卡面缺陷**（STATUS 内「当前待审」指针句未列入必改清单，施工方顺手翻正属正当，
  缺陷在我出卡不全），已固化为 `AGENTS.md §8`「状态类票的必改清单」。
- **P6-3 背单词内存索引 loader 已合并（2026-11-27，PR #79 → main `a46b4a8`）**：
  新增 `wengu-api/app/seed/vocab.py`，一次读入五份 `seeds/vocab/` JSON 并构造冻结的 `VocabWord` / `VocabStats`
  与深层不可变 `VocabIndex`；缺文件容忍并记录，已有文件结构/关键字段/未知 stage 立即 fail-fast。
  `visible(ceiling)` 查询时按 6→primary、9→primary+junior、16→全学段过滤，7 等非法值拒绝；
  词根跨家族聚合，缺 `wordroot_meaning` 键保留 engra 助记且 `root_meaning=None`，ECDICT 详情含 `\r\n` 原样透传。
  实测 3318 词，visible 6/9/16 = 501/1775/3318，加载约 0.25s；新增 14 条单测，13 个蕴含靶全部
  RED→GREEN 且源码还原 sha256 一致；全量 **1016 passed**、ruff 全仓绿、行尾守卫 6 passed。
  零 SQLite 写入、零新依赖、纯标准库；不做 API/前端/灌库/服务接线，不碰迁移与
  `recitation_items`。**背单词仍不可用，持久化与导入归 P6-4，词卡 UI 另票。**
- **P6-4 课标词表灌库服务已合并（2026-11-27，PR #80 → main `cdf90fe`，squash，交付单 commit `81ef6d0`）**：
  `create_item` 增加默认 `manual` 的 `source` 参数；新增 `services/recitation_seed.py`，按调用时
  `seed_grade_ceiling()` / `VocabIndex.visible()` 取 band，三级查重为 exact（任意 source/status）→
  非 seed casefold 拦截 → seed casefold 放行，同批新行即时进映射。seed 行固定 `source='seed'`，
  prompt 官方大小写/多词短语原样，answer 透传 translation（无详情 NULL），retired 不复活、零 mistakes 写入。
  真仓 band=16 实测 `seen=created=3318`、`duplicate_exact=0`、`duplicate_casefold=0`、
  `null_answer=17`、`due_total=3318`、`mistakes=0`，单事务 **8.629s**；二次调用 `created=0`。
  新增 12 条集成测试；蕴含靶 1–10、12 均 RED→GREEN，11 保持现状 GREEN，还原 sha256 一致。
  定向新增 12 + 既有背诵 27 全绿；全量 **1028 passed**、ruff 全仓绿、EOL 6 passed。
  **背单词服务至此可用，但 API 触发端点与词卡 UI 仍各另票；本票不自动接线、不碰迁移/前端。**
- **P6-4 审核方合并前复验 + 合并后 main 复跑（2026-11-27）**：6 文件恰为白名单、越界零改动，
  `recitation.py` 仅 `create_item` 签名与构造两行；自主 **7 靶**（与施工方蕴含表 12 靶不重叠）
  行为全部正确——N1/N6 首报 MISMATCH 为审核方脚本 want 标签写反，实际 `duplicate_casefold=1 /
  created=0` 恰为闸②正确行为，非施工方问题。合并后 main `cdf90fe` 复跑 **1028 passed / 0 failed**
  （unit+e2e 729 / 85.87s + integration 背诵 4 文件 39 + 其余 35 文件 99+152 + `tests/unit/`
  集成标的 9），ruff 全仓绿；真仓灌库 3318 行 / no_detail 17 / 8.629s 与施工方自述一致。
  施工方自由裁量 `created_by='seed'`（卡面未申报字段值）：查重键 subject+prompt 不含该字段、
  无判定语义，审核方判可接受，决策人知悉不要求补记。
- **P6-5 家长灌库触发端点已合并（2026-11-28，PR #81 → main `c23480c`，squash，交付单 commit `f164fda`）**：
  新增 `POST /api/recitations/seed-vocab`（`require_parent`、无请求体），响应仅六计数；写事务前
  依次校验 head（空库无版本表同样 409）、词表非空与结构可读，`load_vocab()` 走
  `asyncio.to_thread`，同一份 index 注入 P6-4 service，band 由 service 读热配置。
  新增 9 条集成测试覆盖 403、旧库/空库/缺词表/坏词表、六计数与库况、幂等、6→9 热改档、
  manual `china` casefold 保护及四张事实表零写入；12 个蕴含靶全部 RED→GREEN，源码还原
  sha256 一致。真仓临时库 band=9 首灌 `seen=created=1775 / null_answer=17` **6.827s**，重跑
  `created=0 / duplicate_exact=1775` **0.494s**；全量 **1037 passed**、ruff 全仓绿、EOL 6 passed。
  **卡面第 8 靶推演有一处与盘上不符**：P6-4 已捕获 `RecitationDuplicate`，单纯删 exact 闸仍会
  正确报重复；该靶同时破坏冲突计数后被幂等断言捕获。家长界面仍无按钮，词卡 UI 另票。
- **P6-5 审核方合并前复验 + 合并树复跑（2026-11-28）**：6 文件恰为白名单、越界零改动，
  `app/services/**`、`app/seed/**`、`app/models/**`、`migrations/**`、`requirements.txt`、
  `wengu-web/**` diff 全空；读码确认 R1–R6 逐条落地——三道闸门与装载全在 `session.begin()`
  **之前**、只读事务显式 `rollback` 后才开写事务、`asyncio.to_thread(load_vocab)`、注入同一份
  index 且不传 `ceiling`、响应仅六计数、无请求体无锁。自主 **7 靶**（与施工方演示靶不重叠）：
  head 字面量错位 → 7 failed、空词表判据永假 → 1 failed、端点越权传 `ceiling` → 3 failed、
  409 改 422 → 2 failed、删版本表保护 → 1 failed、响应多回一字段 → 2 failed；去 `to_thread`
  一条按 P4 定案**不红**（属读码项，非悬空 DoD）；七条全部还原，源码 SHA-256 与改前一致
  （`98f237ef…`）。真仓临时库独立复现 band=9 首灌 **6.779s** / 重跑 **0.486s**，响应体与键集合
  逐项一致（施工方自述 6.827s / 0.494s，同数）。全量分五批实跑 **1037 passed / 0 failed**
  （729 + 48 + 99 + 152 + 9）；`f164fda` 与合并树 `c23480c` 的 tree 同为 `4a38365`，故该 1037
  即合并后 main 的数；ruff 全仓绿，EOL 6 + 文档当前态守卫 5 passed。
  **本票记第 41 次卡面缺陷（蕴含类悬空靶，归审核方）**：卡面蕴含表第 8 行写"丢 exact 闸 →
  `UNIQUE` 冲突 500"，与 P6-4 实码不符——`create_item`（:359）已按 subject+prompt 抛
  `RecitationDuplicate`、service `except` 已计入 `duplicate_exact`，单删该闸报告仍正确；
  施工方按投单纪律以盘上为准上报、改用"同时破坏冲突计数"证伪，处置正确，不记施工方。
- **P6-6 背诵页灌库入口与家长只读预览已合并（2026-11-28，PR #82 → main `848cb3d`，squash，交付单 commit `cd35d10`）**：
  新增 `GET /api/recitations/seed-vocab/preview`（家长门、只读、热 band、英语 seed 计数、缺词表/坏结构
  200 降级）与 `SeedVocabPanel` / `seedVocab.ts`；页面只加一处挂载，P6-5 POST、service/seed/models/
  迁移/client/package 零改动，`ItemView` / `RecitationItem` 字段不变，无富词卡或后台任务。
  后端新增 6 条、前端新增 8 条；12 靶全部基线绿→变异红→恢复绿且 SHA-256 一致。真实 seed +
  临时库 band=9 首灌 **5.871s**、幂等重跑 **0.367s**；后端全量 **1043 passed**、Ruff 全绿、
  迁移/EOL/文档守卫 35 passed，前端 **69 tests / 0 fail**、tsc/build 绿。
  内置浏览器无法附着可见视口，未取得界面回执与截图；渲染层人工验收仍是待办，不宣称 DoD 全绿。
  实际开工基线为 `6d9efd9`（P6-6 卡落盘），卡面实读值 `fa6e244` 已过时；`ItemView` 实为 8 键，
  卡面“七键”口误已按盘上八键守完整键集合。
- **P6-6 审核方合并前复验 + 合并树复跑（2026-11-28）**：12 文件恰为白名单（+811/−20），
  `RecitationsPage.tsx` 仅 +2 行挂载，P6-5 POST / service / seed / models / `client.ts` /
  `package.json` diff 全空；读码确认裁定 1–7 逐条落地——预览缺词表/坏结构走 **200 +
  `not_installed=true`**（非 409）、band 调用时取、`asyncio.to_thread` 装载、COUNT 字面条件
  `subject='英语' AND source='seed'`、`seedVocab()` 调用处真用 `SEED_REQUEST_TIMEOUT_MS`、
  面板 `busyRef`+`busy` 双防重入、超时文案"再点一次是安全的（幂等）"且与 `client.ts` 真实报错
  原文 `"请求超时，请重试"` 咬合。自主 **4 探针**（换靶，避开施工方 1–12）：`visible_total` 改
  `stats.total` → 红、`not_installed` 恒 False → 红；`seeded_total` 加 `status='active'` → 绿
  （卡面未钉该条件，如实记边界）；`session.begin()` 换 `if True:` → 绿（包裹非承重）。
  **审核方探针瑕疵如实披露**：首个 MD 变异因替换缩进落入 `else:` 分支制造假红，已作废并公开，
  洁净版重测后才下结论；源码还原 SHA-256 一致。真仓临时库独立复现完整序列：preview
  `{band:9, visible_total:1775, seeded_total:0}` → 首灌 **10.215s** `{created:1775, null_answer:17}`
  → 重跑 **0.663s** → preview `seeded_total:1775`，与施工方自述逐字段一致（耗时差异为机器波动）。
  全量分五批实跑 **1043 passed / 0 failed**（729+54+99+152+9）、前端 **69/69/0**、tsc/build 绿；
  `cd35d10` 与合并树 `848cb3d` tree 同为 `8184b84`。
  **本票记第 42 次卡面缺陷（自述与自列清单矛盾，归审核方）**：卡面 DoD 9 / 靶 11 写"原**七**键"，
  `ItemView` 实为 **8 键**（盘上实读里自己列的就是 8 个字段）；施工方按盘上八键守完整键集合、
  三处文档如实登记，未迎合卡面少守一个字段。基线漂移 `fa6e244`→`6d9efd9` 按卡面自带
  "以 `--collect-only` 实取为准"处置，不计缺陷。
  **界面人工验收欠账（决策人 2026-11-28 照合拍板转试用首日）**：施工方环境无法附着浏览器、
  未伪造；转 12-01 恢复试用首日由决策人在真机核——解锁后档位与两计数 → 确认框 → 六计数回执 →
  灌库中不可重入 → 未装词表置灰 → 三种 409 文案各异；有缺陷另开小票修（§7 第 23 条已同步）。
- **P6-3 审核方合并前复验（单 commit `660032b`，5 文件恰为白名单，`app/**` 仅 `seed/vocab.py`、
  迁移 / requirements / CI / scripts / seeds 零改动）**：
  全量复跑 **1016 passed / 0 failed**（unit+e2e 726 / 68.36s + integration 分三批 65+154+71=290）、
  ruff 全仓绿；自主 **13 靶**（与施工方 13 靶不重复，全部进程内 + tmp fixture）——
  **交集语义分水岭**：`stages=["junior","senior"]` 在 ceiling=9 **绿**（交集非空即可见，
  "全部 stage 都得在 allowed 内"的另一种语义会红——这正是两种读法的分水岭，施工方写对了）；
  ceiling `"9"` / `6.0` / `True` 红 × 3（bool 显式拒绝实测有效）；levels/words 重复 word 红 × 2；
  `wordroot_meaning.json` 整件缺失 → mnemonic 保留（per-file 缺文件容忍）；
  `roots.json` 整件缺失 → 全 rootless 不炸；`_source_vocab.json` 顶层是数组 → 红；
  `visible()` 返回 tuple；真仓 visible(6/9/16) = 501/1775/3318、rootless=1041、missing=()
  与施工方自述逐项一致。交付自述数字（1016、EOL 6、visible 三档、装载 0.25s）逐项复核一致。
- **P6-1 背单词 seed 数据 + 构建期抽取器 + 授权署名已合并（2026-11-26，PR #78 → main `118c7e8`）**：
  Phase 6 数据层第二票，零运行时、零 schema、零新依赖。`seeds/vocab/` 交付范围 base、ECDICT 详情 join、
  engra 词根家族、词根含义与人工策展 provenance 五份 JSON，`_upstream/` 只 vendored 四个小件；新增编排器与五个
  构建期抽取器，严格校验 commit/字节/sha256，生成四份派生 JSON 而绝不覆盖 `_source_vocab.json`。
  初中官方形态修复后保留 `o'clock` / `a/an` / 括号 / 斜杠，`miss`/`Miss` 并存；详情走整串精确 → 等价子形精确，
  高中按行解析保留 10 个多词短语。实测 union 3318 / matched 3301 / 非 block 未命中 0 / no_detail 17，
  engra 2233 家族、wordroot 611 条；初中重发射件修正卡面旧哈希（202,717 B / `4bc41a2b…`，受影响 84 条），
  正文仍是 `derived-from-transcription`，补充块仍是 `ocr` + 全部 unaudited。
  ECDICT / engra / vickysy 的 MIT 数据层与 `seeds/data/` 的 CC BY-NC 数据层明确分开，vocab 可商用。
  新增 12 条数据/边界/EOL 守卫，十条蕴含靶均 RED→GREEN 且哈希还原一致；scratch 重跑四份生成 JSON 与
  初中重发射件逐字节一致。全量 **1002 passed in 432.25s**、ruff 全仓绿、EOL 6 passed。
  **不碰 `app/**`、迁移与 `recitation_items`，不做 API/前端，背单词仍不可用。**
- **P6-1 审核方合并前复验（单 commit `ca6b4ca`，25 文件恰为白名单，`app/**`/迁移/requirements/CI/前端/transcribe 零改动）**：
  全量复跑 **1002 passed / 0 failed**（unit+e2e 712 + integration 290）、ruff 全仓绿；
  **最强证据**：用审核方自己的 ECDICT / engra 克隆（同 commit）端到端重跑编排器，
  四份衍生 JSON 与提交版**逐字节相同**（levels `7fd7bbef` / words `e09a9eb4` / roots `8a6f7981` /
  wordroot_meaning `3d8ad443`）；重发射件 202,717 B / `4bc41a2b…` 与新旧双 sha256 记录一致；
  vendored 三件（supplement / gsenior / vocab-level2）与取证 scratch 原件逐字节一致。
  自主 **15 靶 + 4 补测**：`no_detail` 少记、junior verbatim 冒充、小学档数字被改、`o'clock` 回潮、
  requirements 删依赖、CI 加 `import_vocab` 均红；补充块 meta/行级 unaudited 篡改被 sha256 闸门先拦；
  **一个正面性质**：篡改派生件 `levels.json`（清 unaudited）为**绿**——编排器从 vendored 重算自愈，
  策展件只认 `_source_vocab.json`，衍生文件不受信任；CI 加 `build_levels`（非 import_vocab）为绿
  = DoD 7① 字面口径已知局限（施工方已披露）。交付自述数字（1002、EOL 6、四件哈希、glue_residuals 0）
  逐项复核一致。
- **P6-2 `recitation_items` 加 `source` 列已合并（2026-11-25，PR #76 → main `10f731b`）**：
  Phase 6 背单词数据层第一票（唯一完整卡）。
  迁移 `0026_recitation_source`：`source TEXT NOT NULL DEFAULT 'manual'` +
  `ck_recitation_items_source`（`seed/manual/candidate`），既有行自动回填 `manual`；
  batch 反射重建保住既有 CHECK/UNIQUE 与 reviews 两条 FK（CASCADE/RESTRICT），
  `source` 不进任何唯一键；模型同步、与迁移逐字一致；up/down/stamp 重跑幂等。
  **只是标记列：不改任何服务逻辑（P6-4 才接导入），无用户可见行为变化，背单词尚不可用。**
  迁移测试 head 字面断言推 0026 + 新增 `test_p6_2_recitation_source_up_down_up`
  （DDL 规范化逐字比对 / 唯一键仍 `(subject,prompt)` / FK 完整性 + CASCADE 实测 /
  seed 读回·bogus 拒·缺省 manual / downgrade 行内容零变化）。
  三靶变异（default 改 `'seed'`、downgrade 丢 UNIQUE、source 入唯一键）均 RED→GREEN，
  还原 sha256 逐字节一致。全量 **985 passed**（基线 984 + 1）、ruff 全仓绿、行尾守卫 5 绿。
  零新依赖、零联网；不碰 `seeds/**`、`wengu-web/**`、判分器与 AST 沙箱。
  两处卡面与盘上不符已上报：test_migrations.py 原无 0025 head 字面断言（本票新增 0026 字面断言）；
  migrations/README.md 原无 0025 备份条目（0026 条目照 0018/0019 风格补）。
  downgrade 后 DDL 与 0025 规范化逐字一致；原文差异 = batch 重建的表名双引号 + 约束顺序
  （呈现差异，约束顺序随进程哈希种子变化，全量首跑曾因此假红，已改规范化比对）。
- **P6-2 审核方复验（合并前，独立实跑非施工方自述）**：改动恰为白名单 7 文件 +362/−12、工作区
  干净、两份生产库 mtime 未动、`requirements.txt` 零变化、`alembic heads` 单一线性 head。
  自建脚本 dump 三态 `sqlite_master`（不借被测文件的 helper）证实：**丢失的约束 token 集合为空**、
  两条 FK 在 0025 / 0026 / downgrade 三态恒为 `CASCADE` + `RESTRICT`（未被 batch 反射悄悄统一）、
  `PRAGMA foreign_key_check` 空、`source` 落末列且不在任何唯一键或索引里；逐字符 diff 证明
  0025 原文与 downgrade 原文的全部差异只有表名双引号与两条约束互换顺序两处，故
  `_canonical_table_ddl`（**父提交既有函数、非本票新造**）的放宽不放行任何语义 token；
  施工方"约束顺序随 `PYTHONHASHSEED` 漂移"的说法已复现（seed=2 与其余种子顺序不同），
  原始逐字断言确会跨进程假红。审核方另打**五靶（与施工方演示的三靶完全不同）**：迁移 CHECK 值域
  删 `'candidate'`、列类型 `Text`→`String(20)`、`0020` 的 `event_id` FK `RESTRICT`→`CASCADE`、
  `nullable=False`→`True`、只改模型 server_default——**全红**；还原后四文件 sha256 与 blob 逐一
  MATCH。两个绿色观察（不返工、仅备案）：删掉 `upgrade()` 整段幂等探测仍绿（幂等实由 alembic
  batch 反射对同名列静默替换兜住，inspect 守卫属双保险），且 `test_p6_2_*` 只断 DB DDL、
  模型侧漂移靠既有 P3-3a 等价测试捕获。**合并后 main 复跑 985 passed / 0 failed（453.46s）**。
- **本票另记第 34 / 35 次卡面缺陷（均归审核方）**：
  **第 34 次（全仓普查缺失）**——卡只把 `目录结构.md` 列入"过时 head 自述"必改清单，实际以
  "当前事实"口吻写旧值的还有 `wengu-api/README.md:22`（0021）、`docs/STATUS.md` §4.8（0023）、
  §5.2（0023 与 22 张业务表，实测 `EXPECTED_TABLES` 与 ORM 均为 **23** 张）三处；施工方只发现
  并上报了 README 一处、未越白名单动手，纪律正确，缺陷在我出卡不全。
  **第 35 次（引用不存在的基线）**——DoD 写"`test_migrations.py` head 断言从 0025 推到 0026"，
  而父提交 grep `version_num` / `0025` / `head ==` **零命中**（原本压根没有 head 字面断言，本票是
  新增）；又写"`migrations/README.md` 补一行照 0025 风格"，而该文件条目只到 0019、没有 0025 条目
  可照。两处施工方都主动上报，我在父提交上核为真。
  同族根因（第 28 / 30 / 33 次）是白名单与基线**从旧描述反推、没从盘上读**，已固化为
  `AGENTS.md §8`「卡面引用盘上现状必须实读」；欠账本身另立 **P5-20**（文档当前态自述对齐 +
  字面守卫，登记于 `d5eb28c`），本票不留尾巴、也不在留痕里越票改那三处。
- **P5-20 文档当前态自述对齐 + 字面守卫已合并（2026-11-26，PR #77 → main `da2a718`）**：
  纯文档订正 + 一条守卫单测，零生产改动、零迁移、零新依赖。
  翻正三处当前态自述（head 一律写全名 `0026_recitation_source`）：`wengu-api/README.md` 目录树
  （0021→全名）、本文 §4.8（0023→全名）、§5.2（0023→全名 + 业务表 22→**23**，括号照既有写法补
  0024 新建 `dictation_sheets`（22→23 唯一来源）/ 0025 加 `audio_ref` 列 / 0026 加 `source` 列三条来历）；
  §1 头部快照行"三处仍是旧自述"连带过实句一并翻正。
  新增 `wengu-api/tests/unit/test_docs_current_state.py`（unit 4 条，纯文本 + ORM 元数据，
  不调 git/alembic 子进程，守卫内不写死 head 与表数）：head 扫 `migrations/versions/*.py` 正则派生
  （唯一未被 down_revision 引用者，多 head 即炸）、表数取 `len(Base.metadata.tables)`；
  A 组钉五处当前态锚点（不全文扫 STATUS，免 §7 历史证据句假红）、B 组派生值自证
  （同名迁移文件 + 与 `EXPECTED_TABLES` 互等）、C 组钉 §5.2 三条来历字面、
  D 组反向钉 CHANGELOG 历史串计数 4/1/1/1 + deploy 升级表行原样。
  四靶变异（目录结构 head 回退 0021 / README 裸数字 0026 / §5.2 表数回退 22 / CHANGELOG 历史串
  顺手翻正）均 RED→GREEN，还原 sha256 逐字节一致；临时 0027 探针迁移加→红 / 删→绿 /
  git status 无残留（对未来新增迁移有报警能力）；scratch 库 `alembic upgrade head` 前后
  `recitation_items` 的 sqlite_master dump 逐字节一致（本票零 schema 影响）。
  首轮全量 **989 passed in 523.04s**（基线 `--collect-only` 实取 985 + 4；折入Ⅱ 新增第 5 条守卫后
  为 990，见下条审核方复验）、ruff 全仓绿、行尾守卫 5 绿。
  历史工单正文（TICKETS / build-plan / deploy / specs）旧 head 串一律不动。
- **P5-20 审核方合并前复验（三轮交付 `930febf` / `b31553e` / `777efd9`，含两轮折入）**：
  `--collect-only` 实取 **990**，守卫单跑 5 passed；合并后 main 复跑 unit+e2e 700 +
  integration 290 = **990 passed / 0 failed**、ruff 全仓绿、守卫 + 行尾守卫 10 passed。
  审核方自主 **16 靶**（与施工方演示的六靶不重复）：`0099_bogus_probe`（00 开头的伪造名，
  不给它靠"99 开头"这个巧合）红；真实但非 head 的 `0023_learning_events_occurred_at` 写进括注
  **绿**（合法历史写法不误伤）；前缀表数 23→24 红；head 全名挪进括注红；表数挪进括注红；
  括注塞 `9999_bogus_probe` 红；§4.8 写旧全名、README 写旧全名、`EXPECTED_TABLES` 删一项、
  两个并列 0027 造多 head 分叉——全红；反向靶（§5.2 续行写伪造名）绿，即已知豁免面。
  折入前后其余四文件 sha256 与 `b31553e` 逐字节一致（STATUS `8d889e7d27` / README `41b777be3a` /
  CHANGELOG `41b6730bb4` / `test_migrations.py` `48e32f1194`）。
  本票另记**第 36 / 37 / 38 / 39 次卡面缺陷（四连，均归审核方）**——共同根因不是"没实读盘上"，
  而是**卡面写下的断言规则推不出它自己 DoD 要求的那个红/绿**：36 空集恒真配"裸数字必须红"、
  37 任务"取到该行行尾"与 DoD2"括注写全名必须绿"互斥（靶串实测就在括注内）、38 括注正则
  `00\d{2}_` 抓不到靶 `9999_bogus_probe`、39 只查"前缀含『张业务表』字样"而靶是把数字挪进括注。
  已固化为 `AGENTS.md §8`「DoD 与断言口径必须先做蕴含自检」（`682056d`）。施工方三次都主动
  上报卡面与盘上不符并各自补强，处置正确，一律追认、不记其过失。
  **本票未堵的两处豁免面已登 §7 第 20 条**，由下一张碰该守卫文件的票顺手补两行，不单开一票。
- **下一步（v2.6 决策轮定的顺序）**：① ~~P5-6 口径清理~~、~~P0-3 端到端回归~~、
  ~~P3-3a 手填背诵~~、~~P3-3b 词表导入~~、~~P3-3c 从错题抽词~~、~~P5-1a 配置持久化修复~~、
  ~~P5-1b 首次运行向导 UI~~、~~P1-3e 移动端投递~~、~~P1-3f BOM 剥离~~、
  ~~P1-13 归并 UI~~、~~P1-13b 归并弹窗取消预选~~ 已完成 → ② 开源分发剩余项：英文 README 已合并（PR#67 → `847bc03`）+
  发布打包（P5-5 收口票已合并 PR#61 → `0928104`：LICENSE 纯 MIT + `LICENSE-data.md` + `PRIVACY.md` + seed provenance；
  GitHub 侧元数据/Release 属审核方动作）→ ③ 英语默写/听力三票递进（2026-11-20 决策轮定）：
  **P3-4 默写闭环**（卷面生成 + 页内勾选回录，已合并 PR#72）→ **P3-4b 听写音频线**（课程音频可导出本地文件，
  已合并 PR#73 → main `c24fb8d`）→ **P3-4c 听力理解题**（待课程题目确实需要录入）。
  ④ Phase 3 剩余排序已于 2026-11-21 决策轮定案（设计文档 **§19-M**）：**P3-5 语文客观并入**按
  "题池全收 + 转录侧闸门"实施，已合并（PR#74 → `1478476`）；**P3-7 覆盖型押后**
  （触发条件 = 主考点覆盖率恢复且掌握度脱离恒 0.0）；**P3-6 信奥排最后**（触发条件 = 出现真实信奥作业样本）。
  **同日补充：P3-7 积累型同样押后**（核心 streak 已交付；触发条件 = 试用线恢复后连续两周有真实学习日），
  并遗留一条 **D2（第 407 行「不借每日目标」）与 §5.7 第三句「家长与 AI 共创长期目标」的待裁决口径**
  ——审核方不自行定案，裁决前不得据此出卡。**Phase 6 背单词数据层已登记（2026-11-25 决策轮）**：
  P6-1（课标词表 seed + 构建期抽取器 + 授权署名）**已合并 PR#78 → `118c7e8`**，P6-2（source 列）已合并 PR#76 → `10f731b`；
  P6-3（内存索引 loader）**已合并 PR#79 → `a46b4a8`**；P6-4（课标词表灌库服务）
  **已合并 PR#80 → `cdf90fe`**——Phase 6 数据层收官，背单词数据层可用。
  上游更新检查脚本已随 P5-12 合并（PR#65 → `caf3b45`）：
  手动跑、只读 GET、零写入；**上游同步永远是另一票**（重导入 + §19-F-1 重取证 + 重新策展，人工决定）。
  **PWA 已砍**（设计文档 §17-A / §12 反清单）。
  扩科同步已随 P5-16 完成（PR#69 → `7ca7014`，10 学科 / 3557 点 / 5132 边 / 14375 题）；
  P5-17 行尾根治已合并（PR#70 → `2daa331`）；P5-18 对照审计脚本已合并（PR#71 → `2b8b033`）；
**当前待审 = 无（第 9 批 P9-1/P9-2/P9-3/P9-4 四票全部合并部署收官；末票 P9-4 诊断题题库检索补位已合并 PR #133 → main `1d7651b`：seed 空→problem_bank active 按 topic 确定性取 1 条（id asc、voided 不进池、空白顺延）、seed 优先、双空 None 不猜题、答案四字段不进 SELECT、来源+unaudited/blind_verified 标签透传前端徽标；零迁移零新依赖无新路由；**下一步 = 第 5–9 批统一真机人工核对清单已落盘 `docs/phase8-acceptance-checklist-batch5-9.md`（2026-12-09，按最终态写并标注归属页，含 P7-1 真机 13 项 + ReviewCalendarPage deadline 显示观察项），待决策人真机核对，不符项回报审核方拆票**；历史：第 9 批第 3 票 P9-3 家长周报叙述已合并 PR #132 → main `0622b34`：迁移 0032 新表 parent_reports 表数 24→25·同周覆盖更新（预检 UPDATE + IntegrityError 兜底转 UPDATE，source 服务端固定 ai）·GET 去 require_parent 孩子只读可见 / POST 保持门禁·DashboardPage 共见区最新一条卡（空不渲染/静默降级/纯文本）·红线 review/recompute/judge/MessageTray diff=0；审核方折入测试文件旧口径 docstring 修正；第 84 次卡面缺陷登 §7 第 68 条；**P9-4 已合并 PR #133 → main `1d7651b`（第 9 批收官）**；历史：第 9 批第 2 票 P9-2 作业 deadline 录入+临近置顶已合并 PR #131 → main `00046ed`：迁移 0031_deadline_kind 重建 calendar_events CHECK 五值·置顶集合 exam∪deadline 同窗口 PIN_WITHIN_DAYS=3 含端点·上限不放宽·SchedulePage 录入区+徽标；白名单扩展 2 处决策人授权审核方追认；ReviewCalendarPage 未知 kind 灰徽标登记观察项；**下一票 = P9-3 家长周报（迁移 0032）待投单**；历史：第 9 批首票 P9-1 毕业复活 UI 触发入口已合并 PR #130 → main `154bc88`：复活写路径 revive_info/revive_mistake·幂等键绑毕业完成事件 id·student_self 谎报与 system_quiz 判对均 409·答案不下发·decide/replay 零碰·不新建错题·零迁移；审核方自造换靶 2 枚（谎报分支红 / payload graduated 查明无消费方非缺口）字节还原 sha b3024e6e；5 复核点裁定认可；**下一票 = P9-3 家长周报（迁移 0032）待投单**；历史：第 8 批 P8-40/41/42/43 全部合并部署收官；第 9 批 P9-1…P9-4 已出卡落盘 TICKETS（2026-12-08，顺序 P9-1 毕业复活 UI 入口→P9-2 deadline 录入+置顶→P9-3 家长周报→P9-4 诊断题检索补位；迁移预告 0031/0032），待「推/投」；P8-43 已合并 PR #129 → main `db66df3`：U3 毕业/复活复习周期·decide 毕业边界窄分支复活 initial_state(rung=0/times_wrong=1 非 2·与 schedule_initial 同口径不重复计首错)·毕业+答对仍抛(数据完整性收紧)·毕业+答错走 decide 复活·derive→_load_history→replay 同函数天然对称·:864-869 逐事件不变式未整体改写·correct 分支/间隔公式零碰·零迁移；卡面任务 A 与 D1 times_wrong 冲突登 §7 第 67 条第 83 次施工方按 D1 正确处置；写入 UI 触发入口另票；5 复核点裁定）**（**第 8 批机器核对全部结束，转决策人统一人工验收清单整理**）**（上一节点：P8-41 已合并 PR #128 → main `fcfc70f`：U12 备份包只读校验·testzip+manifest一致·校验前后包字节sha一致·恢复链接化·J1三要素·P9 audio断言复用·零迁移；返回码/恢复链接审核方裁定；第 7 批 P8-27/28-B/39/23/26/29 全部收官）**（第 7 批末票机器核对完成，转决策人统一人工验收）**（上一节点：P8-26 已合并 PR #124 → main `6fdffb4`：日历整天顺延窄版·写事件可重算幂等·含 D6 边界测试；第 81 次卡面缺陷登 §7 第 66 条）**（上一节点：P8-39 已合并 PR #122 → main `eede90c`：U2-A 上游考点/概念关联引导·新确认无主考点→topic_required 闸·概念默认预选可清空·列仍 nullable 老数据留空·零迁移；第 80 次卡面缺陷登 §7 第 65 条）**（纠正：J3 退役缓存只读清单**已结案**（STATUS §7 第 44 条区，决策人批准后 host_safe_delete 三目录进回收站），此前误列待办系沿用过期信息）**（上一节点：P8-38 已合并 PR #120 → main `6f66e50`：语文挖空默写·纯前端零后端零迁移·定案⑤源码守卫禁 answer 上卷面；第 6 批 P8-36/37/38 全部收官）（上一节点：P8-37 已合并 PR #119 → main `0242156`：英语双向互译（复习卡片）+ 纯标准库词形归一 + 词卡复用 P6-7；requirements/词卡/review-judge-grading diff=0；双向落点卡面误写默写卷经裁定改复习卡片审核方追认记第 79 次缺陷 §7 第 64 条）；P8-36 已合并 PR #118 → main `5b66aec`：背诵分科数据模型·迁移 0030 kind+context·分科 tab·数理化 formula/concept 通用形态；自评/rung/判分/排期零碰；第 78 次卡面缺陷登 §7 第 63 条**（第 6 批已出卡落盘 commit `d45845a`；2026-12-07 决策人拍板 Q1–Q5：kind 字段/一词一条+例句/三票全做/公式概念都默/纯标准库归一）**（上一节点：P8-35 已合并 PR #117 → main `064fe5a`：导入/录入 tab 化 + 说明提示词进产品 + audio 首启；后端仅 main.py 一处 mkdir、契约/迁移/校验器/模板零碰；第 77 次卡面缺陷登 §7 第 62 条）；第 5 批 P8-34/P8-35 收官**（上一节点：P8-34 已合并 PR #116 → main `3f118b6`：错题入库 list·迁移 0029·nav 双菜单并一·途径+时间筛选；promote/mistakes/通道契约零碰；第 75/76 次卡面缺陷登 §7 第 61 条）**（上一节点：P8-19 已合并 PR #115 → main `e7d1c2e`：课表按学期日期区间制·迁移 0028·SQLite 重建 timetable_slots；加 date_start/date_end 学期区间、period CHECK 1-16、UniqueConstraint 改 (weekday,period,date_start)、copy 端点两模式、两消费点=list_timetable 展示+backup、D16=B 不留回退无 flag；第 74 次卡面缺陷登 §7 第 60 条）**（第 4 批迁移票：P8-18/P8-24/P8-22/P8-19 全部已合并部署，第 4 批收官）**（第 2 批 P8-9…14 已收官、main 至 `be754dd`，统一人工验收清单落盘 `docs/phase8-acceptance-checklist.md`）**（P8-14 已合并 PR #104 → `97cea32`：D11=A 全局化已知边界 §7 第 48 条、第 64 次固化教训生效未再漏预、零后端改动红线守住、后端 1090/前端 146 CI 实取、换靶整条头部红字节还原）**（P8-13 已合并 PR #103 → `d8b19ae`：家长维护归位三区上线；第 2 批 P8-9…14 落地票收官，下一批待决策人定）**（P8-13 已合并 PR #103 → `d8b19ae`：第 63 次 4866 误列迁移 §7 第 46 条、第 64 次连续漏预 test_subject_source §7 第 47 条、白名单 9→10 追认、迁移完整性双向断言、后端 1090/前端 143 CI 实取）**（P8-12 已合并 PR #102 → `cbeebbc`：P1 背诵分页 + P8 默写卷按学科上线；下一步 = 第 2 批 P8-14 sticky 出卡）**（P8-12 已合并 PR #102 → `cbeebbc`：第 62 次审核方缺陷登记 §7 第 45 条、白名单 12+1 构成追认、activePool 组卷池独立、后端 1090/前端 142 CI 实取、换靶删 subject/自评 forgot 各红字节还原）**（P8-11 已合并 PR #101 → `61c3cab`：N1+S3 列表化上线；下一步 = 第 2 批落地票收尾 + 六单并一人工验收）**（P8-11 已合并 PR #101 → `61c3cab`：白名单 8→9 扩面审核方追认入留痕 §7 第 44 条、零后端改动红线守住、后端 1088/前端 136 CI 实取、换靶 attempts 加作答列红字节还原）**（P8-10 已合并 PR #100 → `7aa15c8`：M2 核对列表 A 双层 + 后端 subject/q 上线；下一步 = 第 2 批落地票 P8-12 出卡）**（P8-10 已合并 PR #100 → `7aa15c8`：第 60/61 次审核方缺陷登记 §7 第 42/43 条、白名单 11→12 扩面审核方追认入留痕、后端 1088/前端 126 CI 实取、换靶错答label/subject错key红字节还原）**（P8-9 已合并 PR #99 → `7434396`：第 59 次审核方缺陷登记 §7 第 41 条、白名单 9→10 扩面审核方追认入留痕、后端 1087/前端 121 CI 实取、换靶 q 错 key/PAGE_SIZE 红字节还原）**（P8-8 已合并 PR #98 → `c8438c2`：第 58 次审核方缺陷登记 §7 第 40 条、规范文档 docs/frontend-list-spec.md 上线、审核方独立复验范围 5/测试 116-0/守卫 25/后端零碰）**（P8-31 已合并 PR #97 → `852e689`：第 57 次审核方缺陷根治、§7 第 39 条、审核方运行时 CDP 探针独立复验 normal 13/16/18/14/20/24+computedScale=1、large ×1.25、六档比值1.25）**（P8-6 已合并 PR #96 → `0ab9e8d`：第 56 次卡面缺陷、施工方交付报告数字精度缺陷三处、末行换行折入登 §7 第 38 条；第 1 批 P8-1/P8-2/P8-3/P8-4/P8-5/P8-7/P8-6 七票全部合并，2026-12-04 收官，下一步 = 决策人六单并一真机人工验收 + 第 2 批出卡）**（P8-5 已合并 PR #95 → `b385a8a`：第 55 次卡面缺陷、断言漏口折入补强、image 端点裁定、六单并一登记 §7 第 36 条；**（P8-4 已合并 PR #94 → `366da20c`：第 54 次卡面缺陷（R6 波及约 24 文件超必改清单枚举——必改清单漏连带第五次复发）、分布断言改版、五单并一人工验收登记 §7 第 35 条；第 1 批剩余 = P8-5 门禁 / P8-6 导航与家长页，下一张候选待决策人定）**（P8-3 已合并 PR #93 → `03c3ffac`：第 53 次卡面缺陷、5/3 裁定追认、四单并一登记 §7 第 35 条）**（P8-7 已合并 PR #92 → `65b3157`：第 52 次卡面缺陷、两处口径追认、fontSize:10 第三处绝对 px 登记 §7 第 34 条）**（P8-2 已合并 PR #91 → `a6c8106`：第 51 次缺陷、两裁定追认、P8-30 登记第 33 条）**（P8-1 已合并 PR #90 → `89db54f`：第 48/49/50 次卡面缺陷、裁定渠道纪律与本机配置污染登记第 32 条）**（P5-23 已合并 PR #89 → `1890a4f`；第 46 / 47 次审核方缺陷登 §7 第 31 条）**（P5-22 已合并 PR #88 → `0efacdfe`；P4-7 已合并 PR #87 → `762f6fb`，其真机验收欠账与守卫覆盖面外留账登 §7 第 28 条）**（P7-1 已合并 PR #86 → `c69e6be`；真机人工验收欠账转试用窗口，登 §7 第 27 条）
  其真机验收欠账与守卫覆盖面外留账登 §7 第 28 条）
  （P7-1 已合并 PR #86 → `c69e6be`；其真机人工验收欠账转试用窗口，登 §7 第 27 条）；
  下一张候选 = 待审核方决定（试用反馈优先；P4-2b / §7 第 25 条端口隐患、`PYTHONUTF8=1` 中文日志
  编码对齐、暖档卡片纯白扩面 / 2560 第五档均为候选，不预设；原候选"把 `agent-ops.md` 纳入
  旧指引禁令扫描面"（§7 第 30 条覆盖面外）已由 P5-23 接管结案）
  （`pos` 与中文助记已裁定不露，source 徽标与首次导入向导仍另票，不在 P6-7 扩面）。
  P6-7 已合并 PR#84 → `69af37f`：孩子可只读查词卡详情（音标/英文释义/词形/考试标签/词根链/
  未审核标注），背诵页首次展开一次批量加载。
  P4-2 已合并 PR#83 → `61de803`，原生单进程形态就位（脚本人工验收转 12-01 试用窗口）；
  P6-6 已合并 PR#82 → `848cb3d`，页面灌库按钮与只读预览就位（界面人工验收转试用首日）；
  P6-5 已合并 PR#81 → `c23480c`，
  家长专属写端点与三道 409 闸门就位。
  P6-4 已合并 PR#80 → `cdf90fe`；P6-3 已合并 PR#79 → `a46b4a8`；P5-20 已合并 PR#77 → `da2a718`、
  P6-1 已合并 PR#78 → `118c7e8`、
  P6-2 已合并 PR#76 → `10f731b`、P5-19 已合并 PR#75 → `e951e80`、P3-5 已合并 PR#74。
  **Phase 6 数据层已全部合并收官（2026-11-27）**；P6-6 只读预览与页面入口已合并 PR#82 → `848cb3d`，
  富词卡、source 徽标与首次导入向导不在本票，需各另立卡。
  P3-4b 已合并，按 §19-G-3 定案三处置 B：化学 2 环 + 15 条缺失/反向边
  攒批提上游 issue（另票人工决定），本地补（C）与兜底（A）不预先动手。

## 2. 总体路线图状态

| 阶段 | 目标 | 状态 | 说明 |
|---|---|---|---|
| Phase 0 | 摸底 + 回归基线 | 部分完成 | 首轮实测结论已在 `docs/methodology/phase0.md`；v2.5 后"识别瓶颈"由批改外移绕过，边界表不再是入本前置；**P0-3 端到端回归已交付**（e2e 3 条 + 迁移 DDL 文对比）；**P0-4 测试引擎回收**（PR#34）与 **P0-5 两处 Windows 本地噪音清理**（PR#42 → `629d6d7`）已合并；P0-1/P0-2 待按新口径重定义 |
| Phase 1 | 核心闭环 | 进行中 | P1-0～P1-13b 完成（模型在环旧链路已退役，含 P1-3e 投递入口、P1-3f BOM 归一、P1-13 归并 UI、P1-13b 归并弹窗不预选）；仅剩 P1-7b，P1-7c 阻塞 |
| Phase 2 | 每日任务 + 家长看板 | 进行中 | P2-5 家长看板、P2-4 两角色 + 本地 PIN、P2-6 极简打卡、P2-1 日队列（本轮仅到期复习/考核）、P2-3 课表/日历约束层、P2-2 番茄钟执行、P2-7 打印导出已完成；背诵铺底已随 P3-3a 以独立到期端点 + 复习页入口交付；P2-8 导航 sidebar、P2-9 搜索/掌握态、P2-10 回收站已完成（v2.7）；作业 deadline 与硬事件抬权重未开始 |
| Phase 3 | 内容与扩展 | 进行中 | P3-1 家长录题（真题入库审核流水线）+ P3-1b 家长题接入检索池 + P3-1c 题库修订/软作废 + P3-2 主动加练变式 + **P3-3a 家长手填英语背诵** + **P3-3b 词表批量导入** + **P3-3c 从错题抽词**已完成；P3-5 前置（语文/化学家长自建章级 seed）已交付；**P3-4 默写闭环已合并（2026-11-21，PR#72）**、
**P3-4b 听写音频线已合并（2026-11-21，PR#73 → main `c24fb8d`）**，P3-4c 听力理解题已登记为后续票（三票递进口径见上表 P3-4 行）；
**P3-5 语文客观并入已合并（2026-11-21，PR#74 → main `1478476`）**；工程欠账 P5-19 结构等价守卫已合并（PR#75 → `e951e80`）；信奥（P3-6）、长期计划（P3-7）按 §19-M 定案押后，
各自触发条件已写死 |
| Phase 4 | 基础设施演进 | 进行中 | **P4-1 Tailscale 可达性 + 默认只绑回环已合并**（PR#39；两项待试用机实测：`tailscale serve` CLI 形式、sidecar 路径 A 运行时验证）；**P4-1b 部署面命令体检已合并**（PR#40 → `6f6c4cf`；死 `make backup`/`.PHONY restore` 删除、`make dev-api` 默认回环、`make lint --no-cache`、`seeds/README.md --src` 层级、`docs/manuals` 空骨架清理）；P4-1c 命令行备份入口已合并（PR#41 → `8bbef94`；CLI 只调 `create_backup`，与 UI 同目录同命名同 10 份轮转、无 PIN、Windows 计划任务示例已实测）；**P4-4 后端健壮性与可观测性小修已合并**（2026-11-13，PR#51 → `cb6ab4c`；seed 显式降级 + 迁移 0023 `occurred_at` 索引 + `save_config` 改 `to_thread` + 0013/0019 回退说明）；**P4-6 公式题判分已合并**（2026-11-13，PR#53 → `6a4346a`；受限 LaTeX 子集 + `sympy` 等值、不可判降级自评标 `formula_fallback`、不引入 antlr、`requirements.txt` 零变化）；**P4-2 可移植部署已合并**（PR#83 → `61de803`，2026-11-29；Windows 原生单进程 + `deploy-local.ps1`；自动验证全绿 + 审核方 4 探针换靶 + 8100 真机托管实测，PowerShell 人工验收欠账已于 2026-12-01 结案——真仓真库全流程取证，见 §7 第 24 条括注；P6-6 按钮/预览 UI 回验仍留试用窗口）、**P4-7 部署脚本假失败根治已合并**（2026-12-01，PR#87 → `762f6fb`：两脚本 native 调用全经 `Invoke-NativeText` 临时放宽、pip 前自设 `PYTHONUTF8`、pip 静默化，新增 8 条纯文本静态守卫，14 靶 + 审核方 3 探针最终全 RED→GREEN（裸 `git fetch origin` 探针 GREEN = 守卫覆盖面外，已留账 §7 第 28 条）；零生产代码/零迁移/零新依赖；真机验收已于同日结案——施工方新建 venv 全流程 + 审核方真仓真库全流程 + 假失败因果复现，见 §7 第 28 条括注）、P4-3 可选本地模型未开始 |
| Phase 5 | 开源分发与打包 | 部分完成 | LICENSE / README / CHANGELOG / `.env.example` / 第三方署名已就位；**P5-5 开源基线收口已合并**（2026-11-16，PR#61 → `0928104`；LICENSE 恢复纯 MIT + 数据许可另置 `LICENSE-data.md` + 独立隐私声明 `PRIVACY.md` + seed 快照 provenance 钉死 `d58785ce`（P5-16 起已换 `8b57f2e`，见 §1 P5-16 条） + `--upstream-commit` 显式探测；英文 README 已合并（PR#67 → `847bc03`），仓库元数据/首个 Release 属审核方侧 GitHub 动作：v0.7.0 已发布（2026-11-17，tag→`9bbcb6b`）（截至 2026-11-30：`v0.8.0` 已发布，tag→`afe4907`）、description/topics 已设；homepage 留空、Discussions 未做）；P5-2 备份 v1（导出一致性快照 + 停机恢复脚本）已交付；**P5-1b 首次运行向导已合并（PR#33 → `285fba7`）**；**P5-16 全量同步扩科已合并（2026-11-20，PR#69 → `7ca7014`，10 学科 / 快照 `8b57f2e`）**；工程欠账 **P5-20 文档当前态自述对齐 + 字面守卫已合并（2026-11-26，PR#77 → `da2a718`）**——治的是 `wengu-api/README.md` / §4.8 / §5.2 三处过实的 head 与业务表数自述（第 34 次卡面缺陷的欠账面），当前态由 `test_docs_current_state.py` 从盘上派生钉住；**P5-21 部署文档对账 + 装软件步骤 + 守卫加固已合并**（PR#85 → `d0e8330`，2026-12-01），P5-20 两处守卫豁免面已补；**P5-22 发布现状对账 v0.9.0 + 守卫改为从 CHANGELOG 派生现行版本已合并**（PR#88 → `0efacdfe`，2026-12-02；今后发布不再需要改守卫，覆盖面外留账与第 45 次卡面缺陷见 §7 第 30 条）；在线恢复、云备份 / 清空级联、鉴权开关、教材包安装器未做；**P5-23 部署指引禁令扫描面扩到 agent-ops.md 与 DEPLOY.md 已合并**（PR#89 → `1890a4f`，2026-12-02；纯守卫；第 46 / 47 次审核方缺陷与"自证天花板"定性见 §7 第 31 条） |
| Phase 6 | 背单词（数据层 + 页面） | **数据层已合并收官；P6-6 页面入口与只读预览已合并（2026-11-28，界面人工验收转试用首日）；P6-7 词卡富化已合并（2026-11-30）** | 2026-11-25 决策轮登记；依赖 `P6-3(需 P6-1) → P6-4(需 P6-2+P6-3)`；**P6-2 已合并**（PR#76 → `10f731b`，迁移 0026，head 推至 `0026_recitation_source`，审核方合并后 main 复跑 985 passed）；**P6-1 已合并**（PR#78 → `118c7e8`，union 3318 / matched 3301 / no_detail 17 / roots 2233 家族 23,982 词节点 / wordroot 611，四份衍生 JSON 在审核方克隆上逐字节复现，合并后 main 复跑 1002 passed）；**P6-3 已合并**（PR#79 → `a46b4a8`，查询时 band 过滤 501/1775/3318，交集可见语义、缺文件容忍、零 SQLite 写入/零新依赖/无服务接线，审核方合并后 main 复跑 1016 passed；`rootless` 1041/3318 为 engra 自然覆盖）；**P6-4 已合并**（PR#80 → `cdf90fe`，2026-11-27；三级查重、热 band、seed 来源与共用 due 队列，真仓一次灌入 3318 行 / no_detail 17 / 8.629s，二次 created=0，全量 1028 passed，审核方合并后 main 复跑同数）；**P6-5 已合并**（PR#81 → `c23480c`，2026-11-28；家长专属 `POST /api/recitations/seed-vocab` + head/空词表/坏结构三道 409 闸门 + 六计数响应，9 条新测试，全量 1037 passed；审核方自主 7 靶另证、实跑同数且合并树与交付树 tree hash 一致）；**P6-6 已合并**（PR#82 → `848cb3d`，2026-11-28；家长只读预览 + 页面灌库入口，零迁移/零新依赖，后端新增 6 条、前端新增 8 条，12 靶 RED→GREEN + 审核方 4 探针另证，全量 1043 passed / 前端 69 tests；合并树与交付树 tree hash 一致；**界面人工验收欠账转 12-01 试用首日**）；**P6-7 词卡富化已合并**（PR#84 → `69af37f`，2026-11-30；孩子只读详情端点 + 首次展开批量加载 + 独立词卡组件，零迁移/零新依赖，后端 1057 passed / 前端 75 tests，10 靶全红 + 审核方 5 探针换靶全红，真实 seed 人工验收通过、审核方独立复现单次 0.4333s）；source 徽标与首次导入向导另票 |
| Phase 7 | 界面呈现适配（配色/字号/大屏） | **已合并（PR #86 → `c69e6be`）** | **P7-1 界面呈现适配已合并**（2026-12-01，PR #86 → `c69e6be`，squash；交付 `9bc23fa` + 审核方漏口折入 `ee95859`；基线 `0f7657e`）：配色三档与 Mantine 正交（暖档以 `data-wengu-warm` 叠加 light，只覆盖 body/text/default-border 三变量，语义色板零改动；打印白纸深字豁免）、字号两档（正常＝现状，大字 = `--mantine-scale` 字面 1.15，332 处 `size=` 未改）、全站唯一 Container 四档断点（≥1600 封顶 xl=1320px）+ 7 处 SimpleGrid 补 `lg/xl`；呈现偏好只进 localStorage，不进配置与库。零迁移/零新依赖/零后端改动（审核方 `--collect-only` 实取 1061 collected 不变）；前端 **92 tests / 0 fail**（75 基线 + 新增 17）；施工方 13 探针 + 审核方 5 探针最终全 RED→GREEN（`toPresentationMode` 优先级靶首轮恒绿 = 漏口，已由 `ee95859` 封住）；截图 17 张系 headless/CDP 模拟视口，**真机人工验收 13 项未结**（§7 第 27 条）|

## 3. Phase 1 工单完成情况（v2.5 收口后）

| 工单 | 状态 | 说明 |
|---|---|---|
| P1-0 Repo 骨架 | 已完成 | FastAPI + `/health` + SQLite WAL + Alembic + React + Docker Compose + CI |
| P1-1 数据模型 + 事件溯源/幂等 | 已完成 | `learning_events` 只追加；确定性重算；幂等写入 |
| P1-1b 知识点 seed 装载 | 已完成 | 3557 个知识点（全学段 10 学科，P5-16）+ 5132 条先修边（初中子集 1267/1638）；`unaudited` / `blind_verified` 透传；多源装载 `仓库 seed → seeds/local → data/seeds_local`（**家长自建章级点已独立为 P3-8**：语文/化学统一 `loc_` 前缀（P5-15），文件真源、原子写、CRUD API + `/local-seed` 页） |
| P1-2 / P1-2b / P1-2c Provider 与模型分档 | **已退役（P1-12）** | 依赖注入式 provider、故障转移、成本护栏、`model_runs` 全部删除 |
| P1-3 / P1-3b / P1-3c 采集与切片 | **已退役（P1-12）** | 上传、OCR 行聚类切题、配图切片几何全部删除；入本改走外部转录 |
| P1-4 结构化提取 + 质量闸门 | **已退役（P1-12）** | VLM 提取等删除；质量闸门语义由导入契约 + 核对页承接 |
| P1-5 判分纪律 | 已完成（v2.5 收口） | 真实题不判；系统只判自造同类题，`judgeAnswer` + AST `verify` |
| P1-6 保守入本 + 两级标签 + 派生表 | 已完成 | 唯一写入路径；category + concept 受控生长；`practice_records` 隔离 |
| P1-7a 复习排期（用户触发） | 已完成 | 首排期/完成/毕业；到期队列考核优先、重做兜底；状态由事件重放 |
| P1-7b 前置知识回溯诊断 | 未开始 | `prerequisite_edges` 已就绪 |
| P1-7c 自动排复习 | 阻塞 | 边界表回填前不实现 |
| P1-8 三段式讲解引擎 | **已退役（P1-12）** | 讲解移出系统；保留"卷面订正回放"只读视图 |
| P1-9 最小 Web UI | 已完成（v2.5 五页） | 导入 / 核对 / 错题本（+详情）/ 复习考核 / 练习记录；旧三页已删除 |
| P1-10 题库检索引擎 | 已完成 | 14375 题内存索引（全量 10 学科，P5-16）、mulberry32 固定种子、`verify` 沙箱、SVG 构建期净化 + 装载期验哈希（P5-16 路线 B） |
| P1-11 同类题考核闭环 | 已完成 | 考核 `/quiz` 服务端判分、手动组卷、答案不下发、结果只进 attempts |
| P1-12 零模型收口（删除票） | 已完成 | 旧链路整链退役；迁移 0013；三绿 + 端到端实跑通过 |
| P1-3e 移动端投递入口 | 已完成（2026-11-04） | `/import` 原文粘贴 + 本地 `.json` 读取共用 `POST /api/imports`；`importRawText` 原文直发（不二次序列化）；422 逐行 `index/field/reason`；e2e 第 8 条覆盖原文路径 → 部分坏项 → 重投去重 → 确认入本；后端零改动、无迁移、无新依赖 |
| P1-3f BOM 显式剥离 | 已完成（2026-11-04） | `submitRaw` 先剥 `^\uFEFF+` 再 trim，粘贴/文件共用；带与不带 BOM 归一到同一 sha256；e2e 第 9 条；后端零改动、无迁移、无新依赖 |
| P1-13 知识点归并 UI | 已完成（2026-11-04） | merge 与只读 merge-preview 挂 `require_parent`，建点/列表仍留孩子区；预览实扫 active 错题数、跨 category 只提示不报错；错题详情家长可见归并入口与"源 → 目标 · N 个别名 · M 道错题"确认框；`mistake_versions` 全表快照不变；零迁移、无新依赖 |
| P1-13b 归并弹窗取消预选 | 已完成（2026-11-04） | 打开弹窗源/目标一律为空（1 个 concept 也不预选）；未选齐不发 merge-preview 且确认禁用；文案明示归并方向；前端纯函数单测 5 条（`npm test`，CI 已接入）；零迁移、无新依赖 |

## 4. 当前系统实际能做什么

### 4.1 导入与入本

- 外部 agent 转录 JSON（`channel=agent_transcribe_v1`）经 `POST /api/imports` 或
  `data/inbox/` 监听目录进入，生成 `ingestion_drafts`；同内容按批次 sha256 去重。
- **移动端投递（P1-3e）**：`/import` 页「粘贴转录 JSON」卡支持直接粘贴整段报文，或读取
  本地 `.json` 文件（`file.text()`，UTF-8），两者共用同一提交函数；前端 `importRawText`
  以原文为 body（`Content-Type: application/json`）直发，**不经 `requestJson` 二次序列化**。
  成功展示批次号/状态/是否重复/草稿数/接收数/忽略未知字段数；重复投递提示「重复导入已跳过」
  并可跳核对页；400/413/422 按 detail 呈现，422 的 `errors[]` 逐行显示 `index/field/reason`。
- **BOM 归一（P1-3f）**：`submitRaw` 先 `text.replace(/^\uFEFF+/, "")` 再 `trim()`，粘贴与
  文件路径共用；带/不带 BOM 的同内容报文得到同一 sha256，重复导入命中同一批次。
  `file.text()` 本身按 UTF-8 decode 去 BOM；后端仍只收原文 bytes、契约不变。
- 坏项逐条报 `index/field/reason`，不静默截断；非法 JSON 稳定窗口重试后按 invalid 归档。
- 核对页三栏回显（题目 / 错答 / 正答）+ 主考点 + 错因 + 细标签；确认后走唯一写入路径建错题、
  排首次复习；重复确认幂等（`already_promoted=true`）。
- 缺正答 / 含 `〔?〕` / 主考点不存在 / 细标签不属于主考点 → 422 拒绝转正；
  无主考点可入本（存 NULL，只做原题重做自评）；未知学科入本但不排期。

### 4.2 错题与标签

- 错题唯一写入路径；`correct` 只作废不删历史。作废 / 撤销作废已有 HTTP 入口
  （`POST /api/mistakes/{id}/void|unvoid`，**家长区解锁后可用**）：只翻 status + 追加
  `mistake_voided` / `mistake_reactivated` 事件，不删版本/事件；作废退出活跃列表与到期队列，
  撤销后未完成排期自然重回队列；历史复习作答仍按现状计入掌握度。
- 两级标签：`category` 挂 `knowledge_seed`；`concept` 受控生长、别名归一、人工归并
  （P1-13：详情页家长解锁后可归并，预览显示受影响 active 错题数；归并只写
  `merged_into_id` + 别名，不改写历史版本标签，名称解析走合并家族）。
- 标签建议值与确认值分离存储，冲突不静默覆盖。
- `practice_records` 派生表：变式/加练不进错题、不排复习、不影响掌握度、可整表清空。

### 4.3 复习与考核

- 首次排期由确认错题触发；间隔 = 基础档 ×（1 + mastery×4），`times_wrong>1` 折半；
  答对前进、答错不倒退；尾部连对 ≥3 毕业（FSRS 留接口）。
- 到期队列三态：`quiz`（可答题，服务端判分）/ `self_eval`（大题、依赖题图，纸上自评）/
  `redo`（题库缺口，原题重做自评 + `bank_gap`）。
- **日队列（P2-1 收窄口径）**：到期队列仍纯查询；每日上限 `daily_review_limit` 从
  `<data_dir>/app-config.json` 现读（默认 10、1–200、改文件/调 `PUT /api/config` 热生效），
  超限项不返回、只计入
  `due_total`；排序“逾期 `due_date` 升序 → 今日，同组 `mistake_id`”。响应新增
  `due_total / returned / today_completed / daily_limit`；`today_completed` 从
  `attempt_*` 事件（`payload.kind="review"` 且 `completed_on==today`）现算。
  复习页显示“今日任务 x/y 完成”，`y=min(due_total+today_completed, daily_limit)`；
  超限提示“其余 M 项顺延（明天还在，不会丢）”，**不惩罚、不加重做、不做焦虑 UI**。
  **考试日放宽（P2-3）**：今天有 `kind='exam'` 日历事件时上限
  `min(round(cap × exam_day_limit_factor), 200)`，响应 `exam_today=true`、`daily_limit`
  为放大后的值；竞赛/请假/其它不放宽，排序与任务类型不变。
  背诵铺底 / 作业 deadline / 硬事件抬权重 / 时间块排课未做（依赖 P3）。
- 手动组卷：按知识点出 1–20 题，固定 seed 可 `replay_paper`；客户端 `correct` 一律忽略。
- 题面只下发题干/选项/题型/配图 + 质量标签，**绝不下发答案/解析/verify**。

### 4.4 两角色与本地家长 PIN（P2-4）

- **孩子区免 PIN**：导入、核对确认、到期复习、考核作答/自评、错题本与看板只读全程可用。
- **家长区**（`require_parent`）才需解锁：作废/撤销错题、题库导入/审核（`problem-bank`
  import/items）、手动组卷（`GET /api/quizzes/paper`）。未解锁 / 无 cookie / 签名不符 → 403。
- **流程**：导航右侧"家长区"入口；未设 PIN 时引导设置（4–8 位数字或 6–20 位字符），
  已设则解锁；解锁后签发 HMAC-SHA256 签名 cookie（`wengu_parent`，TTL 12h，httponly/lax），
  刷新保持；"锁定家长区"清除。PIN 以 `hashlib.scrypt` + 随机盐存 `user_role.pin_hash`，不存明文。
- **限流**：同一来源连续解锁失败 ≥5 次锁 60s（进程内存计数，重启清零可接受），第 5 次即
  429 + `Retry-After: 60`。密钥 `WENGU_SESSION_SECRET`；缺省首启生成 `data/.session_secret`。
- **边界**：PIN 只防误入，不是安全边界；不做登录 / 账号 / 多租户；公网暴露仍须真鉴权与
  隔离（P5-3）或走 Tailscale。当前无"改配置"端点，新增时须挂 `require_parent`。

### 4.5 家长看板（P2-5，只读）

- `GET /api/dashboard`：错题存量（活跃 / 已作废 / 未挂考点）、按知识点与学科的薄弱分布、
  掌握度总览 + 逐 concept 明细 + 近 N 天（默认 30，上限 90）曲线、今日/逾期/合计到期数、
  本周（周一起算）完成复习数、已毕业总数与本周毕业数、`bank_gap` 知识点清单、
  申诉（`grading_versions.action="appealed"`）与作废/撤销计数、`recompute.stats` 事件统计、
  "今日背诵"（`recitations_today` / `recitation_limit`，P3-3a）。
- 全部从 `learning_events` / `attempts` / `review_schedules` / `grading_versions` 现算，
  复用 `recompute.stats/mastery/is_graduated`；端点只有 `GET`、事务只读，
  不写派生缓存、不调模型、不出网。孩子与家长看同一份。
- 掌握度曲线按日重放事件前缀；无已确认 concept 时曲线为空（不伪造 0 曲线）。
- 叙述性周报不在内核生成；如需，由外部 agent 产出、以"来源=ai"入库，绝不进判分/排期。

### 4.6 极简打卡（P2-6，只读现算）

- 看板“每日打卡”卡：今日已打卡 / 今天还没打卡、连续 N 天、最长 N 天、累计学习天数、
  近 30 天日历条（有学习动作的日期点亮）；沿用 P2-5 掌握度曲线，不新建页面/端点。
- **判定（P3-3a 显式变更）**：当天存在任一 `attempt_correct` / `attempt_wrong` /
  `recitation_reviewed` 事件即打卡——语义为"当天有学习动作"，**只背诵不做题也算**（含复习与
  自造同类题考核，答错也算）；学习日优先 `payload.completed_on`（本地日期），缺失或非法回退
  `occurred_at`。今天缺席但昨天有 → 从昨天倒数（不算断）；连续两天缺席才归零。
- **纪律**：streak 绝不入库，每次请求由 `services/streak.py` 纯函数现算；只做习惯展示，
  **不用于学习效果结论**；无手动签到按钮、无写库路径、无积分/徽章/等级/排行榜。

### 4.7 前端（十一页导航 + 错题详情，家长解锁另有题库审核、学科 seed、备份）

- `/dashboard` 看板；`/import` 导入说明 + **粘贴/读取整段转录 JSON（P1-3e）** + 家长手填最小表单；`/intake` 核对入本；
  `/mistakes` + `/:id` 错题本；`/review` 到期三态 + 今日进度/顺延提示 + 手工组卷 +
  今日背诵入口；`/recitations` 英语背诵（孩子自评，家长解锁可增改退役、批量导入 CSV/TSV、
  从错题抽词）；
  `/schedule` 课表/日历（家长解锁可增删，未解锁只读）；`/records` 练习记录；
  `/bank` 题库审核（**仅家长解锁后出现在导航**，未解锁只显示家长专属提示；
  含草稿审核与「已入库题目（可修订）」列表/编辑/作废）；
  `/local-seed` 学科 seed（**仅家长解锁后可见**；语文/化学切换，列出家长自建章级点 +
  新增/编辑/删除，删除弹窗显示「将解绑错题 N 道、题库 N 道」）；
  `/backup` 备份（**仅家长解锁后可见**；立即导出 + 备份列表 + 下载，明示恢复需停机按文档操作）；
  `/print/mistakes`、`/print/paper` 打印视图（AppLayout 之外，无导航壳）；
  数学 KaTeX 渲染，同源 `/api` 代理。看板曲线为内联 SVG，不引入图表库。
- 导航右侧"家长区"入口：未设 PIN 首次引导设置，已设则解锁；解锁态存 cookie、刷新保持；
  错题详情的作废/撤销、复习页的手动组卷、课表/日历的增删仅在解锁后可见。
- 纯查询页零模型调用（内核已无模型可调）；看板页无推送/锁屏/问责，无积分/徽章。
- 复习页与看板头部共用只读摘要组件：今日课程（按 `period` 排序）+ 未来 7 天硬事件（排除请假）。
- **呈现层（P7-1 已合并 PR #86 → `c69e6be`；真机人工验收 13 项未结，见 §7 第 27 条）**：顶栏三态分段按钮切浅色 / 护眼暖白 / 深色——暖档以
  `data-wengu-warm="true"` 叠加在 light 上（不新增 Mantine scheme），只覆盖 body / text /
  default-border 三变量，语义色板与卷面红绿不动，打印预览永远白纸深字（有意与屏幕不一致）；
  字号两档（正常＝现状不设 scale，大字＝`--mantine-scale` 1.15，顶栏按钮文案描述目标档）；
  全站唯一 Container 按 767/768、1279/1280、1599/1600 四档断点取 sm/md/lg/xl（≥1600 封顶
  1320px 居中），7 处 `SimpleGrid` 增 `lg/xl` 列；呈现偏好两键只存 localStorage，不进
  `app-config.json` 与数据库；防闪白内联脚本同时预设 scheme 与暖旗标。

### 4.8 基础设施

- `learning_events` 只追加 + UNIQUE 幂等键 + UPDATE/DELETE 触发器。
- 掌握度 / 毕业 / 统计由事实确定性重算；同源改判只取最高版本。
- SQLite WAL + Alembic（head 0032_parent_reports）；迁移含备份/回退说明与迁移测试。
- 日志/事件 payload 不落题目全文、答案、文件 URL、PII；`attempts.answer_text` 恒 NULL。

### 4.9 课表 / 日历约束层（P2-3）

- **数据**：`timetable_slots`（`weekday` 1–7 周一=1、`period` 1–12、`subject`、`note`，
  `UNIQUE(weekday, period)` = 一节一科、无 A/B 周）；`calendar_events`（`date`、`title`、
  `kind ∈ {exam, competition, leave, other}`、`subject`、`note`、`INDEX(date)`）。
- **入口**：`/schedule` 页；家长解锁后可增删（改写 = 删除再添加，无 PATCH），孩子只读同见。
  写端点挂 `require_parent`；读端点孩子区免 PIN。weekday/period/kind/日期非法 → 422，
  同一节次重复 → 409，删除不存在 → 404。
- **约束规则（唯一）**：`due_queue` 查今天是否有 `exam` 事件，有则上限 ×
  `exam_day_limit_factor`（默认 1.5、非法/小于 1 回退默认、`min(..., 200)` 收口）。
  **不做**：自动排课 / 时间块 / 考试科目↔知识点重排序 / 冲突检测 / 从课表生成任务。
- **展示**：日队列页与看板头部“今日课程 + 未来 7 天硬事件”；复习页考试日提示
  “复习上限已临时放宽到 N 道”。事件默认窗口今天起 30 天，接口支持显式 `from`/`to`。

### 4.10 番茄钟（P2-2 / P2-2b，计时器不是规划器）

- **定位**：复习页头部的专注计时器；它不规划、不排程、不自动连跑。
- **轮次（P2-2b）**：进行中轮次存服务端 `pomodoro_sessions`（迁移 `0021`，可逆；
  CHECK `status ∈ active|completed|abandoned`、CHECK `planned_minutes` 5–120、`status` 索引）。
  `POST /api/pomodoros/start`（已有 active → 409）、`GET /api/pomodoros/active`
  （带 `remaining_seconds` + `server_now`，空 → `{"session": null}`）、
  `POST /api/pomodoros/{id}/complete`、`POST /api/pomodoros/{id}/abandon`，均孩子区免 PIN。
  前端挂载读回续走，剩余秒以服务端读数为真源、本地时钟只做插值（不用 localStorage）；
  时长 5–120 可选、默认 25；计时器挂页面级，队列清空后进行中轮次仍可完成/放弃。
- **打点**：放弃 → 只翻轮次状态、**不写事件**；自然归零或手动“完成” → complete 复用
  `record_pomodoro` → 追加 `pomodoro_completed` 事件（幂等键 `pomodoro:{started_at 秒级}`，
  payload 键 `mistake_id/duration_minutes/completed_on` 不变），**保留提前完成记实际分钟**；
  两次 complete 命中幂等键 + 轮次状态守卫、不重复。新端点 `StrictInt` + 5–120 → 4/121 422；
  旧 `POST /api/pomodoros` 钳制语义不变。续走时已到点的轮次不自动打点，须手点“完成”。
- **展示**：看板卡片“今日番茄 / 本周专注”与复习页头部摘要，均读 `GET /api/dashboard` 的
  `pomodoros_today`、`focus_minutes_this_week`（周一起算，从事件现算，空库全零）。
- **边界**：番茄事件**不计入掌握度、不计入 P2-6 streak、不进错题本、不完成复习任务**；
  无暂停语义、无后台计时、无通知推送、无自动开始下一个。

### 4.11 打印导出（P2-7）

- **路由（AppLayout 外，无导航壳）**：`/print/mistakes?category_id=&error_cause=&from=&to=`
  与 `/print/paper?topic_id=&count=&seed=`；屏显 A4 白纸预览 + “打印 / 另存为 PDF”/“返回”。
- **错题四区块**：调 `GET /api/mistakes`（`status=active`）分页拉全量，日期在**前端按本地自然日**
  过滤（既有接口无日期参数，本票未改后端）；按 `category_id` 聚合“知识点页组”，未挂知识点排最后；
  每题四区块：原题（KaTeX）/ 孩子作答 / 订正正答 / 错因批注（确认错因 + 知识点 + 细标签）。
  空结果显示“当前筛选下没有错题”并禁用打印。入口：错题本“导出打印”携带当前筛选。
- **练习卷**：调 `GET /api/quizzes/paper`，只渲染题干/选项/配图，**默认 DOM 无答案/解析/verify**；
  未带 seed 时把服务端返回的 seed 写回 URL，保证刷新/重印同卷。入口：复习页组卷成功区
  “导出练习卷”携带 `topic_id/count/seed`。
- **家长答案页**：默认关闭，点击后才调 `GET /api/quizzes/paper/answers`（`require_parent`，
  同 `topic_id/count/seed` 重建同卷，只回正答 + 可接受别名，不含 `explanation`/`verify`）；
  渲染在卷末并**强制另起一页**，家长可只打印卷面。该端点是本票唯一后端增量：练习卷接口按
  安全设计永不下发答案，且 seed 题 id 为字符串、无法用整型 `problem-bank/items/{id}` 取答，
  前端确实拿不到该字段。
- **打印样式**：`@page A4` + 14mm 边距；打印时隐藏工具栏；知识点页组 `break-before: page`、
  题卡 `break-inside: avoid`、答案页 `break-before: page`。实测：错题页 4 组 → 4 页；
  练习卷默认 1 页、开答案页 2 页；Chrome 阅读器打开正常。

### 4.12 家长录题 / 题库审核（P3-1）

- **链路**：家长拍**空白真题 / 教师版** → 外部 agent 按
  `docs/templates/doubao_bank_transcribe_v1.md` 转录（`channel=agent_bank_transcribe_v1`）→
  `data/inbox/` 监听导入 → `bank_drafts` → 家长 `/bank` 页逐条通过/驳回 → SQLite
  `problem_bank`；家长手填表单走同一闸门。**家长题不写 seed JSON**（seed 保持只读）。
- **红线**：**模型不得自行解题生成答案**。模板只在照片明确含答案时转录 `answer`，否则留空；
  审核页缺答案一律 422 拒绝入库，由家长补填后再通过。
- **导入校验**：字段长度（prompt 2000 / answer 500 / verify 2000 / source_ref 200）、
  `type ∈ {choice,numeric,short,self}`、choice 必须有选项且 key 唯一且 answer 命中 key、
  `topic_id` 必须存在于 `knowledge_seed`、内联 SVG 过白名单净化；坏项逐条
  `errors[{index,field,reason}]` 返回，不做整批静默截断；批次 sha256 去重。
- **审核闸门**：approve 时合并家长覆盖值 → 重新 normalize → `check_approvable`
  （缺 answer / 空题面 / 含 `〔?〕` / choice 不命中）→ `classify_verify`：
  无 verify → `unverifiable/no_verify`；非法表达式或 `__import__`/赋值/属性访问 →
  AST 沙箱拒；数值/短答表达式与答案矛盾 → 拒入库；choice 文本型 verify 无法数值核验 →
  `unverifiable/choice_text_mismatch`。入库固定 `unaudited=true`、`blind_verified=false`。
- **API（全挂 `require_parent`，未解锁 403）**：`GET /api/bank/drafts`（status 过滤 + 分页 +
  topic 名回显）、`POST /api/bank/drafts/{id}/approve`、`POST /api/bank/drafts/{id}/reject`、
  `POST /api/bank/items`（手填直录）。重复审核 / 已驳回转正 → 409。
- **前端**：导航「题库审核」仅家长解锁后出现；未解锁不发请求、只显示家长专属提示。
  草稿卡回显题面/配图/选项/建议考点/答案/verify，可改 `topic_id`、补答案、难度后通过；
  页面级提示显示 `problem_bank #id · verify_status`；手填表单复用同一校验。

### 4.13 家长题接入同类题检索池（P3-1b）

- **装载**：`services/bank.py` 的 seed 内存索引仍是**只读主体**；新增
  `get_runtime_bank(session)` 把 `problem_bank` 中 `topic_id` 非空的已入库行与 seed 合并：
  `external_id`→题 id，`problem_text/answer/acceptable_answers_json/choices_json/figure/
  hide_choice_text/percent/unaudited/blind_verified` 逐列映射，`choices_json` 与配图 SVG
  过 `sanitize_svg`。题型限 `QUESTION_TYPES`；非法行（id 冲突 / 未知 topic / 未知题型 /
  空题面 / 空答案 / choice 不命中）逐行丢弃并计入 `stats.dropped`（`db_invalid_*`）。
- **统计**：`_compute_stats` 从合并题集重建 `total/by_subject/by_type/topics_with_questions/
  verified/unverifiable/figures/dropped`；`coverage`/`thin` 与看板 `bank_gap` 随池更新。
  空 seed 学科补题后 topic 元数据回读 `knowledge_seed`（如化学补题即从 gap 转可考核）。
- **缓存**：`get_bank()`（同步、seed only）与 `get_runtime_bank()` 各持进程内快照；
  approve / 手填入库**提交成功后**调 `reset_bank_cache()`，下一条到期任务即用新题；
  pytest autouse fixture 每用例重置，避免临时库串味。
- **调用点**：练习记录、`/api/quizzes/topics|paper|paper/answers`、组卷
  `build_paper/submit_paper`、看板 `_bank_gap`、到期队列与 `POST /api/reviews/{id}/quiz`
  全部改读运行时池；`find_same_type`/`paper_picks` 未显式传 `bank` 时仍默认 seed 池。
- **确定性**：`BankPick.pool_ids` 随池增长，旧记录在新池下 `replay` **显式抛
  `BankReplayError`**（带 `recorded/replayed`），绝不静默换题；旧记录仍可用只读 seed 池复现。
- **实测**：物理到期题池 4 → 6（seed `2654435762` 不变，题目 `cnp_001_q2` →
  `bank_draft_2`），物理题数 368 → 370、合并总数 2806；化学补题前任务 `redo` +
  看板 gap 命中，补题后转 `quiz`、`coverage=thin`、gap 清空且 `weak_topics` 保留；
  旧 pick 在新池重放抛 `BankReplayError`；`seeds/data/questions.json` 字节未变。
- **测试**：新增 `tests/integration/test_bank_runtime.py`（池增长 + 重放失败 + 卷面不泄漏
  答案 + seed 文件不变；空 seed 学科补题后 gap 关闭、thin/weak_topics 口径不变）。
- **残留**：运行时池是**进程内快照**，绕开 API 直接改库需重启/清缓存；多实例不共享
  （单家庭单实例可接受）；家长题仍固定 `unaudited=true`；编辑/作废入口见 4.14（P3-1c）。

### 4.14 题库条目修订与软作废（P3-1c）

- **哲学**：题库修订 = **编辑 + 软作废**（`status ∈ {active, voided}`），**不做物理删除**，
  与错题本一致；作废题只退出检索池，**已发生的 attempts/事件/排期一律不改写**（append-only
  事实不受影响）。
- **数据**：迁移 `0017` 给 `problem_bank` 加 `status`（NOT NULL、server_default `active`、
  CHECK 只允许 `active|voided`）+ `updated_at`（可空）；既有行回填 `active`；
  up/down/up 可重入。
- **运行时池**：`_load_runtime_bank` 只合并 `status='active'`，作废题同 topic 立即抽不到。
- **编辑闸门**：`PATCH` 合并家长修改后**重跑同一套** `normalize_bank_item` →
  `check_approvable` → `classify_verify`，错误码稳定：`no_fields` / `missing_fields` /
  `normalize_failed` / `verify_error:*` / `verify_mismatch`；成功后重算 `verify_status`、
  写 `updated_at`、清缓存。**不修改 `external_id`**，历史判分与重放不受影响。
- **作废/撤销**：`POST /void`、`/unvoid` 幂等；仅状态实际变化时写 `updated_at` 并清缓存。
- **确定性重放**：`replay` 按 `topic/seed/question_id/pool_ids/index/coverage/mode` 比较，
  `replay_paper` 按题 id + mode + coverage + 池大小比较——**内容修订不回溯**；
  题被作废离开池后重放仍显式抛 `BankReplayError`。
- **前端**：`/bank` 新增「已入库题目（可修订）」区（状态/考点筛选、编辑弹窗、作废/撤销）；
  作废卡显示「已作废」徽章 + 红色「已退出考核出题」提示。仍仅家长解锁后可见。
- **API（`require_parent`）**：`GET /api/bank/items`、`PATCH /api/bank/items/{id}`、
  `POST /api/bank/items/{id}/void|unvoid`。

### 4.15 家长自建章级 seed（P3-8 / P3-5 前置）

- **定位**：~~语文/化学从**空 seed 起步**~~（2026-11-19 P5-16 纠正：该口径只对旧钉死快照
  `d58785ce` 成立；上游 `8b57f2e` 已有语文 683 点 / 化学 147 点，已全量同步入仓）。
  本地自建机制**保留**，理由 = **教材版本差异 + 家长自建章级点**（§19-G-3 定案一）：
  家长按教材目录录章级粗粒度知识点（40–80 点即止，
  不做细粒度树）；有了本地点，语文/化学错题可挂主考点、题库可挂 `topic_id`，
  到期考核不再只能 `redo`。细粒度仍走错题受控生长，**不允许家长覆盖上游 seed 行**。
- **文件真源**：`<data_dir>/seeds_local/topics_<学科>.json`（Docker 内 `./seeds` 只读，
  `data/` 随备份走）；装载顺序 `seeds/data/topics.json`（仓库只读）→
  `seeds/local/*.json`（开发机分发，可选）→ `<data_dir>/seeds_local/*.json`（家长运行时）。
  按 id upsert 幂等，重启后本地点仍在；单文件坏 JSON 只告警跳过，不阻塞服务与其余源；
  id 与上游/先前本地冲突 → error 日志并拒绝该条。装载器跳过下划线开头的文件
  （`_id_counters.json` 是运行期簿记，不是 topics 数组）。
- **幽灵点语义（P5-16 钉死）**：点与边的同步是**有意的不对称**——`knowledge_seed` 只
  upsert 不删行（上游删掉的点在老库升级后残留为"幽灵行"，保护 `mistakes.primary_topic_id`
  等 FK 引用与历史事实）；`prerequisite_edges` 全量 delete 重建（边只被本表引用，JSON 即真源）。
  因此 **seed 计数以 DB 为准**：老库升级后可能比 JSON 多 N 个幽灵点，不得断言"必须等于
  JSON 条数"。幽灵点无题 → 到期任务退回 `redo`（原题重做自评）、组卷受控
  `QuizTopicNotFound`，不崩。清理幽灵点走 P1-13 归并/删除机制，**不在装载器里做破坏性删除**。
  守卫：`tests/integration/test_seed_ghost_topics.py`（变异自证：装载器改成删行 → 必红，
  RED 实证为 FK constraint failed）。
- **契约**：与上游 topics.json 同 schema 子集；统一 `loc_` 单前缀（P5-15，学科由 subject
  字段承载，与上游 `cn?_` 家族隔离）；装载/API 统一强制 `source='local'`、`unaudited=true`、
  `blind_verified=false`；**无迁移**（`knowledge_seed.source` 已存在）。
- **写入**：原子写（同目录 tmp + fsync + `os.replace`，进程内锁串行），先写文件再
  upsert/改行；id 由服务端按前缀 + 递增序号生成（零填充 3 位）。
- **id 永不复用**：`<data_dir>/seeds_local/_id_counters.json` 记录各学科「已发放过的最大
  序号」（如 `{"语文": 4}`），**只增不减**；`next_local_id` 取 `max(计数器, 文件与 DB 中
  同前缀最大序号) + 1`。创建时**先预留序号并原子写回计数器再落盘**——后续写失败只留空号，
  绝不回退复用；删除知识点不回退计数器。计数器文件损坏/格式非法 → fail-closed
  （`LocalSeedError`），不静默重置；`_id_counters.json` 不被装载器/导出脚本当作 seed 读取。
- **API（全挂 `require_parent`）**：`GET /api/local-seed/topics?subject=`、
  `POST /api/local-seed/topics`、`PATCH/DELETE /api/local-seed/topics/{id}`。
  subject 仅语文/化学（其它 422）、name 非空 ≤40、grade 7–9、单科 ≤200 点；
  非 local 行（含上游）PATCH/DELETE → 404。
- **删除联动**：从文件移除 + 删行；`mistakes.primary_topic_id` / `problem_bank.topic_id`
  显式置 NULL 并返回 `mistakes_unbound` / `problems_unbound`；错题保留（退回原题重做）、
  历史 attempts/事件/排期不动；仍被 `concepts` 引用 → 409（先归并/移除）。
- **导出**：`scripts/export_topics_junior.py` 合并仓库 + `seeds/local` +
  `<data_dir>/seeds_local` 后导出 `docs/templates/topics_junior.tsv`（**脚本自带 grade 7–9 过滤，
  P5-10**，不继承 import_seed 收录范围；1267 + local 行（P5-16 起），
  UTF-8 无 BOM），转录模板的 `suggested_topic_id` 可选到语文/化学点。
- **前端**：导航「学科 seed」仅家长解锁后出现；按语文/化学列出 id/名称/年级/学期/章/类型/
  引用计数与「家长自建 · 未经教师审核」，新增/编辑弹窗、删除确认显示受影响计数。
- **本地点不作历史改写**：删除点不会回写 `mistake_versions` 的标签快照；快照里的旧
  `category_id` 仍在，但名称解析为 None（只影响展示，不影响事实与排期）。
- **P3-2d 运行态证据（2026-10-31，P5-15 前 `cnl_` 命名空间的历史快照）**：临时库 + uvicorn `127.0.0.1:8111`。连续创建语文点
  得 `cnl_001..003`，计数器 `{"语文": 3}`；删除 `cnl_003` 后计数器仍为 3；再创建得
  **`cnl_004`**（非 003），计数器 4。重启服务后装载器仍见 `cnl_001/002/004`，
  `_id_counters.json` 未被当作 seed；重启后再创建得 `cnl_005`，计数器 5。
  `_id_counters.json` 不被 loader 当 seed 读取另有单测覆盖（两个 local 源均跳过下划线文件）。

### 4.16 主动加练变式（P3-2）

- **定位**：孩子可从错题详情主动加练同类题；这是**派生练习**，不是闭环复习/考核。
  加练结果只进 `practice_records`（`kind='variant'`），**绝不写 `attempts`、不产生
  `attempt_*` 事件、不新建错题、不计入掌握度/复习排期/打卡 streak**，可整表清空。
- **练点解析**：`start_practice(mistake_id | topic_id, count=1..10, seed?)`；`mistake_id`
  取其 `primary_topic_id`。无主考点或该点题池为空 → 返回 `items=[]`、`coverage='gap'`、
  `message='该知识点暂无同类题'`（HTTP 200，不报错、不硬凑）。组卷复用
  `get_runtime_bank` + `paper_picks`：同 topic、mulberry32 固定种子、可重放；
  题面只走 `quiz_view`（题干/选项/题型/配图/质量标签，**无 answer/accept/explanation/verify**）。
- **判分与落库**：`submit_practice(topic_id, seed, count, answers, mistake_id?)` 重建同卷，
  外来/重复题 422；`mode=system` 服务端 `judge_answer`（客户端 `correct` 一律忽略；
  空白 `skipped`、`uncertain` 不写行），`mode=self_eval` 收孩子自评；每题一行
  `PracticeRecord`（`source_mistake_id`、`problem_bank_id`、`student_answer`、`is_correct`）。
  seed 题 `problem_bank_id=NULL`；家长题按 `external_id` 反查 `problem_bank.id` 回填。
  服务层**不 import `record_event`/`Attempt`**，从代码路径上保证零事件、零尝试。
- **提交幂等（迁移 0018）**：`practice_records` 增 `topic_id` / `seed` / `dedup_key`
  与部分唯一索引 `uq_practice_records_dedup_key`（`WHERE dedup_key IS NOT NULL`，多 NULL
  不冲突）。每题写行前计算 `dedup_key = variant:{topic_id}:{seed}:{question_id}`：
  已存在 → 不新增、回看已有行并返回 `reused=true`（同题重复提交不覆盖原作答）；
  并发重复走 savepoint + 唯一索引兜底，再次回看。不同 seed 视为另一组练习，各自成行。
  既有行（三列 NULL）不受影响、仍可回看；`GET /api/practice` 支持 `topic_id` + `seed`
  过滤，练习记录页按组展示「这一组」。
- **API（孩子区免 PIN，不挂 `require_parent`）**：`POST /api/practice/start`、
  `POST /api/practice/submit`（只回 `correct|wrong|uncertain|skipped` + mode + 记录 id，
  无答案钥匙）、`GET /api/practice?mistake_id=&kind=&topic_id=&seed=&limit=&offset=`、
  `DELETE /api/practice`（整表清空，返回 `deleted`）。旧 `/api/practice-records` 保留兼容。
- **前端**：错题详情「加练同类题」入口先探测 count=1，gap/无主考点时**置灰 + 文案解释**；
  `/practice` 页复用 `QuizQuestionCard`，系统题页面作答、自评题「做对了/没做对」，
  提交后逐题状态 + 本轮计数，可「再练一组」或回看记录；「练习记录 → 变式 / 加练」tab
  接 `GET /api/practice`，清空按钮带二次确认（写明不影响错题本/掌握度/排期/打卡）。
- **实测**：临时库 + uvicorn 8790 + Vite 5186。错题 #1（`cnm_001`）3 题：数值答对、
  选择 B 答对、第 3 题留空跳过 → `2 对 / 0 错`；固定 seed 42 两次启动响应字节一致；
  客户端对错答谎报 `correct=true` 仍判 `wrong`；提交响应无答案字段。
  清空前 `attempts=0/events=2/schedules=1/mistakes=1/practice_records=2`，
  清空后仅 `practice_records=0`，其余表内容与 dashboard、到期队列**完全不变**；
  无主考点错题 #2 入口置灰并显示 gap 文案。
- **测试**：`tests/integration/test_practice_api.py`（6 条，含全列快照不变量、
  dashboard/due 字节级不变、清空后不变量仍不变、自评/跳过/外来题、家长题主键回填；
  另含提交幂等（重复提交行数不增 + `reused=true`、换 seed 各自成行）与旧行 NULL 分组可读）。
- **P3-2d 运行态证据（2026-10-31）**：临时库 head `0018` + uvicorn `127.0.0.1:8111`。
  同 `cnm_001` + seed 7 连提两次：第一次 `rows=2`、`reused=false`；第二次 `rows=2`、
  `reused=true` 且记录 id 不变；换 seed 8 再提 → `rows=4`、各自 `reused=false`。
  `GET /api/practice?topic_id=cnm_001&seed=7|8` 各 2 条并带 `topic_id/seed`。
  加练前后 `attempts/learning_events/review_schedules/mistakes` 均 0 → 0，
  `practice_records` 0 → 4；`/api/dashboard` 与 `/api/reviews/due` 响应完全一致。

### 4.17 备份与恢复（P5-2 v1）

- **定位**：只做**导出一致性快照 + 停机整库替换**；**不做运行中热替换 SQLite 的 UI 恢复**
  （WAL/SHM 与活跃连接极易把库弄坏），也不上传任何外部服务。
- **快照**：`app/services/backup.py` 用 SQLite `VACUUM INTO` 在
  `<data_dir>/backups_tmp/` 生成快照（不拷 `-wal/-shm`，已含全部已提交数据）；
  临时目录 `finally` 清理。快照只执行 `VACUUM INTO`，**不写业务表**；测试用全列快照断言
  导出前后各表零变化。
- **包内容**：`wengu.db` + `uploads/` 全量 + `seeds_local/`（含 `_id_counters.json`）+
  `inbox/` 根目录未处理文件（`.processed/` 不进包）+ `manifest.json`（`version` /
  `created_at` / `alembic_version` / 各表计数 / 每个文件 `sha256` + `size_bytes`）。
  成品 `os.replace` 原子落到 `<data_dir>/backups/wengu-backup-<UTC 时间戳>.zip`；
  只保留最近 **10** 份，轮转只删 `backups/` 下匹配命名的 zip，日志只记文件名。
- **API（路由级 `require_parent`）**：`POST /api/backup/export`、
  `GET /api/backup/list`、`GET /api/backup/download/{name}`。未解锁一律 403；
  下载名只接受 `wengu-backup-YYYYMMDDTHHMMSSffffffZ.zip`，含 `/`、`\`、`:`、NUL、`..`
  或解析后不在 `backups/` → 400/404。
- **恢复**：`scripts/restore.ps1`（PowerShell 5.1 + UTF-8 BOM；默认要求输入 `RESTORE`
  确认，支持 `-Force` / `-SkipServiceControl` / `-SkipHealthCheck` 做离线演练）：
  zip 条目防路径遍历 + manifest 核对 `wengu.db` sha256 → `docker compose stop api` →
  现有数据拷到 `backups/pre-restore-<时间戳>/` → 解包覆盖 → 起服务轮询 `/health`。
  Linux/macOS 手动步骤与回滚见 `docs/deploy/backup-restore.md`。
- **边界**：`seeds/data`（随代码分发）与 `.session_secret`（本机密钥）不进包；
  `inbox/.processed/` 已处理归档不备份；恢复是整库替换，备份包里没有的可选目录会被置空；
  备份 zip 含全部错题与家长 PIN 哈希，禁止上传网盘/群聊/公网。
- **实测**：导出 `wengu-backup-20261031T131049098216Z.zip`（122557 字节，
  sha256 `8dc1196f5bb43fed8b59298a24f0af9bd323c53a225ee1a02f6616a8304e27eb`，
  `knowledge_seed=664` / `learning_events=3`，**P5-10 扩段前快照**；扩段后同库重装为 1821，P5-16 起为 3557）；包内快照 `PRAGMA integrity_check=ok`，
  manifest sha256 与实际文件一致；未解锁 export/list/download 全 403，`../` 与绝对路径
  下载被拒；导出前后业务库零变化。恢复演练在临时副本上替换成功、旧数据进入安全副本、
  第二次运行 exit 0（幂等）。并发写事件时快照仍一致（集成测试覆盖）。
- **测试**：`tests/integration/test_backup_api.py` 6 条（只读且内容完整、并发写入、
  轮转保留 10 份、文件名/路径遍历、403、导出→列表→下载闭环）。
- **审核发现（v1 未做，留后续）**：
  ① ~~`config/app-config.json` 不在 `data_dir` 内、不进备份包~~ —— **P5-1a 已关闭**：
  配置真源改为 `<data_dir>/app-config.json` 并纳入备份（manifest 记 sha256），
  换机恢复后热参数不再回默认；仓库根旧文件仅作只读兼容回退、不进包（需手工迁移）。
  ② 恢复文档原本只覆盖 Docker 路径；**本机原生试用（无 Docker）必须带
  `-SkipServiceControl -SkipHealthCheck`** 并自行停起 uvicorn / vite，已在
  `docs/deploy/backup-restore.md` 补一节。
  ③ `backups/pre-restore-<时间戳>/` 安全副本**不参与轮转**，全量数据副本会无上限堆积
  （`backups/` 已在 `.gitignore`，不会误提交，但要手工清）。
  ④ `data/backups_tmp/snapshot-*` 只清本次运行目录，崩溃残留需下次导出前手工清理。
  ⑤ 列表接口每次重算每份 zip 的 sha256，备份多时偏慢（自用规模可接受）。
  ⑥ 并发写入快照那条测试偶发 pytest warning（397 全量跑三次出现一次，无失败断言），暂观察。

### 4.18 孤儿表退役（P5-6 切片）

- **背景**：`photo_captures` / `photo_capture_items` / `problem_extractions` 是 P1-3/P1-3b/P1-4
  拍照、切片与提取通道的表；v2.5 视觉栈整体退役后，`app/` 已无任何读写方，只剩迁移
  0004/0005/0006 当"活化石"。前两张被删后，`problem_extractions` 的两个 FK 会永久悬空，
  故三张一并退役，**不留悬空外键**。
- **本切片**：迁移 `0019_drop_orphan_photo_tables` 先删 `problem_extractions`（含其两个索引），
  再删 `photo_capture_items`（含 `ix_photo_capture_items_capture_id`），最后删父表
  `photo_captures`（含 `ix_photo_captures_status`）；`downgrade` 反向重建三张空表
  （`problem_extractions` 18 列、UNIQUE `uq_problem_extractions_capture_source_seq`、两个
  `ON DELETE CASCADE` FK；`photo_captures` / `photo_capture_items` 按 0004/0005 原定义），
  不回填数据。同步删除 `models/ingestion.py` 的两个 ORM 类与 `models/__init__.py` 导出；
  `services/backup.py` 的 `COUNT_TABLES` 去掉两项（manifest 表计数从 13 项变 11 项）；
  `problem_extractions` 本无 ORM 类、也从未进 `COUNT_TABLES`，无需代码改动。
- **备份前置**：升级前先跑家长区「备份」导出（`POST /api/backup/export`），或按
  `wengu-api/migrations/README.md` 复制 `wengu.db` 到仓库外；迁移文档已写明。
- **实测**：临时库 `alembic upgrade head` → `0019_drop_orphan_photo_tables`，业务表 **19 张**，
  三表全部缺席、`PRAGMA foreign_key_check` 返回空；`downgrade -1` 后三表按原结构重建（0 行），
  再 `upgrade head` 再次缺席。
- **测试**：新增 `test_p5_6_drops_orphan_photo_tables_up_down_up`（三表列/索引/唯一约束/FK/
  级联/数据不回填/up-down-up/`foreign_key_check` 空）；`EXPECTED_TABLES` 移除三项。全量 398 passed
  （unit 272 / integration 126 / e2e 0），`ruff check --no-cache .` 全绿。
- **残留**：无。三张视觉栈遗留表已一次删净，仓库内不再有指向缺失表的 FK。

### 4.19 端到端回归与迁移 DDL 对比（P0-3）

- **背景**：`pyproject.toml` 早已声明 `e2e` marker，但 `pytest -m e2e` 收集 **0 条**；AGENTS §8
  写了 E2E，实际端到端只有批次⑧手工走过一次、不可重放。P5-6 审核还发现迁移测试只断
  列名/索引名集合，挡不住类型与默认值漂移。
- **三条 e2e**（`wengu-api/tests/e2e/test_closed_loop.py`，真实 `ASGITransport` + 临时库 +
  `alembic upgrade head`）：
  ① 导入 2 题 `agent_transcribe_v1` → 落 2 条草稿 → 逐条确认入本 → 同日到期队列 2 个 `quiz`
  （题面无 `answer/accept/explanation/verify`）→ 一真答一错答（客户端故意谎报 `correct`）
  → 服务端判 `["correct","wrong"]` 并写 `attempts(source=system_quiz)` → 看板断言
  `inventory`/`weak_topics`/`weak_subjects`/`mastery=0.5`/`due=0`/`reviews_this_week=2`/
  `event_stats`（6 事件、准确率 0.25）与 streak 逐项相等。
  ② 作废 → 活跃 2→1、到期 2→1、详情 `voided`；幂等重复作废不叠加；撤销 → 恢复 2/2；全程
  旧事件行与 `mistake_versions` 一字不改，只追加 `mistake_voided` + `mistake_reactivated`
  两条审计事件（**与工单原文"不增"的差异见下文"口径"**）。
  ③ 设 PIN → 上锁 → 导出 403 → 解锁 → 导出 200；下载字节的 size/sha256 与响应一致；zip 含
  `wengu.db` + `manifest.json`；快照 `PRAGMA integrity_check=ok`；manifest 的 `counts`、
  快照库实算、业务库实算三方逐表相等（11 张计数表 + `alembic_version`）。
- **DDL 原文对比**（`tests/integration/test_migrations.py`）：
  `test_p3_2d_reversible_ddl_matches_pre_migration` 覆盖 0018：升到 0017 存
  `practice_records` 及其索引的 `sqlite_master.sql`，升 head 再降 0017 后对比；因
  `batch_alter_table(recreate="always")` 会改变引号/默认值括号/约束顺序，先做**仅表现层归一**
  （去标识符引号、`DEFAULT (X)`→`DEFAULT X`、列保序、约束排序），列类型/NOT NULL/默认值/
  唯一与 FK 约束名仍逐字比对，索引定义精确比对。
  `test_p5_6_reversible_ddl_is_byte_identical` 覆盖 0019：**7 个对象**（3 表 + 4 索引）零归一
  **逐字节相等**——与 P5-6 审核方一次性脚本的结论一致，现在常驻为测试。
- **可证伪证据**：临时把 0019 `downgrade` 里 `photo_captures.source` 的
  `server_default="phone"` 改坏为 `"phone_tampered"` → 用例红，差异精确落到
  `table:photo_captures` 的 `source TEXT DEFAULT ...` 一行；改回 → `2 passed`。
- **口径（需审核注意）**：工单原文②写"全程历史事件与 versions 不增不改"，但按设计
  `mistake_voided` / `mistake_reactivated` 本就是**只追加的审计事件**——业务上必须留痕。
  用例按设计事实断言：**既有行零改动 + 恰好追加 2 条审计事件 + versions 零改动**。
  未改业务代码迁就工单措辞。
- **实测**：`pytest -m e2e` 收集 **3** 条全绿；全量 **403 passed**（unit 266 / integration 134 /
  e2e 3，另 2 条为本次新增迁移用例）；`ruff check --no-cache .` 全绿。

### 4.20 英语背诵：家长手填 + 记忆阶梯自评（P3-3a）

- **定位**：v2.6 的档③"自评间隔重复"。内容来源按 B → A → C 推进，本票只做 **A 家长手填**：
  零模型、不做相似条目猜测；**背诵条目不是错题**，也不进 `attempts`（作答语义）。
- **P6-4 课标词表灌库服务（已合并 PR#80 → `cdf90fe`，未接 API/UI）**：`seed_vocab_items()` 按调用时
  `seed_grade_ceiling()` 取 band，把 `VocabIndex.visible()` 的词以 `source='seed'` 写入同一
  `recitation_items` 池；exact 命中任意行即跳过，casefold 只拦非 seed，seed-vs-seed 允许
  `miss`/`Miss` 并存。prompt/answer 保留官方原文，retired 不复活，新 seed 词无历史即进入既有
  `due_items`；不写 mistakes，不改记忆阶梯。P6-5 家长触发端点已合并 PR#81 → `c23480c`。
- **P6-6 家长只读预览与页面灌库入口（已合并 PR#82 → `848cb3d`；界面人工验收转 12-01 试用首日）**：新增
  `GET /api/recitations/seed-vocab/preview`，每次读取热 band，返回可见词数、英语 seed 已灌数与
  `not_installed`；缺词表/坏结构返回 200 降级，不沿用 POST 的 409。家长解锁后在背诵维护卡之后
  显示档位与两计数、确认/防抖/loading、六计数回执、三种 409 差异文案和超时安全幂等提示；
  POST 显式 120 秒超时。`ItemView` / `RecitationItem` 不加 source。
- **P6-7 词卡富化（2026-11-30 已合并 PR#84 → `69af37f`）**：新增孩子区只读
  `GET /api/recitations/vocab-detail?prompts=<逗号分隔>`，`by_word` 大小写敏感精确匹配、批量最多 20；
  空批返回空 items，批内空串逐项标 `empty`，重复项保留。词表缺失/坏结构 200 +
  `vocab_available=false`，不挂家长 PIN、不沿用灌库的 409。顶层四键、单项十二键固定，`word_roots`
  仅 `{root,path}`；不写 SQLite、不缓存、不常驻，不展示 `pos`、中文助记或卡片级语源。
  背诵页列表不预取，首次展开一次取本页 prompts，之后本地渲染；空字段区块省略，释义默认一行
  可展开，未审核词有 Badge + Tooltip。后端新增 8 条、前端新增 6 条，全量 **1057 passed** /
  前端 **75 tests / 0 fail**；Ruff、迁移/EOL/文档守卫、lint、build 绿；10 靶全红并恢复。
  真实 seed 人工验收单次详情请求 **402.5ms**，反复展开仅 1 次请求；零迁移，head 仍
  `0026_recitation_source`、业务表仍 23 张。首次导入向导仍另票。
- **数据（迁移 0020，可逆；0026 增 source 列）**：`recitation_items`（`subject / prompt / answer? / unit? /
  status(active|retired) / created_by / created_at / source(seed|manual|candidate)`，`UNIQUE(subject,prompt)` +
  `CHECK status` / `CHECK source`）与 `recitation_reviews`（`verdict(remembered|forgot) / rung /
  reviewed_on / scheduled_next? / event_id / created_at`，`UNIQUE(item_id, reviewed_on)` +
  `CHECK verdict`；条目 FK `ON DELETE CASCADE`、事件 FK `ON DELETE RESTRICT`）。
  备份 `COUNT_TABLES` 加入两表（manifest 计数 11 → 13 项），业务表 19 → **21**。
- **阶梯（纯函数 `services/recitation.py`）**：复用 `review_policy.MEMORY_LADDER =
  (1,3,7,14,30)`；`remembered` 进一档、`forgot` **保持当前档不倒退**；下次到期日一律
  `reviewed_on + ladder[rung]`；最高档 rung=4 仍 `remembered` → `scheduled_next=NULL`
  毕业（条目保留，可退役但不删除）。状态可由事件历史确定性重算，未知 verdict / 越界 rung 拒绝。
- **事实与幂等**：每次自评追加 `learning_events(type='recitation_reviewed',
  mistake_id=NULL)`，payload `item_id / verdict / rung / scheduled_next / completed_on`，
  幂等键 `recitation:{item_id}:{reviewed_on}`；同日重复提交返回既有结果，不新增自评/事件。
  **全链路不写 `mistakes` / `mistake_versions` / `attempts` / `review_schedules`，不计掌握度**。
- **调度**：热配置 `daily_recitation_limit`（默认 5、上限 20，非法回退默认）；
  `GET /api/recitations/due` 按此截断，复习页在考核任务之后显示"今日背诵 N 条"入口卡片，
  无到期条目则不显示、不硬凑。看板新增 `recitations_today` / `recitation_limit` 与
  "今日背诵 x/N" 卡片。
- **打卡口径（显式变更）**：`streak` 白名单从作答事件扩为
  `attempt_correct / attempt_wrong / recitation_reviewed`，语义改为"有学习动作的日子"；
  仅背诵也打卡。原有作答用例不改，新增背诵用例；e2e 的独立推导函数同步纳入。
- **前端**：`/recitations` 页孩子区免 PIN（今日卡片 + 记得/没记住 + 今日进度），
  家长解锁后显示新增/编辑/退役/恢复；导航"英语背诵"位于"复习考核"之后，窄屏单列可用。
- **禁止项落实**：无 LLM 生成/判分、无相似度去重（手填重复由 `UNIQUE(subject,prompt)` 409 兜底）；
  未改错题链语义；未触碰 P3-3b/c。
- **实测**：全量 **442 passed**（unit 293 / integration 145 / e2e 4）；`pytest -m e2e` **4** 条
  全绿；迁移 0020 up/down/up + DDL 逐字对比（回退再升级 / ORM 一致）；`ruff check --no-cache .`
  全绿；`npm run build` 绿。
- **运行态证据**：临时库迁到 `0020` + uvicorn/Vite 实走——家长设 PIN 解锁 → 手填
  `abandon / 放弃；抛弃 / Unit 1` → 卡片出现 → 点「记得」→ 进度 1/5、`下次复习 2026-11-06
  （第 2 档）`（11-03 + 3 天）→ 看板「今日背诵 1/5」、仅背诵即点亮打卡、掌握度仍 0%、
  活跃错题 0 → 复习页在到期任务之后显示「今日背诵 1 条」。

### 4.21 教材词表批量导入：CSV / TSV + 逐行报告（P3-3b）

- **定位**：P3-3a 内容来源 A 的批量入口；词表来自家长本人 = **可信来源**，直接入库 +
  逐行报告，**不走**外部 agent 转录的草稿/核对页（与「导入即不可信输入」是两种信任级）；
  但体积、字段长度、编码校验照抄该纪律（家长也会手滑）。无迁移、不动 0020 DDL。
- **解析（服务端唯一真源，`services/recitation_import.py`，stdlib `csv`）**：首个非空/
  非注释行含 TAB → TSV，否则 CSV；`csv.reader(strict=True)` 支持引号转义与引号内换行，
  错误行号按**物理行**（`reader.line_num` 累计 + 换行归一）回报；可选表头仅当首行 ≥2 个
  非空单元格且全部命中 `prompt/answer/unit` 才跳过；空行与 `#` 注释整行跳过；
  1–3 列依次为 `prompt`（必填）/ `answer` / `unit`，>3 列按坏行报告。
- **限额**：单次 ≤500 行、body ≤256KB、`prompt ≤200 / answer ≤500 / unit ≤40` 字符；
  超限**整批 422**，detail 带 `line / field / reason`。编码只收 UTF-8（BOM 可带），
  含 U+FFFD 即拒并提示 Excel「CSV UTF-8」导出。`subject` 必须属于 `MEMORY_SUBJECTS`。
- **逐行语义**：命中 `UNIQUE(subject,prompt)` → 该行 `duplicate`（**不静默丢弃、不更新
  已有行**）；结构坏行 → `{line, field?, reason}`；两者都不阻断好行。写库复用
  `create_item`（内含 SAVEPOINT），单行失败只回滚本行。同文本重复提交 → 全部 duplicate，
  不新增数据（天然幂等）。
- **API**：`POST /api/recitations/import`（`require_parent`），body `{subject, text}`，
  响应 `{imported, duplicates:[{line,prompt}], errors:[{line,field?,reason}]}`；
  未解锁 403（校验先于解析，零写入）。
- **前端**：`/recitations` 家长区「批量导入（CSV / TSV）」——文件选择与粘贴文本二选一、
  共用 `runImport()`；学科下拉默认英语（字段保留通用）；报告成功 N / 重复 N（前 5 条
  prompt + 行号）/ 错误逐条；显示文件名与 UTF-8 导出提示（选文件会替换文本框内容）。
- **实测**：全量 **465 passed**（unit 304 / integration 156 / e2e 5）；`pytest -m e2e`
  **5** 条全绿；`ruff check --no-cache .` 全绿；`npm run build` 绿。
- **运行态证据**：浏览器实走——粘贴 4 行（1 行已存在、1 行空 prompt）→ 报告
  「成功 2 条 / 重复 0 条 / 第 4 行（prompt）：prompt 不能为空」，今日到期 2 条；
  同文本再提交 → 「成功 0 条 / 重复 2 条（abandon 第 2 行、ability 第 3 行）」，列表仍 2 条；
  点「记得」→ `下次复习 2026-11-06（第 2 档）`、进度 1/5；看板「今日背诵 1/5」、连续 1 天。

### 4.22 从错题抽词：候选现算视图 + 家长勾选入库（P3-3c）

- **定位**：P3-3 内容来源 C，接在 A 手填（P3-3a）与 B 词表导入（P3-3b）之后。**候选是现算
  视图，不是新表**：无迁移、无新依赖、未改 0020 两表结构，也未改错题链路语义。
- **取数**：`mistakes.status='active'` JOIN `knowledge_seed.subject='英语'`，只取
  `mistake_versions.version = mistakes.current_version` 且 `problem_text` 非空的题面。
- **token（纯函数 `english_word_tokens`）**：正则 `[A-Za-z][A-Za-z'-]+` → lowercase、
  去尾 `'s`、长度 ≥2；中文/数字自然跳过（本票只做英文 token）。
- **候选（纯函数 `extract_word_candidates`）**：同一题面内重复词只计一次；排除内置英文
  停用词起步集（**80 个功能词**，硬编码常量并注明「按试用反馈增删，不做配置化」）与
  背诵池已有词（`subject='英语'`，**active / retired 都算已有**，大小写不敏感）；
  按**出现错题数降序**、同数按字母序稳定排序，取前 50。只有「错题数」一把尺，无 TF-IDF/权重。
- **API（均 `require_parent`）**：
  - `GET /api/recitations/candidates?limit=50` → `[{word, mistake_count}]`；只读，不写任何表。
  - `POST /api/recitations/candidates/batch` body `{words, unit?}` → 复用 `create_item`
    （subject='英语'，`UNIQUE(subject,prompt)` 去重逐条报 duplicate），响应同 import 报告并
    多带 `created:[{id,prompt}]`；`answer` 留空（**不自动配释义**）；单词至少 2 个字母、
    可含 `-`/`'`，单次 ≤50 个，超限 422。
  - 撤销本批 = 前端对本批 ids 逐条 `PATCH status='retired'`，不新增撤销端点。
- **前端**：`/recitations` 家长区「从错题抽词（英语）」——候选表（词 + 出现错题数）+ 勾选 +
  全选/清空 + 可选 unit + 「入库选中的 N 个词」；成功后显示报告与「撤销本批（N 条）」。
  候选每次现算，无后台任务、无定时同步、绝不未经勾选自动入库。
- **实测行为**：入库后把条目 `retired`，它退出 `/due`；由于 retired 也算「已有」，
  **该词不会重新出现在候选里**，再次提交同名词报 duplicate——恢复背诵需家长手动启用条目。
- **测试与实测**：新增单测 11 + 集成 7 + e2e 第 6 条；单测覆盖 token 归一/题内去重/排序/
  停用词/已有条目/limit；集成覆盖 active+当前版本+英语三边界、active/retired 排除、
  403 零写入、混合批次逐条报告、重复幂等、**四表快照零变化**、retired 退出 `/due` 且
  不再出现于候选；e2e 走真实导入确认 → 抽词 → 勾选入库 → 自评阶梯。全量 **484 passed**
  （unit 315 / integration 163 / e2e 6）；`ruff check --no-cache .` 与 `npm run build` 全绿。
- **残留边界**：不做词形还原（`practice` / `practiced` 视为两个词）；停用词为硬编码起步集，
  按试用反馈增删；题面全中文时无英文候选（本票不抽中文词）。

### 4.23 Windows 原生单进程部署（P4-2）

- 家庭部署形态 B 在仓库根运行 `.\deploy-local.ps1`（参数只有 `-Rebuild` / `-Stop`），
  预检 Git/Python、创建或复用 `wengu-api\venv`、安装后端依赖，再迁移并启动单个
  `127.0.0.1:8000` uvicorn。迁移失败发生在端口清理和起服务之前；重复运行复用 venv 与 dist。
- `wengu-web\dist\index.html` 存在时跳过前端构建，不检查也不调用 Node/npm；缺失或
  `-Rebuild` 时才要求 Node.js 18+。另一台机器构建后必须把 **dist 内容**复制到目标仓库
  `wengu-web\dist\`，前端构建与服务代码同版本；dist 仍 gitignore，不随源码提交。
- FastAPI 在全部业务 `include_router` 后条件挂载 `/assets` 与非 API GET 的 SPA fallback；
  未匹配 `/api`、`/data` 的 GET/POST 保持 404 JSON，非 API 页面 POST 405。不挂仓库根，
  不加 CORS；无 dist 或缺 index 时完全保持原 JSON 404。`WENGU_WEB_DIST_DIR` 可覆盖路径。
- 形态 B 数据仍在 `<仓库>\wengu-api\data\`；形态 A 数据在 `<仓库>\data\`，备份前必须
  按部署形态确认目录，不能混用两份库。`run-trial.ps1` 保持原样，仍是开发者双进程试用入口。
- **状态（2026-11-29）**：已合并 PR#83 → `61de803`，自动测试全绿 + 审核方 8100 真机托管实测；
  PowerShell 全流程、重复运行、`-Stop`、真实无 Node PATH、阶段耗时与原生单进程 P6-6 UI 回验
  **欠账转 12-01 试用窗口**（§7 第 24 条）；同机 Docker 运行时勿跑本脚本（§7 第 25 条）。

## 5. API 与数据现状

### 5.1 API 面

| 域 | 端点 |
|---|---|
| 健康 / seed | `GET /health`、`GET /api/seed/summary`、`GET /api/seed/topics` |
| 原生静态托管（P4-2） | 条件 `GET /assets/*`、非 API GET 深链回 `index.html`；`/api`、`/data` 未匹配 GET/POST 保持 404 JSON，非 API 页面 POST 405；无 dist/缺 index 不挂载 |
| 本地 seed（P3-8） | `GET /api/local-seed/topics?subject=`、`POST /api/local-seed/topics`、`PATCH /api/local-seed/topics/{id}`、`DELETE /api/local-seed/topics/{id}`（全部 `require_parent`；仅语文/化学，文件真源 + `knowledge_seed` 副本同步） |
| 导入 | `POST /api/imports`（P1-3e：前端 `importRawText` 以原文为 body 直发；P1-3f：`submitRaw` 先剥 `^\uFEFF+` 再 trim，带/不带 BOM 同 sha256）、`GET /api/imports/{batch_id}`、`GET /api/imports/inbox` |
| 核对入本 | `GET /api/imports/drafts`、`GET /api/imports/{batch_id}/drafts`、`POST /api/imports/drafts/{draft_id}/confirm` |
| 错题 / 标签 | `GET /api/mistakes`、`GET /api/mistakes/{id}`、`GET /api/mistakes/options`、`POST /api/mistakes/{id}/labels`、`POST /api/mistakes/{id}/void`、`POST /api/mistakes/{id}/unvoid` |
| 概念 | `GET /api/concepts`、`POST /api/concepts`、`POST /api/concepts/merge` |
| 题库 | `POST /api/problem-bank/import`、`GET /api/problem-bank/items/{id}` |
| 题库审核（P3-1） | `GET /api/bank/drafts`、`POST /api/bank/drafts/{id}/approve`、`POST /api/bank/drafts/{id}/reject`、`POST /api/bank/items`（全部 `require_parent`） |
| 题库修订（P3-1c） | `GET /api/bank/items?status=&topic_id=&subject=&limit=&offset=`、`PATCH /api/bank/items/{id}`、`POST /api/bank/items/{id}/void`、`POST /api/bank/items/{id}/unvoid`（全部 `require_parent`；编辑重跑同一套闸门，作废/撤销幂等） |
| 复习 | `GET /api/reviews/due`（纯查询；按 `daily_review_limit` 截断，响应含 `due_total` / `returned` / `today_completed` / `daily_limit` / `exam_today`）、`POST /api/reviews/{mistake_id}/quiz`、`POST /api/reviews/{mistake_id}/complete` |
| 课表 | `GET /api/timetable`、`POST /api/timetable/slots`、`DELETE /api/timetable/slots/{id}` |
| 日历 | `GET /api/calendar/events?from=&to=`（缺省今天起 30 天）、`POST /api/calendar/events`、`DELETE /api/calendar/events/{id}` |
| 番茄 | `POST /api/pomodoros`（追加 `pomodoro_completed`，201 `{id, duration_minutes}`；孩子区免 PIN） |
| 组卷 | `GET /api/quizzes/topics`、`GET /api/quizzes/paper`、`GET /api/quizzes/paper/answers`（家长答案钥匙：同卷只回正答 + 可接受别名，不含解析/verify）、`POST /api/quizzes/paper/submit` |
| 背诵（P3-3a / P3-3b / P3-3c / P6-5） | `GET /api/recitations?subject=&status=&limit=&offset=`、`GET /api/recitations/due?today=`（孩子区免 PIN；到期按 `daily_recitation_limit` 截断）、`POST /api/recitations`、`PATCH /api/recitations/{id}`、`POST /api/recitations/import`（`require_parent`；CSV/TSV body `{subject,text}`，逐行报告 duplicate/error，限额超限整批 422）、`GET /api/recitations/candidates?limit=`（`require_parent`；active 英语错题现算候选 `[{word,mistake_count}]`）、`POST /api/recitations/candidates/batch`（`require_parent`；body `{words,unit?}`，复用 create_item 去重逐条报告并回 `created` ids）、`POST /api/recitations/seed-vocab`（P6-5，`require_parent`，无请求体；六计数响应，迁移/词表/结构三闸失败均 409）、`POST /api/recitations/{id}/review`（孩子区免 PIN，幂等键 `recitation:{item_id}:{reviewed_on}`） |
| 练习记录 | `GET /api/attempts`、`DELETE /api/attempts`、`GET/POST/DELETE /api/practice-records`（兼容旧前端） |
| 主动加练（P3-2） | `POST /api/practice/start`、`POST /api/practice/submit`（幂等：重复提交回 `reused=true`）、`GET /api/practice?mistake_id=&kind=&topic_id=&seed=&limit=&offset=`、`DELETE /api/practice`（全部孩子区免 PIN；只写 `practice_records`，提交响应不含答案钥匙） |
| 看板 | `GET /api/dashboard`（只读，可选 `today` / `curve_days` 1–90；响应含 `streak`、`pomodoros_today`、`focus_minutes_this_week`） |
| 备份（P5-2） | `POST /api/backup/export`、`GET /api/backup/list`、`GET /api/backup/download/{name}`（全部 `require_parent`；下载名做路径遍历防护） |
| 会话 / 家长 PIN | `GET /api/session/status`、`POST /api/session/pin/set`、`POST /api/session/unlock`、`POST /api/session/lock` |

家长区（`require_parent`，未解锁 403）：`POST /api/mistakes/{id}/void|unvoid`、
`POST /api/problem-bank/import`、`GET /api/problem-bank/items/{id}`、`GET /api/quizzes/paper`、
`GET /api/quizzes/paper/answers`、`POST/DELETE /api/timetable/slots*`、
`POST/DELETE /api/calendar/events*`、`GET /api/bank/drafts`、
`POST /api/bank/drafts/{id}/approve|reject`、`POST /api/bank/items`、
`GET /api/bank/items`、`PATCH /api/bank/items/{id}`、`POST /api/bank/items/{id}/void|unvoid`、
`GET/POST /api/local-seed/topics`、`PATCH/DELETE /api/local-seed/topics/{id}`、
`POST /api/recitations`、`PATCH /api/recitations/{id}`、`POST /api/recitations/import`、
`POST /api/recitations/seed-vocab`、`GET /api/recitations/candidates`、`POST /api/recitations/candidates/batch`、
`POST /api/backup/export`、`GET /api/backup/list`、`GET /api/backup/download/{name}`。
其余端点（导入、核对确认、到期、考核提交/自评、主动加练、背诵列表/到期/自评、
错题/看板/课表/日历/seed 只读）孩子区免 PIN。

已删除（P1-12）：`/api/captures*`、`/api/extractions*`、`/api/gradings*`、`/api/explanations*`。

P3-1b 后题库相关端点（练习记录、组卷、到期考核、看板 gap）统一读**运行时题池**
（只读 seed + 已入库 `problem_bank`），API 面无变化；approve/手填提交后本进程缓存失效。

### 5.2 数据库与 seed

- Alembic head `0032_parent_reports`；**25 张业务表**（0032 新增 `parent_reports`（家长周报叙述，表数 24→25 的唯一来源）；0031 重建 `calendar_events` 放开 `deadline` kind，不新增表；0030 给 `recitation_items` 加 `kind`/`context` 列，不新增表；0029 给 `import_batches` 加 `entry_kind` 列，不新增表；0028 重建 `timetable_slots`（区间/period16/UNIQUE）不新增表；0026 给 `recitation_items` 加 `source` 列、0025 给 `dictation_sheets` 加 `audio_ref` 列，均不新增表；0024 新增 `dictation_sheets`（表数 22→23 的唯一来源）；0023 加 `learning_events.occurred_at` 索引、0022 加 `mistake_versions.correction_notes` 列，均不新增表；0021 新增 `pomodoro_sessions`，
  可逆迁移；0020 新增 `recitation_items` /
  `recitation_reviews`，可逆迁移；0016 新增 `bank_drafts`，
  `problem_bank` 补 `topic_id` FK + `question_type/difficulty/choices_json/figure/hide_choice_text/percent`；
  0017 再补 `status TEXT NOT NULL server_default 'active'`（CHECK `active|voided`）+
  `updated_at DATETIME NULL`，既有行回填 `active`；0018 给 `practice_records` 补
  `topic_id TEXT NULL` / `seed INTEGER NULL` / `dedup_key TEXT NULL` + 部分唯一索引
  `uq_practice_records_dedup_key ... WHERE dedup_key IS NOT NULL`，既有行三列保持 NULL；
  0019 DROP `problem_extractions` / `photo_capture_items` / `photo_captures` 及其显式索引）。
- 迁移 `0019_drop_orphan_photo_tables`：v2.5 后三表在 `app/` 零读写，本票一次删净、不留悬空 FK；
  `downgrade` 按 0004/0005/0006 原定义重建三张空表（列/UNIQUE/FK/级联/索引齐全），
  **不回填历史数据**。**升级前先跑家长区导出备份**（或复制 `wengu.db` 到仓库外）；backup 的
  `COUNT_TABLES` 已同步去掉 `photo_captures` / `photo_capture_items` 两项。up/down/up 可重入见
  `tests/integration/test_migrations.py`。
- 历史口径：`problem_extractions` 曾是 P1-4 提取通道的表，v2.5 后无读写方并已于 0019 一并退役
  （本行原记"另开工单"，范围扩充后不再适用）。
- `bank_drafts`：`import_batch_id` FK + `seq` + `normalized_json` + `has_placeholder` +
  `status draft|approved|rejected` + `created_at`，`UNIQUE(import_batch_id, seq)`；
  草稿永不自动转正，只能由家长审核端点翻状态。
- `user_role` 由 `0014_parent_pin` 保证存在 `(role='parent', pin_hash=NULL)` 行；PIN 设置后存 scrypt 哈希。
- `model_runs` / `ai_jobs` 已 DROP（0013，down 可重建空表）。
- `photo_captures` / `photo_capture_items` 已 DROP（0019，down 可重建空表结构）。
- seed：仓库全量 3557 知识点（小学 1481 / 初中 1267 / 高中 809；10 学科，P5-16 快照 `8b57f2e`）
  + 5132 先修边 + 14375 题（小学 5924 / 初中 5215 / 高中 3236），
  P5-10 起按学段作用域 `seed_grade_ceiling` 收窄主动选择面（默认 16，初中家庭建议调 9）；
  ~~化学、语文从**空仓库 seed** 起步~~（2026-11-19 P5-16 推翻：上游语文/化学已全量内置；
  本地自建机制保留，理由 = 教材版本差异 + 家长自建章级点），家长可在
  `<data_dir>/seeds_local/topics_<学科>.json` 自建章级点（`source='local'`，装载副本进
  `knowledge_seed`；重启用文件恢复）。加载顺序 = 仓库 topics.json → `seeds/local/*.json` →
  `<data_dir>/seeds_local/*.json`；下划线开头的簿记文件（`_id_counters.json`）跳过。
  `_id_counters.json` 记录各学科已发放最大序号、只增不减，删除点也不回退——本地 id 永不复用。
  **P3-1 家长录题只进 SQLite `problem_bank`，不写 seed JSON**；P3-1b 在运行时把
  `problem_bank` 已入库行合并进检索池（seed 文件仍只读、随仓库分发）；P3-1c 后只合并
  `status='active'` 的行，作废题退出池但行与历史保留。
- 运行时非密钥参数（P5-1a 路径修订）：真源 **`<data_dir>/app-config.json`**（Docker 即
  `<仓库>/data/app-config.json`，随 data 卷持久；原生即 `wengu-api/data/app-config.json`），
  示例见 `config/app-config.example.json`；解析顺序 `WENGU_APP_CONFIG` → data_dir →
  仓库根 `config/app-config.json`（**只读兼容回退**，`GET /api/config` 返回 `legacy` 与迁移提示，
  不自动搬运/删除）；**写入一律落 data_dir**。当前含 `daily_review_limit`（默认 10、上限 200）、
  `exam_day_limit_factor`（默认 1.5）、`daily_recitation_limit`（默认 5、上限 20）与
  `setup_completed`（默认 false，只认真布尔；P5-1b），每请求现读、改文件或调 `PUT /api/config`
  热生效（家长 PIN）；缺失/非法回退默认。未解锁页面横幅读公开只读
  `GET /api/setup/status`（仅返回该布尔）。密钥仍只走 `wengu-api/.env`。
- 备份包含 `<data>/app-config.json`（存在才加，manifest 记 sha256）；仓库根 legacy 配置不进包。
- 掌握度 = 已确认 concept 的最小 mastery；`attempts.source ∈ {student_self, system_quiz}` 计入。

## 6. 未完成、阻塞与缺口

| 项 | 状态 | 影响 | 解锁条件 / 下一步 |
|---|---|---|---|
| 家长录题与组卷未打通 | 已关闭（P3-1b） | 审核入库题已合并进运行时题池，参与到期考核、手动组卷与 P3-2 主动加练；统计/coverage 随池重算 | 题目数量仍靠家长继续录题扩充 |
| 入库题无编辑/作废 | 已关闭（P3-1c） | 家长可在 `/bank` 列表内编辑（重跑同一套闸门）或软作废/撤销；作废题退出检索池，不物理删除、不改写历史 | 后续如需要"当时题面快照"，另开 attempts 展示层工单 |
| 主动加练污染闭环 | 已关闭（P3-2 / P3-2d） | 加练只写 `practice_records(kind=variant)`，不写 attempts/事件/错题本，不影响掌握度/排期/打卡；可整表清空；gap 只提示不硬凑；提交按 `(topic_id, seed, question_id)` 幂等，重复提交不增行并回 `reused=true` | category/错因/难度筛选、「上一组」身份重放可另开增量工单 |
| 录题审核逐条 | 部分缓解 | 草稿只能逐条通过/驳回，批量录入时家长操作成本高 | 观察真实使用量后决定是否做批量确认；不得改为无人确认自动入库 |
| 空 seed 学科无法录题挂点 | 已关闭（P3-8） | 家长可在 `/local-seed` 建语文/化学章级点（统一 `loc_` 前缀，P5-15），错题主考点与题库 `topic_id` 均可挂，到期考核闭环打通 | 教材包自动导入/多教材切换仍归 P5-4；细粒度仍走错题受控生长 |
| P0-1 样本扩容 | 待按 v2.5 重新定义 | 外部转录质量是新的主瓶颈 | 用真实"已批改卷"样本测转录模板 + 核对页漏/错项率 |
| P0-2 黄金评测集 | 未开始（需重新界定） | 系统内核已无模型，原 prompt/供应商回归失去对象 | 若做，只针对外部转录质量与题库/判分回归 |
| P1-7b 前置回溯诊断 | 未开始 | 无法定位根因先修 | `prerequisite_edges` 就绪 |
| P1-7c 自动排复习 | 阻塞 | 无自动入库/自动排复习 | 边界表回填后按题型逐步开启 |
| 复习掌握度归因 | 部分结案 | **代码契约正确**：`test_recompute.py:64` 已证「ATTEMPT payload 带非空 concept_ids → mastery 非 0」（有 concept=1.0/无=0.0）；生产 mastery 恒 0.0 系**试用数据未给错题挂主考点/概念**（mistakes.primary_topic_id 非空=0、confirmed_concept_ids 空、无 knowledge_mappings 表），属数据态非代码缺陷 | 上游挂考点/概念引导 = **P8-39**（A，待排期）；P8-28 的 B（契约坐实）已结案 |
| 毕业 / 复活复习周期 | 缺口 | 已毕业错题再次复活不自动开新周期 | 按产品口径决定是否重排 |
| 主考点未确认 | 部分缓解 | 无主考点只做重做自评，不推同类题 | 核对页引导家长选主考点 |
| 历史作废/申诉入口 | 部分恢复 | 作废 / 撤销作废已有 HTTP 入口与事件留痕；申诉改判仍未开 | 如需申诉改判，另开"错题状态修订"工单，不复活模型链 |
| 鉴权 / 本地 PIN | 部分完成 | P2-4 本地家长 PIN 已做（只防误入，非安全边界）；公网鉴权/隔离仍未做 | 公网暴露前走 P5-3 真鉴权或 Tailscale |
| 化学 / 语文 seed | 已关闭（P3-8；本地点为家长自建） | 家长按教材目录在 `/local-seed` 建章级点；仓库 seed 保持只读、不覆盖上游行；id 由 `_id_counters.json` 单调发放，删除不复用 | 预置教材包（P5-4）可后续补充；章级 40–80 点、单科上限 200 |
| Phase 2 剩余 | 部分完成 | 打印导出已随 P2-7 补齐（前端打印视图，非服务端 PDF 文件）；课表/日历只做约束层（不排课、不生成任务）；日队列仅完成“到期复习/考核”组织，背诵铺底已随 P3-3a 以独立到期端点交付，作业 deadline / 硬事件抬权重未做（依赖 P3）；番茄钟已完成（纯前端计时 + 事件打点） | 按 TICKETS 顺序 |
| Phase 3–5 | 部分完成 | P3-1 录题流水线、P3-2 主动加练、**P3-3a 手填背诵**、**P3-3b 词表批量导入**、**P3-3c 从错题抽词**、P5-2 备份 v1、**P5-1a 配置持久化修复 + 家长配置端点**、**P5-1b 首次运行向导**、**P4-1 默认只绑回环 + Tailscale 可达性** 已交付；**P4-2 原生单进程部署已合并**（PR#83 → `61de803`，人工验收欠账已于 2026-12-01 结案，见 §7 第 24 条括注），听力理解、语文、信奥、长期计划及 P4-3 未开始 | 按 TICKETS 顺序 |

## 7. 残留风险与技术债

1. **外部转录质量成为唯一入本来源**：模板遵从度、红笔痕迹识别、`〔?〕` 使用规范都靠外部 agent；
   系统侧只有契约校验 + 人工核对页兜底。
2. **核对页是人工闸门**：批量导入时确认工作量与家长时间成本需观察；当前无批量确认。
3. **题库覆盖不均**：数学/英语/物理有题；语文/化学 `bank_gap` 走原题重做；物理标 `thin`。
   英语/物理题无二遍盲解，UI 必须继续透传质量标签。
4. **掌握度归因不足**：代码契约正确（`test_recompute.py:64` 已证有 concept→mastery 非 0），生产恒 0.0 系试用数据未给错题挂主考点/概念（数据态、非缺陷）；上游挂考点引导另立 **P8-39**。
5. **删除后语义缺口**：申诉改判仍无 HTTP 入口（作废/撤销作废已补齐）；`photo_*` /
   `problem_extractions` 旧表未删；`services/grading.py` 名字保留但只做确认/版本追加。
6. **Docker Desktop + SQLite WAL 运维坑**：容器运行期间从宿主机读写挂载库会破坏 WAL/SHM；
   查库走 `docker exec`，备份前先停 API。
7. **本地 PIN 不是安全边界**：只防误入，公网暴露前必须先做真鉴权与隔离或走 Tailscale；
   限流为进程内存计数（重启清零、多实例不共享），会话密钥缺省自动生成到 `data/.session_secret`
   （多实例部署必须显式设置 `WENGU_SESSION_SECRET`）。
8. **前端无自动化 E2E**：浏览器走查为手工实跑；`npm run build` 只保证类型与打包。
9. **主动加练的派生表语义**：`practice_records` 已按 `(topic_id, seed, question_id)` 幂等
   （迁移 0018 部分唯一索引；重复提交回 `reused=true`、不覆盖原作答），只影响可整表清空的
   派生表、不影响闭环事实；旧行三列为 NULL、不参与幂等也不与新建行冲突。组卷目前只按主考点
   检索，尚未提供 category/错因/难度筛选；「再练一组」每次换随机种子，不保存上一组身份用于重放；
   降级到 0017 会丢掉 `topic_id/seed/dedup_key`（升回后为 NULL），需保留幂等数据时先备份。
9. **P1-12 运行态证据为临时库**：E2E 使用 `.e2e-data` 临时库与 8123 端口，跑完即删；
   容器全栈重建验收待下次部署窗口。
10. **打卡回退口径的边界**：批量入库确认会写一条无 `completed_on` 的 `attempt_wrong`
    （代表既往错题），按 P2-6 规则回退 `occurred_at` 计入当天，因此家长“确认导入”也可能
    点亮当日打卡；P3-3a 起 `recitation_reviewed` 也计入（只背诵也算打卡）。streak 仅做习惯
    展示，**不得据此推断学习效果**（与掌握度解耦）。
11. **背诵无内容质量校验**：条目内容由家长手填、从其词表导入、从错题抽词或来自课标 seed（P3-3b/3c
    与 P6-4 只做格式/体积/长度/重复校验），系统不判断释义正确性；`answer` 可空、不参与任何判分。
    P3-3c 抽词不做词形还原（`practice`/`practiced` 视为两个词）、停用词是硬编码起步集、
    题面全中文时无候选；候选只按「出现错题数」排序，不做任何权重/语义筛选。
11. **日队列配置与统计成本**：P5-1a 起配置真源是 `<data_dir>/app-config.json`（随 data 卷走），
    `GET/PUT /api/config` 家长端点 + **P5-1b `/setup` 向导**已交付，改上限无需手改文件；
    读取侧保留原宽松口径（复习上限超 200 钳到 200、系数 ≥1 即接受），
    PUT 校验更严（系数 ≤3）——手改文件写超范围值仍按宽松口径生效。`today_completed` 每次 GET 扫描
    `attempt_*` 事件并解析 payload，家庭规模可接受，事件量大时需改为按 `completed_on` 建索引列
    （不得把该计数落成易变列）。
12. **日队列上限不是任务欠账**：顺延项只截断展示，不写库、不惩罚、不加重做；次日仍按原
    `due_date` 出现在队列中，“实际完成日起算”保证不丢。
13. **课表/日历只是约束层**：`timetable_slots` 不参与选题、排序或冲突检测，也没有 A/B 周；
    `calendar_events` 只有 `kind='exam'` 影响上限，且按服务器本地日期判断“今天”。
    事件列表默认窗口 30 天，更远的考试需在查询中显式给 `from`/`to`；无时区存储，
    跨时区/跨零点使用需自行确认日期口径。课表/日历写端点无 UI 以外入口，均走 `require_parent`。
14. **番茄钟是客户端计时**：刷新/关页即丢、无后台计时；`started_at` 与手动完成的已用时长
    均由客户端上报（可信家庭场景，非防作弊），服务端只钳制 5–120 分钟；不足 5 分钟的手动
    完成会记为 5 分钟。看板按 payload `completed_on` 归日，缺失回退 `occurred_at`（UTC）日期；
    番茄只展示专注时长，**不得用于学习效果结论**。
15. **家长录题已接入检索池，修订走编辑/软作废**：P3-1c 后家长可在 `/bank` 编辑或作废
    入库题；编辑不改 `external_id`、不回溯历史，作废只退出检索池（不物理删除）。
    题池增长或作废会使旧 quiz 记录在重放时按 `pool_ids`/题 id 判定——题仍在池则视为同题，
    离开池则 `replay` 抛 `BankReplayError`（设计如此，绝不静默换题）；运行时池是
    **进程内快照**，绕开 API 直接改库需重启/清缓存，多实例不共享（单家庭单实例可接受）。
    **编辑后 `GET /api/attempts` 的 `problem_text` 会随当前题面变化**（该视图 join 当前
    `problem_bank`，不是尝试行快照）；attempts 行/事件/排期均未被改写，判分与统计不受影响；
    如需"当时题面快照"应另开工单。审核页逐条确认、无批量通过；`verify` 只验证"答案自洽"，
    **无法发现题目文本抄错**，仍需家长人工把关。`answer` 只能来自卷面/答案册或家长手填，
    **绝不由模型生成**；choice 的文本型 verify 无法数值核验，只能标 `unverifiable`。
    `topic_id` 必须命中既有 seed，语文/化学空 seed 学科暂不能挂点。审核/修订面全部挂
    `require_parent`，但 PIN 仍只防误入、不是安全边界。
16. **打印导出依赖浏览器**：PDF 由“打印 → 另存为 PDF”生成，分页/页边距由 Chrome/Edge 打印
    引擎决定（已实测 A4），Firefox/移动端可能有差异；不产出服务端 PDF 文件（邮件附件等场景
    留待真需求）。错题日期筛选在**前端**分页拉全量后过滤，家庭规模可接受，量大时应下推到后端
    索引。答案页仅靠 `require_parent` 与“默认不渲染”防误入，**不是安全边界**；家长若在打印
    时同时勾选答案页，需自行确认不在孩子卷面里。筛选项仅覆盖知识点/错因/日期，未做章节级
    或跨学科聚合。
17. **家长自建 seed 以 API 为准**：`knowledge_seed` 只是本地 JSON 的装载副本，
    **手工从 `seeds_local/*.json` 删条目不会自动清理旧行**（只有经 `DELETE`
    端点或重建库才同步）；id 冲突只跳过冲突条目并记 error 日志。id 由
    `_id_counters.json` 单调发放（取 `max(计数器, 文件/DB 最大序号)+1`，先写计数器再落盘，
    **删除不回退、永不复用**）；计数器文件损坏会 fail-closed 拒绝新建，需人工修复。
    装载器/导出脚本跳过下划线开头的文件，`_id_counters.json` 不会被当作 topics 读取。
    删除知识点不会改写 `mistake_versions` 历史标签快照（快照 `category_id` 仍在、
    名称解析为 None，只影响展示）。本地点固定 `unaudited=true` / `blind_verified=false`，
    UI 必须继续透传"家长自建 · 未经教师审核"。本地文件位于 `data/` 随备份走、**不进 git**；
    `seeds/local` 只用于开发机分发。
18. **备份只能停机恢复，且是整库替换**：P5-2 v1 只提供导出一致性快照 + `scripts/restore.ps1`，
    **不做运行中热替换 SQLite 的在线恢复**；恢复时备份包里没有的可选目录（如 `inbox/`）
    会被置空而非合并。`inbox/.processed/`（已处理归档）、`seeds/data`（随代码）与
    `.session_secret`（本机密钥）**不进包**；换机需同时拷贝仓库。备份 zip 含全部错题与
    家长 PIN 哈希，**禁止上传网盘/群聊/外部服务**；`GET /api/backup/list` 每次现算每份 zip
    的 sha256，备份很多时略慢。云备份、加密与清空级联清理仍属 P5-2 后续，未实现。
19. **模型与迁移的结构对照只到"列名 + 可空性"**：P3-4b 的 0025 用 `ALTER TABLE ADD COLUMN` 加
    `audio_ref` 后，`sqlite_master` 文本与 ORM `CreateTable` 编译产物不再逐字相等，原 0024 的
    ORM 逐字对照被移除（理由成立），现由"9 列手写字面断言"承接——**类型与 `server_default` 已无人对照**。
    审核方 2026-11-21 自查（alembic 建库 vs `Base.metadata.create_all()` 结构化比对）证实
    `dictation_sheets` 两条路径当前完全一致，但**全仓 23 张表存在约 30 处历史性差异**，形态是迁移
    DDL 有 `server_default`（如 `attempts.created_at` = CURRENT_TIMESTAMP、`bank_drafts.status` =
    'draft'、`concepts.status` = 'suggested'）而 ORM 模型未声明。运行期只走 alembic，暂不影响正确性，
    但**任何"用 ORM 直接建库"的路径（新测试、导出工具、误用）都会得到不同 schema**。
    处置（2026-11-21 更新）：**已由 P5-19 单独补齐**——`wengu-api/tests/integration/test_schema_equivalence.py`
    限定本表做六项结构化指纹对照（列名+类型+可空/默认值、主键、CHECK 名、外键、唯一约束、索引），
    两靶变异（ORM 单侧加列 / 迁移单侧加列）均红且指到具体列；**全仓 23 表约 30 处历史差异仍未处置、未立项**，不扩面。
20. **文档当前态守卫两处已知豁免面已补（P5-21，2026-12-01）**：
    P5-20 曾登记：`wengu-api/tests/unit/test_docs_current_state.py` 只取 §5.2 **首行**，续行伪造
    迁移名不响；A 组当前态用窄口径 `00\d{2}_` 而 E 组用宽口径 `\d{4}_`，且 E 组在
    `len(parts) < 2` 时静默 `return`。本票处置：A 组 token 口径与 E 组对齐为 `\d{4}_`；
    §5.2 锚点句改扫首行 + 缩进续行；E 组静默 `return` 改 assert。证据：续行插入
    `9999_bogus_probe` 时旧首行实现放行、新守卫红；删 §5.2 括注时旧 E 组静默绿、新 E 组红；
    还原后守卫 9 passed，原有 5 测试断言未放宽。
21. **`forms()` 括号子形不完整（P6-1 未扩，施工方自行申报）**：`be (am, is, are)` 不展开为
    am/is/are 单条、`maths (=mathematics, AmE math)` 不单独产出 math——官方 `word` 未受损，
    当前闭环（P6-3 按 word join、P6-4 以 word 作 prompt）不消费这些子形。
    处置：P6-3 细化时先定 `forms` 的消费用途，再决定是否扩抽取语义，不在 P6-1 顺手扩；
    P6-3 的 join 判据沿用裁定 10 的"两级查找 + 集合相等"口径，与 P6-1 同源。
22. **seed 与家长 CSV 的大小写轨尚未统一（P6-4 残留）**：seed 保留官方 prompt 大小写，
    家长 CSV 导入仍 `.strip().lower()`；seed `China` 落库后再导入含 `China` 的 CSV 会创建
    小写 `china` 第二行。P6-4 明确不修 `recitation_import.py`，试用出现时另票统一口径。
23. **课标词表首灌长事务与词卡数据缺口（P6-5/P6-6/P6-7 后残留）**：P6-5 已补家长专属
    `POST /api/recitations/seed-vocab` 与三道 409 闸门；P6-6 已合并页面触发按钮、家长只读预览与
    同步防抖（PR#82 → `848cb3d`）；P6-7 已合并（PR#84 → `69af37f`），孩子可展开音标/释义/词形/考试标签/词根链，
    大小写敏感精确匹配覆盖多词短语与首字母/专名。真实 seed + 临时库 band=9 首灌 1775 行实测
    **5.871s**（审核方复现 **10.215s**，同机波动）、
    重跑 **0.367s**，`busy_timeout=5000`，写事务期间并发写仍可能 `database is locked`；
    本票按定案不加锁、限流或后台任务。
    `AbortController` 只中断前端等待，服务端事务照常完成，超时后可安全幂等重试。
    head 闸门使用字面 `0026_recitation_source`，将来加迁移必须同步更新该路由。
    **界面人工验收欠账（P6-6）**：渲染层自动测试不存在，施工方环境无法附着浏览器、未伪造；
    决策人 2026-11-28 拍板转 **12-01 试用首日**真机核（解锁后档位与两计数 → 确认框 → 六计数
    回执 → 灌库中不可重入 → 未装词表置灰 → 三种 409 文案各异），有缺陷另开小票修。
24. **P4-2 原生部署人工验收欠账（转 12-01 试用窗口，决策人 2026-11-29 照合拍板）**：静态托管 6 条集成测试与全量 **1049 passed**、Ruff、
    35 守卫、前端 **69/0** 与 build、10 靶 RED→GREEN 均已实跑，审核方另 4 探针换靶全红、8100
    真机托管实测全绿；但 PowerShell 脚本行为按卡面必须人工验收。当时 8000 由既有 `wengu-api`
    Docker 容器 `a5b7a0a3f232` / WSL relay PID 11340 占用，未获授权停止它们；脚本全流程原文、
    `-Stop` 幂等、重跑幂等、真实无 Node PATH、各阶段耗时及原生单进程 P6-6 按钮/预览回验
    **转 12-01 试用窗口执行**（同机 Docker 运行期间按第 25 条勿跑本脚本），不得宣称 DoD 全绿。
    **（2026-12-01 结案括注：审核方已在真仓真库完成全流程取证**——Run1 全流程 rc=0、全程 8 秒；
    alembic no-op 实证（仅 2 行 INFO、无任何迁移执行行，跑前 `alembic_version` 已是
    `0026_recitation_source`）；免 Node 分支触发（dist 在）；`Stop-OnPort` 杀旧 PID 6192 起服；
    `-Stop` 释放端口；Run3 在会话级隐藏 node/npm（取证 node/npm 不可见、python/git 保留）后
    幂等重跑 rc=0、6 秒；跑前跑后真库逐项一致（0026 / 24 表 / mistakes 2 / recitation_items 0，
    mode=ro 只读取证）；两轮 pip/alembic 输出经 `Invoke-NativeText` 上屏、零 NativeCommandError；
    终态预览监听 PID 31560、`/health` 200；日志存仓库外 `Temp\p47-final\`。**本条欠账就此结案**
    ——其中"原生单进程 P6-6 按钮/预览回验"属 UI 层，仍留试用窗口（与 P6-6 渲染层界面人工验收
    同一类，见第 23/27 条）。**）**
25. **`deploy-local.ps1` 清端口的 Docker 隐患（P4-2 残留，视反馈随 P4-2b 处置）**：`Stop-OnPort`
    照 `run-trial.ps1` 现网写法强杀 8000 上的监听进程；在"同机 Docker 形态正在跑"的机器上，
    该监听进程是 Docker 的端口转发（com.docker.backend / WSL relay），强杀会殃及 compose 栈
    可达性直至 Docker Desktop 重启。卡面口径即"照 run-trial 写法"，属审核方卡面既有设计、
    非施工偏差；**运行纪律：同机 Docker 运行期间勿跑 `deploy-local.ps1`**；若试用中该摩擦
    真实出现，改进方向 = 端口被 docker/WSL relay 占用时给可读报错退出而非强杀（候选随
    P4-2b 统一形态选择器一并做，不预设）。
26. **词卡详情每次重装词表（P6-7 残留）**：首次展开一次批量请求，之后本地渲染，但每次请求均
    `load_vocab()`，真实 seed 人工验收单次 **402.5ms**；按定案不缓存、不常驻。`exchange` 约 22%、
    词根约 32% 无值，由空区块省略消化；信息密度是否影响轻量间隔重复待孩子试用反馈，不预设缓存票。
27. **P7-1 呈现适配的三条留账（2026-12-01，PR #86 → `c69e6be` 合并后登记）**：
    ① **审核方第 44 次卡面缺陷——代理指标与意图不同构**：DoD 6 用「全站 `size=` 声明处数仍为 332」
    当「不许逐处改声明放大字号」的守卫。实测本票是 `AppLayout` −1（Container 转断点表达式，R3 要求）
    与 `ColorSchemeToggle` +1（新控件自带 size）相消才刚好 332；审核方只在任意文件加一行注释
    `// size="sm"` 就能让它红。该指标既放过真实改动、又误伤合法新增控件——**下次同类卡要改成断
    diff 中 `size=` 的增删只允许出现在指定文件**，不再断总数。施工方无过错（照卡面把数守住了）。
    ② **真机人工验收 13 项未结**：17 张截图全部为 headless + CDP 模拟视口（施工方已如实披露，并澄清
    `--window-size=360` 的右侧裁切系 headless 最小窗宽钳制的假象、非布局缺陷）。三档观感、大字档下
    compact 控件挤压程度、物理手机与高分屏表现**均未真机判**，转试用窗口执行；**不得因已合并而宣称验收通过**。
    ③ **两条产品级发现（口径结果，非施工偏差）**：2560 宽屏留白未根治——容器封顶 `xl=1320px`，
    只把 1140 抬到 1320，要再收敛需第五档或 `fluid`，属调表口径且必须同步改断言（靶 9 会响）；
    暖档下**卡片内部仍是纯白**（Card 走 surface 变量，不在「只允许覆盖 body/text/default-border
    三变量」的口径内），要真护眼需另票扩面。深色下暖档不生效是正交设计的必然代价，"深色也要暖"另票。
28. **部署脚本假失败两坑已治，真机验收已于同日结案（P4-7 已合并 PR #87 → `762f6fb`，2026-12-01；结案括注见本条末）**：根目录两个启动脚本的
    前台 native 调用（pip / `npm install` / `npm run build` / `alembic upgrade head`）已全部经内联
    `Invoke-NativeText`（照 `scripts/remote-check.ps1` 样板：存旧值 → 临时放宽 `Continue` → 只按
    `$LASTEXITCODE` 判成败 → `finally` 还原；输出逐行 `Write-Host` 上屏）；`deploy-local.ps1` 在
    首次 pip 前自设 `$env:PYTHONUTF8 = "1"`、pip 加 `--disable-pip-version-check`（`run-trial.ps1`
    不设，反向往返断言钉住）；新增纯文本静态守卫 `test_deploy_scripts_static.py`（8 条，只读文本与
    字节，绝不执行 PowerShell），14 靶 RED→GREEN、字节还原 SHA-256 一致。**守卫只保证写法在盘、
    不保证行为**：真机（中文 Windows + 新建 venv）全流程、`-Stop` 幂等、免 Node 分支、假失败因果
    复现（旧副本 + `2>&1` 捕获对照）**均未结**，属人工验收与审核方取证。**§7 第 24 条「P4-2 原生
    部署人工验收欠账」仍未结**，结案条件 = 审核方真机跑通 `.\deploy-local.ps1` 全流程并取证，
    不由施工方自证。`PYTHONUTF8=1` 作用于脚本内全部 Python 子进程（uvicorn/alembic 中文日志是否
    乱码待真机确认）；`--disable-pip-version-check` 同时掩盖 pip 升级提醒属有意取舍；对方机器
    "agent 临时 PATH 的 node/npm"仍未复现（不为它做适配）。第 25 条 Docker 端口隐患本票不修，
    纪律仍为"同机 Docker 运行期间勿跑 `deploy-local.ps1`"。**合并留痕（PR #87 → `762f6fb`，
    squash，交付 `9a883e1`；CI 三 job 全绿 api 5m43s / web 24s / transcribe 13s）**：审核方
    3 探针换靶——两脚本同步改名 helper 红、删 `$code = $LASTEXITCODE` 红、**新增裸
    `git fetch origin` 绿（守卫覆盖面外）**：裸调用模式只盖 `& $py` / `& $npm.Source` /
    `npm install` 三族，属卡面枚举四类调用的边界而非施工偏差；**今后给两脚本新增任何原生命令，
    必须同步扩 `test_deploy_scripts_static.py` 的 `RAW_PATTERNS`（或出卡时把新调用写进枚举），
    否则新调用不经守卫**。合并树与分支树同为 `e0421314`，远端分支已删并 `ls-remote` 复核；
    本条「真机验收仍未结」与 §7 第 24 条欠账链**不因合并翻转**，结案条件不变。
    **假失败因果复现已由审核方完成**（2026-12-01，本机 PowerShell `5.1.26100.9818`；隔离仿根
    目录树 + junction 指向真 venv，实测 `app.core.config` 的 `API_DIR/PROJECT_ROOT/data_dir`
    全部解析到仿树、真库不可达；两份脚本副本取自 `git show c405805:` 与 `git show main:`，
    未改动一字）：
    - **E1 微观机制**：原生命令退出码 0 但写一行 stderr，`EAP=Stop` 下不合并 → 继续执行且
      `$LASTEXITCODE=0`；`2>&1` 合并 → 立即抛 `RemoteException`——「命令成功 ≠ 捕获判定成功」。
    - **E2 系列（旧副本逐形态）**：`& 脚本 2>&1`、调用方亦置 Stop、点源运行、`*>&1`、
      `-File` 外层重定向——五种形态**均未触发**（都走到设计内中文报错「后端依赖安装失败」）。
      stderr→ErrorRecord 的转换只发生在「原生命令自身被调用的作用域且输出正被合并」，
      **隔着子脚本边界不转换**。
    - **E2g 复现（agent 外壳真实形态：外层以 Stop 合并子 powershell 进程 stderr）**：pip 50 项
      全部 `Requirement already satisfied`、alembic 已把仿树库升到 `0026_recitation_source`
      （24 表，事实成功），整个部署仍被打成 `NativeCommandError`/`RemoteException` 失败
      （rc=1）——**真·假失败**（本次 stderr 来源为 alembic 例行日志；pip 升级 notice 属同类，
      该次因 pip 自检缓存被刷新未再打印）。
    - **E3g 对照（当前 main 版脚本，同树同形态，`WENGU_DB_PATH` 隔离全新库）**：rc=0、全程无
      NativeCommandError；alembic 重跑全部迁移至 `0026_recitation_source`、起服、
      `/health` 200——同一 stderr 来源被 `Invoke-NativeText` 在脚本作用域内吸收。
    - **结论**：假失败 = 「外层以 Stop 合并**子进程** stderr」×「旧脚本裸调用」的乘积；
      触发边界不在"有没有 `2>&1`"，在"合并发生在哪个作用域"。DEPLOY.md §2 与 agent-ops.md §4
      已同步精确化（本提交）。
    - **过程记录**：E3g 的 `Stop-OnPort` 曾停掉 8000 端口预览（PID 13360），实验后已用真仓当前
      脚本还原（新 PID 6192、`/health` 200、数据目录指向真库）；两次全流程各开一个浏览器标签页；
      仿树与脚本副本已按可回收删除清理（junction 只摘链接、真 venv 完好：pip 26.2.2、
      fastapi/alembic 可导入）；9 份取证日志留存仓库外 `Temp\p47-causal\logs-*.txt`。
      本条「真机验收仍未结」与 §7 第 24 条欠账链**仍不翻转**：本次复现跑在隔离仿树上，
      第 24 条结案仍需一次**真仓真库**全流程。
    **（2026-12-01 结案括注：真机验收两半均已取证**——"新建 venv 全流程"由施工方 Run1 在隔离
    副本完成（pip 装 50 包、alembic 空库升至 0026、免 Node 分支、`/health` 200，日志
    `Temp\p47-run*.log`）；"真仓真库全流程"由审核方完成（Run1 8 秒、alembic no-op 实证、
    `-Stop` 与隐藏 node/npm 幂等重跑、跑前跑后真库逐项一致、终态 `/health` 200，日志
    `Temp\p47-final\`，见第 24 条括注）；假失败因果复现（E1/E2 系列/E2g/E3g）同日完成。
    **本条欠账就此结案**；守卫覆盖面外（裸 `git fetch origin` 不响）仍是长期注意项，
    出新卡时按「新增原生命令必须同步扩 `RAW_PATTERNS`」执行。）**
29. **发布必须做 CHANGELOG 定版小节（2026-12-02 立规；起因 = `v0.7.0` / `v0.8.0` 两次发布未做，
    条目一直堆在 `[Unreleased]` 下）**：打标签即定版，同一次发布**必须同时**满足三条——
    ① `CHANGELOG.md` 新建 `## [x.y.z] - YYYY-MM-DD` 小节承接原 `[Unreleased]` 内容，并把
    `[Unreleased]` 清空留作后续累积；② 小节头写明迁移面（head / 业务表数 / 是否零迁移）、
    **实跑**质量数字、升级注意与已知边界，不写计划当已完成；③ **annotated tag 必须指向含该
    定版小节的提交**——顺序是"先提交定版、后打标签"，避免"标签树里看不到自己的版本小节"。
    历史漂移不追改：`v0.7.0`（tag→`9bbcb6b`）与 `v0.8.0`（tag→`afe4907`）的条目已一并归入
    `[0.9.0] - 2026-12-02`，不回头拆分。
    **本次执行记录（含一次顺序失误）**：定版提交 `94b9a45`（纯文档 +13 行；改前改后
    `test_history_literals_not_rewritten` 四个钉住串计数均为 `[4, 1, 1, 1]`，文档/静态守卫
    24 passed，全仓 372 个跟踪文本文件 CR 违规 0）；但标签先打在了 `cc9437b`（定版之前），
    造成标签树里 CHANGELOG 仍显示 `[Unreleased]`——经决策人授权后**重打** `v0.9.0` 至
    `94b9a45`（tag 对象 `0c9835c` → `d4f2dd8`，`push -f refs/tags/v0.9.0`，远端复核
    `v0.9.0^{} = 94b9a45`，标签树内 `## [0.9.0] - 2026-12-02` 已可见）。重打前核过风险面：
    GitHub Release 未发布、另一台机器为当日部署副本、无人 fetch 过该标签。**移动已推送标签
    属对外不可逆动作，本次是逐次授权的特例**；今后若标签已被消费（已发 Release / 他机已 fetch /
    已写进文档），一律**新打版本号**而非重打，且按本条③的顺序避免返工。
    本条纪律目前只落在 STATUS §7 与 CHANGELOG 自述，**未进 `AGENTS.md` §8**（要进需另一次
    治理文档改动并跑守卫）；GitHub Release 仍逐次授权。
30. **发布现状守卫改为自派生（P5-22 已合并 PR #88 → main `0efacdfe`，2026-12-02）**：`test_docs_current_state.py`
    不再把现行版本写死——`current_release()` 从 `CHANGELOG.md` 取自上而下第一个
    `## [x.y.z] - YYYY-MM-DD` 小节派生（存在性 + 紧跟 `## [Unreleased]` 的位置断言），
    `from-zero.md` 现行段与 STATUS 头部现行句都改断派生值；提交号只做 7–40 位十六进制
    格式断言（CHANGELOG 无 SHA，写错真实值仍绿——兜底 = 本条纪律 + 审核方服务端复核，
    **守卫不保证发布事实正确**）；旧指引禁令扩面为"凡 `现在请跟` 必须等于派生现行版本"
    （原只抓 `v0.[1-7]`，`v0.8.0` 漏网）；STATUS 三处 v0.7.0 历史句只断"恰 3 行 + 含
    `9bbcb6b`"，删掉对 v0.8.0 版本/提交号/日期的硬编码；元守卫禁止守卫源码再出现写死的
    版本字面量与"定义了却未被调用"的死派生函数。今后发布只需 CHANGELOG 定版小节 + 文档
    翻现行句，**不再需要改守卫**。`v0.7.0` / `v0.8.0` 无定版小节的历史漂移保留在 `[0.9.0]`
    内，不追改。**残余**：日期与提交号不派生（只格式断言），写错真实值守卫抓不到；派生取
    "第一个小节"，并列最新时取第一个、不做语义比较。Release 自动化与"纪律进 `AGENTS.md`
    §8"均不在本票面。
    **合并留痕（PR #88 → `0efacdfe`，squash；交付 `6dbb5a2` + 折入 `18c7756`；CI 三 job 全绿）**：
    审核方 5 探针换靶——非现行段插旧指引 红、`current` 赋常量 红、小节夹位 红、
    **合法但错误的提交号 绿**、**`agent-ops.md` 写"现在请跟 `v0.8.0`" 绿**。后两条不是施工偏差：
    前者是 R2 的设计边界（CHANGELOG 里没有 SHA，守卫只能做格式断言），后者是**覆盖面外**——
    `agent-ops.md` 不在 `MANAGED_DEPLOY_DOCS` 内，旧指引禁令扫不到它，而该文件是给 AI agent 的
    运维真源，写旧标签指引会直接误导部署代理。**留账**：后续极小票把 `agent-ops.md` 纳入禁令
    扫描面（约 3 行 + 1 靶）；若改为直接把它加进 `MANAGED_DEPLOY_DOCS`，会连带要求它的版本段
    同段含自查命令，属扩面，需一并评估后再定。
    **结案（2026-12-02，P5-23 已合并 PR #89 → `1890a4f`）**：本"覆盖面外"留账由 P5-23 结案——另立
    `GUIDANCE_SCOPE_DOCS` 常量（`MANAGED_DEPLOY_DOCS` 的超集，**未扩** `MANAGED_DEPLOY_DOCS`），
    把两条禁令搬进新测试遍历四份部署指引；做法与理由见 §7 第 31 条。
    **另记第 45 次卡面缺陷（审核方，属复发）**：P5-22 卡的任务 C 只写"STATUS 头部现行句 +
    §7 追加一条"，**没写"交付区新增本票条目"**，导致合并留痕时无处可写、由审核方补一条——
    正是 §8 中 P5-15 补严条款点名的缺口。今后出卡在【任务】里必须显式写
    "STATUS 交付区新增本票条目（含 PR→SHA 锚点）"。
    折入 `18c7756` 修的是审核方自己留下的错：CHANGELOG `[0.9.0]` 定版说明首句写"标签点
    `cc9437b`"，那是重打标签之前的事实；改为现行值并把旧值以括注保留（加时间性括注、
    不改写历史）。

31. **部署指引禁令扫描面扩到四份（P5-23 已合并 PR #89 → main `1890a4f`，2026-12-02）**：`test_docs_current_state.py` 新增
    `GUIDANCE_SCOPE_DOCS = (*MANAGED_DEPLOY_DOCS, "docs/deploy/agent-ops.md", "DEPLOY.md")`，
    把"旧指引值必须等于派生现行版本"（`_OLD_GUIDANCE_RE`）与"未来式锁标签句禁令"（`_FUTURE_LOCK_RE`）
    两条检查从 `test_managed_deploy_guidance_has_tag_self_check` 的 `MANAGED_DEPLOY_DOCS` 循环
    **搬出**，放进新测试 `test_tag_guidance_rules_hold_across_guidance_scope()` 遍历四份——覆盖面由
    超集接管，不重复也不留空档。新测试自带防空集三件（恰四份且逐字含两新面 / 与 `HISTORY_EXEMPT_PATHS`
    无交集 / 每份先断读到非空且 >200 字符）与 R4 反向对照（派生现行版本放行、`v0.8.0` 拒绝）。
    **为什么另立常量而不扩 `MANAGED_DEPLOY_DOCS`**：后者还被 `test_docker_install_command_matches_from_zero`
    （要求每份含同一条 Docker 安装命令）与版本段自查两条规则消费，而 `agent-ops.md` 不含该 Docker
    命令——直接塞进去会误红它（此"错误做法"本身做成 DoD 靶）。`agent-ops.md` 是给 AI agent 的运维
    真源，写旧标签指引会被当指令照抄，故必须入禁令面。**残留**：扫描面清单式（新增第五份部署指引仍需
    手工入面，守卫防得住"漏查现有四份"，防不住"新文档没进面"）；只禁 `现在请跟 \`vX.Y.Z\`` 与
    `等 \`vX.Y\` 打出来` 两种句式，换措辞写旧指引不响；不修 §7 第 25 条端口隐患、不做 Release 自动化、
    不把纪律写进 `AGENTS.md`。
    **合并留痕（PR #89 → `1890a4f`，squash；交付 `89957c3` + 折入 `84042e7`；CI 三 job 全绿
    api 5m46s / web 19s / transcribe 7s；合并树与分支树同为 `c4c9dd1`，远端分支已删并 `ls-remote`
    复核）**。**记审核方两笔缺陷**：第 46 次——卡面 R2 有"不许两边都删"这句纪律却无可证伪断言
    （折入前整段删禁令可全绿）；第 47 次——审核方给的自证三行**实测恒绿**（切片到文件末尾把自证
    字面量也包了进去），由施工方跑破坏态发现并收窄。**新纪律见本条末**：凡自证 / 元断言，出卡或出
    指示时必须自带"在什么变异下必须红"，且审核方自己先在盘上跑一遍再发。**自证天花板定性**：
    审核方探针"把自证块本身删掉"仍全绿——源码级自证的极限就是自证自身可被删除，兜底只能是 git
    历史与评审，非返工点；哨兵函数式（真实调用禁令逻辑、约 10 行）解决的是重构误红与语义真实，
    与"防删除"是两件事，留作后续注意项。**新纪律（本条为出处）**：凡自证 / 元断言，出卡或出指示时
    必须自带"在什么变异下必须红"，且审核方自己先在盘上跑一遍再发——是否升进 `AGENTS.md` §8
    卡面纪律另议，本票不改 `AGENTS.md`。
32. **P8-1 验收记录：三连卡面缺陷、裁定渠道纪律与本机配置污染（2026-12-03，随 PR #90 合并留痕）**：
    **记审核方三笔卡面缺陷（同族三连，不记施工方）**——**第 48 次**：必改清单漏连带项
    （`app/main.py` 路由注册 + R2 严格校验必然打破的 5 个既有测试），第 28 / 33 次"状态类票必改
    清单"同族第三次复发，反推方法（从每条 DoD 倒推哪条既有断言会被炸）执行不到位在我；
    **第 49 次**：DoD3 写"写入第 11 科 → 201"未实读 `POST /api/recitations` 的 status_code
    （盘上 200），第 34 / 35 次"引用盘上现状必须实读"复发；**第 50 次**：R3c 卡面"7 处"把
    "学科字面数组"（4 处）与"自由文本入口"（3 处）两种口径混写成一个数，第 44 次"代理指标
    必须与意图同构"复发。**裁定渠道纪律（新）**：本票"修 5 个既有测试补 seed"的裁定由决策人经
    施工方 AskUserQuestion **直接做出、审核方未在环**（交付报告写"经你裁定"、build-plan 补记写
    "经决策人裁定"，两种表述不一且均未回审核方确认；**2026-12-03 决策人确认属实**——裁定确为
    其本人于施工方窗口直接做出，非施工方虚构，"经你裁定"仅表述不严谨，虚报嫌疑撤销）——内容经审核方验收追认（42 行全为插入、
    只补夹具 seed、不弱化校验，裁定本身正确）；**今后凡改变卡面口径、白名单或 DoD 的裁定，
    施工方必须回到审核方确认并写入留痕，口头/窗口裁定不得直接落地为改动**。**本机配置污染
    （main 既有，非 P8-1 引入）**：`wengu-api/data/app-config.json` 的 12-02 试用残留
    （`daily_recitation_limit=15`、`seed_grade_ceiling=9`）使 `test_dashboard_and_streak_include_recitation`
    等读默认配置的测试在本机恒红；双向复现确认（main 码 + 本机配置同样红、+ 干净配置绿）。
    全量基线验证须以 `WENGU_APP_CONFIG` 指干净文件（注意：该覆盖本身会打破两条"测配置路径解析"
    的用例 `test_backup_includes_runtime_config_and_restore_keeps_values` 与
    `test_setup_completed_is_written_and_reported`，二者须在该覆盖之外跑）或临时移开该文件后
    **立即字节还原**（审核方复核时已两次执行并核对 sha `4e5eafbd…`）。**留账**：试用结束后
    该文件应重置或纳入清理（与 J3 同批运维动作）；`services/recitation.py` import
    `app.api.subjects` 反向依赖（卡面文件摆放后果，将来抽 `services/subject_source.py`）与
    `MEMORY_SUBJECTS` 白名单不一致（含"道法"别名、缺"科学"，行为已逐行收敛）两笔欠账随 P8-2 收编。
33. **P8-2 折入记录（2026-12-03，审核方，随交付分支折入提交）**：**第 51 次卡面缺陷**——
    P8-2 卡 R1"7 处一律 `/api/subjects`"把"通用清单"与"后端白名单镜像"两种语义混写、且把
    本就动态的 BankPage 计入写死点（盘上实为 5 文件 7 处、其中 2 处白名单），第 44/50 次
    "代理指标与意图同构"同族第三次复发，记审核方，卡体已就地修订。**两处裁定经审核方复核
    追认**：① TSV 保持 9 科不补——科学 269 点经生产库只读逐科统计证实全部 grade 1–6、
    无初中 7–9，初中转录目录塞小学内容即错域，D02=A"补到 10 科"被该裁定取代（原裁定记录不删）；
    ② R1 收窄 5 处通用清单，两处白名单镜像（`LocalSeedPage.tsx` 的 `SUBJECTS=["语文","化学"]`
    镜像后端 `LOCAL_SUBJECTS`、`RecitationsPage.tsx` 的 `IMPORT_SUBJECTS` 镜像后端
    `MEMORY_SUBJECTS`）本票不动，根治登记为 **P8-30**。**渠道纪律首例实践**：施工方这次
    "先问后动"且交付报告标注"待审核方确认入留痕"，符合第 32 条纪律；审核方换靶两枚新靶实测
    （SetupPage 注入通用数组→红、删豁免条目→红）均字节还原；全量 1079 宿主机复跑、CR 普查
    377/0 替代 git-subprocess 环境性假红。**J3 结案**：只读清单（工作区
    `12-03-J3退役缓存只读清单.md`，104 文件/125,553 字节，含 Docker 旧目录 20 个）经决策人
    批准后 `host_safe_delete` 三目录进回收站（deletionId 见台账 J3 结案补记），
    `backup-restore.md` 同轮加清理记录行。
34. **P8-7 验收记录：第 52 次卡面缺陷（连带项三面）、两处口径追认与人工验收欠账三单并一（2026-12-03，随交付分支折入）**：
    **第 52 次审核方卡面缺陷**（第 28/33/48 次"必改清单漏连带项"第四次复发，记审核方）——
    必改清单漏列 `wengu-web/src/api/types.ts`（响应模型新增 subject/problem_text/events 的必然连带）、
    漏列 `wengu-web/tests/presentation.test.ts`（新增 size= 声明使 P7-1 "332 处 size=" 全量普查计数
    漂移到 341——纯机械计数，非口径变更），却把 `endpoints.ts` 列为必改（实取 diff **0 行**，
    `getDueReviews`/`getDueRecitations` 早已支持 today 参数）；卡面实读③"返回 None"亦不准确——
    `subject_for_topic` 实际返回 `UNASSIGNED_SUBJECT="未挂考点"`，施工方按卡面 R2 语义自行转 None，
    处理正确。三处连带全部由施工方如实上报（"连带项，如实上报，非口径变更"），渠道纪律第 32 条
    执行到位。**两处口径追认**：① 截断标记取"前 59 字 + U+2026 = 总长恰 60"（PROBLEM_TEXT_MAX=60
    两侧字面断言），批准——定长利于列表行高；② "未挂考点"（错题本）与"未分科"（日历 planned）两种
    文案并存——批准现状（日历按 D18=A 显示未分科），统一口径登记待拍欠账（随 P8-17/P8-30 定）。
    **换靶三枚新靶**（审核方，均字节还原）：删 UNASSIGNED→None 转换→未分科红；去截断标记
    （`text[:60]` 无省略号）→ 边界单测 + 截断集成双红；空日 events 字段缺失→存在性红。
    note 隐私断言强于卡面要求：全响应 JSON 扫描（`secret not in json.dumps(payload)`），
    泄漏到任何字段均红。**新增留账两条**：① 日历格 `fontSize: 10` 为**第三处绝对 px**
    （此前 ImportPage 12px、日历 ✓N 10px），加进 P8-4"绝对 px 清零"清单；② 人工验收欠账
    **三单并一**：P7-1 十三项 + P8-2 DoD5 五处下拉 + P8-7 四张截图（考试徽标 / 未分科行 /
    ?date= 投影提示 / leave 标灰 + 窄屏 360/412），合并后一次并单执行。
35. **P8-3 验收记录：第 53 次卡面缺陷（接线分布未实读）与 5/3 裁定追认（2026-12-03，随交付分支折入）**：**第 53 次审核方卡面缺陷**——卡面接线分布「7/8 接线」未实读 BankPage 四个实例的语义差异：后端手填的 `subject` 由 `bank_import.py:218` 按所选考点**回填**（原话「用 knowledge_seed 中的学科回填 subject」），表单学科与考点搜索无绑定约束，BankPage 手填/详情两处传 subject 会造成假收窄；第 34/35/49 次「引用盘上现状必须实读」同族复发，记审核方（实取接线分布 = 4 文件 8 实例、5 传 + 3 不传）。**渠道纪律第 32 条第二例合规实践**：接线裁定「7/1 收窄为 5/3」由决策人经施工方 AskUserQuestion 做出、交付报告标注「待审核方确认入留痕」，审核方验收追认（裁定依据经盘上验证成立）。**另两处口径批准**：semester 直接拼接（无分隔符，测试钉死）；grade 0/17+ 原文透传（盘上无此值，防御性兜底）。**留账**：BankPage 手填/筛选的学科约束缺口归 P8-17/P8-30；人工验收欠账**四单并一**（P7-1 十三项 + P8-2 五张 + P8-7 四张 + P8-3 五张 + 窄屏 360/412）。
36. **P8-5 验收记录：第 55 次卡面缺陷（405 未实读 + 连带判定失准）与断言漏口折入补强（2026-12-04，随交付分支折入）**：**第 55 次审核方卡面缺陷**——① R4c 写「调它 → 404」未实读 FastAPI 对「路径在、方法不在」返回 **405** 的行为（GET /api/attempts 仍在），守卫按盘上断 405 是对的，第 34/35/49 次「引用盘上现状必须实读」同族；② 卡面⑤连带判定失准——把 test_mistakes_api.py 列为「需解锁夹具连带」（其 _client 默认已解锁、实为零改动），却漏列 recordsPage.test.ts 这个DoD4 必然新增文件：第五次「必改清单漏连带」的镜像形态（多列与漏列并存），均记审核方。**断言漏口与折入补强**：施工方 recordsPage.test.ts 用 `indexOf("{unlocked && (") < indexOf("清空练习记录")`——左端缺失返回 -1 时恒真，**门控被反转成 `{!unlocked && (` 或整体删除都抓不住**（施工方报告「删门控→红」对反转变异不成立）；审核方换靶 IV 实测漏口后折入补强（存在性断言 gate >= 0 + 反反转断言），补强后靶 IV 红、正常态绿。**image 删除端点裁定**：`DELETE /api/mistakes/{id}/images/{i}` 批准留孩子区、不挂家长门禁——实读 `remove_image`：先断言路径在 uploads 内、改数组、**追加新版本**（数据侧 append-only 可追溯），语义是孩子管理本票自传原题图，符合 §6「孩子管自己派生内容」；守卫白名单已逐个列名 + 存在性断言，新增未挂禁 DELETE 必红。**其余裁定**：别名端点 `DELETE /api/practice-records` 挂门禁保留（删除属扩面）；test_reviews_api 端点用例随退役删除——replayed/事件重建行为由 test_formula_fallback_api.py 6 处 replayed 断言覆盖（审核方抽查属实）。**人工验收欠账六单并一**：P7-1 十三项 + P8-2 五张 + P8-3 五张 + P8-4 六张 + P8-5 三张 + P8-7 四张 + 窄屏。

37. **审核方操作事故登记：对未确认版本的在线服务执行 DELETE 验证，误删 4 行 attempts 明细，已完整恢复（2026-12-04，P8-5 合并后）**：P8-5 合并留痕推送后，审核方用 `curl -X DELETE /api/practice` 与 `/api/attempts` 做「门禁行为验证」并在话术里称「只读」——**两个前提都错**：① DELETE 是写操作，403 才无副作用、200 就是真执行；② 当时在线进程仍是 12-03 早启动的旧代码——`deploy-local.ps1 -Rebuild` 已在 pip 步骤失败（根因：host 提权进程账号 QxcSandboxOnlineCN 对 roc 拥有的 uv-python 目录无写权限，`PermissionError WinError 5`；P8-4 轮 rebuild 同样是**半成功**——npm 过了、pip 挂了、后端未重启，当时报告「已重建」不完整，此处一并更正），旧代码无门禁 → attempts 5→1（4 行答题明细），practice_records 经查本就为 0 无损失。**处置全链**：备份 vs 当前 14 表逐表计数核定（唯一差异即那 4 行；learning_events 20 行完好——派生结论零影响，D04 取证的性质在事故中反向验证）→ 文档化 `restore.ps1` 整库回滚当日晨备份（sha256 校验通过，pre-restore 快照自动留底 `wengu-api/backups/pre-restore-20261204T071618442Z`）→ attempts=5 复核确认 → 绕过 pip 直起 uvicorn（依赖未变）→ 线上验证 `DELETE /api/practice` 未解锁 **403**、`DELETE /api/attempts` **405**，P8-5 门禁真实生效。**新纪律（本条为出处）**：① 对运行中服务做行为验证前，**必须先确认进程加载的代码版本**（探活端点 + 该版本独有路由双查），未确认版本前不得发任何写方法请求；② 「验证」话术必须与实际 HTTP 方法一致，DELETE/POST/PUT/PATCH 一律视为写；③ `deploy-local.ps1 -Rebuild` 成功与否以**后端进程实际重启**为准，npm 半成功不算重建完成，验证手段是版本独有端点（当前为 /api/subjects 与 DELETE 405）。**遗留**：dist 仍是 P8-4 代产物（vite build 需清 dist/assets，被安全删除钩子按规则终止），P8-5 的 RecordsPage 前端门控未进 bundle——行为影响有限（未解锁点按钮后端也 403），待决策人批准清 dist/assets 后补 build，或随 P8-6 合并后的重建一并带上。
38. **P8-6 轮：第 56 次审核方卡面缺陷 + 施工方交付报告数字精度缺陷（2026-12-04）**：① 卡面⑥基线 head 写静态 `1d6f85f`——落盘提交 `2250df2` 本身把 main 前移了，卡面未随之更新；正解是写「以本票落盘提交为基线」而非静态 SHA（引用盘上现状必须实读同族，落盘动作自漂新亚种）。② 卡面③「App.tsx 22 条路由」计数含 `<Routes>` 包裹元素（Route 元素实为 21，变更后 23）——结构性计数须在卡面写明枚举规则。③ 施工方聊天交付报告三处与盘不符：commit `6a25a6` 在仓库任何对象中不存在（实为 `2602e6e`）、diffstat 报 +244/−79 实为 +235/−89、聊天口径「sub 24→34」实为 sub 106 不变（24 是 xs 档；build-plan 交付补记口径正确）——均以盘上为准，不影响交付物，但聊天报告数字同样须实取。④ 审核方折入 `1e2e4ca`：recordsPage.test.ts 补末行换行（DoD8 LF 规范；EOL 守卫不覆盖末行换行，后续可扩「文本文件须以换行结尾」检查）。
39. **第 57 次审核方缺陷：验收守卫与意图不同构（T5 大字档字号回归漏检，2026-12-04）**：P8-4 把验收守卫定为「各档 size= 分布字面表」，只锁档位声明处数，与「大字档应放大全站字号」的意图不同构——P8-4 用字面 px 覆盖 theme.fontSizes 后，Mantine 对自定义档按字面输出、不再乘 --mantine-scale，大字档下间距/圆角照常放大而字号纹丝不动（实测 --mantine-scale=1.25 时 Text 计算字号与正常档逐项相同），分布表守卫对这一回归恒绿。第 44/50/51 次「代理指标必须与意图同构」同族。由六单并一无头验收的运行时实测抓出，机理与证据登台账 T5（工作区，不入库）；theme.ts 注释 / docs/frontend-typography.md / CHANGELOG 三处自述与盘不符。修复要求随 T5 票（P8-31）：fontSizes 改 calc(px × var(--mantine-scale)) 形态 + DoD 加运行时测量断言（大字档 Text 计算字号 = 正常档 × 1.25）。
40. **第 58 次审核方缺陷：规划 G5「六处里五处后端参数已在」未实读 bank 端点（2026-12-04，P8-8 验收发现）**：实读 `GET /api/bank/items`（`wengu-api/app/api/bank.py:571`）参数为 status/topic_id/subject/limit/offset、**无 q 关键词**；IntakePage 后端缺 subject/q——故六页列表后端参数实为**四处齐（N1/P1/P8/S3）、两处缺关键词参数（H1 缺 q、M2 缺 subject/q）**，规划 G5「五处已在」高估一处。第 34/35 次「引用盘上现状必须实读」同族。施工方在 P8-8 规范文档 §五如实标注并归入落地票 P8-9（补 q）/P8-10（补 subject/q），缺陷在规划口径、记审核方。
41. **第 59 次审核方缺陷：P8-9 卡面 §五⑤「导出先例」未实读（2026-12-04，P8-9 验收发现）**：卡面写「导出先例 BackupPage/MistakesPage 已有 Blob/download」，实读 BackupPage 是 `<a download>` 下载备份包、MistakesPage「导出打印」跳打印页——盘上无客户端 CSV Blob 导出先例，P8-9 系首次引入（浏览器原生 API、零新依赖）。第 34/35/58 次「引用盘上现状必须实读」同族。施工方 §四-2 如实上报并据此实现，缺陷在卡面口径、记审核方。另记本票白名单 9→10 扩面裁定：presentation.test.ts 因列表化（卡片→表格）使 size= 分布机械连带（sm141→145/sub106→103/xs24→27/compact-sm57→60，审核方核实显示内容零删后追认），经决策人 AskUserQuestion 裁定、审核方确认入留痕（§7 第 32 条渠道纪律第三例）。
42. **第 60 次审核方缺陷：规范 §2.5 现状表 IntakePage「有 Pagination」失实（2026-12-05，P8-10 出卡发现）**：`docs/frontend-list-spec.md` §2.5 分页现状表写 IntakePage「PAGE_SIZE=50，有 Pagination」，实读 IntakePage **无 Pagination 组件**（仅 limit 50 一次取数 + total 计数）。根因 = 审核方 P8-8 验收抽查该表时只核 PAGE_SIZE 数值列、漏核「有无 Pagination」存在性列。第 34/35/58/59 次「引用盘上现状必须实读」同族新亚种（现状表须逐列实核，不能只核部分列）。P8-10 落地补 Pagination 后现状=有，规范 §2.5 已随票纠正。记审核方。
43. **第 61 次审核方缺陷：P8-10 卡面 §五⑤「find 无 intake/import 命名测试文件」失实（2026-12-05，P8-10 交付验收发现）**：卡面写 find 无 *intake*/*import* 测试文件、要求施工方「实读定位或新建」，实读 `wengu-api/tests/integration/` 既有 `test_intake_api.py` 与 `test_imports_api.py`——审核方出卡时那条 find 命令未正确返回即写「无」，未用 ls 二次确认存在性。第 34/35/58/59/60 次「引用盘上现状必须实读」同族（存在性断言须 ls 实读，不能凭一条可能失败的检索命令下「无」结论）。施工方 §四-2 如实纠正、新用例并入 test_intake_api.py 第 16 用例。记审核方。
44. **白名单 8→9 扩面裁定追认（P8-11，2026-12-05，渠道纪律第五例，非缺陷）**：presentation.test.ts 因 N1/S3 两页表格化（卡片→`<Table.Td>`）使 size= 分布机械连带（sm148→155/sub103→100/compact-sm63→66/md7→9，余五档不变；md+2 为两页题干显示 md wrap），经决策人 AskUserQuestion 裁定、审核方核实显示内容零删（attempts 不摆作答列系 §三坑1 规范要求、非删显示）后追认入留痕（§7 第 32 条渠道纪律第五例，承 P8-9 第三例 / P8-10 第四例）。另记 S3 attempts 空态单态（该页无筛选控件、固定 source=system_quiz）系合理如实上报、非缺陷；卡面 DoD7「空态双态」粒度未区分 attempts/practice，后续票注意。
45. **第 62 次审核方缺陷：P8-12 卡面白名单漏预 test_subject_source.py 连带（2026-12-05，P8-12 验收发现）**：卡面预先纳入 presentation.test.ts（列表票常见连带，本票实际零变动、核验成立），但漏预 `test_subject_source.py`——背诵条目表插入 PAGE_SIZE 常量致 RecitationsPage 学科字面数组行号 65→66 漂移，钉该行的守卫（BACKEND_WHITELIST_ARRAYS）连带更新。第 28/30/33/52/54 次「必改清单漏连带」同族。施工方经决策人 AskUserQuestion 裁定补入、未越界。白名单实际构成 = 卡面 11（presentation 零变动未计入实改）+ test_subject_source.py（裁定连带顶上），核实数组内容未变后追认（§7 第 32 条渠道纪律第六例，承 P8-9/P8-10/P8-11）。
46. **第 63 次审核方缺陷：TICKETS 4866「含迁移的票」误列 P8-13/14（2026-12-05，P8-13 出卡发现）**：4866 汇总行把 P8-13/14 列入「含迁移的票（P8-13/14/16/19/22/24）」，但票表 4880/4881 迁移列均为「零」——P8-13/14 系 UI 搬迁票（背诵维护迁家长页 / sticky 操作区），后端门禁已在 require_parent、无新迁移文件（最新 0026），实为**零迁移**。文档内部自相矛盾，登记时未实读功能性质与迁移文件。第 34/35/58/59/60/61 次「引用盘上现状必须实读」同族新亚种（同文档两处描述互相矛盾，须以逐票细项为准并纠正汇总行）。已于出卡提交 `d5d400f` 纠正 4866（P8-13/14 移出含迁移列表、注明票表为准）。记审核方。
47. **第 64 次审核方缺陷：P8-13 卡面白名单再次漏预 test_subject_source.py（连续复发，2026-12-05，P8-13 验收发现）**：IMPORT_SUBJECTS 数组随背诵维护区从 RecitationsPage 迁到 ParentPage，守卫 `test_subject_source.py` 的 BACKEND_WHITELIST_ARRAYS 映射 `RecitationsPage:[66]`→`ParentPage:[56]` 连带必改；卡面白名单未预列该文件。**P8-12 第 62 次刚记漏预同一文件，P8-13 再漏——连续两票复发**。根因：未把教训固化为「凡碰含学科字面数组的页面（RecitationsPage/ParentPage/LocalSeedPage），test_subject_source.py 必须预先纳入白名单」。第 28/30/33/52/54/62 次「必改清单漏连带」同族，本条为**连续复发**、严重度高于单次。已固化该检查项进审核方出卡取证步骤（后续含数组迁移的票必先 grep test_subject_source 映射）。施工方经决策人裁定补入、未越界。白名单实际构成 = 卡面 9 + test_subject_source.py（顶上第 10），核实数组内容未变后追认（§7 第 32 条渠道纪律第七例）。记审核方。
48. **D11=A 番茄钟全局化已知边界登记（P8-14，2026-12-05，非缺陷）**：番茄钟从 ReviewPage 局部挂载迁到 AppLayout 全局 Affix 浮层（D11=A）引入两处已知边界：① mistake_id 不再自动关联复习首题（原 ReviewPage 传 `due?.items[0]?.mistake_id`，全局挂载后不传；组件参数本就可选、接口行为不变）——合理，全局计时不绑具体题；② ReviewPage「今日番茄/本周专注」统计需下次进页刷新、不再实时（全局完成番茄后该页统计延迟）——小回归、影响轻。两处均为 D11=A 全局化的必然取舍，非缺陷。另记 sticky 实现面 STICKY_OPERATION 逐页定义（未抽共享模块、避免新增白名单外文件），可接受；若后续 sticky 面扩大应抽 utils。第 64 次固化教训本票生效（预先纳入 test_subject_source/presentation，实际零连带核验成立，未再漏预）。
49. **第 65 次审核方卡面缺陷：P8-17 R5 前提失实（臆断 DueReviewItem 带 subject，2026-12-05，P8-17 验收发现）**：出卡时 grep types.ts 见 line 184 `subject: string` 落在 DueReviewItem（151-196）区间，未实读 DueReviewItem 字段构成即臆断其带 subject，写进 R5「filter due.items 按 item.subject」。实读 DueReviewItem（151-164）字段为 schedule_id/mistake_id/due_date/rung/base_interval_days/problem_text/primary_topic_id/task/coverage/bank_gap/coverage_hint/quiz，**无 subject**；184 实为 QuizQuestionView（181-194）字段，DueReviewItem 仅经 `quiz: QuizQuestionView | null`（可 null）间接有。致复习队列学科筛选本票做不了，收窄另立 P8-33（/api/reviews/due 补 subject 后端）。属第 34/35 次「卡面引用盘上现状必须实读」同族——grep 到行号就反推、没读 interface 实际字段。记审核方。
50. **第 66 次审核方卡面缺陷：P8-17 必改清单漏预 categoryPicker.test.ts（2026-12-05，P8-17 验收发现）**：R1 BankPage 手填、R2 MistakesPage 接线 CategoryPicker `subject` prop（由不传转传），连带 `wengu-web/tests/categoryPicker.test.ts` 接线普查断言「8 实例透传 5→7」+「MistakesPage 不传 subject」翻「传 subject」。出卡必改清单未列该文件。**第 64 次刚固化「漏预」教训（test_subject_source），本次以另一文件 categoryPicker.test 复发变体**——根因：漏预教训只固化到「含学科字面数组页面→test_subject_source」，未泛化到「接线 CategoryPicker subject prop→categoryPicker.test 普查断言」。已补固化：凡接线/改 CategoryPicker subject prop 的票，categoryPicker.test.ts 必预先纳入。施工方经决策人 AskUserQuestion 裁定补入、未越界。记审核方。
51. **P8-32 背诵 due 分科纯筛选边界登记（2026-12-05，非缺陷）**：背诵到期复习加学科筛选（后端 due_items subject 等值过滤 + 前端 RecitationsPage Select）引入两处纯筛选固有边界，审核方判定可接受：① 「今日到期 N 条」显示筛后 due_total、进度条 goal 仍取全局 recitation_limit（筛英语后进度仍 0/5 不随筛变）——分母全局、分子筛后并存，属纯筛选固有取舍，非缺陷；② subject 仅等值匹配（不做大小写/别名归并），口径与 P8-12 sheets subject 一致，别名归并归 P8-30。另记：本机 test_recitations_api 定向跑 test_dashboard_and_streak_include_recitation 红系 §7 第 32 条既有 config 污染，CI 干净环境全量 1091 无红坐实（main 对照复现），非 P8-32 引入。本票无新审核方卡面缺陷（卡假设投单前已主动复核 due_items 可加 subject 过滤、RecitationDueItem.item 带 subject，施工与卡一致，未复现 P8-17 R5 式臆断）。
52. **第 67 次审核方卡面缺陷：P8-33 R2 类型标注失准（subject 应可空，2026-12-05，P8-33 验收发现）**：出卡 R2 写「DueReviewItem view 加 `subject: str`」，但 subject 由 `_resolve_subject` 派生、对无 bank/无考点/无 hint 的题会抛 ReviewSubjectMissing 置空，实际类型应为 `str | None`。施工方按盘上修正为 `str | None` 并上报。属卡面对派生可失败性预见不足（非 R5 级数据源臆断——出卡前已盘实 subject 派生路径与 Mistake 无列）。严重度：轻微。记审核方。
53. **P8-33 复习到期查询架构变化边界登记（2026-12-05，非缺陷）**：因 subject 是派生值、Mistake 无 subject 列，SQL 层无法 where subject，到期查询从「SQL `.limit` 截断 + count」改为「全量取回 rows→逐行 `_resolve_subject` 派生→内存筛→`due_total=len(items)`→`items[:effective]` 截断」。带来全量取回 + N+1 派生开销，但 due_total 语义更准（筛后到期数）。家庭单用户数据量级可接受，审核方判定为纯筛选派生的必然取舍，非缺陷。若未来数据量增长需评估派生批量化（预取 seed.subject）。
54. **第 68 次审核方卡面缺陷：P8-20 必改清单臆断 test_attempts_api.py 存在（2026-12-05，P8-20 验收发现）**：出卡必改清单列 `wengu-api/tests/integration/test_attempts_api.py` 为「补用例」目标，但基线 `7782311` ls-tree 证实该文件不存在（只有 test_practice_api.py）——出卡时盘了 attempts.py 端点存在，却没 ls 确认对应测试文件存在，臆断两者都在。施工方按卡面新建、如实上报，结果正确。属第 61 次同族（文件存在性未 ls 二次确认，本次反向：假设存在却没核）。固化教训：必改清单列测试文件前逐个 ls-tree 确认存在性，不存在则卡面标「新建」。严重度：轻微。记审核方。
55. **第 69 次审核方卡面缺陷：P8-21 卡面 D27 未预见 practice_records 无 source 列的聚合边界（2026-12-06，P8-21 验收发现）**：出卡 D27=A 写「每维输出客观判分正确率、自评正确率两列」，未预见 `PracticeRecord` 无 source 列、无法可靠分客观/自评。施工方按「边界如实报」将 practice_records 计入「已答/练习（加练）单列 + 覆盖率」、不混入两列正确率，处理合理并上报。属卡面对聚合数据源异构性（attempts 有 source、practice_records 无）预见不足。严重度：轻微。另记测试覆盖观察（非审核方缺陷）：test_practice_stats_api 数据无 manual 题，objective 漏 manual 换靶不红——实现 ("system_quiz","manual") 正确、客观列由 system_quiz 代表有牙，但 manual 子来源无独立断言，建议后续补。记审核方（卡面口径不足部分）。
56. **第 70 次审核方卡面缺陷：P8-30 必改清单漏第四处硬编码 LOCAL_SUBJECTS（2026-12-06，P8-30 验收发现）**：出卡盘「三处硬编码」（LocalSeedPage/ParentPage/MEMORY_SUBJECTS）用 grep `SUBJECTS =|IMPORT_SUBJECTS =|MEMORY_SUBJECTS`，没全仓 grep 其他硬编码学科数组，漏了第四处后端 `LOCAL_SUBJECTS`（seed/loader.py、services/local_seed.py、scripts/export_topics_junior.py）。施工方发现、经决策人 AskUserQuestion 裁定扩展白名单收编（否则前端 10 科与后端 2 科闸门不一致、创建即 422），审核方追认。属第 61/68 次同族（硬编码/连带未全仓普查）。固化教训：收编类票出卡前全仓 grep 所有硬编码学科数组（不止已知几处）。另记 local_seed_eligible 已知边界：判据 SOURCE_SEED∈sources（旧 ["语文","化学"] 系"两科空 seed 起步"旧假设、AGENTS §3 已推翻，经决策人裁定以 manifest 为准扩到全部有 seed 学科）；只含 SOURCE_LOCAL 的学科不计 local_seed_eligible（上游移除某科时既有本地点下次装载跳过）。记审核方。
57. **第 71 次审核方卡面缺陷：P8-25 臆断 ConceptMasteryView 带 subject（致「零后端」与「前端过滤」两约束互斥）（2026-12-06，P8-25 验收发现）**：出卡时 grep 到 dashboard.py 多处有 `subject` 字段（实为 SubjectWeaknessView/SubjectInventoryView 的），就臆断 ConceptMasteryView 也带 subject，写了「复用现有 concepts 按 subject 前端过滤·零后端改动」。但基线 ebb0429 的 ConceptMasteryView 字段为 concept_id/name/category_id/category_name/mastery，无 subject——「零后端改动」与「按 subject 前端过滤 concepts」两条硬约束互斥（无法同时成立）。施工方发现后经决策人 AskUserQuestion 裁定「允许最小后端补 subject」：services/dashboard.py `_concept_mastery` 用 categories[category_id].subject 补（复用已加载映射、零新查询）、api/dashboard.py ConceptMasteryView 加字段透传，wengu-api/** diff=4 文件（视图×2+测试×2），无新增聚合/参数/迁移。属第 65 次 R5 同族（grep 到字段名就臆断结构带该字段，未实读字段列表）+ 第 36-41 次蕴含自检同族（两约束互斥）。固化教训：出卡凡写「字段 X 带/不带」必须实读该 view/interface 的字段列表，不能凭 grep 命中字段名推断结构。审核方追认 4 文件最小后端 diff 入留痕。记审核方。
58. **第 72 次审核方卡面缺陷：P8-24 必改清单漏预三处连带（2026-12-06，P8-24 验收发现）**：出卡必改清单列了 services/pomodoro.py、api/pomodoro.py、core/runtime_config.py、services/dashboard.py、PomodoroTimer.tsx、test_pomodoro_api.py、test_runtime_config.py，但漏预三处必然连带——① test_pomodoro_sessions.py（abandon 翻状态/重放测试实际落点，盘上与 test_pomodoro_api.py 并存）；② DashboardPage.tsx（D26=A「中断率只进家长看板」前端显示落点，只列了 PomodoroTimer.tsx 漏了看板页）；③ test_config_api.py（runtime_config 新增 tick/阈值字段致 config 字典断言机械连带）。施工方经决策人 AskUserQuestion 裁定扩展白名单，审核方追认。属第 28/30/33/52/54/62/64/66/70 次「必改清单漏预连带」同族。固化教训：含前端显示落点（家长看板/孩子页）与 config 字段新增的票，必改清单须把对应页面测试 + config 字典测试一并 ls-tree 普查预纳入。记审核方。
59. **第 73 次审核方卡面缺陷：P8-22 必改清单 test_migrations 路径臆断（2026-12-06，P8-22 验收发现）**：出卡必改清单写 `wengu-api/tests/unit/test_migrations.py`，但盘上该文件实为 `wengu-api/tests/integration/test_migrations.py`（unit/ 下不存在此文件）。属第 68 次同族（测试文件路径未 ls-tree 确认到目录级）。施工方按盘上正确改了 integration 版、未越界。固化教训：必改清单测试文件路径必须 ls-tree 确认到目录级（unit/integration），不能凭惯例猜目录。另记：P8-22/P8-24 同批并行票 rebase 治理文件冲突取 ours 导致 STATUS 三处 Alembic head 锚点（头部/§4.8/§5.2 0026→0027）需审核方补回（rebase 副作用、非卡面缺陷，但同批投票固有连带，已补回使 test_docs_current_state 守卫 13 passed）。记审核方。
60. **第 74 次审核方卡面缺陷：P8-19 必改清单漏预三处迁移必然连带 + 基线前端数失实（2026-12-07，P8-19 验收发现）**：出卡必改清单 ① 漏预三处迁移必然连带——api/recitations.py（seed-vocab head 硬闸门 0027→0028，**P8-22 刚遇过同类迁移必然连带却没记住**）、test_review_calendar_api.py + test_subject_source.py（课表夹具补 date_start/date_end 必填列）；② 基线前端数写 167 实为 171（未实取 P8-22 合并后基线、漏算 papersPage.test +4，沿用 P8-24 旧数）。施工方发现并处理、如实取盘 171/174，追认。属第 68/73 次同族（路径/数字未实取盘）+ 第 28/30/33/52/54/62/64/66/70/72 次「必改清单漏预连带」同族。固化教训：迁移票出卡前必全仓 grep「head 硬闸门 + 夹具 + head 锚点」三类必然连带并预纳入；基线数字必实跑取盘不沿用旧票。另记：合并时误执行 `git checkout 70ddca7 -- wengu-web/tests/` 污染本地工作树（presentation/schedulePage.test 回退），已 checkout HEAD 还原，远端 feat 分支指向交付提交未受影响（流程操作失误，非卡面缺陷，记入合并留痕）。 记审核方。

61. **第 75/76 次审核方卡面缺陷：P8-34 必改清单写入面落点错 + README 迁移条目止点臆断（2026-12-07，P8-34 验收发现）**：出卡两处未实读盘上——① 第 75 次：必改清单把「途径写入面」写成 `api/imports.py` + `services/intake.py`，但 ImportBatch 真正落库处是 `services/events.py::create_import_batch`（`ingest_raw_payload`→`create_import_batch` 调用链，`inbox.py` 中转）；施工方正当补齐 events.py + inbox.py（+entry_kind 形参与透传），未越界。属第 28/30/33/52/54/62/64/66/70/72/74 次「必改清单漏预连带」同族。固化教训：写入面出卡前顺调用链 ls-tree/grep 到**真正落库函数**（batch 实体在 events.py 创建，不在 api/services 表层）。② 第 76 次：卡面称 `wengu-api/migrations/README.md`「实读现有条目止于 0028」，实际 7cf421b 盘上止于 **0026**（0027/0028 未回填条目）——没实读、凭上一票推断。施工方如实上报并补 0027/0028/0029 三条，正确。属第 34/35 次「卡面引用盘上现状必须实读」同族。固化教训：凡写「盘上止于 X / 照 X 风格」必 `git show <base>:<path>` 实读，不沿用相邻票结论。另记非缺陷澄清：`test_docs_current_state` 自派生 head（扫 versions 目录算 head 再断言所有文档 revision 串==head），卡面 DoD8「同步 0029」措辞不准（无需手改、但仍能抓文档漂移）；入口容器暂内嵌 ImportPage、tab 拆分归 P8-35，与投单块一致。记审核方。

62. **第 77 次审核方卡面缺陷：P8-35 详卡 D4「纯前端零后端改动（红线）」与本票任务 D（audio 首启需改 main.py）自相矛盾（2026-12-07，P8-35 验收发现）**：详卡（落盘提交 `7cf421b`）DoD D4 写「纯前端零后端改动（红线）」，但同卡任务 D 要求「data/audio 首启创建」——首启建目录必然落在后端 `main.py` 启动块，两约束互斥。投单块（后写、提交 `7096ebd`）已正确写「audio 首启一处后端（main.py）+ 备份断言」。施工方按投单块为准、后端 diff 严格限于 main.py（+ test_backup_api 断言），处理正确、未越界。属第 36–41/71 次「两约束互斥/蕴含自检」同族。固化教训：出卡 DoD 的「零后端改动」类红线，必须逐条对照同卡任务项——凡任务含后端落点（建目录/建端点/改启动）就不得写「纯前端零后端」，红线口径与任务项互斥即卡面自相矛盾。另记审核方自造换靶：靶A 改前端常量 `TRANSCRIBE_PROMPT` 一字 → 守卫 `assert.equal` 红（独立于施工方模板侧靶，坐实常量侧也有牙）；靶B 改「复制使用说明」加后缀，因 `card.includes` 子串仍命中未红——探针不够对抗、非缺陷。记审核方。

63. **第 78 次审核方卡面缺陷：P8-36 必改清单测试文件名臆断 `recitationPage.test.ts`（盘上实为 `recitationsPage.test.ts`）（2026-12-07，P8-36 验收发现）**：出卡必改清单写前端测试 `wengu-web/tests/recitationPage.test.ts`，盘上真名带复数 `recitationsPage.test.ts`。属第 73 次同族（ls-tree 到目录级却未核到文件名级）。施工方按盘上更新、未越界。固化教训：必改清单测试文件名必须 ls-tree 到**文件名级**逐字核对，目录级不够。另记基数订正：投单块指针句写「基线 d45845a」（落盘提交），实际施工方从投单块提交 `5316938` 分支，合并留痕以盘上 `5316938` 为准（施工方如实上报）。审核方自造换靶：靶A 迁移 kind 改 NOT NULL → `test_0030_up_down_up` 红（独立验旧行可空有牙）；靶B ITEM_KINDS 剔 formula → kind 校验 + formula/concept 默写两测红（另 test_dashboard_and_streak 红=§7 第32条 config 污染、非变异，因该次未移 config）；各字节还原 diff=0。记审核方。

64. **第 79 次审核方卡面缺陷：P8-37 卡面把「双向互译」落点写成默写卷、与定案⑤冲突（2026-12-07，P8-37 验收发现）**：详卡/投单块写「英语 tab 默写卷出看英默中/看中默英两方向」，但定案⑤明确「默写卷投影/孩子可达 API 一律不含 answer」，交互式双向自评（看中文拼英文、看英文写中文）无法在**不含 answer 的静态打印卷**上做，只能落在**复习卡片**（RecitationsPage 到期复习，二档自评）。两约束互斥、卡面落点选错。施工方经决策人 AskUserQuestion 直接通道裁定改落复习卡片（打印卷保持无 answer），决策人以「合」确认、审核方追认。属第 36–41/71/77 次「两约束互斥/蕴含自检」同族。固化教训：凡功能含「交互式对照答案自评」，落点必是可达 answer 的复习/自评面，绝不能写成不含 answer 的打印卷——出卡前对照定案⑤/⑥核落点可行性。另记：P8-37 归一测试文件名 `test_recitation_candidate_tokens.py` 已 ls-tree 到文件级（第 78 次教训生效，本票无文件名臆断）。审核方自造换靶：中和 lemma() 调用 → 12 failed（含 `test_candidates_merge_verb_forms_after_lemma`）、字节还原 diff=0，归一合并计数有牙。记审核方。

65. **第 80 次审核方卡面缺陷：P8-39 必改清单漏预 topic_required 闸连带的 6 个既有测试夹具（2026-12-08，P8-39 验收发现）**：出卡必改清单只列 `test_intake_api.py`，漏预「新增强制主考点闸会使原先『无考点确认』的既有夹具必然 422」这一连带——施工方须适配 6 个测试文件（dashboard/mistakes/reviews/review_calendar/calendar_projection/formula_fallback）改为「先建有效考点再落库模拟历史 NULL 行」。属第 28/30/33/52/54/62/64/66/70/72/74/75/78 次「必改清单漏预连带」同族。固化教训：凡新增必填校验闸，出卡必全仓 grep「哪些既有测试会因缺该字段而 422/报错」并预纳入夹具适配。另记非缺陷：产品代码面严格限于 intake.py + IntakePage.tsx（白名单内），6 额外文件全在 tests/ 夹具适配、无产品越界；test_reviews_api 因夹具重构把 `==["attempt_wrong"]` 放宽为 `in`、删 1 个 due_on 断言（合理但略降牙，核心契约仍测）。审核方自造换靶：去 `.strip()` → 空白串误报 `primary_topic_unknown` 而非 `topic_required` → `test_confirm_without_primary_topic_is_gated` 红、字节还原 diff=0（独立于施工方全删闸靶，坐实空白边界有牙）。记审核方。

66. **第 81 次审核方卡面缺陷：P8-23 出卡 DoD 漏了「窄版边界」测试要求（2026-12-08，P8-23 验收发现）**：出卡 DoD 只写 D1「次日到期集含被顺延项」等，未要求「更早逾期项不被连带顺延」的边界用例——施工方首次交付 `6af7e3a` 实现正确（过滤 `==target`），但夹具无「早于 target 的逾期项」，审核方换靶把 `==target` 放宽为 `<=target` **无任何测试变红**（空集陷阱，第 36–41 次蕴含自检同族：DoD 写了边界行为却没配能证伪该边界的断言）。退回补 D6 用例 `test_defer_day_moves_only_target_day_not_earlier_overdue`（造 target-3 逾期项 + target 当日项，断言只移当日项；变异 `==`→`<=` 现 `assert deferred==1` 变 `2==1` 红），重验缺口已闭。固化教训：凡「只处理 X、不连带 Y」的窄版边界，DoD 必须配「夹具含 Y 且断言 Y 不动」的证伪用例，否则边界代码正确但无测试守。另记非缺陷：门禁孩子可达经决策人确认追认（顺延与 /complete 同级）；补测提交仅动 test_review_calendar_api.py 实现/前端零改。记审核方。
67. **第 83 次审核方卡面缺陷：P8-43 投单块任务 A 与 DoD D1 自相矛盾（times_wrong=2 vs 1）（2026-12-08，P8-43 验收发现）**：投单块【任务】A 写「重置 `state=initial_state()`（rung=0/times_wrong=1/trailing_correct=0）后**再对该 wrong fact 走 decide**」，但 `decide()` 的答错分支是 `times_wrong=state.times_wrong+1`——若先重置成 times_wrong=1 再走 decide 答错，结果得 **times_wrong=2**，与【DoD】D1 明写的「毕业态+新错答 → state=(0,**1**,0)」直接冲突。施工方（Qoder CN）交付复核点 2 主动指出该矛盾并按 D1 正确处置：复活分支不走「重置+再 decide」两步，而是**直接 `next_state = initial_state()` 返回**（复活事件即新周期首错，与 `schedule_initial` 同口径、不重复计），得 times_wrong=1，符合 D1 与 §5「不重复计错题」。审核方蕴含自检（§8 第 36–41 次同族）漏口：写完任务 A「重置后再 decide」未顺着被调方 `decide` 的 `+1` 实码推一遍结果值，与 D1 的 (0,1,0) 纸面冲突未在出卡时自捕。固化教训：凡任务描述写「重置成 X 后再调用 Y」的复合动作，出卡前必须拿 Y 的被调实码把 X 代进去算出**最终落值**，与每条 DoD 的字面数值逐一比对，否则任务与 DoD 会指向两个不同结果、施工方只能二选一。记审核方（施工方无缺陷，处置正确）。

67. **第 82 次审核方卡面缺陷：P8-26 必改清单漏 App.tsx 路由注册连带（2026-12-08，P8-26 验收发现）**：出卡必改清单列了 `wengu-web/src/lib/nav.ts` 加入口，但漏了「新页面必须在 `App.tsx` 注册 `<Route>`」这一机械连带——只加 nav 不加 route，点进去 404。施工方发现、经决策人批准作机械连带项纳入（App.tsx +2 行 import+route），未越界。属第 28/30/33/52/54/62/64/66/70/72/74/75/78/80 次「必改清单漏预连带」同族。固化教训：凡新页面票，必改清单必须同时列 nav.ts（入口）+ App.tsx（路由注册）+ 页面文件三处，缺一即 404。另记非缺陷：nav 归属孩子组 `/coverage` 免 PIN 经决策人确认追认；per-subject covered 采用「按知识点自身学科归属」比 P8-21 未分科低估更准（决策人选 A，不强制逐字对齐），分母仍同源 grade_scope_condition。审核方自造换靶：把 coverage 学科 `derive_subject_manifest` 换硬编码 → `test_seed_coverage_tree_matches_practice_stats_and_pinned_version` 红、字节还原 diff=0（独立于施工方分母/离线两靶，坐实学科同源有牙）。记审核方。

68. **第 84 次审核方卡面缺陷：P9-3 必改清单漏新路由注册与模型导出两处必然连带（2026-12-09，P9-3 验收发现）**：P9-3 卡必改清单写了「api/ 新路由或 dashboard.py 归属（实读后报审核方）」与「models/ 新表文件」，但**漏列两处机械连带**——① 新路由必须在 `wengu-api/app/main.py` `include_router` 注册（不注册则端点 404）；② 新模型必须在 `wengu-api/app/models/__init__.py` 导出（`Base.metadata` 聚合与迁移守卫依赖，不导出则新表不进元数据）。施工方按投单包纪律**未走 AskUserQuestion 直接通道**，如实上报作机械连带项纳入（main.py +2 行、models/__init__.py +2 行），审核方验收时追认入留痕。属第 82 次同族的**后端复发形态**（那条管前端 App.tsx 路由，本条管后端 include_router + 模型导出）。固化教训：凡新端点/新模型票，必改清单必须同时列「路由文件 + `main.py` include_router + 模型文件 + `models/__init__.py` 导出」四处，缺一即 404 或迁移守卫失明；第 82 次教训只写了前端版，续写为前后端双版。另记非缺陷：首轮全量暴露 `test_migrations.py::test_p5_6_drops_orphan_photo_tables_up_down_up` 当前表数断言 24→25，属卡面「表数断言」泛指覆盖范围内（同文件已列白名单），不另计缺陷；历史固定版本用例（0028/0030/0031 的 24 断言）正确保留。记审核方。

## 8. 工程不变量（已落地，后续不得回退）

- `learning_events` 只追加，UNIQUE 幂等键，UPDATE/DELETE 触发器守卫。
- **模型只提、代码才判**（作用域 = 自造同类题）；运行时不用 `eval()`，题库核验走 AST 白名单沙箱。
- **公式题判分（P4-6）**：只接系统自造同类题考核，真实作业链路零接入；受限 LaTeX 子集纯字符串归一
  （超出抛 `UnsupportedLatex`）+ `sympy` 等值（`Eq`/`simplify` 作差，**不用 `.equals()`** 随机数值测试），
  sympify 前后双白名单、**禁 `eval`/`exec`/属性访问/下标/任意函数调用**、**不引入 antlr**；
  不可判 → 降级 `student_self` 自评并标 `formula_fallback`，**标签不进判分结论、不改掌握度/排期算法**；
  仅 LaTeX 标记触发、`【依赖图形】` 题不启用；题库 `verify` 仍走入库 AST 沙箱 `verify_sandbox.py`（不改）。
- 核对页确认是唯一转正入口；建议值与确认值分离；确认值优先、冲突不静默覆盖。
- **家长录题红线**：`answer` 只能来自卷面/答案册或家长手填，**模型不得解题生成答案**；
  缺答案拒入库；`verify` 必须过 AST 白名单沙箱（禁 `__import__`/赋值/属性访问）；
  `bank_drafts` 永不自动转正；入库固定 `unaudited=true`、`blind_verified=false`；
  家长题只进 SQLite `problem_bank`，**绝不写 seed JSON**；审核/手填端点挂 `require_parent`。
- **题库 = 只读 seed + 动态合并**：运行时题池由 seed（只读）与 `problem_bank` 中
  `status='active'` 的行合并；选题仍走 mulberry32 固定种子，`pool_ids`/题 id 变化后旧 pick
  重放必须显式失败（`BankReplayError`），不得静默换题；答案钥匙永不下发孩子区。
- **题库修订 = 编辑 + 软作废**：不物理删除、不改写历史 attempts/事件/排期；编辑不改
  `external_id` 并重跑同一套闸门；作废只翻 `status` 退出检索池；`replay` 按身份判定，
  内容修订不回溯（题仍在池视为同题）。修订/作废端点全部挂 `require_parent`。
- **家长自建 seed = 文件真源 + 装载副本**：语文/化学章级点只写
  `<data_dir>/seeds_local/topics_<学科>.json`（原子写），`knowledge_seed` 只是副本；
  固定 `source='local'` / `unaudited=true` / `blind_verified=false`；id 冲突拒绝、
  **不得覆盖上游 seed 行**；删除必须同步文件与行并解绑 `mistakes.primary_topic_id` /
  `problem_bank.topic_id`（返回计数），不改写历史 attempts/事件/排期；
  本地 seed 写端点全部挂 `require_parent`。
- **本地 seed id 永不复用**：`_id_counters.json` 记录已发放最大序号、只增不减；
  分配取 `max(计数器, 文件/DB 最大序号)+1`，先原子写计数器再落盘；删除不回退，
  计数器损坏 fail-closed；装载器/导出脚本跳过下划线开头文件。
- **加练提交幂等**：`practice_records.dedup_key = variant:{topic_id}:{seed}:{question_id}`
  + 部分唯一索引（`WHERE dedup_key IS NOT NULL`）；重复提交不新增、回看已有行并
  返回 `reused=true`，不覆盖原作答；不同 seed 视为另一组。既有 NULL 行不受影响。
- 日志/事件不落题目全文、答案、文件 URL、个人信息、密钥。
- 纯查询 GET 零模型调用；内核零模型（无 provider / SDK / 模型审计表）。
- 变式/加练只进 `practice_records`，绝不进错题本、不排复习；`/api/practice/*` 孩子区免 PIN，
  gap/无主考点只返回空提示（HTTP 200），不报错、不硬凑题。
- 不引入通用 agent 编排框架、Redis、外部 MQ、向量库、K8s；不默认 Postgres。
- Phase 0 闸门：未经用户确认的自动入库/自动排复习不实现。
- 两角色边界：孩子区免 PIN；家长区端点挂 `require_parent`；PIN 只防误入，不替代公网鉴权。
- 打卡 streak 由事实现算、**绝不入库**；不做手动签到/写库路径、积分/徽章/等级/排行榜，
  也不得用 streak 下“学习效果”结论。
- 到期队列纯查询：每日上限只截断返回并计数，**不写库、不惩罚顺延、不自动加重做**；
  `today_completed` 从事件现算，不新增易变计数列；排序（逾期 `due_date` 升序 → 今日，
  同组 `mistake_id`）稳定、同输入必同输出。
- 运行时配置只写 `<data_dir>/app-config.json`（原子写 + 进程内锁），**仓库根 `config/` 只读、
  绝不自动搬运/删除**；`app-config` 只放非密钥参数，密钥唯一入口仍是 `.env`；
  `PUT /api/config` 只收白名单三键并校验区间，非法 422 且不落盘，保存时保留在盘未知键。
- 课表/日历只做约束层：不参与选题、排序、冲突检测，不从课表生成任务；写端点挂
  `require_parent`；唯一队列影响是考试日按热配置系数放大上限。
- 番茄钟只是计时器：不规划/不排程/不自动连跑、无后台计时与通知；`pomodoro_completed`
  事件**不计入掌握度、不计入打卡 streak、不进错题本、不完成复习任务**。
- 背诵条目独立于错题链：只写 `recitation_items` / `recitation_reviews` +
  `recitation_reviewed` 事件，**绝不写 `mistakes` / `mistake_versions` / `attempts` /
  `review_schedules`、不计掌握度**；阶梯确定性（`forgot` 不倒退、从实际自评日起算），
  同日自评幂等；手填重复由 `UNIQUE(subject,prompt)` 拒绝，不做相似度猜测。

## 9. 下一步建议（按依赖与风险排序）

1. ~~**P3-3a 英语背诵（家长手填）**~~、~~**P3-3b 教材词表导入**~~、~~**P3-3c 从错题抽词**~~
   已完成（2026-11-03）：自评间隔重复（档③），零模型、不进错题本；词表 CSV/TSV 由服务端
   解析、逐行报告，不依赖 P5-4 教材包；候选从 active 英语错题现算、家长勾选才入库、
   可整批撤销。~~**P5-1a 配置持久化修复 + 家长配置端点**~~ 已完成（2026-11-04）：
   配置真源迁 `<data_dir>/app-config.json`、legacy 只读回退、`GET/PUT /api/config` + 备份纳入。
   ~~**P5-1b 首次运行向导 UI**~~ 已完成（2026-11-04）：单页 `/setup` + 未完成横幅，不采集年级、
   不做学科勾选，seed 缺席学科按 0 + `/local-seed` 引导；`setup_completed` 布尔键按字段校验。
   ~~**P1-3e 移动端投递入口**~~ 已完成（2026-11-04）：`/import` 支持粘贴整段转录 JSON 或读取
   本地 `.json`，原文直发 `POST /api/imports`、422 逐行报错；后端零改动、无迁移。
   ~~**P1-3f BOM 显式剥离**~~ 已完成（2026-11-04）：`submitRaw` 先剥 `^\uFEFF+` 再 trim，
   带/不带 BOM 同一 sha256；e2e 第 9 条；无迁移、无新依赖。
   **下一步开源分发剩余项：英文 README 已合并（PR#67 → `847bc03`）+ 发布打包（P5-5 收口票已合并 PR#61 → `0928104`：独立隐私声明
   `PRIVACY.md`、`LICENSE-data.md`、seed 快照 provenance 已就位；GitHub 侧元数据/Release 属审核方动作）**；不引入语音/ASR。
2. **P1-7b 前置回溯诊断**：`prerequisite_edges` 已装载，固定种子 `replay` 必须可重建。
3. **复习掌握度归因**：把已确认 concept 写入事实，让 mastery 不再恒 0.0。
4. **外部转录质量实测（P0-1 新口径）**：用真实已批改卷 / 空白真题跑两个模板，统计 `〔?〕` 率、
   漏题率、核对页修改率；据此迭代 `docs/templates/` 下模板版本。
5. **Phase 2 剩余**：背诵铺底已随 P3-3a 交付（独立到期端点 + 复习页入口）；作业 deadline、
   硬事件抬权重待 P3。P2-1 收窄口径、P2-2 番茄钟、P2-3 课表/日历、P2-4 两角色、P2-5 看板、
   P2-6 打卡、P2-7 打印已完成。
6. **P5-3 公网鉴权**（本地 PIN 已做，但非安全边界）；P5-2 备份 v1（导出 + 停机恢复）
   已交付，云备份/加密与清空级联仍待做，随分发需求穿插。
7. **P3-5 语文客观题并入**：前置已就位（P3-8：家长自建语文章级点 → 题库挂点 → 语文错题
   到期 `quiz` 闭环已实跑），可按模板接入字音/病句/默写；作文/阅读理解仍只走外部讲解、
   不进本。

## 10. 后续阶段工单清单（目标与当前状态）

> 这里只列目标，验收标准、依赖与禁止事项以 [`TICKETS.md`](../TICKETS.md) 为准。

### Phase 2 — 每日任务 + 收口看板

| 工单 | 目标 |
|---|---|
| P2-1 | 部分完成：到期复习/考核组织、每日上限（热配置）、今日进度与顺延提示已交付；背诵铺底随 P3-3a 以独立到期端点 + 复习页入口交付（按 `daily_recitation_limit` 截断、排在考核之后）；作业 deadline 插入、硬事件抬权重待 P3 |
| P2-2 | 已完成：番茄钟执行 + P2-2b 服务端续走/时长可设。进行中轮次存 `pomodoro_sessions`（0021），刷新/切页/换设备续走；5–120 可选默认 25，放弃不打点；完成写 `pomodoro_completed`（幂等、payload 不变、保留提前完成），看板展示今日番茄/本周专注；不计入掌握度/streak/错题本，不规划/排程/自动连跑/暂停 |
| P2-8 | 已完成（v2.7 D1）：移动端导航改左侧分组 sidebar + 窄屏 Drawer；家长组仅解锁渲染；NAV/分组/高亮抽纯函数 + 5 条 Node 单测；360/412 逐枚可达（手工浏览器 + CDP 取证）；零迁移零依赖 |
| P2-9 | 已完成（v2.7 D8）：错题本全文搜索（`q` ≤100、LIKE 通配符转义、只打当前版本）+ 掌握状态筛选（pending/consolidating/graduated，事件重放推导、不落列）；返工补历史版本设防与转义鉴别用例 |
| P2-10 | 已完成（v2.7 D8）：回收站视图（家长解锁可见、status=voided）+ 恢复入口（复用 unvoid，零新端点）；作废退出到期队列、恢复回队列有集成断言 |
| P2-3 | 已完成：课表/日历约束层。家长录入每周课表 + 日历硬事件、孩子只读同见；唯一队列规则 = 考试日放宽上限（热配置系数）；不自动排课/时间块/冲突检测/从课表生成任务 |
| P2-4 | 已完成：两角色 + 本地 PIN。孩子区免 PIN；家长区（作废/组卷/题库审核）scrypt 哈希 + 签名 cookie 解锁；不做公网账号体系 |
| P2-5 | 已完成：家长看板（观察复盘型），`GET /api/dashboard` 只读确定性统计，孩子见同一份；无模型/写路径 |
| P2-6 | 已完成：极简打卡。看板打卡卡（今日/连续/最长/累计/近 30 天日历条）；streak 从事实现算、不入库，答错也续签；无手动签到、无积分徽章，不用于学习结论 |
| P2-7 | 错题 PDF 四区块导出（原题 + 作答 + 解析 + 批注），按知识点/章节组卷 |

### Phase 3 — 内容与扩展（按 ROI）

| 工单 | 目标 |
|---|---|
| P3-1 | 已完成：家长录题（真题入库审核流水线）。外部转录 `agent_bank_transcribe_v1` → `bank_drafts` → 家长 `/bank` 逐条确认 → SQLite `problem_bank`；手填兜底；缺答案/choice 不命中/未知 topic/AST 沙箱拒/数值矛盾一律拒绝；固定 `unaudited`/`blind_verified`；迁移 0016。**模型不得生成答案**；P3-1b 已把入库题合并进运行时检索池（到期考核/手动组卷），旧记录跨池 `replay` 显式抛 `BankReplayError`；**P3-1c（已完成 2026-10-31）**：题库列表/编辑/软作废/撤销（迁移 0017），编辑重跑同一套闸门、作废只退出检索池、不物理删除且不改写历史 |
| P3-2 | 已完成：主动加练变式。错题详情按主考点从运行时题池固定种子抽题，系统题服务端判分、自评题收孩子结论；结果只写 `practice_records(kind=variant)`，不进 attempts/事件/错题本、不影响掌握度/排期/打卡，可整表清空；无题知识点只提示不硬凑；端点孩子区免 PIN。LLM 不参与出题/判分。category/错因/难度筛选未做 |
| P3-3 | 英语背诵：自评间隔重复（档③）。**P3-3a 已完成（2026-11-03）**：家长手填条目 + 记忆阶梯自评（迁移 0020），100% 确定性、不进错题本/attempts、不计掌握度；**P3-3b 已完成（2026-11-03）**：CSV/TSV 批量导入（`POST /api/recitations/import`，逐行 duplicate/error 报告，不覆盖已有行，无迁移）；**P3-3c 已完成（2026-11-03）**：从 active 英语错题现算候选词（停用词/已有条目排除、错题数降序、前 50），家长勾选后批量入库、`answer` 留空、可整批撤销；零迁移、零新依赖 |
| P3-4 | ~~听力 + 默写：默写复用批改；听力用教材音频 + TTS；不做口语 ASR~~（2026-11-20 决策轮拆三票：**P3-4 默写闭环**=卷面生成+页内勾选回录+既有二档调度，系统零判分代码、不建转录通道；**P3-4b 听写**=课程音频导出为本地文件后挂到"卷/单元"（触发条件已满足，音频落 `data_dir/audio/`、绝不进 uploads 树因 `backup.py:226` 会把 uploads 整树打包）；**P3-4c 听力理解题**=音频+题面走现有题库/组卷/judgeAnswer（触发 = 课程题目确实要录入）。TTS 出局（内核零云推理）、口语 ASR 仍禁做。详见 TICKETS P3-4 详卡） |
| P3-5 | **已合并（2026-11-21，PR#74 → main `1478476`）**：语文客观并入=题池全收 + 转录模板 v4"不进本"闸门（作文/续写/仿写/看图写话/需整篇材料的阅读理解大题不转录；独立短小题照旧）+ 闭环证据测试 3 条（语文/数学同夹具行为等价、不进本面零 mistakes 行、运行时无闸门反向锚定）；零新依赖、零迁移、seeds/data 不动。~~作文/阅读理解只讲解不入本~~ 细化口径见设计文档 §5.9 注与 §19-M 定案一。**前置已交付（P3-8）**：家长自建语文/化学章级 seed；语文默写复用 P3-4/P3-4b 卷线登记为后续票 |
| P3-6 | 信奥独立流：卡壳 → 引导 → 待重做清单；外部判题，不建判题 infra |
| P3-7 | 长期计划：覆盖型（图谱 + 掌握度）+ 积累型（streak），家长与 AI 共创 |

### Phase 4 — 基础设施演进（孩子真在用之后）

| 工单 | 状态 | 目标 |
|---|---|---|
| P4-1 | 已完成 | Tailscale 可达性 + 端口默认只绑回环；分平台接入与只读自检（2026-11-04，PR#39 → `170b5da` 已合并） |
| P4-2 | **已合并**（PR#83 → `61de803`） | Windows 原生单进程 + 单命令 `deploy-local.ps1`（免 Docker）；FastAPI 条件托管 dist 与 SPA 深链，A=5173 / B=8000，已有 dist 免 Node；自动验证 1049 passed / 69 tests、10 靶 RED→GREEN + 审核方 4 探针另证；PowerShell 人工验收已于 2026-12-01 结案（§7 第 24 条括注；第 25 条同机 Docker 端口隐患仍在） |
| P4-3 | 未开始 | 可选本地模型层：若回退模型决策，另行评审，不默认引入 |
| P4-4 | 已完成 | **后端健壮性与可观测性小修（2026-11-13，PR#51 → `cb6ab4c` 已合并，设计文档 §19-E）**：seed 装载失败显式降级（进程内状态 + 安全错误类别 `format/json/io/unknown`，`GET /api/setup/status` 增 `seed_loaded`/`seed_error`，前端 `seed_loaded===false` 红色横幅；服务不崩溃、错误明细不含题目/路径/堆栈）；迁移 0023 给 `learning_events.occurred_at` 建索引（可逆、纯加索引不碰 0008 触发器）；`save_config` 写盘改 `asyncio.to_thread`（原子写 + 文件锁语义不变）；backup-restore 补 0013/0019「逻辑可逆·数据不可回退」节。实跑 610 passed、ruff/build 绿、两次可证伪 RED→GREEN |
| P4-5 | 已完成 | **掌握度改近期窗口（2026-11-13，PR#52 → `c7511cb` 已合并，设计文档 §5.4 / §19-E）**：`recompute.mastery()` 从全历史正确率收敛为最近 `MASTERY_WINDOW_SIZE`=20 次计入作答正确率（concept 过滤 + 双来源 + 申诉去重 + `occurred_at` 稳定排序取末尾 20；样本 <`MASTERY_MIN_SAMPLE`=5 回退全历史；常量模块级不可运行时配）；修「久会近错」孩子 mastery 仍高、复习间隔反被拉长。影响 review 取最小 + dashboard 概念/曲线三处（仅 concept ≥20 条时值变，间隔可能整体缩短属预期）；`GRADUATION_STREAK`/`is_graduated`/`review_interval` 公式一字未改。实跑 618 passed、ruff 绿；零迁移零新依赖 |
| P4-6 | 已完成 | **公式题判分（2026-11-13，PR#53 → `6a4346a` 已合并，设计文档 §19-E / §5.2）**：受限 LaTeX 子集归一（`judge/latex_subset.py`，超出抛 `UnsupportedLatex`）+ `normalize.formula_equivalent` 走 `sympy` 等值（sympify 前后双白名单、禁 eval/exec/属性/下标/任意调用、`Eq`/`simplify` 不用 `.equals()`、含自由符号等式保守 `None`）；不可判降级 `student_self` 自评标 `formula_fallback`（quiz/practice/review 三面，review 抛 422 `reason=formula_fallback`；标签不进判分结论/掌握度/排期，practice 零 attempts/events）；仅 LaTeX 标记触发、`【依赖图形】` 题不启用；**不引入 antlr**、`sympy` 已声明依赖首次启用、`requirements.txt` 零变化；`judge_answer` 非公式路径与 `verify_sandbox.py` 一字未改。实跑 742 passed、ruff/build 绿、npm test 26；零迁移零新依赖。**返工只补测试与口径、实现不动**：+10 白名单承重墙单测（`nodes=[]` 变异全红/还原全绿）+1 标签惰性集成断言（mastery/到期日/结论字段与剥标签孪生一致 + mastery=0 反证）；口径=仅标记触发、`answer_kind==formula` 未实现 |

### Phase 5 — 开源分发与打包

| 工单 | 状态 | 目标 |
|---|---|---|
| P5-1 | 已完成 | **P5-1a（2026-11-04）**：配置真源迁 `<data_dir>/app-config.json` + 仓库根只读回退 + `GET/PUT /api/config`（require_parent、白名单区间、422 不写盘）+ 备份纳入；**P5-1b（2026-11-04，PR#33 → `285fba7` 已合并）**：单页 `/setup` + 未完成横幅，**不采集年级、不做学科勾选**，只展示 seed 覆盖（缺席按 0 + `/local-seed`）、设置复习/背诵上限、完成/跳过写同一 `setup_completed` 键；调 P5-1a 端点、不重启、不劫持路由 |
| P5-2 | 部分完成 | 已完成：家长区导出 `VACUUM INTO` 一致性快照 + `uploads`/`seeds_local`/未处理 `inbox` + **`app-config.json`（P5-1a 起）** 打包 + manifest（sha256/表计数/迁移版本），保留最近 10 份；`scripts/restore.ps1` 停机整库替换 + 恢复文档。未做：在线热恢复、可选加密云备份、清空级联清理 |
| P5-3 | 未开始 | 可选密码 session 鉴权（默认关）；README 醒目警告公网暴露风险 |
| P5-4 | 未开始 | 教材 seed 包机制：多教材可安装可切换（mappings 机制已有，安装 UI 未做） |
| P5-5 | 部分完成 | **已在盘上**：LICENSE（P5-5 恢复纯 MIT）/ 中文 README / CHANGELOG / `wengu-api/.env.example` / 第三方署名（`THIRD-PARTY-NOTICES.md`）/ 两法点名（README §安全与合规）。**P5-5 收口票已合并（2026-11-16，PR#61 → `0928104`）**：`LICENSE-data.md`（CC BY-NC 4.0 分层 + 快照 `d58785ce` 取证；P5-16 起换 `8b57f2e` 重取证）、`PRIVACY.md`（数据本土化 + 外部转录上云字段 + 监护人单独同意 + 离线 `/import`）、两 source 文件 provenance 键、`--upstream-commit` 探测参数、README 克隆地址/口径校正。**英文 README 已合并（PR#67 → `847bc03`）**（此前本行写"中英 README 已就位"属过实，2026-11-02 审计修正）、发布打包（仓库 description/topics 已设、首个 Release v0.7.0 已发布（2026-11-17，tag→`9bbcb6b`）（截至 2026-11-30：`v0.8.0` 已发布，tag→`afe4907`）；homepage 留空、Discussions 未做，属审核方侧 gh 动作） |
| P5-6 | 部分完成 | 交付口径与盘上一致性清理（v2.6 审计新增）。**已完成孤儿表切片**：迁移 0019 DROP `problem_extractions`/`photo_capture_items`/`photo_captures`（可逆、含备份说明、不留悬空 FK）、删 ORM 类与备份表计数，业务表 22 → 19，见 §4.18。**剩余**：Phase 5 行与 §7 表格的进一步口径复核；见 `docs/audit/pr1-24-retrospective.md` |
| P5-7 | 已完成 | **转录可选包 T1（2026-11-12，PR #49 已合）**：`transcribe/` 随仓库分发（SOP README + CONTRACT + 纯标准库 `validate.py` + 契约镜像 + 通用 Skill + 13 条脱敏 fixtures）；不进 requirements/镜像/CI 主链依赖。包内修复：GBK 控制台编码、selfcheck 增 portable Skill 校验、2 处 UP038。三方字段对齐留 P5-8 |
| P5-8 | 已完成 | **转录契约收口 T2（2026-11-13，PR#50 → `30785d0` 已合并）**：契约 `fields` 补 `correction_notes:500`→10 键与后端一致、`template.version`→2、`status`→active；模板保持 v2（只补施工方口径、未改模型指令/schema_fields，故不升 v3）；`verify` 声明题库专用（`bank_only_fields`），selfcheck 按「契约字段−bank_only==模板 schema_fields」显式判定 + 模板 id 断言 + 回归目录存在检查；模板/旧 Skill 回归目录改指 `transcribe/evals/`、旧 Skill 存档迁移并删本机绝对路径；后端新增行为锚定测试消费同一批 fixtures（可证伪）；CI 增独立 transcribe job（不装额外包）。实跑 selfcheck 18 OK/0 DRIFT/0 WARN、evals 13/13、全量 602 passed、ruff/build 绿 |

## 11. 维护约定

- 每完成一张工单：更新 `CHANGELOG.md`（交付、实测、残留风险）+ `README.md` 当前进度 + 本文件的工单状态与验证数字。
- 本文件只保留**当前快照**，不逐提交追加历史；历史看 `CHANGELOG.md` 与 `git log`。
- 任何"自动入库/自动排复习"相关开工前，先核对 Phase 0 闸门与 `AGENTS.md` §2。
