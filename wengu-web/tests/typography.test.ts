import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

// P8-4 排版守卫：基准字号 / 绝对 px 清零 / 题干 md。
// P8-31：字号守卫从「钉裸 px 字面」改为「钉随 --mantine-scale 放大的 calc 形态」——
// 原守卫对「大字档字号不动」这一回归恒绿（§7 第 39 条，第 57 次）。运行时比值由 CDP 探针兜底。
// 渲染层观感（三档下可读性、大字档挤压、rem 缩放是否合意）不写自动靶——见卡面截图人工验收。

test("theme.fontSizes 每档随 --mantine-scale 放大：calc(px * var) 逐档字面钉死（P8-31）", () => {
  const src = read("src/theme.ts");
  const block = src.match(/fontSizes:\s*\{([\s\S]*?)\}/);
  assert.ok(block, "theme.ts 缺 fontSizes 定义");
  const entries = [...block[1].matchAll(/(\w+):\s*"([^"]+)"/g)].map(
    (match) => [match[1], match[2]],
  );
  // 两侧字面：键与值逐档写死，禁从 theme 常量反算。
  assert.deepEqual(entries, [
    ["xs", "calc(13px * var(--mantine-scale))"],
    ["sm", "calc(16px * var(--mantine-scale))"],
    ["md", "calc(18px * var(--mantine-scale))"],
    ["sub", "calc(14px * var(--mantine-scale))"],
    ["lg", "calc(20px * var(--mantine-scale))"],
    ["xl", "calc(24px * var(--mantine-scale))"],
  ]);
  // 形态断言：每档非裸 px，为 rem(...) 或含 var(--mantine-scale) 的 calc。
  for (const [, value] of entries) {
    assert.ok(
      /^rem\(/.test(value) || value.includes("var(--mantine-scale)"),
      `字号未随 scale 放大：${value}`,
    );
  }
});

test("屏显 fontSize 绝对 px 普查 == 0（PrintMistakesPage 打印域豁免）", () => {
  const violations: string[] = [];
  const walk = (dir: string) => {
    for (const entry of readdirSync(dir, { withFileTypes: true })) {
      const full = join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx")) {
        if (full.endsWith("PrintMistakesPage.tsx")) {
          return; // 打印域豁免（随 print.css 不动）
        }
        const hits = readFileSync(full, "utf8").match(/fontSize:\s*\d+/g);
        if (hits) {
          violations.push(`${full.replace(/\\/g, "/")} -> ${hits.join(" ")}`);
        }
      }
    }
  };
  walk(join(WEB_ROOT, "src"));
  assert.deepEqual(violations, []);
});

test("题干渲染处显式 size=md：ReviewPage 原题重做 + QuizQuestionCard", () => {
  assert.match(
    read("src/pages/ReviewPage.tsx"),
    /<Text size="md" component="div">\n\s*<MathText text=\{item\.problem_text/,
  );
  assert.match(
    read("src/components/QuizQuestionCard.tsx"),
    /<Text size="md" component="div">\n\s*<MathText text=\{question\.prompt/,
  );
});
