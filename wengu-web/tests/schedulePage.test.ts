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
