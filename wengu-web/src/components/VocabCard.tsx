import { Badge, Button, Group, Loader, Stack, Text, Tooltip } from "@mantine/core";
import { useState } from "react";

import type { VocabDetailItem } from "../api/types";
import { buildCardSections } from "../lib/vocabCard";

interface VocabCardProps {
  detail: VocabDetailItem | null;
  loading: boolean;
  error: string | null;
  unavailable: boolean;
}

export default function VocabCard({
  detail,
  loading,
  error,
  unavailable,
}: VocabCardProps) {
  const [definitionOpen, setDefinitionOpen] = useState(false);
  if (loading) {
    return (
      <Group gap="xs">
        <Loader size="sm" />
        <Text size="sm" c="dimmed">正在读取词卡…</Text>
      </Group>
    );
  }
  if (error) {
    return <Text size="sm" c="dimmed">词卡加载失败：{error}</Text>;
  }
  if (unavailable) {
    return (
      <Text size="sm" c="dimmed">
        课标词表未安装或无法读取，暂时没有更多词卡信息。
      </Text>
    );
  }
  if (!detail || !detail.found) {
    return <Text size="sm" c="dimmed">词表中没有这个词的更多信息。</Text>;
  }

  const sections = buildCardSections(detail);
  if (sections.length === 0) {
    return <Text size="sm" c="dimmed">词表中暂无更多信息。</Text>;
  }
  return (
    <Stack gap="xs">
      {sections.map((section) => {
        if (section.kind === "notice") {
          return (
            <Tooltip
              key={section.label}
              label="该词条来自未审核课标数据，请结合教材核对。"
              position="bottom-start"
            >
              <Badge color="orange" variant="light" w="fit-content">
                {section.label}
              </Badge>
            </Tooltip>
          );
        }
        if (section.kind === "roots") {
          return (
            <Stack key={section.label} gap={4}>
              <Text size="sub" c="dimmed">{section.label}</Text>
              {section.value.map((root) => (
                <Text key={`${root.root}:${root.path.join("/")}`} size="sm">
                  <Text span fw={600}>{root.root}</Text>
                  {" → "}{root.path.join(" → ")}
                </Text>
              ))}
            </Stack>
          );
        }
        if (section.label === "英文释义") {
          return (
            <Stack key={section.label} gap={4}>
              <Text size="sub" c="dimmed">{section.label}</Text>
              <Text size="sm" lineClamp={definitionOpen ? undefined : 1} style={{ whiteSpace: "pre-wrap" }}>
                {section.value}
              </Text>
              <Button
                size="compact-xs"
                variant="subtle"
                w="fit-content"
                onClick={() => setDefinitionOpen((open) => !open)}
              >
                {definitionOpen ? "收起释义" : "展开释义"}
              </Button>
            </Stack>
          );
        }
        return (
          <Stack key={section.label} gap={4}>
            <Text size="sub" c="dimmed">{section.label}</Text>
            <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>{section.value}</Text>
          </Stack>
        );
      })}
    </Stack>
  );
}
