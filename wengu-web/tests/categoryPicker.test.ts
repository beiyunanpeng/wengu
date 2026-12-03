import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

// 每个 CategoryPicker 实例是自闭合 `<CategoryPicker ... />`，非贪婪取到第一个 `/>`。
function categoryPickerStats(src: string): { total: number; withSubject: number } {
  const blocks = src.match(/<CategoryPicker[\s\S]*?\/>/g) ?? [];
  return {
    total: blocks.length,
    withSubject: blocks.filter((block) => /subject=/.test(block)).length,
  };
}

test("CategoryPicker 把 subject 透传给 searchTopics 第三参", () => {
  const src = readSrc("src/components/CategoryPicker.tsx");
  assert.match(src, /searchTopics\(query, limit, subject\)/);
});

test("CategoryPicker limit 默认 50（收窄默认集）", () => {
  const src = readSrc("src/components/CategoryPicker.tsx");
  assert.match(src, /limit = 50/);
});

test("CategoryPicker 空态文案按有无关键词双态", () => {
  const src = readSrc("src/components/CategoryPicker.tsx");
  assert.match(src, /nothingFoundMessage=\{query \? "没有匹配的知识点" : "该学科暂无知识点"\}/);
});

test("接线普查：4 文件 8 实例恰 5 处透传 subject", () => {
  let total = 0;
  let withSubject = 0;
  for (const file of [
    "BankPage.tsx",
    "IntakePage.tsx",
    "MistakeDetailPage.tsx",
    "MistakesPage.tsx",
  ]) {
    const stats = categoryPickerStats(readSrc(`src/pages/${file}`));
    total += stats.total;
    withSubject += stats.withSubject;
  }
  assert.equal(total, 8);
  assert.equal(withSubject, 5);
});

test("MistakesPage 不传 subject 且注释指回 P8-17", () => {
  const src = readSrc("src/pages/MistakesPage.tsx");
  assert.equal(categoryPickerStats(src).withSubject, 0);
  assert.match(src, /P8-17/);
});
