// P8-33 复习队列学科筛选静态守卫：Select 走 useSubjects、请求接线 subject、
// 进度分母仍全局（globalDueTotal）、不改 daily_limit。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-33：按学科筛选 Select 走 useSubjects，getDueReviews 接线 subject", () => {
  const src = read("src/pages/ReviewPage.tsx");
  assert.ok(src.includes('import { useSubjects } from "../lib/useSubjects";'));
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.ok(src.includes('label="按学科筛选"'));
  assert.ok(src.includes("data={subjects.map("));
  assert.ok(
    src.includes("getDueReviews(\n        reviewDate,\n        reviewSubject ?? undefined,\n      )"),
    "复习队列请求未接线筛选学科",
  );
  assert.ok(src.includes("}, [reviewDate, reviewSubject]);"), "学科变化必须重取");
});

test("P8-33：进度分母仍全局（globalDueTotal），筛选另取未筛 due_total", () => {
  const src = read("src/pages/ReviewPage.tsx");
  assert.ok(
    src.includes("Math.min(globalDueTotal + due.today_completed"),
    "goal 必须用全局 due_total 分母",
  );
  assert.match(
    src,
    /if \(reviewSubject\) \{[\s\S]{0,200}getDueReviews\(reviewDate\)/,
    "筛选时应另取一次未筛 due_total 以保持分母全局",
  );
  // 不改 daily_limit：仍读服务端字段。
  assert.ok(src.includes("due.daily_limit"));
});

test("P8-33：endpoints getDueReviews 拼 subject", () => {
  const src = read("src/api/endpoints.ts");
  const start = src.indexOf("export function getDueReviews");
  const end = src.indexOf("export function", start + 1);
  const body = src.slice(start, end);
  assert.ok(body.includes('params.set("subject", subject)'), "未拼 subject");
});