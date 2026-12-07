import assert from "node:assert/strict";
import test from "node:test";

import {
  directionBack,
  directionFront,
  splitMeanings,
} from "../src/lib/recitationDirections.ts";

test("P8-37：answer 多义按「；/;/、」拆分并去空", () => {
  assert.deepEqual(splitMeanings("放弃；抛弃; 丢弃、舍弃"), [
    "放弃",
    "抛弃",
    "丢弃",
    "舍弃",
  ]);
  assert.deepEqual(splitMeanings(""), []);
  assert.deepEqual(splitMeanings(null), []);
  assert.deepEqual(splitMeanings("放弃； ；"), ["放弃"]);
});

test("P8-37：双向卡片 front/back（看英默中 / 看中默英）", () => {
  assert.equal(directionFront("abandon", "放弃；抛弃", "en_zh"), "abandon");
  assert.equal(directionFront("abandon", "放弃；抛弃", "zh_en"), "放弃；抛弃");
  assert.equal(directionBack("abandon", "放弃；抛弃", "en_zh"), "放弃；抛弃");
  assert.equal(directionBack("abandon", "放弃；抛弃", "zh_en"), "abandon");
  // 无 answer 时看中默英回退英文，不造空题
  assert.equal(directionFront("abandon", null, "zh_en"), "abandon");
});
