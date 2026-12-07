import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import type { DictationSheetDetail } from "../src/api/types.ts";
import { buildPrintRows } from "../src/pages/dictationPrint.ts";

function detail(audioRef: string | null): DictationSheetDetail {
  return {
    sheet: {
      id: 7,
      created_on: "2026-11-20",
      created_by: "parent",
      subject: "英语",
      unit: "U1",
      item_ids: [11, 12],
      status: "open",
      recorded_on: null,
      audio_ref: audioRef,
    },
    items: [
      { item_id: 11, prompt: "苹果", unit: "U1", kind: "word", status: "active" },
      { item_id: 12, prompt: "香蕉", unit: null, kind: null, status: "retired" },
    ],
    missing_item_ids: [],
  };
}

test("挂音频的听写卷：行内不含 prompt 字段（定案⑥，防退化成抄写）", () => {
  assert.deepEqual(buildPrintRows(detail("u1.mp3")), [
    { item_id: 11, unit: "U1", status: "active", kind: "word", cloze: false, clozeMissing: false },
    { item_id: 12, unit: null, status: "retired", kind: null, cloze: false, clozeMissing: false },
  ]);
});

test("不挂音频的默写卷：行内含 prompt 字段", () => {
  assert.deepEqual(buildPrintRows(detail(null)), [
    { item_id: 11, unit: "U1", status: "active", kind: "word", cloze: false, clozeMissing: false, prompt: "苹果" },
    { item_id: 12, unit: null, status: "retired", kind: null, cloze: false, clozeMissing: false, prompt: "香蕉" },
  ]);
});

test("听写卷逐行确认 prompt 键不存在（deepEqual 之外的显式键检查）", () => {
  for (const row of buildPrintRows(detail("u1.mp3"))) {
    assert.equal("prompt" in row, false);
  }
});

test("空卷两侧都返回空数组", () => {
  const empty = detail("u1.mp3");
  empty.items = [];
  assert.deepEqual(buildPrintRows(empty), []);
  empty.sheet.audio_ref = null;
  assert.deepEqual(buildPrintRows(empty), []);
});
function clozeDetail(
  items: Array<{
    item_id: number;
    prompt: string;
    unit: string | null;
    kind: "passage" | "word" | null;
    status: "active" | "retired";
  }>,
  audioRef: string | null = null,
): DictationSheetDetail {
  return {
    sheet: {
      id: 9,
      created_on: "2026-12-07",
      created_by: "parent",
      subject: "语文",
      unit: null,
      item_ids: items.map((item) => item.item_id),
      status: "open",
      recorded_on: null,
      audio_ref: audioRef,
    },
    items,
    missing_item_ids: [],
  };
}

test("P8-38：passage 出挖空、非 passage 不挖空（kind 判定）", () => {
  const rows = buildPrintRows(
    clozeDetail([
      { item_id: 1, prompt: "春眠不觉晓", unit: "第一单元", kind: "passage", status: "active" },
      { item_id: 2, prompt: "abandon", unit: "U1", kind: "word", status: "active" },
      { item_id: 3, prompt: "旧条目", unit: null, kind: null, status: "active" },
    ]),
  );
  assert.equal(rows[0].cloze, true);
  assert.equal(rows[1].cloze, false);
  assert.equal(rows[2].cloze, false);
  assert.equal(rows[0].prompt, "春眠不觉晓");
});

test("P8-38：passage 缺上句不生成挖空并标记（clozeMissing）", () => {
  const rows = buildPrintRows(
    clozeDetail([
      { item_id: 4, prompt: "   ", unit: null, kind: "passage", status: "active" },
    ]),
  );
  assert.equal(rows[0].cloze, false);
  assert.equal(rows[0].clozeMissing, true);
});

test("P8-38：听写卷（挂音频）passage 也绝不出 prompt/挖空（定案⑥）", () => {
  const rows = buildPrintRows(
    clozeDetail(
      [{ item_id: 5, prompt: "下句", unit: null, kind: "passage", status: "active" }],
      "u1.mp3",
    ),
  );
  assert.equal("prompt" in rows[0], false);
  assert.equal(rows[0].cloze, false);
});

test("P8-38：打印页按 kind 分支且卷面源码不出现 answer", () => {
  const root = join(dirname(fileURLToPath(import.meta.url)), "..");
  const page = readFileSync(join(root, "src/pages/PrintDictationSheetPage.tsx"), "utf8");
  const print = readFileSync(join(root, "src/pages/dictationPrint.ts"), "utf8");
  assert.ok(page.includes('data-cloze={row.cloze ? "true" : undefined}'));
  assert.ok(page.includes("默写下一句"));
  assert.ok(page.includes("data-cloze-missing"));
  // 只禁“取 answer 值”的标识符用法（注释说明允许出现 answer 字样）
  assert.equal(page.includes(".answer"), false);
  assert.equal(print.includes(".answer"), false);
});
