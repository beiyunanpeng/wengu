import {
  Alert,
  Button,
  Card,
  Group,
  Loader,
  NumberInput,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useEffect, useState } from "react";

import { errorMessage } from "../api/client";
import { createPaper, listPapers } from "../api/endpoints";
import type { PaperItem } from "../api/types";
import CategoryPicker from "../components/CategoryPicker";
import { useSubjects } from "../lib/useSubjects";
import { useParentSession } from "../parent/ParentSession";

export default function PapersAdminPage() {
  const { unlocked, loading: sessionLoading } = useParentSession();
  const subjects = useSubjects();
  const [name, setName] = useState("");
  const [subject, setSubject] = useState<string | null>(null);
  const [topicId, setTopicId] = useState<string | null>(null);
  const [seed, setSeed] = useState<number | string>(1);
  const [count, setCount] = useState<number | string>(3);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [papers, setPapers] = useState<PaperItem[] | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let active = true;
    listPapers()
      .then((response) => {
        if (active) {
          setPapers(response.items);
        }
      })
      .catch(() => {
        if (active) {
          setPapers([]);
        }
      });
    return () => {
      active = false;
    };
  }, [refreshKey]);

  if (!sessionLoading && !unlocked) {
    return (
      <Stack gap="md">
        <Title order={2}>组卷</Title>
        <Alert color="orange" variant="light" title="家长专属">
          套卷创建只对家长开放。请点右上角「家长区」解锁后再进入；未解锁时接口返回 403。
        </Alert>
      </Stack>
    );
  }

  async function submit() {
    if (busy) {
      return;
    }
    const minutesSeed = typeof seed === "number" ? seed : Number(seed);
    const total = typeof count === "number" ? count : Number(count);
    if (!name.trim()) {
      setError("请填写套卷名称");
      return;
    }
    if (!subject) {
      setError("请选择学科");
      return;
    }
    if (!topicId) {
      setError("请选择知识点（卷面按该考点确定性抽题）");
      return;
    }
    if (
      !Number.isInteger(minutesSeed) ||
      minutesSeed < 0 ||
      minutesSeed > 0xffffffff
    ) {
      setError("seed 需为 0–4294967295 的整数");
      return;
    }
    if (!Number.isInteger(total) || total < 1 || total > 20) {
      setError("题数需为 1–20 的整数");
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const created = await createPaper({
        name: name.trim(),
        subject,
        topic_id: topicId,
        seed: minutesSeed,
        count: total,
      });
      setNotice(`${created.name} 已创建（seed ${created.seed} · ${created.count} 题）`);
      setName("");
      setTopicId(null);
      setRefreshKey((value) => value + 1);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>组卷</Title>
        <Text size="sm" c="dimmed">
          按「考点 + seed + 题数」建套卷；只存引用不存题面，孩子按同一 seed 重放看到同一张卷。
        </Text>
      </Stack>

      {notice && (
        <Alert color="green" variant="light" withCloseButton onClose={() => setNotice(null)}>
          {notice}
        </Alert>
      )}
      {error && (
        <Alert color="red" variant="light" title="创建失败">
          {error}
        </Alert>
      )}

      <Card withBorder>
        <Stack gap="sm">
          <Text fw={600}>新建套卷</Text>
          <Group align="flex-end" gap="sm" wrap="wrap">
            <TextInput
              label="名称"
              required
              value={name}
              onChange={(event) => setName(event.currentTarget.value)}
              maxLength={80}
              w={220}
            />
            <Select
              label="学科"
              required
              data={subjects.map((value) => ({ value, label: value }))}
              value={subject}
              onChange={(value) => {
                setSubject(value);
                setTopicId(null);
              }}
              w={160}
            />
            <NumberInput
              label="seed"
              value={seed}
              onChange={setSeed}
              min={0}
              max={0xffffffff}
              allowDecimal={false}
              w={150}
            />
            <NumberInput
              label="题数"
              value={count}
              onChange={setCount}
              min={1}
              max={20}
              allowDecimal={false}
              w={110}
            />
          </Group>
          <CategoryPicker
            value={topicId}
            onChange={setTopicId}
            label="主考点"
            subject={subject ?? undefined}
          />
          <Group justify="flex-end">
            <Button size="compact-sm" onClick={() => void submit()} loading={busy}>
              创建套卷
            </Button>
          </Group>
        </Stack>
      </Card>

      <Text fw={600}>已建套卷</Text>
      {papers === null && (
        <Group justify="center" py="md">
          <Loader size="sm" />
        </Group>
      )}
      {papers !== null && papers.length === 0 && (
        <Alert color="gray" variant="light">
          还没有套卷；上面创建一个即可。
        </Alert>
      )}
      {papers !== null && papers.length > 0 && (
        <Table withTableBorder striped highlightOnHover>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>名称</Table.Th>
              <Table.Th>学科</Table.Th>
              <Table.Th>题数</Table.Th>
              <Table.Th>seed</Table.Th>
              <Table.Th>状态</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {papers.map((paper) => (
              <Table.Tr key={paper.id}>
                <Table.Td>{paper.name}</Table.Td>
                <Table.Td>{paper.subject}</Table.Td>
                <Table.Td>{paper.count}</Table.Td>
                <Table.Td>{paper.seed}</Table.Td>
                <Table.Td>{paper.completed ? "已完成" : "未完成"}</Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
      )}
    </Stack>
  );
}
