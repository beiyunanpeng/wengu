// P8-17 R3 静态守卫：课表/事件按学科纯筛选（前端 filter，不改数据）。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-17 R3：学科 Select 走 useSubjects，slots/events 按 subject 纯筛选", () => {
  const src = read("src/pages/SchedulePage.tsx");
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.ok(src.includes('label="按学科筛选"'));
  assert.ok(src.includes("data={subjects.map("));
  assert.ok(src.includes("slot.subject === subjectFilter"));
  assert.ok(src.includes("event.subject === subjectFilter"));
  // 不改数据：筛选只派生 visible*，原 slots/events 仍来自服务端状态。
  assert.ok(src.includes("const visibleSlots = subjectFilter"));
  assert.ok(src.includes("const visibleEvents = subjectFilter"));
  assert.ok(src.includes("{visibleSlots.map((slot) => ("));
  assert.ok(src.includes("{visibleEvents.map((event) => ("));
});

test("P8-19：课表按 today 查询 + 表单带学期区间 + period 上限 16", () => {
  const src = read("src/pages/SchedulePage.tsx");
  assert.ok(src.includes("getTimetable(todayISO)"), "列表必须按今天取生效学期");
  assert.ok(src.includes("date_start: termStart"));
  assert.ok(src.includes("date_end: termEnd"));
  assert.ok(src.includes("max={16}"), "节次上限必须 16");
  assert.ok(src.includes("periodValue <= 16"));
  assert.ok(src.includes('label="学期开始"') && src.includes('label="学期结束"'));
  assert.ok(src.includes("生效区间"));
});

test("P8-19：copy 两模式接线（整学期/周复制），结果落库后重载", () => {
  const src = read("src/pages/SchedulePage.tsx");
  assert.ok(src.includes("copyTimetable("));
  assert.ok(src.includes("mode: \"term\""));
  assert.ok(src.includes("mode: \"week\""));
  assert.ok(src.includes("target_date_start: copyTargetStart"));
  assert.ok(src.includes("target_date_end: copyTargetEnd"));
  assert.ok(src.includes("target_date: copyTargetDate"));
  assert.ok(src.includes("await load();"), "复制成功后必须重载课表");
  assert.ok(src.includes('label="复制课表"') || src.includes("复制课表"));
});

test("P8-19 D16=B：不留旧模式 feature flag", () => {
  const src = read("src/pages/SchedulePage.tsx");
  for (const token of ["feature_flag", "FEATURE_FLAG", "TIMETABLE_V2", "use_legacy"]) {
    assert.ok(!src.includes(token), token);
  }
});

test("P9-2：作业截止单独录入，kind 固定 deadline + 徽标标签", () => {
  const src = read("src/pages/SchedulePage.tsx");
  assert.ok(src.includes("作业截止（deadline）"), "缺截止录入区");
  assert.ok(src.includes("async function addDeadline()"));
  assert.ok(src.includes('kind: "deadline"'), "截止录入必须固定 kind=deadline");
  assert.ok(src.includes('label="截止日期"'));
  assert.ok(src.includes('label="作业名称"'));
  assert.ok(src.includes('label="学科（可选）"'));
  assert.ok(src.includes('label="备注（可选）"'));
  assert.ok(src.includes("添加截止"));
  assert.ok(src.includes("截止前 3 天内"), "缺置顶口径提示");

  const brief = read("src/components/ScheduleBrief.tsx");
  assert.ok(brief.includes('deadline: "作业截止"'), "缺 deadline 徽标文案");
  const types = read("src/api/types.ts");
  assert.ok(
    types.includes('export type CalendarKind = "exam" | "competition" | "leave" | "deadline" | "other";'),
    "CalendarKind 必须含 deadline",
  );
});
