import {
  Button,
  SegmentedControl,
  Tooltip,
  useMantineColorScheme,
} from "@mantine/core";
import { useState } from "react";

import {
  FONT_SCALE_STORAGE_KEY,
  WARM_STORAGE_KEY,
  presentationModeLabel,
  presentationModeName,
  presentationStorageWrites,
  toMantineScheme,
  toPresentationMode,
  toWarmFlag,
  type FontScalePreference,
  type PresentationMode,
} from "../lib/colorScheme";
import { applyFontScale, readFontScalePreference } from "../theme";

function readWarmFlag(): boolean {
  try {
    return localStorage.getItem(WARM_STORAGE_KEY) === "true";
  } catch {
    return false;
  }
}

// P7-1 R4：三态分段按钮（浅色 / 护眼 / 深色），当前档高亮。
// 暖档与 Mantine 正交：setColorScheme 只收 light/dark（内置键语义不变），
// 暖旗标走独立键 wengu-warm-value + <html data-wengu-warm>，写入计划以纯函数为唯一真源。
export default function ColorSchemeToggle() {
  const { colorScheme, setColorScheme } = useMantineColorScheme();
  const [warm, setWarm] = useState(readWarmFlag);
  // useMantineColorScheme 的类型含 "auto"；本应用 defaultColorScheme="light" 且从不写 auto，
  // 非 dark 一律归一为 light。
  const scheme = colorScheme === "dark" ? "dark" : "light";
  const mode = toPresentationMode(scheme, warm);
  const currentLabel = `当前配色：${presentationModeName(mode)}`;

  function applyMode(next: PresentationMode) {
    setColorScheme(toMantineScheme(next));
    for (const write of presentationStorageWrites(next)) {
      try {
        if (write.value === null) {
          localStorage.removeItem(write.key);
        } else {
          localStorage.setItem(write.key, write.value);
        }
      } catch {
        // 隐私模式/禁用 storage 时静默降级：本次会话内仍生效。
      }
    }
    if (toWarmFlag(next)) {
      document.documentElement.setAttribute("data-wengu-warm", "true");
    } else {
      document.documentElement.removeAttribute("data-wengu-warm");
    }
    setWarm(toWarmFlag(next));
  }

  return (
    <Tooltip
      label={presentationModeLabel(mode)}
      position="bottom-end"
      openDelay={300}
    >
      <SegmentedControl
        size="xs"
        value={mode}
        onChange={(value) => applyMode(value as PresentationMode)}
        data={[
          { label: "浅色", value: "light" },
          { label: "护眼", value: "warm" },
          { label: "深色", value: "dark" },
        ]}
        aria-label={currentLabel}
        title={currentLabel}
      />
    </Tooltip>
  );
}

// P7-1 R2：字号两档开关（正常 / 大字）。按钮文案沿用“描述目标”纪律：
// 正常档显示“大字”（点下去放大），大字档显示“标准”（点下去还原）。
export function FontScaleToggle() {
  const [pref, setPref] = useState<FontScalePreference>(readFontScalePreference);
  const label = pref === "large" ? "切换到标准字号" : "切换到大字模式";

  function apply(next: FontScalePreference) {
    try {
      localStorage.setItem(FONT_SCALE_STORAGE_KEY, next);
    } catch {
      // 静默降级：本次会话内仍生效。
    }
    applyFontScale(next);
    setPref(next);
  }

  return (
    <Tooltip label={label} position="bottom-end" openDelay={300}>
      <Button
        variant="subtle"
        color="gray"
        size="compact-xs"
        aria-label={label}
        title={label}
        onClick={() => apply(pref === "large" ? "normal" : "large")}
      >
        {pref === "large" ? "标准" : "大字"}
      </Button>
    </Tooltip>
  );
}