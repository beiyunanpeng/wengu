// 主题切换的纯函数层：不 import @mantine、不碰 DOM，供 node --test 直接覆盖。
// 主题 = 每设备的呈现偏好（不是学习数据），只存 localStorage，绝不进 app-config / 数据库。
// 完整理由见 main.tsx 的 MantineProvider 注释；存储键与 Mantine 内置 colorSchemeManager 一致。

export const COLOR_SCHEME_STORAGE_KEY = "mantine-color-scheme-value";

export type ColorScheme = "light" | "dark";

export function nextColorScheme(current: ColorScheme): ColorScheme {
  return current === "dark" ? "light" : "dark";
}

// 按钮 aria-label / title 描述“点下去会切到哪个模式”，与当前模式相反。
export function colorSchemeToggleLabel(current: ColorScheme): string {
  return current === "dark" ? "切换到浅色模式" : "切换到深色模式";
}

export type ToggleIcon = "sun" | "moon";

// 图标同样表示“点下去要去的模式”：深色态显示太阳（去浅色），浅色态显示月亮（去深色）。
export function colorSchemeToggleIcon(current: ColorScheme): ToggleIcon {
  return current === "dark" ? "sun" : "moon";
}

// Dashboard 图表 token：把原先的硬编码 hex 映射到 Mantine 语义变量，随 light/dark 自适应。
// line/point：blue-filled 在 light=#228be6（与原值逐字一致）、dark=#1971c2。
// streakDone：teal-filled 在 light=#12b886（与原值逐字一致）、dark=#099268。
// grid/streakIdle：default-border 在 light=#ced4da、dark=#424242（原值 #e9ecef=gray-2，
//   语义边框 token 在浅色下略深一档，换取深色下不再是一块刺眼的浅灰方块）。
export const chartTokens = {
  grid: "var(--mantine-color-default-border)",
  line: "var(--mantine-color-blue-filled)",
  point: "var(--mantine-color-blue-filled)",
  streakDone: "var(--mantine-color-teal-filled)",
  streakIdle: "var(--mantine-color-default-border)",
} as const;

// ===== P7-1 呈现适配：配色三档 / 字号两档 / 大屏断点（同一纯函数纪律） =====

export type PresentationMode = "light" | "warm" | "dark";

export const WARM_STORAGE_KEY = "wengu-warm-value";
export const FONT_SCALE_STORAGE_KEY = "wengu-font-scale-value";

export type FontScalePreference = "normal" | "large";

// 暖档与 Mantine 正交：Mantine 只认 light/dark，暖档是 light 上的覆盖层（data-wengu-warm）。
export function toMantineScheme(mode: PresentationMode): ColorScheme {
  return mode === "dark" ? "dark" : "light";
}

export function toWarmFlag(mode: PresentationMode): boolean {
  return mode === "warm";
}

export function toPresentationMode(
  scheme: ColorScheme,
  warm: boolean,
): PresentationMode {
  if (scheme === "dark") return "dark";
  return warm ? "warm" : "light";
}

// 三态循环 light→warm→dark→light；任何档切三次回原点。
export function nextPresentationMode(current: PresentationMode): PresentationMode {
  if (current === "light") return "warm";
  if (current === "warm") return "dark";
  return "light";
}

// 沿用 colorSchemeToggleLabel 纪律：描述“点下去会切到哪个模式”。
export function presentationModeLabel(current: PresentationMode): string {
  const target = nextPresentationMode(current);
  if (target === "warm") return "切换到护眼暖白模式";
  return target === "dark" ? "切换到深色模式" : "切换到浅色模式";
}

// 当前档显示名：供分段按钮 aria-label / title 描述当前档。
export function presentationModeName(mode: PresentationMode): string {
  if (mode === "warm") return "护眼暖白";
  return mode === "dark" ? "深色" : "浅色";
}

export type PresentationStorageWrite = { key: string; value: string | null };

// 唯一存储写入计划：Mantine 内置键只写 light/dark，暖旗标走独立键；value=null 表示移除该键。
// 两键只进 localStorage，绝不进 app-config / 数据库。
export function presentationStorageWrites(
  mode: PresentationMode,
): PresentationStorageWrite[] {
  return [
    { key: COLOR_SCHEME_STORAGE_KEY, value: toMantineScheme(mode) },
    { key: WARM_STORAGE_KEY, value: toWarmFlag(mode) ? "true" : null },
  ];
}

// 字号两档：normal = 现状（返回 null = 不产生 --mantine-scale 覆盖）；大字档字面 1.25。
export function resolveFontScale(pref: FontScalePreference): number | null {
  return pref === "large" ? 1.25 : null;
}

export type ContainerSize = "sm" | "md" | "lg" | "xl";

// 断点表是可调口径（不是实测屏幕分布）；改数值必须同步改 tests/presentation.test.ts 断言。
export function resolveContainerSize(viewportWidth: number): ContainerSize {
  if (viewportWidth < 768) return "sm";
  if (viewportWidth < 1280) return "md";
  if (viewportWidth < 1600) return "lg";
  return "xl";
}