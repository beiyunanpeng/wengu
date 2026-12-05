// P8-12 背诵列表（P1/RecitationsPage）静态守卫：到期复习卡片流保留（A 形态）/ 条目表 20 分页 /
// 学科复用 useSubjects / sheets 学科筛选 / 已选态沿用 / 空态双态。
// 卡片流观感与大字档叠加不写自动靶——见卡面截图人工验收。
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
  // 结构断言：自评按钮必须绑定 mark(..., "remembered"/"forgot") 并渲染对应文案
  //（说明文案里也有「没记住」，纯全文匹配会失去特异性）。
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

test("背诵条目表分页：PAGE_SIZE = 20 字面 + Pagination + limit/offset（禁 limit200 一次取）", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.match(src, /const PAGE_SIZE = 20;/);
  assert.match(src, /<Pagination[\s>]/);
  assert.ok(src.includes("limit: PAGE_SIZE,"));
  assert.ok(src.includes("offset: itemsOffset,"));
  assert.ok(src.includes("setItemsOffset((page - 1) * PAGE_SIZE)"));
});

test("学科复用 useSubjects：条目表与 sheets 区筛选同源（禁另建学科清单）", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.equal(
    (src.match(/data={subjects\.map\(/g) ?? []).length,
    2,
    "条目表与默写卷区两处筛选必须都从 useSubjects 派生",
  );
  assert.ok(src.includes('label="按学科筛选"'));
});

test("sheets 学科贯通：listDictationSheets 传 subject + 页面绑定", () => {
  const endpoints = read("src/api/endpoints.ts");
  const fnStart = endpoints.indexOf("export function listDictationSheets");
  assert.ok(fnStart >= 0, "缺 listDictationSheets");
  const fnEnd = endpoints.indexOf("export function", fnStart + 1);
  const body = endpoints.slice(fnStart, fnEnd);
  assert.ok(body.includes('params.set("subject", subject)'), "未传 subject");
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(
    src.includes('listDictationSheets(\n        "open",\n        sheetsSubject ?? undefined,\n      )'),
    "loadSheets 未绑定学科筛选",
  );
});

test("已选态沿用：selectedWords + 「入库选中的 N 个词」+ 与其绑定的「清空勾选」保留", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  assert.ok(src.includes("selectedWords"));
  assert.ok(src.includes("入库选中的 {selectedWords.length} 个词"));
  // 「清空勾选」有两处（候选词区与组卷区）；已选态清空必须落在候选词区（绑定 setSelectedWords）。
  assert.match(
    src,
    /onClick=\{\(\) => setSelectedWords\(\[\]\)\}[\s\S]{0,160}清空勾选/,
    "候选词区「清空勾选」不得被删",
  );
});

test("空态双态：条目表与 sheets 区各有「没有匹配的…」/「还没有…」", () => {
  const src = read("src/pages/RecitationsPage.tsx");
  for (const text of [
    "没有匹配的背诵条目",
    "还没有背诵条目",
    "没有匹配的默写卷",
    "还没有待回录的默写卷",
  ]) {
    assert.ok(src.includes(text), `缺空态文案：${text}`);
  }
});