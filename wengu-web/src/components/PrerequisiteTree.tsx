import { Alert, Badge, Button, Group, Loader, Stack, Text } from "@mantine/core";
import { useEffect, useState } from "react";

import { errorMessage } from "../api/client";
import { getPrerequisites } from "../api/endpoints";
import type { PrerequisiteDiagnosis, PrerequisiteNode } from "../api/types";

interface Branch {
  loading: boolean;
  error: string | null;
  diagnosis: PrerequisiteDiagnosis | null;
}

interface Props {
  topicId: string | null;
}

function percent(value: number): string {
  return `${Math.round(value * 100)}%`;
}

// U1 前置回溯诊断（P8-40）：默认只取直接前置（depth=1），点节点再懒加载下一层；
// 阈值判断与"根可能在这"指向全部由后端算（前端不复制掌握度口径）。
export default function PrerequisiteTree({ topicId }: Props) {
  const [root, setRoot] = useState<PrerequisiteDiagnosis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [branches, setBranches] = useState<Record<string, Branch>>({});

  useEffect(() => {
    setRoot(null);
    setError(null);
    setOpen(false);
    setBranches({});
    if (!topicId) {
      return;
    }
    let active = true;
    setLoading(true);
    getPrerequisites(topicId, { depth: 1 })
      .then((diagnosis) => {
        if (active) {
          setRoot(diagnosis);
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
  }, [topicId]);

  if (!topicId) {
    return null;
  }

  async function expand(node: PrerequisiteNode) {
    const current = branches[node.topic_id];
    if (current && (current.loading || current.diagnosis)) {
      return;
    }
    setBranches((value) => ({
      ...value,
      [node.topic_id]: { loading: true, error: null, diagnosis: null },
    }));
    try {
      const diagnosis = await getPrerequisites(node.topic_id, { depth: 1 });
      setBranches((value) => ({
        ...value,
        [node.topic_id]: { loading: false, error: null, diagnosis },
      }));
    } catch (cause) {
      setBranches((value) => ({
        ...value,
        [node.topic_id]: {
          loading: false,
          error: errorMessage(cause),
          diagnosis: null,
        },
      }));
    }
  }

  function renderNode(node: PrerequisiteNode) {
    const branch = branches[node.topic_id];
    const weakest = root?.weakest_topic_id === node.topic_id;
    return (
      <Stack
        key={node.topic_id}
        gap="xs"
        pl="md"
        style={{ borderLeft: "2px solid var(--mantine-color-default-border)" }}
      >
        <Group gap="xs" wrap="wrap">
          <Text fw={weakest ? 700 : 500}>{node.name}</Text>
          <Badge variant="light">{node.subject}</Badge>
          <Badge variant="light" color={weakest ? "orange" : "teal"}>
            掌握度 {percent(node.mastery)}
          </Badge>
          {weakest && <Badge color="orange">根可能在这</Badge>}
          {node.has_prerequisites && (
            <Button
              variant="subtle"
              loading={branch?.loading}
              onClick={() => void expand(node)}
            >
              {branch?.diagnosis ? "已展开" : "展开前置"}
            </Button>
          )}
        </Group>
        {node.diagnostic_question && (
          <Stack gap={2}>
            <Group gap="xs" wrap="wrap">
              <Badge
                variant="light"
                color={node.diagnostic_source === "bank" ? "grape" : "blue"}
              >
                {node.diagnostic_source === "bank" ? "题库题" : "内置诊断题"}
              </Badge>
              {node.diagnostic_source === "bank" &&
                node.diagnostic_unaudited === true && (
                  <Badge color="orange" variant="light">
                    未经审核
                  </Badge>
                )}
              {node.diagnostic_source === "bank" &&
                node.diagnostic_blind_verified === false && (
                  <Badge color="yellow" variant="light">
                    未经二遍复核
                  </Badge>
                )}
            </Group>
            <Text c="dimmed">诊断小题：{node.diagnostic_question}</Text>
          </Stack>
        )}
        {branch?.error && <Text c="red">{branch.error}</Text>}
        {branch?.diagnosis?.items.map((child) => renderNode(child))}
        {branch?.diagnosis && branch.diagnosis.items.length === 0 && (
          <Text c="dimmed">没有更早的前置了</Text>
        )}
        {branch?.diagnosis?.truncated && (
          <Text c="dimmed">前置较多，已截断显示。</Text>
        )}
      </Stack>
    );
  }

  if (loading) {
    return (
      <Group gap="xs">
        <Loader />
        <Text c="dimmed">正在读取前置知识点…</Text>
      </Group>
    );
  }

  if (error) {
    return <Text c="dimmed">前置信息暂不可用：{error}</Text>;
  }

  if (!root) {
    return null;
  }

  const weakestName = root.items.find(
    (item) => item.topic_id === root.weakest_topic_id,
  )?.name;

  return (
    <Stack gap="xs">
      {root.low_mastery && weakestName && (
        <Alert color="orange" variant="light" title="根可能在这">
          主考点掌握度 {percent(root.mastery)}，低于阈值；掌握度最低的前置是「
          {weakestName}」（{percent(
            root.items.find((item) => item.topic_id === root.weakest_topic_id)?.mastery ?? 0,
          )}
          ）。
        </Alert>
      )}
      <Group gap="xs">
        <Button variant="light" onClick={() => setOpen((value) => !value)}>
          {open ? "收起前置" : "回溯前置"}
        </Button>
        {root.items.length === 0 && (
          <Text c="dimmed">这个知识点没有登记更早的前置。</Text>
        )}
        {root.truncated && <Text c="dimmed">前置较多，已截断显示。</Text>}
      </Group>
      {open && root.items.map((node) => renderNode(node))}
    </Stack>
  );
}
