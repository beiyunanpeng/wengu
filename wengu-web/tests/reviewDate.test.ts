import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { toISODate } from "../src/lib/dates.ts";
import { parseReviewDate } from "../src/lib/reviewDate.ts";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const readSrc = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("parseReviewDate 合法 ISO 原样返回", () => {
  assert.equal(parseReviewDate("2026-11-15"), "2026-11-15");
  assert.equal(parseReviewDate("2026-02-28"), "2026-02-28");
  assert.equal(parseReviewDate("2024-02-29"), "2024-02-29"); // 闰年
});

test("parseReviewDate 空 / 非法串 / 越界年 一律回今天", () => {
  const today = toISODate(new Date());
  for (const raw of [
    null,
    undefined,
    "",
    "   ",
    "2026/11/15",
    "2026-11-15T00:00:00",
    "2026-02-30",
    "2026-13-01",
    "0000-01-01",
    "99999-01-01",
    "abc",
  ]) {
    assert.equal(parseReviewDate(raw), today, `raw=${String(raw)}`);
  }
});

test("日历「去复习」跳转带 date= 选中日（改回裸 navigate → 红）", () => {
  const src = readSrc("src/pages/ReviewCalendarPage.tsx");
  assert.match(src, /navigate\(`\/review\?date=\$\{selectedDay\.date\}`\)/);
});

test("ReviewPage 把 ?date= 透传给到期/背诵查询（改回不传 → 红）", () => {
  const src = readSrc("src/pages/ReviewPage.tsx");
  assert.match(src, /getDueReviews\(reviewDate\)/);
  assert.match(src, /getDueRecitations\(reviewDate\)/);
});

test("ReviewPage 投影提示仅非今日出现（删 isProjected 条件 → 红）", () => {
  const src = readSrc("src/pages/ReviewPage.tsx");
  assert.match(src, /\{isProjected && \(/);
});
