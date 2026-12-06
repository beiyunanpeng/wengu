import type { SubjectInfo } from "../api/types";

// P8-2：学科下拉的统一数据源。Select 只吃这里的派生结果，禁止任何学科字面数组。
export function toSubjectOptions(subjects: SubjectInfo[]): string[] {
  return subjects.map((item) => item.name).sort();
}

export type SubjectEligibility = "local_seed" | "vocab_import";

// P8-30：eligible 标记由 /api/subjects 从 manifest 派生，前端只做过滤、不维护清单。
export function toEligibleSubjectOptions(
  subjects: SubjectInfo[],
  eligibility: SubjectEligibility,
): string[] {
  const flag =
    eligibility === "local_seed"
      ? "local_seed_eligible"
      : "vocab_import_eligible";
  return subjects
    .filter((item) => item[flag])
    .map((item) => item.name)
    .sort();
}
