import type { SubjectInfo } from "../api/types";

// P8-2：学科下拉的统一数据源。Select 只吃这里的派生结果，禁止任何学科字面数组。
export function toSubjectOptions(subjects: SubjectInfo[]): string[] {
  return subjects.map((item) => item.name).sort();
}
