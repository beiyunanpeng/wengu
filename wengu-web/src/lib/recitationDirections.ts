export type RecitationDirection = "en_zh" | "zh_en";

const MEANING_SPLIT = /[；;、]/;

/** P8-37：answer 用「；/;/、」并列多义；空串/未给返回空数组。 */
export function splitMeanings(answer: string | null | undefined): string[] {
  if (!answer) {
    return [];
  }
  return answer
    .split(MEANING_SPLIT)
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * 复习卡片双向：看英默中（默认）front=英文 prompt；
 * 看中默英 front=中文多义（仅屏幕展示，仍来自 answer 字段，绝不进打印卷）。
 */
export function directionFront(
  prompt: string,
  answer: string | null,
  direction: RecitationDirection,
): string {
  if (direction === "en_zh") {
    return prompt;
  }
  const meanings = splitMeanings(answer);
  return meanings.length > 0 ? meanings.join("；") : prompt;
}

export function directionBack(
  prompt: string,
  answer: string | null,
  direction: RecitationDirection,
): string {
  if (direction === "en_zh") {
    return answer ?? "";
  }
  return prompt;
}
