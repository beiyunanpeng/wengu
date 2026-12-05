// P8-17 R4 静态守卫：复习日历按学科纯筛选（planned/events；done 无 subject 字段不筛）。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-17 R4：学科 Select 走 useSubjects，planned/events 按 subject 纯筛选", () => {
  const src = read("src/pages/ReviewCalendarPage.tsx");
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.ok(src.includes('label="按学科筛选"'));
  assert.ok(src.includes("data={subjects.map("));
  assert.ok(
    src.includes(
      "calendarSubject ? items.filter((item) => item.subject === calendarSubject) : items",
    ),
    "缺按学科过滤的派生函数",
  );
  assert.ok(src.includes("bySubject(day?.planned ?? [])"));
  assert.ok(src.includes("bySubject(day?.events ?? [])"));
  // done 无 subject 字段：完成计数保持全量（卡面与盘上不符，已上报）。
  assert.ok(src.includes("const doneCount = day?.done.length ?? 0;"));
  assert.ok(!src.includes("bySubject(day?.done"));
});
