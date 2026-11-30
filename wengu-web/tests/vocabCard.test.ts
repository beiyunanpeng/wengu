import assert from "node:assert/strict";
import test from "node:test";

import type { RecitationDueItem, VocabDetailItem } from "../src/api/types.ts";
import {
  MAX_DETAIL_PROMPTS,
  buildCardSections,
  collectPagePrompts,
} from "../src/lib/vocabCard.ts";

const EMPTY: VocabDetailItem = {
  prompt: "blank",
  found: true,
  reason: null,
  phonetic: null,
  definition: null,
  exchange: null,
  collins: null,
  oxford: null,
  exam_tags: [],
  word_roots: [],
  unaudited: false,
  senior_tier: null,
};

function dueItem(prompt: string): RecitationDueItem {
  return {
    item: {
      id: 1,
      subject: "英语",
      prompt,
      answer: null,
      unit: null,
      status: "active",
      created_by: "parent",
      created_at: "2026-11-30T00:00:00Z",
    },
    rung: 0,
    scheduled_next: null,
    graduated: false,
    reviewed_on: null,
  };
}

test("批量上限字面钉死 20", () => {
  assert.equal(MAX_DETAIL_PROMPTS, 20);
});

test("未审核词必含数据未审核提示区块", () => {
  const sections = buildCardSections({ ...EMPTY, unaudited: true });
  assert.deepEqual(sections, [{ kind: "notice", label: "数据未审核" }]);
});

test("字段全空且已审核时不产生任何占位区块", () => {
  assert.deepEqual(buildCardSections(EMPTY), []);
});

test("词根链区块同时保留 root 与 path", () => {
  const sections = buildCardSections({
    ...EMPTY,
    word_roots: [{ root: "app", path: ["app", "apple"] }],
  });
  assert.deepEqual(sections, [
    {
      kind: "roots",
      label: "词根链",
      value: [{ root: "app", path: ["app", "apple"] }],
    },
  ]);
});

test("每个非空展示字段各产生一个区块", () => {
  const sections = buildCardSections({
    ...EMPTY,
    phonetic: "/ˈæp.əl/",
    definition: "a round fruit",
    exchange: "plural: apples",
    collins: "★★★★★",
    oxford: "Oxford 3000",
    exam_tags: ["中考", "课标"],
    senior_tier: "必修一",
  });
  assert.deepEqual(
    sections.map((section) => section.label),
    ["音标", "英文释义", "词形", "考试标签", "柯林斯星级", "牛津词表", "高中学段"],
  );
});

test("本页 prompts 按首次出现去重且不超过 20", () => {
  const items = [
    dueItem("apple"),
    dueItem("apple"),
    ...Array.from({ length: 25 }, (_, index) => dueItem(`word-${index}`)),
  ];
  const prompts = collectPagePrompts(items);
  assert.equal(prompts[0], "apple");
  assert.equal(new Set(prompts).size, prompts.length);
  assert.equal(prompts.length, 20);
});
