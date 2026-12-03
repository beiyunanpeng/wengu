export interface TopicLabelInput {
  name: string;
  subject: string;
  grade?: string | null;
  semester?: string | null;
}

// P8-3 D03=A：知识点下拉副标题。grade 是 Text 列，盘上既有 "9" 也有 "七年级"：
// 纯数字 10–16 是「册」语义（设计文档 §14 已知坑），1–9 是年级；其余原文透传。
function formatGrade(grade: string | null | undefined): string | null {
  if (!grade) {
    return null;
  }
  if (/^\d+$/.test(grade)) {
    const value = Number(grade);
    if (value >= 10 && value <= 16) {
      return `册${grade}`;
    }
    if (value >= 1 && value <= 9) {
      return `${grade} 年级`;
    }
  }
  return grade;
}

export function topicLabel(topic: TopicLabelInput): string {
  const parts = [topic.name, topic.subject];
  const grade = formatGrade(topic.grade);
  if (grade) {
    parts.push(topic.semester ? `${grade}${topic.semester}` : grade);
  }
  return parts.join(" · ");
}
