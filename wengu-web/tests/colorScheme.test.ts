import assert from "node:assert/strict";
import test from "node:test";

import {
  COLOR_SCHEME_STORAGE_KEY,
  FONT_SCALE_STORAGE_KEY,
  WARM_STORAGE_KEY,
  chartTokens,
  colorSchemeToggleIcon,
  colorSchemeToggleLabel,
  nextColorScheme,
  nextPresentationMode,
  presentationModeLabel,
  presentationModeName,
  presentationStorageWrites,
  toMantineScheme,
  toPresentationMode,
  toWarmFlag,
  type ColorScheme,
  type PresentationMode,
} from "../src/lib/colorScheme.ts";

const SCHEMES: ColorScheme[] = ["light", "dark"];

test("存储键钉死为 Mantine 内置 colorSchemeManager 的 localStorage 键（只存呈现偏好）", () => {
  assert.equal(COLOR_SCHEME_STORAGE_KEY, "mantine-color-scheme-value");
});

test("nextColorScheme 是 light↔dark 对合：切两次回到原点", () => {
  assert.equal(nextColorScheme("light"), "dark");
  assert.equal(nextColorScheme("dark"), "light");
  for (const scheme of SCHEMES) {
    assert.equal(nextColorScheme(nextColorScheme(scheme)), scheme);
  }
});

test("按钮 label 描述目标模式（与当前相反）：深色态提示切回浅色", () => {
  assert.equal(colorSchemeToggleLabel("light"), "切换到深色模式");
  assert.equal(colorSchemeToggleLabel("dark"), "切换到浅色模式");
});

test("按钮 icon 同样指向目标模式：浅色态月亮、深色态太阳", () => {
  assert.equal(colorSchemeToggleIcon("light"), "moon");
  assert.equal(colorSchemeToggleIcon("dark"), "sun");
});

test("label / icon / next 三者口径一致：都指向 nextColorScheme(current)", () => {
  for (const current of SCHEMES) {
    const target = nextColorScheme(current);
    assert.equal(
      colorSchemeToggleLabel(current),
      `切换到${target === "dark" ? "深色" : "浅色"}模式`,
    );
    assert.equal(colorSchemeToggleIcon(current), target === "dark" ? "moon" : "sun");
  }
});

test("chartTokens 五个值全是 Mantine 语义 var，没有任何硬编码 hex", () => {
  const values = Object.values(chartTokens);
  assert.equal(values.length, 5);
  for (const value of values) {
    assert.match(value, /^var\(--mantine-color-[a-z-]+\)$/);
    assert.ok(!value.includes("#"), `仍含硬编码 hex: ${value}`);
  }
});

test("chartTokens 映射钉死：grid/idle=default-border，line/point=blue-filled，done=teal-filled", () => {
  assert.deepEqual(chartTokens, {
    grid: "var(--mantine-color-default-border)",
    line: "var(--mantine-color-blue-filled)",
    point: "var(--mantine-color-blue-filled)",
    streakDone: "var(--mantine-color-teal-filled)",
    streakIdle: "var(--mantine-color-default-border)",
  });
});

// ===== P7-1 新增：三档 / 两键正交 / label 纪律（上方既有断言一字未动） =====

const MODES: PresentationMode[] = ["light", "warm", "dark"];

test("P7-1 三态循环 light→warm→dark→light，任何档切三次回原点", () => {
  assert.equal(nextPresentationMode("light"), "warm");
  assert.equal(nextPresentationMode("warm"), "dark");
  assert.equal(nextPresentationMode("dark"), "light");
  for (const mode of MODES) {
    assert.equal(
      nextPresentationMode(nextPresentationMode(nextPresentationMode(mode))),
      mode,
    );
  }
});

test("P7-1 与 Mantine 正交：warm→light、暖旗标只对 warm 为 true、往返还原", () => {
  assert.equal(toMantineScheme("warm"), "light");
  assert.equal(toMantineScheme("light"), "light");
  assert.equal(toMantineScheme("dark"), "dark");
  assert.equal(toWarmFlag("warm"), true);
  assert.equal(toWarmFlag("light"), false);
  assert.equal(toWarmFlag("dark"), false);
  for (const mode of MODES) {
    // Mantine 内置键只允许合法枚举，warm 绝不是第三种 scheme。
    assert.ok(["light", "dark"].includes(toMantineScheme(mode)));
    assert.equal(toPresentationMode(toMantineScheme(mode), toWarmFlag(mode)), mode);
  }
});

test("P7-1 toPresentationMode 优先级钉死：dark 压过暖旗标，不许翻转成 warm", () => {
  assert.equal(toPresentationMode("dark", true), "dark");
  assert.equal(presentationModeName(toPresentationMode("dark", true)), "深色");
});

test("P7-1 两存储键字面钉死且互不相同；暖值绝不写入 Mantine 内置键", () => {
  assert.equal(WARM_STORAGE_KEY, "wengu-warm-value");
  assert.equal(FONT_SCALE_STORAGE_KEY, "wengu-font-scale-value");
  const keys = [COLOR_SCHEME_STORAGE_KEY, WARM_STORAGE_KEY, FONT_SCALE_STORAGE_KEY];
  assert.equal(new Set(keys).size, 3);
  for (const mode of MODES) {
    const writes = presentationStorageWrites(mode);
    assert.deepEqual(
      writes.map((w) => w.key),
      [COLOR_SCHEME_STORAGE_KEY, WARM_STORAGE_KEY],
    );
    const schemeWrite = writes[0];
    assert.ok(
      schemeWrite.value === "light" || schemeWrite.value === "dark",
      `Mantine 内置键出现非法值：${schemeWrite.value}`,
    );
    assert.equal(writes[1].value, mode === "warm" ? "true" : null);
  }
});

test("P7-1 presentationModeLabel 沿用目标模式纪律，与 nextPresentationMode 口径一致", () => {
  assert.equal(presentationModeLabel("light"), "切换到护眼暖白模式");
  assert.equal(presentationModeLabel("warm"), "切换到深色模式");
  assert.equal(presentationModeLabel("dark"), "切换到浅色模式");
  for (const mode of MODES) {
    const target = nextPresentationMode(mode);
    const name = target === "warm" ? "护眼暖白" : target === "dark" ? "深色" : "浅色";
    assert.equal(presentationModeLabel(mode), `切换到${name}模式`);
  }
});

test("P7-1 presentationModeName 描述当前档（分段按钮 aria-label / title 用）", () => {
  assert.equal(presentationModeName("light"), "浅色");
  assert.equal(presentationModeName("warm"), "护眼暖白");
  assert.equal(presentationModeName("dark"), "深色");
});