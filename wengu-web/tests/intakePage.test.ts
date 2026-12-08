// P8-10 核对列表（M2/IntakePage）静态守卫：A 双层（表格队列 + 展开三列回显）/ 20 分页 /
// subject·q 贯通 / 空态双态。展开回显观感不写自动靶——见卡面截图人工验收。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("LIST_COLUMNS 列头字面集合与行单元格一致（表头由集合派生）", () => {
  const src = read("src/pages/IntakePage.tsx");
  const columns = src.match(/const LIST_COLUMNS = \[([\s\S]*?)\] as const;/);
  assert.ok(columns, "缺 LIST_COLUMNS 定义");
  const names = [...columns[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(names, [
    "草稿",
    "途径",
    "状态",
    "学科",
    "题目（卷面原文）",
    "时间",
    "出处",
    "操作",
  ]);
  assert.ok(
    src.includes("{LIST_COLUMNS.map((column) => ("),
    "表头必须由 LIST_COLUMNS 派生",
  );
  // 行单元格（不含展开行 colSpan 单元格）数 == 列头数：增删列头而单元格不跟随即红。
  assert.equal((src.match(/<Table\.Td(?:\s+style=\{STICKY_OPERATION\})?>/g) ?? []).length, names.length);
  assert.ok(src.includes("排序键：草稿 id 倒序"), "缺排序键声明");
});

test("A 双层核心：展开后仍渲染 题目｜错答｜正答 三列并排回显（核对功能不得丢）", () => {
  const src = read("src/pages/IntakePage.tsx");
  assert.ok(src.includes('label="题目（卷面原文）"'));
  assert.ok(src.includes('label="错答（被红笔判错）"'));
  assert.ok(src.includes('label="正答（卷面订正）"'));
  assert.equal(
    (src.match(/span=\{\{ base: 12, md: 4 \}\}/g) ?? []).length,
    3,
    "三列并排回显必须恰三列",
  );
  // 展开机制：行点击/展开按钮切换 + 展开行内渲染 DraftCard。
  assert.ok(src.includes("setExpandedId("));
  assert.ok(src.includes("展开核对"));
  assert.ok(src.includes("收起核对"));
  assert.ok(src.includes("<DraftCard"));
});

test("分页：PAGE_SIZE = 20 字面 + Pagination + limit/offset（现状无、本票补）", () => {
  const src = read("src/pages/IntakePage.tsx");
  assert.match(src, /const PAGE_SIZE = 20;/);
  assert.match(src, /<Pagination[\s>]/);
  assert.ok(src.includes("limit: PAGE_SIZE,"));
  assert.ok(src.includes("setOffset((page - 1) * PAGE_SIZE)"));
});

test("学科/关键词贯通：IntakeDraftFilters + listIntakeDrafts 函数体内传参 + 页面绑定", () => {
  const endpoints = read("src/api/endpoints.ts");
  assert.match(
    endpoints,
    /interface IntakeDraftFilters \{[\s\S]*?subject\?: string;[\s\S]*?q\?: string;[\s\S]*?\}/,
  );
  const fnStart = endpoints.indexOf("export function listIntakeDrafts");
  assert.ok(fnStart >= 0, "缺 listIntakeDrafts");
  const fnEnd = endpoints.indexOf("export function", fnStart + 1);
  const body = endpoints.slice(fnStart, fnEnd);
  assert.ok(body.includes('params.set("subject", filters.subject)'), "未传 subject");
  assert.ok(body.includes('params.set("q", filters.q)'), "未传 q");
  const src = read("src/pages/IntakePage.tsx");
  assert.ok(src.includes('label="学科"'));
  assert.ok(src.includes('label="题目关键词"'));
  assert.ok(src.includes("subject: subject ?? undefined,"));
  assert.ok(src.includes("q: q || undefined,"));
  assert.ok(src.includes("setQ(qInput.trim())"));
});

test("空态双态：有筛选/搜索 → 没有匹配的草稿；无 → 还没有待核对草稿", () => {
  const src = read("src/pages/IntakePage.tsx");
  assert.ok(src.includes("没有匹配的草稿"));
  assert.ok(src.includes("还没有草稿"));
  assert.ok(src.includes("hasFilter ? ("));
});

