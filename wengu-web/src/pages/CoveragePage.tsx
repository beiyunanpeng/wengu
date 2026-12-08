import {
  Accordion,
  Alert,
  Badge,
  Card,
  Group,
  Loader,
  Select,
  Stack,
  Text,
  Title,
} from "@mantine/core";
import { useEffect, useMemo, useState } from "react";

import { errorMessage } from "../api/client";
import { getSeedCoverage } from "../api/endpoints";
import type { CoverageResponse } from "../api/types";

function gradeLabel(value: string | null): string {
  if (!value) {
    return "未分级";
  }
  if (/^\d+$/.test(value)) {
    const grade = Number(value);
    if (grade >= 10 && grade <= 16) {
      return `册${value}`;
    }
    if (grade >= 1 && grade <= 9) {
      return `${value} 年级`;
    }
  }
  return value;
}

function percent(value: number | null): string {
  return value === null ? "—" : `${Math.round(value * 100)}%`;
}

function shortCommit(value: string | null): string {
  return value ? value.slice(0, 12) : "未知";
}

export default function CoveragePage() {
  const [data, setData] = useState<CoverageResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [subjectName, setSubjectName] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      try {
        const response = await getSeedCoverage();
        if (cancelled) {
          return;
        }
        setData(response);
        setError(null);
        setSubjectName((prev) =>
          prev && response.subjects.some((item) => item.name === prev)
            ? prev
            : (response.subjects[0]?.name ?? null),
        );
      } catch (cause) {
        if (!cancelled) {
          setError(errorMessage(cause));
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const subject = useMemo(
    () => data?.subjects.find((item) => item.name === subjectName) ?? null,
    [data, subjectName],
  );

  if (loading) {
    return (
      <Group justify="center" py="xl">
        <Loader />
      </Group>
    );
  }

  return (
    <Stack gap="md">
      <Stack gap={4}>
        <Title order={2}>知识点覆盖</Title>
        <Text c="dimmed">
          按 学科→年级→册→章 浏览作用域内可见的知识点；覆盖 = 该点有过作答或练习记录
          （与练习效果页同口径），不是掌握度评分。数据为本地 pinned 快照，运行时只读、不联网。
        </Text>
      </Stack>

      {error && (
        <Alert color="red" variant="light" title="加载失败">
          {error}
        </Alert>
      )}

      {data && (
        <>
          {data.unaudited_topics > 0 && (
            <Alert color="yellow" variant="light" title="数据未审核提示">
              知识点 seed 为 AI 生成初稿、未经一线教师审核（unaudited），仅作学习参考；
              带「未审核」徽标的条目尤其需要家长核对。
            </Alert>
          )}

          <Card withBorder>
            <Stack gap="sm">
              <Group justify="space-between" wrap="wrap">
                <Text fw={600}>数据版本（只读 pinned 快照）</Text>
                <Badge variant="light" color="blue">
                  全局覆盖 {percent(data.coverage)}
                </Badge>
              </Group>
              {data.version.available ? (
                <Stack gap={2}>
                  <Text>
                    上游 commit：{shortCommit(data.version.upstream_commit)}（
                    {data.version.upstream_commit_date ?? "日期未知"}）
                  </Text>
                  <Text>
                    导入日期：{data.version.imported_at ?? "未知"} · 许可：
                    {data.version.upstream_license ?? "未知"}
                  </Text>
                  <Text c="dimmed">
                    来源：{data.version.upstream_url ?? "未知"}
                    （运行时只读本地快照，不联网检查更新）
                  </Text>
                </Stack>
              ) : (
                <Text c="dimmed">
                  版本信息不可用（seeds/data/_source.json 缺失或损坏）。
                </Text>
              )}
              {data.version.commit_evidence.length > 0 && (
                <Accordion variant="contained">
                  <Accordion.Item value="evidence">
                    <Accordion.Control>
                      数据溯源说明（{data.version.commit_evidence.length} 条）
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap={4}>
                        {data.version.commit_evidence.map((line, index) => (
                          <Text key={index} c="dimmed">
                            {line}
                          </Text>
                        ))}
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                </Accordion>
              )}
            </Stack>
          </Card>

          <Group align="flex-end" gap="sm" wrap="wrap">
            <Select
              label="学科"
              data={data.subjects.map((item) => ({
                value: item.name,
                label: item.name,
              }))}
              value={subjectName}
              onChange={setSubjectName}
              placeholder="选择学科"
              w={180}
            />
            {subject && (
              <Text c="dimmed">
                可见 {subject.visible_topics} 点 · 已覆盖 {subject.covered_topics} ·
                覆盖率 {percent(subject.coverage)}
              </Text>
            )}
          </Group>

          {subject ? (
            subject.grades.length === 0 ? (
              <Text c="dimmed">该学科作用域内暂无知识点。</Text>
            ) : (
              <Accordion multiple variant="separated">
                {subject.grades.map((grade) => (
                  <Accordion.Item
                    key={grade.name ?? "none"}
                    value={grade.name ?? "none"}
                  >
                    <Accordion.Control>
                      <Group justify="space-between" wrap="wrap">
                        <Text fw={500}>{gradeLabel(grade.name)}</Text>
                        <Text c="dimmed">
                          可见 {grade.visible_topics} · 已覆盖{" "}
                          {grade.covered_topics} · {percent(grade.coverage)}
                        </Text>
                      </Group>
                    </Accordion.Control>
                    <Accordion.Panel>
                      <Stack gap="sm">
                        {grade.semesters.map((semester, semesterIndex) => (
                          <Card
                            key={`${semester.name ?? "none"}-${semesterIndex}`}
                            withBorder
                          >
                            <Stack gap="xs">
                              <Group justify="space-between" wrap="wrap">
                                <Text fw={500}>
                                  {semester.name ?? "未分册"}
                                </Text>
                                <Text c="dimmed">
                                  可见 {semester.visible_topics} · 已覆盖{" "}
                                  {semester.covered_topics} ·{" "}
                                  {percent(semester.coverage)}
                                </Text>
                              </Group>
                              {semester.chapters.map(
                                (chapter, chapterIndex) => (
                                  <Card
                                    key={`${chapter.name ?? "none"}-${chapterIndex}`}
                                    withBorder
                                  >
                                    <Stack gap={6}>
                                      <Group
                                        justify="space-between"
                                        wrap="wrap"
                                      >
                                        <Text>
                                          {chapter.name ?? "未分章"}
                                        </Text>
                                        <Text c="dimmed">
                                          可见 {chapter.visible_topics} · 已覆盖{" "}
                                          {chapter.covered_topics} ·{" "}
                                          {percent(chapter.coverage)}
                                        </Text>
                                      </Group>
                                      {chapter.topics.map((topic) => (
                                        <Group
                                          key={topic.id}
                                          gap="xs"
                                          wrap="wrap"
                                        >
                                          <Badge
                                            color={
                                              topic.covered ? "teal" : "gray"
                                            }
                                            variant="light"
                                          >
                                            {topic.covered
                                              ? "已覆盖"
                                              : "未覆盖"}
                                          </Badge>
                                          <Text>{topic.name}</Text>
                                          {topic.unaudited && (
                                            <Badge
                                              color="yellow"
                                              variant="light"
                                            >
                                              未审核
                                            </Badge>
                                          )}
                                          {topic.blind_verified && (
                                            <Badge
                                              color="blue"
                                              variant="outline"
                                            >
                                              盲审通过
                                            </Badge>
                                          )}
                                        </Group>
                                      ))}
                                    </Stack>
                                  </Card>
                                ),
                              )}
                            </Stack>
                          </Card>
                        ))}
                      </Stack>
                    </Accordion.Panel>
                  </Accordion.Item>
                ))}
              </Accordion>
            )
          ) : (
            <Text c="dimmed">选择学科后查看层级。</Text>
          )}
        </>
      )}
    </Stack>
  );
}
