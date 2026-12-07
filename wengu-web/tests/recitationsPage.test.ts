// P8-13 背诵页（P1/RecitationsPage）静态守卫：孩子页**只留今日复习自评**，
// 维护类函数不得残留（迁至 ParentPage）；A 形态护栏（卡片流 + 记得/没记住）仍在。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("A 形态护栏：到期复习保留卡片流 + 「记得 / 没记住」自评按钮存在（禁表格化）", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(src.includes("due?.items.map("), "到期复习必须保留卡片流渲染");
  assert.match(
    src,
    /mark\(entry\.item\.id, "remembered"\)[\s\S]{0,200}记得/,
    "缺「记得」自评按钮",
  );
  assert.match(
    src,
    /mark\(entry\.item\.id, "forgot"\)[\s\S]{0,200}没记住/,
    "缺「没记住」自评按钮",
  );
  assert.ok(src.includes("reviewRecitation("), "自评必须走 reviewRecitation");
});

test("维护功能不得残留孩子页（P8-13 迁移完整性：RecitationsPage 零命中）", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  for (const symbol of [
    "addItem",
    "runImport",
    "addSelectedCandidates",
    "generateSheet",
    "submitRecording",
    "toggleStatus",
    "loadSheets",
    "listDictationSheets",
  ]) {
    assert.ok(!src.includes(symbol), `RecitationsPage 残留维护函数：${symbol}`);
  }
  // 维护类 UI 文案也不得残留在孩子页。
  for (const text of ["批量导入", "从错题抽词", "生成默写卷", "入库选中的"]) {
    assert.ok(!src.includes(text), `RecitationsPage 残留维护 UI：${text}`);
  }
});
test("P8-32：到期复习学科筛选（useSubjects Select → getDueRecitations 传 subject）", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(src.includes('import { useSubjects } from "../lib/useSubjects";'));
  assert.ok(src.includes("const subjects = useSubjects();"));
  // P8-36：选择器升级为学科 tab（仍纯筛选、仍走 useSubjects）。
  assert.ok(src.includes("<Tabs"));
  assert.ok(src.includes("subjects.map((name) => ("));
  assert.ok(
    src.includes("getDueRecitations(today, dueSubject ?? undefined)"),
    "到期请求未接线筛选学科",
  );
  assert.ok(src.includes("}, [dueSubject]);"), "学科变化必须触发重取");
  const endpoints = read("src/api/endpoints.ts");
  const start = endpoints.indexOf("export function getDueRecitations");
  const end = endpoints.indexOf("export function", start + 1);
  const body = endpoints.slice(start, end);
  assert.ok(body.includes('params.set("subject", subject)'), "endpoints 未拼 subject");
});


test("P8-36：孩子到期复习按学科分 tab + kind 形态标签", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(src.includes("<Tabs"), "缺分科 tab");
  assert.ok(src.includes('value={dueSubject ?? "all"}'));
  assert.ok(src.includes("subjects.map((name) => ("));
  assert.ok(src.includes("KIND_LABELS"));
  assert.ok(src.includes("entry.item.kind"));
  assert.ok(src.includes("例句：{entry.item.context}"));
  assert.ok(src.includes('"看公式"') && src.includes('"看定义"'));
});


test("P8-37：英语卡片双向（复习屏幕）+ 打印卷无 answer", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(src.includes("SegmentedControl"));
  assert.ok(src.includes('label: "看英默中"') && src.includes('label: "看中默英"'));
  assert.ok(src.includes("directionFront("));
  assert.ok(src.includes("directionBack("));
  assert.ok(src.includes("只影响屏幕复习，不影响默写打印卷"));
  const print = read("src/pages/PrintDictationSheetPage.tsx");
  assert.ok(!print.includes("answer"), "打印卷不得引入 answer");
});
