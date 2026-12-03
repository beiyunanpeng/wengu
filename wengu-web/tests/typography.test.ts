import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync, readdirSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

// P8-4 排版守卫：基准字号 / 绝对 px 清零 / 题干 md。
// 渲染层观感（三档下可读性、大字档挤压、rem 缩放是否合意）不写自动靶——见卡面截图人工验收。

test("theme.fontSizes 基准档位钉字面：xs13 / sm16 / md18 / sub14", () => {
  const src = read("src/theme.ts");
  assert.match(src, /xs:\s*"13px"/);
  assert.match(src, /sm:\s*"16px"/);
  assert.match(src, /md:\s*"18px"/);
  assert.match(src, /sub:\s*"14px"/);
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
