import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import { mistakesSubjectHref, reviewCta } from "../src/lib/dashboard.ts";
import { NAV } from "../src/lib/nav.ts";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const DASHBOARD = () =>
  readFileSync(join(WEB_ROOT, "src/pages/DashboardPage.tsx"), "utf8");

test("主 CTA：到期为 0 换文案，但目标路由不变（不做禁用态）", () => {
  assert.deepEqual(reviewCta(0), {
    label: "今天没有到期复习",
    to: "/review",
  });
  assert.deepEqual(reviewCta(1), { label: "开始今日复习", to: "/review" });
  assert.deepEqual(reviewCta(37), { label: "开始今日复习", to: "/review" });
});

test("主 CTA 只返回 label + to：没有 disabled 之类的第三态", () => {
  for (const dueTotal of [0, 1, 37]) {
    assert.deepEqual(Object.keys(reviewCta(dueTotal)).sort(), ["label", "to"]);
  }
});

test("主 CTA 与学科卡的目标都是侧栏里真实存在的路由", () => {
  const targets = [reviewCta(0).to, new URL(mistakesSubjectHref("数学"), "http://local").pathname];
  for (const target of targets) {
    assert.ok(
      NAV.some((item) => item.to === target),
      `${target} 不在 NAV 中`,
    );
  }
});

test("学科卡深链：学科名走 subject 查询参数，中文百分号编码后可原样解回", () => {
  const href = mistakesSubjectHref("数学");
  assert.equal(href, "/mistakes?subject=%E6%95%B0%E5%AD%A6");
  const url = new URL(href, "http://local");
  assert.equal(url.pathname, "/mistakes");
  assert.equal(url.searchParams.get("subject"), "数学");
});

test("学科卡深链：未挂考点与含分隔符的学科名都不破坏 query 结构", () => {
  for (const subject of ["未挂考点", "英语", "道德与法治", "a&b=c", "x y+z", "100%"]) {
    const url = new URL(mistakesSubjectHref(subject), "http://local");
    assert.equal(url.pathname, "/mistakes");
    assert.equal(url.searchParams.get("subject"), subject);
    assert.equal([...url.searchParams.keys()].length, 1);
  }
});

test("学科卡深链不带多余参数：进入即只按学科筛选", () => {
  const url = new URL(mistakesSubjectHref("数学"), "http://local");
  assert.deepEqual([...url.searchParams.keys()], ["subject"]);
});
test("P8-25：学科区是一张可展开表（非每科一卡网格），行内保留进错题本", () => {
  const src = DASHBOARD();
  assert.ok(src.includes("function SubjectTable("), "缺学科表组件");
  assert.ok(!src.includes("SubjectEntryCard"), "旧卡片形态必须移除");
  assert.ok(src.includes("aria-expanded={open}"), "展开控件必须暴露 aria-expanded");
  assert.ok(src.includes("{open ? \"收起\" : \"展开\"}"), "缺展开/收起文案");
  assert.ok(src.includes("onOpen={(subject) => navigate(mistakesSubjectHref(subject))}"),
    "行内必须保留进该科错题本跳转");
  assert.ok(src.includes("colSpan={6}"), "展开行必须整行铺开");
});

test("P8-25：展开行按 subject 过滤现有 concepts（纯前端、无新后端调用）", () => {
  const src = DASHBOARD();
  assert.match(
    src,
    /concepts\.filter\(\s*\(concept\) => concept\.subject === item\.subject,?\s*\)/,
    "展开内容必须按 concept.subject 过滤",
  );
  assert.ok(src.includes("emptyText={`${item.subject}还没有已确认的知识点"),
    "无该科 concepts 必须给空态");
  assert.ok(src.includes("<ConceptTable"), "复用现有 ConceptTable 单元格形态");
  // 复用字段：subject/name/category_name/mastery
  for (const field of ["subject", "name", "category_name", "mastery"]) {
    assert.ok(
      readFileSync(join(WEB_ROOT, "src/pages/DashboardPage.tsx"), "utf8").includes(field),
      `缺字段 ${field}`,
    );
  }
  // 零新后端调用：本页只 getDashboard，不得出现别的聚合端点
  const calls = [...src.matchAll(/from "\.\.\/api\/endpoints"/g)];
  assert.equal(calls.length, 1);
  assert.ok(src.includes("getDashboard()"));
  assert.ok(!/getDashboard\(\{[^)]/.test(src), "禁止给看板新增窗口参数（K3 沿用现有）");
});

test("P8-25：学科行 data 源自 getDashboard.subjects，看板不写死学科清单", () => {
  const src = DASHBOARD();
  assert.ok(src.includes("subjects={data.subjects}"));
  assert.ok(src.includes("concepts={data.mastery.concepts}"));
  assert.ok(!/const\s+\w*SUBJECTS?\s*=/.test(src), "禁止学科字面数组");
  assert.ok(!src.includes('["语文"'), "禁止硬编码学科清单");
  // K3：不新增时间窗口参数/学期维度
  assert.ok(!src.includes("week_start="), "不得新增窗口参数");
  assert.ok(!src.includes("semester"), "不做学期维度");
});


test("P8-24 D26=A：中断率只在家长解锁后展示，孩子页无中断次数", () => {
  const src = DASHBOARD();
  assert.ok(src.includes("const { unlocked } = useParentSession();"));
  const gate = src.indexOf("{unlocked && (");
  const metric = src.indexOf("专注中断率");
  assert.ok(gate >= 0 && metric > gate, "中断率必须位于家长门控内");
  assert.ok(!src.includes('label="中断次数"'), "孩子页不得单列中断次数");
  assert.ok(src.includes("仅家长可见"));
  assert.ok(src.includes("data.pomodoro_interrupt_rate"));
});

test("P9-3 D9'：看板孩子共见区展示最新周报（GET 去门禁）纯文本", () => {
  const src = DASHBOARD();
  assert.ok(src.includes("getParentReports()"), "看板必须读取周报");
  assert.ok(src.includes("<LatestParentReport />"), "看板必须挂载周报卡");
  assert.ok(src.includes("最新家长周报"), "缺周报卡标题");
  assert.ok(src.includes("{report.narrative}"), "缺正文纯文本渲染");
  assert.ok(!src.includes("dangerouslySetInnerHTML"), "周报正文不得注入 HTML");
});
