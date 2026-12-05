// P8-14 静态守卫：操作列 sticky（D10=A 只操作区）+ 番茄钟全局浮层（D11=A 挂 AppLayout）。
// sticky × 大字档挤压观感不写自动靶——人工验收（D10=A 明示）。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("操作列 sticky 覆盖全部已表格化列表页（只操作区，非整条头部）", () => {
  const pages: Array<[string, number]> = [
    ["src/pages/BankPage.tsx", 2],
    ["src/pages/MistakesPage.tsx", 2],
    ["src/pages/RecordsPage.tsx", 3],
    ["src/pages/IntakePage.tsx", 2],
    ["src/pages/ParentPage.tsx", 3],
  ];
  for (const [file, minRefs] of pages) {
    const src = read(file);
    assert.ok(
      src.includes('position: "sticky"'),
      `${file} 缺操作列 sticky`,
    );
    assert.ok(src.includes("right: 0"), `${file} sticky 未贴右边`);
    // STICKY_OPERATION 定义 + 各表 Th/Td 引用。
    assert.ok(
      (src.match(/STICKY_OPERATION/g) ?? []).length >= minRefs,
      `${file} sticky 应用处数不足`,
    );
    // 整条头部不得 sticky（D10=A 只操作区）。
    assert.ok(
      !src.includes("<Table.Thead style="),
      `${file} 出现整条头部 sticky（违 D10=A）`,
    );
  }
});

test("番茄钟全局浮层：AppLayout 挂载 + ReviewPage 不再局部挂载", () => {
  const layout = read("src/components/AppLayout.tsx");
  assert.ok(
    layout.includes('import PomodoroTimer from "./PomodoroTimer";'),
    "AppLayout 缺 PomodoroTimer 导入",
  );
  assert.ok(layout.includes("<PomodoroTimer />"), "AppLayout 未挂载番茄钟");
  assert.ok(layout.includes("<Affix"), "全局番茄钟需浮层（Affix）");
  const review = read("src/pages/ReviewPage.tsx");
  assert.ok(
    !review.includes("PomodoroTimer"),
    "ReviewPage 仍残留局部挂载（两处都挂）",
  );
});

test("跨页 active 保持：PomodoroTimer 仍调用 getActivePomodoro", () => {
  const src = read("src/components/PomodoroTimer.tsx");
  assert.ok(src.includes("getActivePomodoro"));
});