test("P8-34：错题入库统一页（标题/两入口 tab/途径与状态列/日期筛选）", () => {
  const src = read("src/pages/IntakePage.tsx");
  assert.ok(src.includes('<Title order={2}>错题入库</Title>'));
  assert.ok(src.includes("批量导入") && src.includes("家长手填"));
  assert.ok(src.includes("<Tabs") && src.includes("<Tabs.Tab"));
  assert.ok(src.includes('<ImportPage section="batch" />'));
  assert.ok(src.includes('<ImportPage section="manual" />'));
  assert.ok(src.includes("entry_kind: entryKind ?? undefined,"));
  assert.ok(src.includes("created_from: createdFrom || undefined,"));
  assert.ok(src.includes("created_to: createdTo || undefined,"));
  assert.ok(src.includes('label="状态"') && src.includes('label="途径"'));
  // 状态徽标映射：未核对=draft / 已核对=promoted
  assert.ok(src.includes('draft.status === "promoted" ? "已核对" : "未核对"'));
  assert.ok(src.includes('draft.entry_kind === "manual" ? "录入" : "导入"'));
  assert.ok(src.includes("status: statusFilter,"));
});

test("P8-34：/import 旧路由重定向 + 手填 API 带 entry_kind=manual", () => {
  const app = read("src/App.tsx");
  assert.ok(
    app.includes('element={<Navigate to="/intake" replace />}'),
    "/import 必须重定向统一页",
  );
  const endpoints = read("src/api/endpoints.ts");
  assert.ok(endpoints.includes('"/api/imports?entry_kind=manual"'));
  assert.ok(endpoints.includes('params.set("created_from", filters.created_from)'));
});

test("P8-34：不留旧双菜单 feature flag（D16 同族）", () => {
  for (const rel of [
    "src/pages/IntakePage.tsx",
    "src/lib/nav.ts",
    "src/App.tsx",
  ]) {
    const src = read(rel);
    for (const token of ["feature_flag", "FEATURE_FLAG", "INTAKE_UNIFIED", "use_legacy"]) {
      assert.ok(!src.includes(token), `${rel}: ${token}`);
    }
  }
});


test("P8-35：ImportPage 按 section 拆分（批量=提示词+粘贴+监听；手填=原表单）", () => {
  const src = read("src/pages/ImportPage.tsx");
  assert.ok(src.includes('section?: "batch" | "manual"'));
  assert.ok(src.includes("const showBatch = section !== \"manual\";"));
  assert.ok(src.includes("const showManual = section !== \"batch\";"));
  assert.ok(src.includes("<TranscribeHelpCard />"), "批量 tab 必须含说明/提示词");
  assert.ok(src.includes('label="学科"'));
  assert.ok(src.includes('label="题目（卷面原文）"') || src.includes('label="题目"'));
  // 手填行为面锚点保持不变（字段/提交函数）
  assert.ok(src.includes("async function handleSubmit()"));
  assert.ok(src.includes("importTranscribe(["));
});


test("P8-39：主考点必填禁用 + suggested_topic 预填 + 概念默认预选（软引导）", () => {
  const src = read("src/pages/IntakePage.tsx");
  // 主考点硬必填：未选即进 blockingReason，确认按钮沿用 disabled={!!blockingReason}
  assert.ok(src.includes('"必须先选择主考点才能确认入本"'));
  assert.ok(src.includes("主考点 primary_topic_id（必填，决定同类题考核）"));
  assert.ok(src.includes("const blockingReason = !topicId"));
  assert.ok(src.includes("disabled={Boolean(blockingReason) || result !== null}"));
  // 转录建议命中时预填主考点
  assert.ok(src.includes("useState<string | null>(\n    draft.suggestion.topic_id,\n  )"));
  // 选定考点后加载细标签并默认全选建议项；家长可清空，不阻断
  assert.ok(src.includes("setConceptIds(response.items.map((concept) => concept.id))"));
  assert.ok(src.includes("该主考点下暂无细标签：可留空入本"));
});
