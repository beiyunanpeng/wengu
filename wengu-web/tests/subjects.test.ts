import assert from "node:assert/strict";
import test from "node:test";

import type { SubjectInfo } from "../src/api/types.ts";
import { toSubjectOptions } from "../src/lib/subjects.ts";

// 模拟 /api/subjects 响应里的 subjects（乱序注入，证明函数按输入派生而非硬编码）。
const MOCK: SubjectInfo[] = [
  { name: "数学", topic_count: 2, in_scope_count: 2, sources: ["seed"] },
  { name: "英语", topic_count: 0, in_scope_count: 0, sources: ["vocab"] },
  { name: "化学", topic_count: 1, in_scope_count: 1, sources: ["local"] },
];

test("toSubjectOptions 从 /api/subjects 响应派生学科名并按 name 字典序排序", () => {
  assert.deepEqual(toSubjectOptions(MOCK), ["化学", "数学", "英语"]);
});

test("toSubjectOptions 空响应返回空数组（不注入任何硬编码兜底）", () => {
  assert.deepEqual(toSubjectOptions([]), []);
});
