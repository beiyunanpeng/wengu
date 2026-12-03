import assert from "node:assert/strict";
import test from "node:test";

import { topicLabel } from "../src/lib/topicLabel.ts";

test("topicLabel：name · subject · grade（1–9 纯数字显示 N 年级）", () => {
  assert.equal(
    topicLabel({ name: "一元一次方程", subject: "数学", grade: "9" }),
    "一元一次方程 · 数学 · 9 年级",
  );
});

test("topicLabel：10–16 纯数字加「册」后缀（§14 语义坑）", () => {
  assert.equal(
    topicLabel({ name: "必修一", subject: "数学", grade: "10" }),
    "必修一 · 数学 · 册10",
  );
  assert.equal(
    topicLabel({ name: "必修四", subject: "数学", grade: "16" }),
    "必修四 · 数学 · 册16",
  );
});

test("topicLabel：grade 文本（如「七年级」）原样透传", () => {
  assert.equal(
    topicLabel({ name: "有理数", subject: "数学", grade: "七年级" }),
    "有理数 · 数学 · 七年级",
  );
});

test("topicLabel：grade 空/None 省略段", () => {
  assert.equal(
    topicLabel({ name: "一元一次方程", subject: "数学", grade: null }),
    "一元一次方程 · 数学",
  );
  assert.equal(
    topicLabel({ name: "一元一次方程", subject: "数学" }),
    "一元一次方程 · 数学",
  );
});

test("topicLabel：semester 有值时附于 grade 后", () => {
  assert.equal(
    topicLabel({ name: "有理数", subject: "数学", grade: "9", semester: "上册" }),
    "有理数 · 数学 · 9 年级上册",
  );
});
