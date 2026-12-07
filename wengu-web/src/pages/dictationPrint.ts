import type { DictationSheetDetail, DictationSheetItem } from "../api/types.ts";

export interface DictationPrintRow {
  item_id: number;
  unit: string | null;
  status: DictationSheetItem["status"];
  kind: DictationSheetItem["kind"];
  /** P8-38：语文 passage 出挖空版（印上句、留空默下句）。 */
  cloze: boolean;
  /** 形态是 passage 但上句为空：不生成挖空，如实报告。 */
  clozeMissing: boolean;
  prompt?: string;
}

function isClozeEligible(prompt: string | undefined): boolean {
  return typeof prompt === "string" && prompt.trim().length > 0;
}

// 定案⑥：挂音频的卷面行内不得出现 prompt 字段，否则听写退化成抄写。
// P8-38：passage 行只在默写卷（未挂音频）里出挖空；answer 永不上卷面。
export function buildPrintRows(
  detail: DictationSheetDetail,
): DictationPrintRow[] {
  const listening = detail.sheet.audio_ref !== null;
  return detail.items.map((item) => {
    if (listening) {
      return {
        item_id: item.item_id,
        unit: item.unit,
        status: item.status,
        kind: item.kind,
        cloze: false,
        clozeMissing: false,
      };
    }
    const passage = item.kind === "passage";
    const eligible = isClozeEligible(item.prompt);
    return {
      item_id: item.item_id,
      unit: item.unit,
      status: item.status,
      kind: item.kind,
      cloze: passage && eligible,
      clozeMissing: passage && !eligible,
      prompt: item.prompt,
    };
  });
}
