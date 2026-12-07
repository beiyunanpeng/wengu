import {
  Alert,
  Button,
  Card,
  Code,
  Group,
  ScrollArea,
  Stack,
  Text,
} from "@mantine/core";
import { useState } from "react";

import {
  TRANSCRIBE_PROMPT,
  TRANSCRIBE_TEMPLATE_VERSION,
  TRANSCRIBE_USAGE,
} from "../lib/transcribeHelp";

/**
 * P8-35：产品内可复制的「使用说明 + 提示词」。
 * 内容是与 docs/templates/doubao_transcribe_v1.md 逐字一致的内嵌常量
 * （守卫测试防漂移），运行时绝不 fetch docs。
 */
export default function TranscribeHelpCard() {
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function copy(text: string, label: string) {
    try {
      await navigator.clipboard.writeText(text);
      setNotice(`已复制${label}`);
      setError(null);
    } catch {
      setError("复制失败：请手动选中下方文本复制");
      setNotice(null);
    }
  }

  return (
    <Card withBorder>
      <Stack gap="sm">
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            <Text fw={600}>使用说明与提示词</Text>
            <Text size="sub" c="dimmed">
              转录模板 v{TRANSCRIBE_TEMPLATE_VERSION}
            </Text>
          </Group>
          <Group gap="xs">
            <Button
              size="compact-sm"
              variant="light"
              onClick={() => void copy(TRANSCRIBE_PROMPT, "提示词")}
            >
              复制提示词
            </Button>
            <Button
              size="compact-sm"
              variant="subtle"
              onClick={() => void copy(TRANSCRIBE_USAGE, "使用说明")}
            >
              复制使用说明
            </Button>
          </Group>
        </Group>
        <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
          {TRANSCRIBE_USAGE}
        </Text>
        <ScrollArea.Autosize mah={260} type="auto">
          <Code block>{TRANSCRIBE_PROMPT}</Code>
        </ScrollArea.Autosize>
        <Text size="sub" c="dimmed">
          data/audio 目录已在后端首启时创建（默认可空）；课程音频只放本地，
          绝不进备份包。提示词随模板升版更新，改模板不动本页即被守卫拦下。
        </Text>
        {notice && (
          <Text size="sm" c="teal">
            {notice}
          </Text>
        )}
        {error && (
          <Alert color="red" variant="light" py={4}>
            {error}
          </Alert>
        )}
      </Stack>
    </Card>
  );
}
