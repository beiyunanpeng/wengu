import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-30：LocalSeedPage 学科标签由 /api/subjects 的 local_seed_eligible 派生", () => {
  const src = read("src/pages/LocalSeedPage.tsx");
  assert.ok(src.includes('useEligibleSubjects("local_seed")'), "缺 eligible 派生接线");
  assert.ok(
    src.includes('data={subjects.map((value) => ({ value, label: value }))}'),
    "SegmentedControl 必须吃派生学科",
  );
  assert.ok(!/const SUBJECTS = /.test(src), "禁止保留硬编码学科数组");
  assert.ok(!src.includes('["语文", "化学"]'), "禁止保留语文/化学字面数组");
  assert.ok(src.includes("listLocalTopics(subject)"), "列表仍按当前派生学科拉取");
});

test("P8-30：ParentPage 词表灌库学科由 vocab_import_eligible 派生", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.ok(
    src.includes('useEligibleSubjects("vocab_import")'),
    "缺 vocab eligible 派生接线",
  );
  assert.ok(src.includes("data={importSubjects}"), "导入 Select 必须吃派生学科");
  assert.ok(!src.includes("IMPORT_SUBJECTS"), "禁止保留硬编码导入学科数组");
  assert.ok(!src.includes('"道法"'), "道法不得作独立学科残留");
});
