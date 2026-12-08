// P8-26 静态守卫：孩子组入口 + 覆盖浏览页只读/离线/不硬编码学科。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import { NAV } from "../src/lib/nav.ts";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-26：入口在子组（无 parentOnly），App 路由已注册", () => {
  const item = NAV.find((entry) => entry.to === "/coverage");
  assert.ok(item, "nav 缺 /coverage");
  assert.equal(item?.label, "知识点覆盖");
  assert.notEqual(item?.parentOnly, true);

  const app = read("src/App.tsx");
  assert.ok(app.includes('import CoveragePage from "./pages/CoveragePage";'));
  assert.ok(
    app.includes('<Route path="coverage" element={<CoveragePage />} />'),
  );
});

test("P8-26：页面走单一端点，未审核提示与 pinned 版本可见", () => {
  const src = read("src/pages/CoveragePage.tsx");
  assert.ok(src.includes("getSeedCoverage()"));
  assert.ok(src.includes("unaudited_topics"));
  assert.ok(src.includes("未审核"));
  assert.ok(src.includes("upstream_commit"));
  assert.ok(src.includes("数据溯源说明"));
  assert.ok(src.includes("不联网"));
  assert.ok(src.includes("data.subjects.map"));
});

test("P8-26：不硬编码学科、不直接联网、上游链接只来自 API", () => {
  const src = read("src/pages/CoveragePage.tsx");
  assert.ok(!src.includes("useSubjects"));
  assert.ok(!/\[\s*["'](数学|语文|英语)["']/.test(src), "出现硬编码学科数组");
  assert.ok(!src.includes("fetch("), "页面不得直接 fetch");
  assert.ok(!src.includes("github.com"), "不得在页面写死上游 URL");
  const endpoints = read("src/api/endpoints.ts");
  assert.ok(endpoints.includes('"/api/seed/coverage"'));
});
