// P8-6：清空练习记录链路自 RecordsPage 整体迁移至 ParentPage。
// 本文件同时钉两侧：RecordsPage 零残留 + ParentPage 三件套与门控（沿用 P8-5 折入补强断言形态）。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("RecordsPage 回归纯展示：clearPractice/清空练习记录/clearOpen 零命中", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.ok(!src.includes("clearPractice"), "RecordsPage 残留 clearPractice 调用");
  assert.ok(!src.includes("清空练习记录"), "RecordsPage 残留清空按钮/弹窗文案");
  assert.ok(!src.includes("clearOpen"), "RecordsPage 残留弹窗状态");
  assert.ok(!src.includes("useParentSession"), "RecordsPage 不再需要家长会话门控");
});

test("ParentPage 清空链路三件套齐 + unlocked 门控 + 反反转（P8-5 补强形态）", () => {
  const src = read("src/pages/ParentPage.tsx");
  assert.match(src, /clearPractice/);
  assert.match(src, /清空练习记录/);
  assert.match(src, /clearOpen/);
  assert.match(src, /const \{ unlocked \} = useParentSession\(\)/);
  // 2026-12-03 审核方折入补强：原 `indexOf(a) < indexOf(b)` 在 a 缺失（-1）时恒真，
  // 门控被反转成 `{!unlocked && (` 也抓不住——补存在性断言 + 反反转断言。
  const gate = src.indexOf("{unlocked && (");
  assert.ok(gate >= 0, "unlocked 门控必须存在");
  assert.ok(gate < src.indexOf("清空练习记录"));
  assert.ok(!src.includes("{!unlocked && ("), "门控条件不得被反转");
  // DoD6：未解锁显示"需家长解锁"提示，且提示在操作区门控之前（锁定分支不渲染操作区）。
  const hint = src.indexOf("需家长解锁");
  assert.ok(hint >= 0, "未解锁提示必须存在");
  assert.ok(hint < gate, "未解锁提示必须先于操作区门控");
});

test("/parent 路由已注册且指向 ParentPage（DoD6 静态）", () => {
  const src = read("src/App.tsx");
  assert.ok(
    src.includes('import ParentPage from "./pages/ParentPage";'),
    "App.tsx 缺 ParentPage 导入",
  );
  assert.ok(
    src.includes('<Route path="parent" element={<ParentPage />} />'),
    "App.tsx 缺 /parent 路由",
  );
});

test("S3 双列表列头：attempts 6 列（不摆作答空列）+ practice 7 列（含作答）", () => {
  const src = read("src/pages/RecordsPage.tsx");
  const attempt = src.match(/const ATTEMPT_COLUMNS = \[([\s\S]*?)\] as const;/);
  const practice = src.match(/const PRACTICE_COLUMNS = \[([\s\S]*?)\] as const;/);
  assert.ok(attempt && practice, "缺双列表列头定义");
  const attemptNames = [...attempt[1].matchAll(/"([^"]+)"/g)].map(
    (match) => match[1],
  );
  const practiceNames = [...practice[1].matchAll(/"([^"]+)"/g)].map(
    (match) => match[1],
  );
  assert.deepEqual(attemptNames, ["时间", "结果", "来源", "学科", "题目", "操作"]);
  assert.deepEqual(practiceNames, [
    "时间",
    "类型",
    "结果",
    "学科",
    "题目",
    "作答",
    "操作",
  ]);
  assert.ok(
    !attemptNames.includes("作答"),
    "考核行 answer_text 恒 NULL，不摆作答空列",
  );
  assert.ok(src.includes("作答不入库（考核只记对错）"), "作答不入库说明必须保留");
  assert.ok(
    src.includes("{ATTEMPT_COLUMNS.map((column) => ("),
    "考核表头必须由集合派生",
  );
  assert.ok(
    src.includes("{PRACTICE_COLUMNS.map((column) => ("),
    "变式表头必须由集合派生",
  );
  // 数据两表 13 个单元格 + 聚合两表 12 个（每表 6 列；见文件内 PracticeStatsCard）。
  assert.equal(
    (src.match(/<Table\.Td(?:\s+style=\{STICKY_OPERATION\})?>/g) ?? []).length,
    attemptNames.length + practiceNames.length + 12,
  );
  assert.ok(src.includes("排序键：记录 id 倒序"), "缺排序键声明");
});

