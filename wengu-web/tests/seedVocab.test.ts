import assert from "node:assert/strict";
import test from "node:test";

import { ApiError } from "../src/api/client.ts";
import {
  SEED_REQUEST_TIMEOUT_MS,
  describeSeedReport,
  parseSeedVocabError,
  seedButtonState,
} from "../src/lib/seedVocab.ts";

const REPORT = {
  band: 16,
  seen: 321,
  created: 12,
  duplicate_exact: 34,
  duplicate_casefold: 5,
  null_answer: 6,
};

function conflict(code: string): ApiError {
  return new ApiError(409, code, { detail: { code, message: code } });
}

test("灌库超时常量钉死 120_000 且必须宽于默认 30_000", () => {
  assert.equal(SEED_REQUEST_TIMEOUT_MS, 120_000);
  assert.ok(SEED_REQUEST_TIMEOUT_MS > 30_000);
});

test("六计数回执同时包含档位、扫描数与四个关键计数", () => {
  const text = describeSeedReport(REPORT);
  for (const expected of [
    "档位 16",
    "扫描 321 条",
    "新建 12 条",
    "完全重复 34 条",
    "大小写重复 5 条",
    "无释义 6 条",
  ]) {
    assert.ok(text.includes(expected), `回执缺少：${expected}`);
  }
});

test("三种 409 文案互不相同且各含对应关键词", () => {
  const messages = [
    parseSeedVocabError(conflict("db_not_migrated")),
    parseSeedVocabError(conflict("vocab_not_installed")),
    parseSeedVocabError(conflict("vocab_invalid")),
  ];
  assert.equal(new Set(messages).size, 3);
  assert.match(messages[0], /升级/);
  assert.match(messages[1], /未安装/);
  assert.match(messages[2], /格式/);
});

test("超时文案明确告知再点一次安全且幂等", () => {
  const message = parseSeedVocabError(new ApiError(0, "请求超时，请重试"));
  assert.match(message, /再点一次是安全的（幂等）/);
  assert.doesNotMatch(message, /失败请勿重试/);
});

test("未解锁时灌库按钮置灰", () => {
  assert.equal(
    seedButtonState({ unlocked: false, busy: false, not_installed: false })
      .disabled,
    true,
  );
});

test("灌库中按钮置灰以防重复提交", () => {
  assert.equal(
    seedButtonState({ unlocked: true, busy: true, not_installed: false })
      .disabled,
    true,
  );
});

test("未安装课标词表时按钮置灰", () => {
  assert.equal(
    seedButtonState({ unlocked: true, busy: false, not_installed: true })
      .disabled,
    true,
  );
});

test("家长已解锁、空闲且词表已安装时按钮可用", () => {
  const state = seedButtonState({
    unlocked: true,
    busy: false,
    not_installed: false,
  });
  assert.equal(state.disabled, false);
  assert.match(state.hint, /幂等/);
});
