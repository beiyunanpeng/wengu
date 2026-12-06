import {
  Alert,
  Badge,
  Button,
  Card,
  Group,
  Loader,
  Select,
  Stack,
  Table,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";

import { errorMessage } from "../api/client";
import { getPaper, listPapers } from "../api/endpoints";
import type { PaperDetail, PaperItem } from "../api/types";
import MathText from "../components/MathText";
import { useSubjects } from "../lib/useSubjects";

const TYPE_LABELS: Record<string, string> = {
  choice: "选择",
  numeric: "数值",
  short: "短答",
  self: "解答",
};

export default function PapersPage() {
  const subjects = useSubjects();
  const [subject, setSubject] = useState<string | null>(null);
  const [papers, setPapers] = useState<PaperItem[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<PaperDetail | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listPapers(subject ?? undefined)
      .then((response) => {
        if (active) {
          setPapers(response.items);
          setError(null);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setError(errorMessage(cause));
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [subject]);

  async function openPaper(paperId: number) {
    setDetailLoading(true);
    setDetailError(null);
    try {
      setDetail(await getPaper(paperId));
    } catch (cause) {
      setDetailError(errorMessage(cause));
    } finally {
      setDetailLoading(false);
    }
  }

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>套卷</Title>
        <Text size="sm" c="dimmed">
          按学科选一套卷看题面；卷面由同一 seed 重放重建，完成记录由家长与考核事实统计。
        </Text>
      </Stack>

      <Select
        label="按学科筛选"
        data={subjects.map((name) => ({ value: name, label: name }))}
        value={subject}
        onChange={setSubject}
        clearable
        placeholder="全部学科"
        w={200}
      />

      {loading && (
        <Group justify="center" py="md">
          <Loader size="sm" />
        </Group>
      )}
      {error && (
        <Alert color="red" variant="light" title="加载失败">
          {error}
        </Alert>
      )}
      {papers && !loading && papers.length === 0 && (
        <Alert color="gray" variant="light" title="还没有套卷">
          家长在「组卷」页创建套卷后，这里会按学科出现。
        </Alert>
      )}

      {papers && papers.length > 0 && !loading && (
        <Table withTableBorder striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>名称</Table.Th>
              <Table.Th>学科</Table.Th>
              <Table.Th>题数</Table.Th>
              <Table.Th>状态</Table.Th>
              <Table.Th ta="right">操作</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {papers.map((paper) => (
              <Table.Tr key={paper.id}>
                <Table.Td>
                  <Text fw={600}>{paper.name}</Text>
                </Table.Td>
                <Table.Td>
                  <Badge variant="light">{paper.subject}</Badge>
                </Table.Td>
                <Table.Td>{paper.count}</Table.Td>
                <Table.Td>
                  {paper.completed ? (
                    <Badge color="teal" variant="light">
                      已完成 · 正确 {paper.correct}/{paper.count}
                    </Badge>
                  ) : (
                    <Badge color="gray" variant="light">
                      未完成
                    </Badge>
                  )}
                </Table.Td>
                <Table.Td>
                  <Group justify="flex-end">
                    <Button
                      size="compact-sm"
                      variant="light"
                      disabled={paper.topic_id === null}
                      onClick={() => void openPaper(paper.id)}
                    >
                      查看卷面
                    </Button>
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}

      {detailLoading && (
        <Group justify="center" py="md">
          <Loader size="sm" />
        </Group>
      )}
      {detailError && (
        <Alert color="red" variant="light" title="卷面加载失败">
          {detailError}
        </Alert>
      )}
      {detail && !detailLoading && (
        <Card withBorder>
          <Stack gap="sm">
            <Group justify="space-between" wrap="wrap">
              <Text fw={600}>
                {detail.name} · 共 {detail.count} 题
              </Text>
              <Text size="sm" c="dimmed">
                seed {detail.seed} · 同一 seed 重放出同一张卷
              </Text>
            </Group>
            {detail.items.map((item, index) => (
              <Card key={item.question_id} withBorder padding="sm">
                <Stack gap={6}>
                  <Group gap="xs" wrap="wrap">
                    <Badge variant="light">{index + 1}</Badge>
                    <Badge variant="outline" color="gray">
                      {TYPE_LABELS[item.type] ?? item.type}
                    </Badge>
                    <Text size="sub" c="dimmed">
                      {item.mode === "self_eval" ? "纸上作答" : "页面作答"}
                    </Text>
                  </Group>
                  <MathText text={item.prompt} />
                  {item.choices.length > 0 && (
                    <Stack gap={2}>
                      {item.choices.map((choice) => (
                        <Text key={choice.key} size="sm">
                          {choice.key}. <MathText text={choice.text} />
                        </Text>
                      ))}
                    </Stack>
                  )}
                </Stack>
              </Card>
            ))}
          </Stack>
        </Card>
      )}
    </Stack>
  );
}