test("S3 双列表各自导出当前筛选全部：CSV BOM/CRLF + PII 提醒（两处）", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.equal((src.match(/导出当前筛选全部/g) ?? []).length, 2);
  assert.equal((src.match(/请勿上传到任何外部服务/g) ?? []).length, 2);
  assert.equal((src.match(/URL\.createObjectURL\(blob\)/g) ?? []).length, 2);
  assert.ok(src.includes("\\uFEFF"), "CSV 需 UTF-8 BOM");
  assert.ok(src.includes('"\\r\\n"'), "CSV 行尾需 CRLF");
});

test("未判态回归：CorrectnessBadge null → 「未判」；answer_text 不摆空列", () => {
  const src = read("src/pages/RecordsPage.tsx");
  // 结构断言：null 分支内部必须渲染「未判」（全文出现不够——CSV 助手也有「未判」字样）。
  assert.match(
    src,
    /correct === null\)\s*\{[\s\S]*?未判[\s\S]*?<\/Badge>/,
    "null 分支必须渲染「未判」徽标",
  );
  assert.ok(
    !src.includes("孩子的作答："),
    "逐行摆「孩子的作答」属旧卡片形态，已由表下说明替代",
  );
  assert.ok(src.includes("作答不入库（考核只记对错）"));
});

test("S3 分页保持：PAGE_SIZE=20 + 两个 Pagination", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.match(src, /const PAGE_SIZE = 20;/);
  assert.equal((src.match(/<Pagination[\s>]/g) ?? []).length, 2);
  assert.ok(src.includes("setAttemptOffset((page - 1) * PAGE_SIZE)"));
  assert.ok(src.includes("setPracticeOffset((page - 1) * PAGE_SIZE)"));
});

test("空态双态（S3 practice）：有类型筛选 → 没有匹配；无 → 还没有", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.ok(src.includes("没有匹配的变式/加练记录"));
  assert.ok(src.includes("还没有变式/加练记录"));
  assert.ok(src.includes('practiceKind !== "all" ? ('));
});


test("P8-20：两表学科筛选/搜索接线 + 未分科徽标（useSubjects）", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.ok(src.includes('import { useSubjects } from "../lib/useSubjects";'));
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.equal(
    (src.match(/label="按学科筛选"/g) ?? []).length,
    3,
    "两表各一个学科筛选",
  );
  assert.equal((src.match(/label="题目关键词"/g) ?? []).length, 2);
  assert.ok(src.includes("subject: attemptSubject ?? undefined,"));
  assert.ok(src.includes("q: attemptQ || undefined,"));
  assert.ok(src.includes("subject: practiceSubject ?? undefined,"));
  assert.ok(src.includes("q: practiceQ || undefined,"));
  assert.ok(src.includes("未分科"), "subject=None 行必须显「未分科」徽标");
});

test("P8-21：练习效果聚合展示区（两维表 + 客观/自评分列 + 覆盖率 + 反虚假精确注记）", () => {
  const src = read("src/pages/RecordsPage.tsx");
  assert.ok(src.includes("getPracticeStats("), "缺聚合调用");
  assert.ok(src.includes("subject: statsSubject ?? undefined"));
  assert.ok(src.includes("练习效果聚合"));
  assert.ok(src.includes("客观正确率") && src.includes("自评正确率"));
  assert.ok(src.includes("覆盖率"));
  assert.ok(src.includes("空白未答不建作答记录"), "缺 D19 反虚假精确注记");
  assert.ok(src.includes("覆盖率分母"), "缺 D20 分母说明");
  assert.ok(src.includes("分列显示、不混算"), "缺 D27 分列说明");
  assert.ok(src.includes("按知识点"));
});
