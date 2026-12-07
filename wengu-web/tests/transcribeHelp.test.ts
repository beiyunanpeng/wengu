import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  TRANSCRIBE_PROMPT,
  TRANSCRIBE_TEMPLATE_VERSION,
  TRANSCRIBE_USAGE,
} from "../src/lib/transcribeHelp.ts";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const TEMPLATE = join(
  WEB_ROOT,
  "..",
  "docs",
  "templates",
  "doubao_transcribe_v1.md",
);

const OPEN = "===[ 发给模型的指令（以下整段复制） ]===";
const CLOSE = "===[ 发给模型的指令到此结束 ]===";

function extractTemplate() {
  const text = readFileSync(TEMPLATE, "utf8");
  const lines = text.split(/\r?\n/);
  const version = text.match(/^version:\s*(\d+)\s*$/m)?.[1] ?? "";
  const start = lines.indexOf("## 使用方法（人看，不发给模型）");
  assert.ok(start >= 0, "模板缺『使用方法』节");
  let end = start + 1;
  while (end < lines.length && lines[end].trim() !== "---") {
    end += 1;
  }
  const usage = lines.slice(start + 1, end).join("\n").trim();
  const openAt = lines.indexOf(OPEN);
  const closeAt = lines.indexOf(CLOSE);
  assert.ok(openAt >= 0 && closeAt > openAt, "模板缺指令段锚点");
  const prompt = lines.slice(openAt + 1, closeAt).join("\n").trim();
  return { version, usage, prompt };
}

test("P8-35：前端提示词/说明与模板真源逐字一致（防漂移守卫）", () => {
  const { version, usage, prompt } = extractTemplate();
  // 空集自检：提取段必须存在且非空（否则比对恒真无牙）
  assert.ok(usage.length >= 50, "使用方法提取段为空或过短");
  assert.ok(prompt.length >= 1000, "指令段提取为空或过短");
  assert.ok(prompt.includes("你是一名**严谨的错题转录员**"));
  assert.equal(TRANSCRIBE_TEMPLATE_VERSION, version);
  assert.equal(TRANSCRIBE_USAGE, usage);
  assert.equal(TRANSCRIBE_PROMPT, prompt);
});

test("P8-35：说明卡展示版本与复制按钮，且不运行时 fetch docs", () => {
  const card = readFileSync(
    join(WEB_ROOT, "src/components/TranscribeHelpCard.tsx"),
    "utf8",
  );
  const lib = readFileSync(join(WEB_ROOT, "src/lib/transcribeHelp.ts"), "utf8");
  assert.ok(card.includes("TRANSCRIBE_TEMPLATE_VERSION"));
  assert.ok(card.includes("复制提示词"));
  assert.ok(card.includes("复制使用说明"));
  assert.ok(card.includes("navigator.clipboard.writeText"));
  assert.ok(!/fetch\(|axios/.test(card), "禁止运行时 fetch docs");
  assert.ok(!lib.includes("fetch("), "常量内嵌，不得运行时取模板");
  assert.ok(card.includes("data/audio"), "缺 audio 空态/边界文案");
});
