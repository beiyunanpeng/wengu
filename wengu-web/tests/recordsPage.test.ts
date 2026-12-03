import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("RecordsPage 清空练习记录按钮与确认弹窗受 unlocked 门控（P8-5 过渡态）", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.match(src, /useParentSession/);
  assert.match(src, /const \{ unlocked \} = useParentSession\(\)/);
  // 清空按钮与确认弹窗都在 {unlocked && ...} 内（未解锁不渲染）。
  // 2026-12-03 审核方折入补强：原 `indexOf(a) < indexOf(b)` 在 a 缺失（-1）时恒真，
  // 门控被反转成 `{!unlocked && (` 也抓不住——补存在性断言 + 反反转断言。
  const gate = src.indexOf("{unlocked && (");
  assert.ok(gate >= 0, "unlocked 门控必须存在");
  assert.ok(gate < src.indexOf("清空练习记录"));
  assert.ok(!src.includes("{!unlocked && ("), "门控条件不得被反转");
});
