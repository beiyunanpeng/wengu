// P8-40 U1 前置回溯诊断静态守卫：两触发（按钮 + 低掌握度提示）/ 懒加载浅层 /
// 掌握度徽标 + 诊断小题（非空才显示）/ 阈值判定只在后端 / 两页接入。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-40 两触发：手动「回溯前置」按钮 + 低掌握度「根可能在这」提示", () => {
  const src = read("src/components/PrerequisiteTree.tsx");
  assert.ok(src.includes("回溯前置"));
  assert.ok(src.includes("根可能在这"));
  // 自动提示必须由后端 low_mastery 与 weakest_topic_id 驱动，不是前端自己猜
  assert.ok(src.includes("root.low_mastery && weakestName"));
  assert.ok(src.includes("root?.weakest_topic_id === node.topic_id"));});

test("P8-40 懒加载浅层：默认 depth 1，点节点再取下一层，不一次拉全链", () => {
  const src = read("src/components/PrerequisiteTree.tsx");
  assert.ok(src.includes("getPrerequisites(topicId, { depth: 1 })"));
  assert.ok(src.includes("getPrerequisites(node.topic_id, { depth: 1 })"));
  assert.equal(src.includes("depth: 5"), false);
});

test("P8-40 掌握度徽标 + 诊断小题：非空才展示，不猜题", () => {
  const src = read("src/components/PrerequisiteTree.tsx");
  assert.ok(src.includes("掌握度 {percent(node.mastery)}"));
  assert.ok(src.includes("node.diagnostic_question &&"));
  assert.ok(src.includes("诊断小题："));
  // 阈值属后端口径（LOW_MASTERY_THRESHOLD），前端不得复制数值判定
  assert.equal(src.includes("0.5"), false);
});

test("P8-40 端点接线：GET /api/knowledge/{id}/prerequisites + depth/limit 参数", () => {
  const src = read("src/api/endpoints.ts");
  assert.ok(src.includes("export function getPrerequisites"));
  assert.ok(
    src.includes(
      "`/api/knowledge/${encodeURIComponent(topicId)}/prerequisites`",
    ),
  );
  assert.ok(src.includes('params.set("depth"'));
  assert.ok(src.includes('params.set("limit"'));
});

test("P8-40 两页接入：错题详情与复习页都挂前置树（按各自主考点）", () => {
  const detail = read("src/pages/MistakeDetailPage.tsx");
  assert.ok(detail.includes('import PrerequisiteTree from "../components/PrerequisiteTree"'));
  assert.ok(detail.includes("PrerequisiteTree topicId={detail.primary_topic_id}"));
  const review = read("src/pages/ReviewPage.tsx");
  assert.ok(review.includes('import PrerequisiteTree from "../components/PrerequisiteTree"'));
  assert.ok(review.includes("PrerequisiteTree topicId={item.primary_topic_id}"));
});

test("P9-4 来源徽标：内置诊断题 / 题库题 + 题库 unaudited 提示透传", () => {
  const src = read("src/components/PrerequisiteTree.tsx");
  assert.ok(src.includes('"题库题"'));
  assert.ok(src.includes('"内置诊断题"'));
  assert.ok(src.includes('node.diagnostic_source === "bank"'));
  assert.ok(src.includes("node.diagnostic_unaudited === true"));
  assert.ok(src.includes("node.diagnostic_blind_verified === false"));
  const types = read("src/api/types.ts");
  for (const field of [
    "diagnostic_source",
    "diagnostic_bank_item_id",
    "diagnostic_unaudited",
    "diagnostic_blind_verified",
  ]) {
    assert.ok(types.includes(field), field);
  }
});
