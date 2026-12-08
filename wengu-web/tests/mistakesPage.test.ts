// P8-11 错题本（N1/MistakesPage）静态守卫：表格列头 / CSV 导出+PII / 保留导出打印 / 20 分页 / 空态双态。
// 表格观感与大字档叠加不写自动靶——见卡面截图人工验收。
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("LIST_COLUMNS 列头字面集合与行单元格一致（表头由集合派生）", () => {
  const src = read("src/pages/MistakesPage.tsx");
  const columns = src.match(/const LIST_COLUMNS = \[([\s\S]*?)\] as const;/);
  assert.ok(columns, "缺 LIST_COLUMNS 定义");
  const names = [...columns[1].matchAll(/"([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(names, ["编号", "题目", "知识点", "错因", "入本时间", "操作"]);
  assert.ok(
    src.includes("{LIST_COLUMNS.map((column) => ("),
    "表头必须由 LIST_COLUMNS 派生",
  );
  assert.equal((src.match(/<Table\.Td(?:\s+style=\{STICKY_OPERATION\})?>/g) ?? []).length, names.length);
  assert.ok(src.includes("排序键：错题 id 倒序"), "缺排序键声明");
});

test("导出当前筛选全部：CSV BOM/CRLF + 分页拉全量 + PII 提醒与备份页同口径", () => {
  const src = read("src/pages/MistakesPage.tsx");
  assert.ok(src.includes("导出当前筛选全部"));
  assert.ok(src.includes("请勿上传到任何外部服务"));
  assert.ok(src.includes("URL.createObjectURL(blob)"));
  assert.ok(src.includes("\\uFEFF"), "CSV 需 UTF-8 BOM");
  assert.ok(src.includes('"\\r\\n"'), "CSV 行尾需 CRLF");
  assert.ok(src.includes("limit: 200,"), "导出需按 200/页 循环拉全量");
});

test("保留「导出打印」PDF 跳转（与 CSV 导出两按钮并存）", () => {
  const src = read("src/pages/MistakesPage.tsx");
  assert.ok(src.includes("导出打印"));
  assert.ok(src.includes("buildPrintMistakesQuery"));
  assert.ok(src.includes("/print/mistakes"));
});

test("分页：PAGE_SIZE = 20 字面 + Pagination 保持", () => {
  const src = read("src/pages/MistakesPage.tsx");
  assert.match(src, /const PAGE_SIZE = 20;/);
  assert.match(src, /<Pagination[\s>]/);
  assert.ok(src.includes("setOffset((page - 1) * PAGE_SIZE)"));
});

test("空态双态：有筛选 → 没有匹配的错题；无 → 还没有错题", () => {
  const src = read("src/pages/MistakesPage.tsx");
  assert.ok(src.includes("没有匹配的错题"));
  assert.ok(src.includes("还没有错题"));
  assert.ok(src.includes("hasFilters"));
});
test("P8-17 R2：学科筛选 Select 走 URL 真源 + 主考点按学科收窄", () => {
  const src = read("src/pages/MistakesPage.tsx");
  assert.ok(src.includes('import { useSubjects } from "../lib/useSubjects";'));
  assert.ok(src.includes('label="按学科筛选"'));
  assert.match(
    src,
    /function writeSubject\(value: string \| null\)[\s\S]{0,260}next\.set\("subject", value\)/,
    "writeSubject 必须写 URL",
  );
  assert.ok(src.includes("onChange={(value) => {\n                  writeSubject(value);"));
  assert.ok(
    src.includes("subject={subject ?? undefined}"),
    "主考点 CategoryPicker 未接线学科",
  );
});

test("P9-1：错题详情毕业态复活入口（自评不会 / 同类题判错）+ 不新建错题提示", () => {
  const src = read("src/pages/MistakeDetailPage.tsx");
  assert.ok(src.includes("getReviveInfo"));
  assert.ok(src.includes("reviveMistake"));
  assert.ok(
    src.includes("reviveInfo?.graduated && detail.status === \"active\""),
    "复活入口必须只在毕业态且错题活跃时渲染",
  );
  assert.ok(src.includes("自评不会，重新复习"));
  assert.ok(src.includes("重做同类题判错"));
  assert.ok(src.includes("不新建错题"));
  assert.ok(src.includes('submitRevive("system_quiz")'));
  assert.ok(
    src.includes("question_id: reviveInfo?.quiz?.question_id"),
    "同类题提交必须带服务端下发的 question_id",
  );
});

test("P9-1：revive 端点接线（GET 只读入口 / POST 提交同路径）", () => {
  const src = read("src/api/endpoints.ts");
  const getStart = src.indexOf("export function getReviveInfo");
  assert.ok(getStart >= 0, "缺 getReviveInfo");
  const getEnd = src.indexOf("export function", getStart + 1);
  const getBody = src.slice(getStart, getEnd);
  assert.ok(getBody.includes("`/api/reviews/${mistakeId}/revive`"));
  assert.ok(getBody.includes("apiRequest<ReviveInfoResponse>"));

  const postStart = src.indexOf("export function reviveMistake");
  assert.ok(postStart >= 0, "缺 reviveMistake");
  const postEnd = src.indexOf("export function", postStart + 1);
  const postBody = src.slice(postStart, postEnd);
  assert.ok(postBody.includes("`/api/reviews/${mistakeId}/revive`"));
  assert.ok(postBody.includes('"POST"'));
  assert.ok(postBody.includes("ReviveResponse"));
});
