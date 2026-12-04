import { createTheme } from "@mantine/core";

import {
  FONT_SCALE_STORAGE_KEY,
  resolveFontScale,
  type FontScalePreference,
} from "./lib/colorScheme";

// 最小主题锚点：只确认主色为 blue（与看板图表既有的蓝一致），不重设圆角/字体/全站配色。
// light/dark 的具体色值全部交给 Mantine 内置语义变量（primaryShade 默认 light=6 / dark=8），
// 这里不覆盖任何色值，避免“借主题之名换全站配色”。
export const theme = createTheme({
  primaryColor: "blue",
  // P8-4 R1 + P8-31：基准字号一处生效全站。xs 元信息 / sm 正文基准 / md 题干 / sub 说明专用
  // （自定义档）/ lg 标题 / xl 大标题。Mantine 按 fontSizes 键自动生成 --mantine-font-size-* 变量，
  // 但自定义档按字面输出、不吃 --mantine-scale（P8-4 回归 T5），故显式 calc(px * var(--mantine-scale))：
  // 正常档 scale=1 时逐档 13/16/18/14/20/24px 不变，大字档整体 ×1.25。
  fontSizes: {
    xs: "calc(13px * var(--mantine-scale))",
    sm: "calc(16px * var(--mantine-scale))",
    md: "calc(18px * var(--mantine-scale))",
    sub: "calc(14px * var(--mantine-scale))",
    lg: "calc(20px * var(--mantine-scale))",
    xl: "calc(24px * var(--mantine-scale))",
  },
});

// P7-1 字号两档（应用侧；倍率纯函数在 lib/colorScheme.ts）：
// 大字档在 <html> 设 --mantine-scale=1.25，Mantine 间距/圆角/容器宽度等比放大，字号经上表
// calc 一并放大；正常档移除覆盖，逐字等于现状——不替全体用户决定字号。
// 偏好只读 localStorage（键 wengu-font-scale-value），绝不进 app-config / 数据库。
export function applyFontScale(pref: FontScalePreference): void {
  const scale = resolveFontScale(pref);
  if (scale === null) {
    document.documentElement.style.removeProperty("--mantine-scale");
  } else {
    document.documentElement.style.setProperty("--mantine-scale", String(scale));
  }
}

export function readFontScalePreference(): FontScalePreference {
  try {
    return localStorage.getItem(FONT_SCALE_STORAGE_KEY) === "large"
      ? "large"
      : "normal";
  } catch {
    // 隐私模式/禁用 storage 时静默降级到正常档。
    return "normal";
  }
}