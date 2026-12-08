// P8-29 备份页静态守卫：J1 三要素 / 恢复文档链接化 / 只读校验接线。
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const WEB_ROOT = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (rel: string) => readFileSync(join(WEB_ROOT, rel), "utf8");

test("P8-29 J1：备份页写清不含 PIN / 音频（data/audio）/ 退役缓存", () => {
  const src = read("src/pages/BackupPage.tsx");
  assert.ok(src.includes("不含 PIN"));
  assert.ok(src.includes("不含音频（data/audio）"));
  assert.ok(src.includes("不含退役缓存"));
});

test("P8-29 恢复步骤链接化：文档与 restore.ps1 可点，且不新造恢复端点", () => {
  const page = read("src/pages/BackupPage.tsx");
  assert.ok(
    page.includes(
      "https://github.com/beiyunanpeng/wengu/blob/main/docs/deploy/backup-restore.md",
    ),
  );
  assert.ok(
    page.includes(
      "https://github.com/beiyunanpeng/wengu/blob/main/scripts/restore.ps1",
    ),
  );
  const endpoints = read("src/api/endpoints.ts");
  assert.ok(endpoints.includes("export function verifyBackup"));
  assert.ok(
    endpoints.includes("`/api/backup/verify/${encodeURIComponent(filename)}`"),
  );
  assert.equal(endpoints.includes("/api/backup/restore"), false);
});

test("P8-29 校验触发：列表行有只读校验按钮并渲染 problems", () => {
  const src = read("src/pages/BackupPage.tsx");
  assert.ok(src.includes("handleVerify(item.filename)"));
  assert.ok(src.includes("只读校验"));
  assert.ok(src.includes("verification.problems.map"));
});
