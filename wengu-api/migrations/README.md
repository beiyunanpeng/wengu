# Alembic 迁移

- 位置：`wengu-api/migrations/versions/`，`alembic.ini` 在 `wengu-api/`。
- 数据库地址由 `WENGU_DB_PATH` 推导（默认 `wengu-api/data/wengu.db`）；迁移走同步 SQLite 连接，应用走 `sqlite+aiosqlite`，两边是同一个文件。
- SQLite 改表必须依赖 `render_as_batch=True`（已在 `env.py` 打开）。
- 迁移须**可重入**：每个 revision 的 `upgrade()` / `downgrade()` 都能重复执行而不报错；破坏性迁移必须附备份/回退说明。
- 改表流程：`make migrate M="描述"` 生成 → 人工审阅 → `make upgrade` → `make migration-test` → 提交 migration 文件。
- 初始 revision `0001_initial_empty` 只建立 `alembic_version`，不含业务表；P1-1 在其后追加。

备份：升级前复制 `wengu-api/data/wengu.db` 到仓库外（`make upgrade` 不自动备份）。
回退：`cd wengu-api && venv/Scripts/alembic downgrade -1`（或 `base`），恢复备份文件。
- `0011_v25_intake_and_quiz`（v2.5 导入与考核）：只增 `attempts.source` /
  `attempts.problem_bank_id` / `mistakes.primary_topic_id` 三列与两个索引，回退
  `downgrade -1` 只删这些列与索引，不清业务数据。
- `0018_practice_dedup`（P3-2d 加练幂等）：给 `practice_records` 补
  `topic_id` / `seed` / `dedup_key` 三列 + 部分唯一索引
  `uq_practice_records_dedup_key`（`WHERE dedup_key IS NOT NULL`）。升级只补缺失列/索引，
  既有行三列保持 NULL、可继续回看；降级 `downgrade -1` 删索引与三列，**业务行保留**，
  但已写入的幂等键/分组信息随列丢失——需要保留时先复制 `wengu.db` 到仓库外。
  up/down/up 已实测可重入（`tests/integration/test_migrations.py` 覆盖）。
- `0019_drop_orphan_photo_tables`（P5-6 孤儿表退役）：按"先子后父"一次 DROP
  `problem_extractions` / `photo_capture_items` / `photo_captures` 三表及其显式索引
  （v2.5 后业务代码零读写；前者的两个 FK 指向后两表，只删父表会留下永久悬空外键）。
  **升级前必须先备份**：优先在家长区「备份」页导出（`POST /api/backup/export`，
  `VACUUM INTO` 一致性快照），或复制 `wengu-api/data/wengu.db` 到仓库外。
  降级 `downgrade -1` 按 0004/0005/0006 原定义重建三张空表（列/UNIQUE/FK/级联/索引齐全），
  **不承诺找回历史照片/切图/提取数据**；`uploads/` 里的旧文件不动。
  up/down/up 已实测可重入（`tests/integration/test_migrations.py` 覆盖）。
- `0026_recitation_source`（P6-2 背诵条目来源标记）：给 `recitation_items` 加
  `source TEXT NOT NULL DEFAULT 'manual'` + `ck_recitation_items_source`
  （`source IN ('seed','manual','candidate')`）；SQLite 加 CHECK 走
  `batch_alter_table(recreate="always")` 反射重建，既有 CHECK/UNIQUE 与
  `recitation_reviews` 两条 FK（CASCADE/RESTRICT）原样保留，既有行自动回填 `manual`。
  `source` 不进任何唯一键。升级前复制 `wengu-api/data/wengu.db` 到仓库外；
  降级 `downgrade -1` 删该列与该 CHECK，**既有行其余字段内容零变化**，
  但 source 标记随列丢失、不可找回——需要保留时先备份。
  up/down/up 与 stamp 重跑幂等已实测（`tests/integration/test_migrations.py` 覆盖）。
- `0027_papers`（P8-22 套卷持久实体）：新增 `papers` 表（id + name/subject/topic_id/seed/
  count/status/published_at），**不存题面、不存完成计数**；topic_id 引用 knowledge_seed
  `ON DELETE SET NULL`。表数 23→24。降级 `downgrade -1` 只 drop `papers`，learning_events
  里的 `paper_completed` 历史事实保留可审计。
- `0028_timetable_term_range`（P8-19 课表学期区间）：`timetable_slots` 加
  `date_start`/`date_end`（NOT NULL）、period CHECK 1–12→1–16、UNIQUE 改
  (weekday, period, date_start)；SQLite 两趟 `batch_alter_table(recreate="always")`
  （第一趟加列带哨兵默认 1970-01-01 并换约束，第二趟去默认对齐模型 DDL）。不新增表。
  降级回旧列/旧约束，既有行 weekday/period/subject/note 保留；跨学期同节已并存时
  回退会与旧 UNIQUE 冲突，需先删重复行。
- `0029_import_entry_kind`（P8-34 错题入库途径）：`import_batches` 加 `entry_kind TEXT NULL`
  （'agent'|'manual'；NULL 历史行按 agent 解释），只加列、不新增表、无 CHECK（应用层校验）。
  降级只删该列，业务数据零变化但途径标记丢失。
  up/down/up 已实测（`tests/integration/test_migrations.py` 覆盖）。
- `0030_recitation_kind_context`（P8-36 背诵分科形态）：`recitation_items` 加
  `kind TEXT NULL`（word/phrase/passage/formula/concept，应用层白名单校验；NULL=未分类，
  旧行不回填）与 `context TEXT NULL`（可选例句，纯展示）。只加列、不新增表、无 CHECK。
  降级只删两列，条目与复习事实零变化，但形态/例句标记丢失。
  up/down/up 已实测（`tests/integration/test_migrations.py` 覆盖）。
