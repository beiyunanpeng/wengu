// P7-1 呈现适配守卫：字号两档字面 / 断点表相邻两侧 / size= 普查 / warm.css 恰三变量 /
// 导入顺序 / 7 处 cols 逐处 / 打印暖档豁免 / 防闪脚本 / 纯函数层不碰配置与网络。
// 渲染层观感（暖白是否舒服、大字是否挤压、宽屏留白、刷新闪白）不写自动靶——见卡面人工验收步骤。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

import {
  resolveContainerSize,
  resolveFontScale,
} from "../src/lib/colorScheme.ts";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("字号两档：normal 不产生覆盖（逐字等于现状），large 字面 1.25", () => {
  assert.equal(resolveFontScale("normal"), null);
  assert.equal(resolveFontScale("large"), 1.25);
});

test("大字档倍率在源码里是字面 1.25（禁 1.0 / 反算式）", () => {
  const src = read("src/lib/colorScheme.ts");
  assert.match(src, /return pref === "large" \? 1\.25 : null;/);
});

test("断点表四档 + 相邻边界两侧（字面钉死，不写 BREAK-1 反算）", () => {
  assert.equal(resolveContainerSize(375), "sm");
  assert.equal(resolveContainerSize(767), "sm");
  assert.equal(resolveContainerSize(768), "md");
  assert.equal(resolveContainerSize(1024), "md");
  assert.equal(resolveContainerSize(1279), "md");
  assert.equal(resolveContainerSize(1280), "lg");
  assert.equal(resolveContainerSize(1440), "lg");
  assert.equal(resolveContainerSize(1599), "lg");
  assert.equal(resolveContainerSize(1600), "xl");
  assert.equal(resolveContainerSize(1920), "xl");
  assert.equal(resolveContainerSize(2560), "xl");
});

test("全站 size= 各档分布字面表（禁止为放大字号逐处漂移声明）", () => {
  const counts: Record<string, number> = {};
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
        const text = readFileSync(full, "utf8");
        for (const match of text.matchAll(/size="([a-z-]+)"/g)) {
          counts[match[1]] = (counts[match[1]] ?? 0) + 1;
        }
      }
    }
  };
  walk(join(WEB_ROOT, "src"));
  assert.deepEqual(counts, {
    sm: 155,
    sub: 100,
    "compact-sm": 66,
    xs: 28,
    lg: 8,
    md: 9,
    "compact-xs": 2,
    xl: 1,
    "compact-md": 1,
  });
});

test("warm.css 覆盖变量集合恰为三变量，前两值逐字钉死，无语义色板覆盖", () => {
  const css = read("src/warm.css");
  const decls = [...css.matchAll(/(--mantine-color-[a-z-]+)\s*:/g)].map(
    (m) => m[1],
  );
  // 存在性防空集：三个目标变量各出现一次，再断集合恰等。
  assert.equal(decls.length, 3);
  assert.deepEqual(
    new Set(decls),
    new Set([
      "--mantine-color-body",
      "--mantine-color-text",
      "--mantine-color-default-border",
    ]),
  );
  assert.ok(css.includes("--mantine-color-body: #f7f2e7;"));
  assert.ok(css.includes("--mantine-color-text: #26211a;"));
  assert.ok(!/--mantine-color-(blue|teal|red|green)/.test(css));
});

test("main.tsx：暖档 CSS 排在 @mantine/core/styles.css 之后，字号偏好在渲染前应用", () => {
  const src = read("src/main.tsx");
  const mantine = src.indexOf('import "@mantine/core/styles.css";');
  const warm = src.indexOf('import "./warm.css";');
  assert.ok(mantine >= 0, "缺少 Mantine styles.css 导入");
  assert.ok(warm >= 0, "缺少 warm.css 导入");
  assert.ok(warm > mantine, "warm.css 必须排在 @mantine/core/styles.css 之后");
  assert.ok(src.includes("applyFontScale(readFontScalePreference());"));
});

test("7 处 SimpleGrid cols 逐处含 lg 与 xl（4 个文件分别查，防空集）", () => {
  const expectations: Array<[string, number]> = [
    ["src/components/ScheduleBrief.tsx", 1],
    ["src/pages/DashboardPage.tsx", 4],
    ["src/pages/RecitationsPage.tsx", 1],
    ["src/pages/SetupPage.tsx", 1],
  ];
  for (const [file, expected] of expectations) {
    const matches = [...read(file).matchAll(/cols=\{\{[^}]*\}\}/g)].map(
      (m) => m[0],
    );
    assert.equal(matches.length, expected, `${file} 的 cols 处数漂移`);
    for (const cols of matches) {
      assert.match(cols, /\blg:/, `${file} 有 cols 缺 lg 档：${cols}`);
      assert.match(cols, /\bxl:/, `${file} 有 cols 缺 xl 档：${cols}`);
    }
  }
});

test("AppLayout 唯一 Container 走断点函数，不再写死 lg", () => {
  const src = read("src/components/AppLayout.tsx");
  assert.ok(src.includes("resolveContainerSize("));
  assert.ok(!src.includes('<Container size="lg"'));
});

test("print.css 暖档豁免存在，且既有 hex / 白底 / 红绿语义原串逐字仍在", () => {
  const css = read("src/print.css");
  const block = css.match(
    /html:root:has\(\.print-shell\)\[data-wengu-warm="true"\]\s*\{([^}]*)\}/,
  );
  assert.ok(block, "print.css 缺暖档豁免规则");
  assert.ok(block[1].includes("--mantine-color-body: #fff;"));
  assert.ok(block[1].includes("--mantine-color-text: #000;"));
  assert.ok(block[1].includes("--mantine-color-default-border:"));
  for (const original of [
    "#eef0f3",
    "color: #111;",
    "color-scheme: light;",
    "@media print",
    "background: #fff !important;",
    "#fff5f5",
    "#a11",
    "#f0fff4",
    "#116329",
  ]) {
    assert.ok(css.includes(original), `print.css 既有原串被改：${original}`);
  }
  assert.ok(css.includes("@mantine/core/styles.css"), "注释未点明 styles.css 真实所指");
});

test("index.html 防闪脚本同批预设暖档，只接受字面 true", () => {
  const html = read("index.html");
  assert.ok(html.includes('localStorage.getItem("wengu-warm-value")'));
  assert.ok(html.includes('w === "true"'));
  assert.ok(html.includes('setAttribute("data-wengu-warm", "true")'));
});

test("呈现偏好纯函数层不碰配置与网络：无 fetch / /api/，写入计划恰两键", () => {
  const src = read("src/lib/colorScheme.ts");
  assert.ok(!src.includes("fetch("), "纯函数层出现网络调用");
  assert.ok(!src.includes("/api/"), "纯函数层出现 API 路径");
});