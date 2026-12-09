// P8-13 家长区（ParentPage）静态守卫：三区承载（背诵维护/默写卷/清空）+ unlocked 门控
// + 维护功能全部落地（P8-12 列表规范随迁）+ 不得两处重复。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("三区 + unlocked 门控：背诵维护/默写卷/练习记录清理均在 {unlocked && ( 内（禁取反）", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.match(src, /const \{ unlocked \} = useParentSession\(\)/);
  const gate = src.indexOf("{unlocked && (");
  assert.ok(gate >= 0, "unlocked 门控必须存在");
  assert.ok(src.includes("{!unlocked && (") === false, "门控条件不得被反转");
  // 三区标题都在门控之后（锁定分支不渲染维护操作区；用标题字面避开描述句同名）。
  for (const zone of [
    "<Text fw={600}>背诵维护</Text>",
    "<Text fw={600}>默写卷</Text>",
    "<Text fw={600}>练习记录清理</Text>",
  ]) {
    const idx = src.indexOf(zone);
    assert.ok(idx >= 0, `缺分区标题：${zone}`);
    assert.ok(idx > gate, `分区「${zone}」不在 unlocked 门控内`);
  }
});

test("维护功能迁入完整（P8-13 DoD2：addItem/runImport/候选/组卷/回录全在）", () => {
  const src = read("src/pages/ParentPage.tsx");
  // 断言函数定义形态（调用点同名会掩蔽「函数被删」——子串陷阱）。
  for (const symbol of [
    "async function addItem(",
    "async function runImport(",
    "async function addSelectedCandidates(",
    "async function generateSheet(",
    "async function submitRecording(",
    "async function toggleStatus(",
    "createDictationSheet(",
    "recordDictationResults(",
  ]) {
    assert.ok(src.includes(symbol), `ParentPage 缺维护实现：${symbol}`);
  }
});

test("迁入后列表规范（P8-12 随迁）：PAGE_SIZE=20 + Pagination + 学科复用 useSubjects", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.match(src, /const PAGE_SIZE = 20;/);
  assert.match(src, /<Pagination[\s>]/);
  assert.ok(src.includes("limit: PAGE_SIZE,"));
  assert.ok(src.includes("setItemsOffset((page - 1) * PAGE_SIZE)"));
  assert.ok(src.includes("const subjects = useSubjects();"));
  // P8-36：条目表改学科 tab（Tabs 由 useSubjects 派生），默写卷区仍一个 Select。
  assert.ok(src.includes("<Tabs"), "条目表必须按学科分 tab");
  assert.ok(src.includes("subjects.map((name) => ("), "tab 必须由 useSubjects 派生");
  assert.equal(
    (src.match(/data={subjects\.map\(/g) ?? []).length,
    1,
    "默写卷区学科筛选仍从 useSubjects 派生",
  );
  // sheets 学科贯通
  assert.ok(src.includes("sheetsSubject ?? undefined"));
});

test("已选态 + 空态双态随迁：selectedWords/清空勾选 + 四空态文案", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.ok(src.includes("selectedWords"));
  assert.ok(src.includes("入库选中的 {selectedWords.length} 个词"));
  assert.match(
    src,
    /onClick=\{\(\) => setSelectedWords\(\[\]\)\}[\s\S]{0,160}清空勾选/,
    "候选词区「清空勾选」不得被删",
  );
  for (const text of [
    "没有匹配的背诵条目",
    "还没有背诵条目",
    "没有匹配的默写卷",
    "还没有待回录的默写卷",
  ]) {
    assert.ok(src.includes(text), `缺空态文案：${text}`);
  }
});

test("维护功能不得两处重复（ParentPage 有、RecitationsPage 无）", () => {
  const parent = read("src/pages/ParentPage.tsx");
  const child = read("src/pages/RecitationsPage.tsx");
  assert.ok(
    parent.includes("async function addSelectedCandidates("),
    "家长页必须承接抽词入库",
  );
  assert.ok(
    !child.includes("addSelectedCandidates"),
    "孩子页不得残留抽词入库（两处重复）",
  );
});
test("P8-30：ParentPage 导入学科改吃 API 派生标记（无硬编码）", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.ok(src.includes('useEligibleSubjects("vocab_import")'));
  assert.ok(src.includes("data={importSubjects}"));
  assert.ok(!/const IMPORT_SUBJECTS = /.test(src));
});


test("P8-36：背诵维护 kind/context 透传 + 形态列", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.ok(src.includes("KIND_OPTIONS"));
  assert.ok(src.includes("setItemKind"));
  assert.ok(src.includes("setItemContext"));
  assert.ok(src.includes("kind: itemKind,"));
  assert.ok(src.includes("context: itemContext.trim() || null,"));
  assert.ok(src.includes("<Table.Th>形态</Table.Th>"));
  assert.ok(src.includes('label="形态（可选）"'));
  assert.ok(src.includes('label="例句 / 上下文（可选）"'));
});


test("P8-37：单词多义提示（一词一条；「；」分隔）", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.ok(src.includes("一词一条；多义用「；」分隔"));
  assert.ok(src.includes("放弃；抛弃"));
});

test("P9-3：周报区在 unlocked 门控内，粘贴只传 week_start+narrative（来源固定 ai）", () => {
  const src = read("src/pages/ParentPage.tsx");
  const gate = src.indexOf("{unlocked && (");
  const zone = src.indexOf("<Text fw={600}>每周周报（家长只读展示）</Text>");
  assert.ok(zone > gate, "周报区必须在 unlocked 门控内");
  assert.ok(src.includes("await createParentReport({"));
  assert.ok(src.includes("week_start: weekStart,"));
  assert.ok(src.includes("narrative: narrative.trim(),"));
  assert.ok(!src.includes("source: \"student\""), "来源不得由客户端改写");
  assert.ok(src.includes("getParentReports()"));
});

test("P9-3：叙述纯文本渲染（Text 组件，无 dangerouslySetInnerHTML）", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.ok(!src.includes("dangerouslySetInnerHTML"), "周报叙述不得注入 HTML");
  assert.ok(src.includes("whiteSpace: \"pre-wrap\""), "叙述保留换行用 pre-wrap");
  assert.ok(src.includes("{item.narrative}"));
});

test("P9-3：端点接线 GET/POST /api/parent/reports", () => {
  const src = read("src/api/endpoints.ts");
  const getStart = src.indexOf("export function getParentReports");
  assert.ok(getStart >= 0, "缺 getParentReports");
  const getEnd = src.indexOf("export function", getStart + 1);
  assert.ok(src.slice(getStart, getEnd).includes('"/api/parent/reports"'));
  const postStart = src.indexOf("export function createParentReport");
  assert.ok(postStart >= 0, "缺 createParentReport");
  const postEnd = src.indexOf("export function", postStart + 1);
  const postBody = src.slice(postStart, postEnd);
  assert.ok(postBody.includes('"/api/parent/reports", "POST"'));
  assert.ok(postBody.includes("week_start: string;"));
  assert.ok(!postBody.includes("source"), "请求体不得带 source");
});
