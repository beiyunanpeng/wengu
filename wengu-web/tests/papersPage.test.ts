import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { NAV } from "../src/lib/nav.ts";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-22 R3：孩子选套按学科过滤，学科走 useSubjects 真源", () => {
  const src = read("src/pages/PapersPage.tsx");
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.ok(src.includes("listPapers(subject ?? undefined)"));
  assert.ok(!/const\s+\w*SUBJECTS?\s*=/.test(src), "禁止硬编码学科清单");
  assert.ok(src.includes("label=\"按学科筛选\""));
});

test("P8-22：孩子页读后端派生完成状态，不碰默写卷/打印域", () => {
  const src = read("src/pages/PapersPage.tsx");
  assert.ok(src.includes("paper.completed ?"));
  assert.ok(src.includes("getPaper("), "选套后按 id 重放卷面");
  assert.ok(!src.toLowerCase().includes("dictation"), "套卷页不得混入默写卷");
  assert.ok(!src.includes("print/paper"), "套卷页不经默写/打印域");
  assert.ok(src.includes("<MathText text={item.prompt} />"));
});

test("P8-22 R4/G6：组卷入口在家长新页且挂家长门控", () => {
  const src = read("src/pages/PapersAdminPage.tsx");
  assert.ok(src.includes("const { unlocked, loading: sessionLoading } = useParentSession();"));
  assert.ok(src.includes("{!sessionLoading && !unlocked}") || src.includes("if (!sessionLoading && !unlocked)"));
  assert.ok(src.includes("createPaper({"));
  assert.ok(src.includes("topic_id: topicId"));
  assert.ok(src.includes("seed: minutesSeed"));
  assert.ok(src.includes("count: total"));
  assert.ok(src.includes("<CategoryPicker"), "考点走既有 CategoryPicker");
  assert.ok(!/const\s+\w*SUBJECTS?\s*=/.test(src));
});

test("P8-22：导航新增孩子套卷 + 家长组卷（组卷仅家长可见）", () => {
  const papers = NAV.find((item) => item.to === "/papers");
  const admin = NAV.find((item) => item.to === "/papers-admin");
  assert.ok(papers && !papers.parentOnly, "孩子组必须有套卷入口");
  assert.ok(admin && admin.parentOnly, "组卷入口必须仅家长可见");
});
