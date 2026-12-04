// P8-6：清空练习记录链路自 RecordsPage 整体迁移至 ParentPage。
// 本文件同时钉两侧：RecordsPage 零残留 + ParentPage 三件套与门控（沿用 P8-5 折入补强断言形态）。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("RecordsPage 回归纯展示：clearPractice/清空练习记录/clearOpen 零命中", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.ok(!src.includes("clearPractice"), "RecordsPage 残留 clearPractice 调用");
  assert.ok(!src.includes("清空练习记录"), "RecordsPage 残留清空按钮/弹窗文案");
  assert.ok(!src.includes("clearOpen"), "RecordsPage 残留弹窗状态");
  assert.ok(!src.includes("useParentSession"), "RecordsPage 不再需要家长会话门控");
});

test("ParentPage 清空链路三件套齐 + unlocked 门控 + 反反转（P8-5 补强形态）", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.match(src, /clearPractice/);
  assert.match(src, /清空练习记录/);
  assert.match(src, /clearOpen/);
  assert.match(src, /const \{ unlocked \} = useParentSession\(\)/);
  // 2026-12-03 审核方折入补强：原 `indexOf(a) < indexOf(b)` 在 a 缺失（-1）时恒真，
  // 门控被反转成 `{!unlocked && (` 也抓不住——补存在性断言 + 反反转断言。
  const gate = src.indexOf("{unlocked && (");
  assert.ok(gate >= 0, "unlocked 门控必须存在");
  assert.ok(gate < src.indexOf("清空练习记录"));
  assert.ok(!src.includes("{!unlocked && ("), "门控条件不得被反转");
  // DoD6：未解锁显示"需家长解锁"提示，且提示在操作区门控之前（锁定分支不渲染操作区）。
  const hint = src.indexOf("需家长解锁");
  assert.ok(hint >= 0, "未解锁提示必须存在");
  assert.ok(hint < gate, "未解锁提示必须先于操作区门控");
});

test("/parent 路由已注册且指向 ParentPage（DoD6 静态）", () => {
  const src = read("src/App.tsx");
  assert.ok(
    src.includes('import ParentPage from "./pages/ParentPage";'),
    "App.tsx 缺 ParentPage 导入",
  );
  assert.ok(
    src.includes('<Route path="parent" element={<ParentPage />} />'),
    "App.tsx 缺 /parent 路由",
  );
});
