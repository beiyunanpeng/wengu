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
  // 清空按钮与确认弹窗都在 {unlocked && ...} 内（未解锁不渲染）
  assert.match(src, /清空练习记录/);
  assert.ok(src.indexOf("{unlocked && (") < src.indexOf("清空练习记录"));
});
