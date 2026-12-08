// P8-42 U6 消息盒子静态守卫：三类聚合 / 空态隐藏 / 复用现有端点 / 无打断弹窗 / 左下角挂载。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-42 三类聚合：逾期 / 今日到期 / 背诵进度 / 番茄 remind 阈值全部由现有数据派生", () => {
  const src = read("src/components/MessageTray.tsx");
  assert.ok(src.includes("dashboard.due.overdue > 0"));
  assert.ok(src.includes("dashboard.due.today > 0"));
  assert.ok(src.includes("dashboard.recitations_today > 0"));
  assert.ok(src.includes("remind_below_pct"));
  assert.ok(src.includes("urgent_below_pct"));
});

test("P8-42 空态优雅：三类全空且折叠时整盒不渲染，展开才显示暂无提醒", () => {
  const src = read("src/components/MessageTray.tsx");
  assert.ok(src.includes("if (!open && items.length === 0)"));
  assert.ok(src.includes("暂无提醒"));
  // 存在性：两个计数分支各自 push，不存在无条件硬报的空条目
  assert.ok(src.includes("items.push({"));
});

test("P8-42 复用现有数据源：只调 getDashboard + getActivePomodoro，无新端点/直接请求", () => {
  const src = read("src/components/MessageTray.tsx");
  assert.ok(src.includes("getDashboard()"));
  assert.ok(src.includes("getActivePomodoro()"));
  // 只走封装函数：不直接拼端点路径、不裸 fetch/apiRequest
  assert.equal(src.includes('"/api/'), false);
  assert.equal(src.includes("fetch("), false);
  assert.equal(src.includes("apiRequest"), false);
});

test("P8-42 无打断弹窗：组件不引入 Modal/alert/通知", () => {
  const src = read("src/components/MessageTray.tsx");
  assert.equal(src.includes("Modal"), false);
  assert.equal(src.includes("window.alert"), false);
  assert.equal(src.includes("notifications"), false);
});

test("P8-42 挂载：消息盒子 bottom-left Affix，番茄钟保持 bottom-right", () => {
  const layout = read("src/components/AppLayout.tsx");
  const tray = read("src/components/MessageTray.tsx");
  assert.ok(tray.includes("position={{ bottom: 16, left: 16 }}"));
  assert.ok(layout.includes("position={{ bottom: 16, right: 16 }}"));
  assert.ok(layout.includes("<MessageTray />"));
});

test("P8-42 跳转：逾期/今日到期→复习页，背诵→背诵页", () => {
  const src = read("src/components/MessageTray.tsx");
  assert.ok(src.includes('to: "/review"'));
  assert.ok(src.includes('to: "/recitations"'));
});

test("P8-42 不新增 size= 声明（presentation 分布表零漂移）", () => {
  const src = read("src/components/MessageTray.tsx");
  assert.equal(src.includes('size="'), false);
});
