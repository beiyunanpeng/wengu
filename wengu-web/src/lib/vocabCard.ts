import type { RecitationDueItem, VocabDetailItem } from "../api/types";

export const MAX_DETAIL_PROMPTS = 20;

export type VocabCardSection =
  | { kind: "text"; label: string; value: string }
  | { kind: "notice"; label: string }
  | { kind: "roots"; label: string; value: VocabDetailItem["word_roots"] };

export function buildCardSections(detail: VocabDetailItem): VocabCardSection[] {
  const sections: VocabCardSection[] = [];
  if (detail.unaudited) {
    sections.push({ kind: "notice", label: "数据未审核" });
  }
  if (detail.phonetic) {
    sections.push({ kind: "text", label: "音标", value: detail.phonetic });
  }
  if (detail.definition) {
    sections.push({ kind: "text", label: "英文释义", value: detail.definition });
  }
  if (detail.exchange) {
    sections.push({ kind: "text", label: "词形", value: detail.exchange });
  }
  if (detail.exam_tags.length > 0) {
    sections.push({
      kind: "text",
      label: "考试标签",
      value: detail.exam_tags.join(" · "),
    });
  }
  if (detail.collins) {
    sections.push({ kind: "text", label: "柯林斯星级", value: detail.collins });
  }
  if (detail.oxford) {
    sections.push({ kind: "text", label: "牛津词表", value: detail.oxford });
  }
  if (detail.word_roots.length > 0) {
    sections.push({ kind: "roots", label: "词根链", value: detail.word_roots });
  }
  if (detail.senior_tier) {
    sections.push({ kind: "text", label: "高中学段", value: detail.senior_tier });
  }
  return sections;
}

export function collectPagePrompts(
  dueItems: readonly RecitationDueItem[],
): string[] {
  return [
    ...new Set(dueItems.map((entry) => entry.item.prompt)),
  ].slice(0, MAX_DETAIL_PROMPTS);
}
