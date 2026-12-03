import { toISODate } from "./dates.ts";

// P8-7：/review?date= 参数解析（D25=B）。只做 ISO 形状 + 合法日历日期校验；
// 非法/空/越界年一律回今天。区间越界（跨度）由后端 422 兜底，前端不复制。
export function parseReviewDate(raw: string | null | undefined): string {
  const today = toISODate(new Date());
  if (!raw) {
    return today;
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
  if (!match) {
    return today;
  }
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (year < 1 || year > 9999) {
    return today;
  }
  const value = new Date(Date.UTC(year, month - 1, day));
  if (
    value.getUTCFullYear() !== year ||
    value.getUTCMonth() !== month - 1 ||
    value.getUTCDate() !== day
  ) {
    return today;
  }
  return raw;
}
