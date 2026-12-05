// P8-9 题库列表（H1/BankPage）静态守卫：列头集合 / 20 分页 / q 贯通 / 导出+PII / 空态双态。
// 运行态（表格渲染、大字号叠加）不写自动靶——见卡面截图人工验收。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("LIST_COLUMNS 列头字面集合与行单元格一致（表头由集合派生）", () => {
  const src = read("src/pages/BankPage.tsx");
  const columns = src.match(/const LIST_COLUMNS = \[([\s\S]*?)\] as const;/);
  assert.ok(columns, "缺 LIST_COLUMNS 定义");
  const names = [...columns[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(names, [
    "题目",
    "考点",
    "学科",
    "题型",
    "校验状态",
    "状态",
    "操作",
  ]);
  assert.ok(
    src.includes("{LIST_COLUMNS.map((column) => ("),
    "表头必须由 LIST_COLUMNS 派生",
  );
  // 行单元格数 == 列头数：列头增删而单元格不跟随时即红。
  assert.equal((src.match(/<Table\.Td(?:\s+style=\{STICKY_OPERATION\})?>/g) ?? []).length, names.length);
  assert.ok(src.includes("排序键：id 倒序"), "缺排序键声明");
});

test("分页：PAGE_SIZE = 20 字面 + Pagination + limit/offset（P8-8 §2.5）", () => {
  const src = read("src/pages/BankPage.tsx");
  assert.match(src, /const PAGE_SIZE = 20;/);
  // 词边界：`<PaginationRemoved` 之类同前缀不算分页存在。
  assert.match(src, /<Pagination[\s>]/);
  assert.ok(src.includes("limit: PAGE_SIZE,"));
  assert.ok(src.includes("setOffset((page - 1) * PAGE_SIZE)"));
});

test("题目关键词 q 贯通：endpoints 传参 + BankPage 搜索框绑定（不传即红）", () => {
  const endpoints = read("src/api/endpoints.ts");
  assert.match(
    endpoints,
    /interface BankItemFilters \{[\s\S]*?q\?: string;[\s\S]*?\}/,
  );
  // q 必须落在 listBankItems 函数体内（listMistakes 亦有同名 q 行，全文匹配会失去特异性）。
  const fnStart = endpoints.indexOf("export function listBankItems");
  assert.ok(fnStart >= 0, "缺 listBankItems");
  const fnEnd = endpoints.indexOf("export function", fnStart + 1);
  const body = endpoints.slice(fnStart, fnEnd);
  assert.ok(
    body.includes('params.set("q", filters.q)'),
    "listBankItems 未传 q",
  );
  const src = read("src/pages/BankPage.tsx");
  assert.ok(src.includes('label="题目关键词"'));
  assert.ok(src.includes("q: q || undefined,"));
  assert.ok(src.includes("setQ(qInput.trim())"));
});

test("导出当前筛选全部 + PII 提醒与备份页同口径（CSV BOM/CRLF，删提醒即红）", () => {
  const src = read("src/pages/BankPage.tsx");
  assert.ok(src.includes("导出当前筛选全部"));
  assert.ok(src.includes("请勿上传到任何外部服务"));
  assert.ok(src.includes("URL.createObjectURL(blob)"));
  assert.ok(src.includes("\\uFEFF"), "CSV 需 UTF-8 BOM");
  assert.ok(src.includes('"\\r\\n"'), "CSV 行尾需 CRLF");
});

test("空态双态：有筛选/搜索 → 没有匹配的题目；无 → 还没有题目", () => {
  const src = read("src/pages/BankPage.tsx");
  assert.ok(src.includes("没有匹配的题目"));
  assert.ok(src.includes("还没有题目"));
  assert.ok(src.includes("hasFilter ? ("));
});
test("P8-17 R1：手填主考点纯筛选学科（useSubjects → CategoryPicker subject；不进入库 payload）", () => {
  const src = read("src/pages/BankPage.tsx");
  assert.ok(src.includes('import { useSubjects } from "../lib/useSubjects";'));
  assert.ok(src.includes("const subjects = useSubjects();"));
  assert.ok(src.includes('label="学科（筛选考点）"'));
  assert.ok(
    src.includes("subject={handSubjectFilter ?? undefined}"),
    "主考点 CategoryPicker 未接线筛选学科",
  );
  // 纯筛选：入库 payload 不得含 subject（学科由后端按考点回填，第 53 次裁定延伸）。
  const start = src.indexOf("await createBankItem({");
  assert.ok(start >= 0, "缺 createBankItem 调用");
  const end = src.indexOf("});", start);
  const payload = src.slice(start, end);
  assert.ok(!payload.includes("subject"), "筛选学科误入 createBankItem payload");
  assert.ok(payload.includes("topic_id: topicId"));
});
