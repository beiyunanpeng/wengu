import type { SeedVocabReport } from "../api/types";

export const SEED_REQUEST_TIMEOUT_MS = 120_000;

export function describeSeedReport(report: SeedVocabReport): string {
  return `档位 ${report.band}，扫描 ${report.seen} 条，新建 ${report.created} 条，完全重复 ${report.duplicate_exact} 条，大小写重复 ${report.duplicate_casefold} 条，无释义 ${report.null_answer} 条。`;
}

export function parseSeedVocabError(err: unknown): string {
  const status =
    err && typeof err === "object"
      ? (err as Record<string, unknown>).status
      : null;
  const message =
    err && typeof err === "object"
      ? (err as Record<string, unknown>).message
      : null;
  if (status === 409) {
    const detail =
      err && typeof err === "object"
        ? (err as Record<string, unknown>).detail
        : null;
    const code =
      detail && typeof detail === "object"
        ? (detail as Record<string, unknown>).detail
        : null;
    if (code && typeof code === "object") {
      const value = (code as Record<string, unknown>).code;
      if (value === "db_not_migrated") {
        return "数据库尚未升级到课标词表灌库所需版本，请先完成升级。";
      }
      if (value === "vocab_not_installed") {
        return "课标词表未安装，请先安装词表后再灌库。";
      }
      if (value === "vocab_invalid") {
        return "课标词表格式有误，请检查或重新生成词表。";
      }
    }
  }
  if (status === 0 && typeof message === "string" && message.includes("超时")) {
    return "灌库等待超时，服务端可能仍在完成。再点一次是安全的（幂等），不会重复入库。";
  }
  const fallback =
    typeof message === "string" && message ? message : "操作失败，请重试";
  return `课标词表灌库失败：${fallback}`;
}

export function seedButtonState({
  unlocked,
  busy,
  not_installed,
}: {
  unlocked: boolean;
  busy: boolean;
  not_installed: boolean;
}): { disabled: boolean; hint: string } {
  if (!unlocked) {
    return { disabled: true, hint: "请先解锁家长区后再灌库" };
  }
  if (busy) {
    return { disabled: true, hint: "正在灌库，请等待本次完成" };
  }
  if (not_installed) {
    return { disabled: true, hint: "未安装课标词表，暂不可灌库" };
  }
  return {
    disabled: false,
    hint: "只新增缺失词条，不覆盖已有条目；重复点击是安全的（幂等）",
  };
}
