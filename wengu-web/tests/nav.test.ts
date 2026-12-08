import assert from "node:assert/strict";
import test from "node:test";

import { groupNavItems, isNavActive, NAV } from "../src/lib/nav.ts";

test("NAV 共 16 项：10 枚孩子可见 + 6 枚家长专属", () => {
  assert.equal(NAV.length, 16);
  assert.equal(NAV.filter((item) => !item.parentOnly).length, 10);
  assert.equal(NAV.filter((item) => item.parentOnly).length, 6);
});

test("导航命名三改 + 家长组两项：label 列表逐字钉死（P8-6）", () => {
  assert.deepEqual(
    NAV.map((item) => item.label),
    [
      "看板",
      "错题入库",
      "错题本",
      "复习考核",
      "套卷",
      "背诵与默写",
      "课表/日历",
      "复习日历",
      "知识点覆盖",
      "练习记录",
      "题库审核",
      "自建知识点",
      "备份",
      "设置",
      "组卷",
      "家长区",
    ],
  );
});

test("家长未解锁：只有孩子组 10 枚，家长组整组不渲染", () => {
  const groups = groupNavItems(NAV, false);
  assert.deepEqual(
    groups.map((group) => [group.key, group.title, group.items.length]),
    [["student", "孩子组", 10]],
  );
  assert.deepEqual(
    groups[0].items.map((item) => item.to),
    [
      "/dashboard",
      "/intake",
      "/mistakes",
      "/review",
      "/papers",
      "/recitations",
      "/schedule",
      "/review-calendar",
      "/coverage",
      "/records",
    ],
  );
});

test("家长已解锁：孩子组 10 枚 + 家长组 6 枚，顺序与原 NAV 一致", () => {
  const groups = groupNavItems(NAV, true);
  assert.deepEqual(
    groups.map((group) => [group.key, group.title, group.items.length]),
    [
      ["student", "孩子组", 10],
      ["parent", "家长组", 6],
    ],
  );
  assert.deepEqual(
    groups[1].items.map((item) => item.to),
    ["/bank", "/local-seed", "/backup", "/setup", "/papers-admin", "/parent"],
  );
});

test("分组不修改入参：NAV 在多次调用后保持原样", () => {
  const before = JSON.stringify(NAV);
  groupNavItems(NAV, false);
  groupNavItems(NAV, true);
  assert.equal(JSON.stringify(NAV), before);
});

test("当前路径高亮：完全匹配与子路径匹配为真，前缀相近为假", () => {
  assert.equal(isNavActive("/mistakes", "/mistakes"), true);
  assert.equal(isNavActive("/mistakes/42", "/mistakes"), true);
  assert.equal(isNavActive("/mistakes-archive", "/mistakes"), false);
  assert.equal(isNavActive("/dashboard", "/mistakes"), false);
});

test("复习日历高亮独立：/review-calendar 不点亮 /review，反之亦然", () => {
  assert.equal(isNavActive("/review-calendar", "/review-calendar"), true);
  assert.equal(isNavActive("/review-calendar", "/review"), false);
  assert.equal(isNavActive("/review", "/review-calendar"), false);
  assert.equal(isNavActive("/review", "/review"), true);
});
