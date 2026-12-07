import {
  Alert,
  Badge,
  Button,
  Card,
  Grid,
  Group,
  Loader,
  MultiSelect,
  Pagination,
  Select,
  Stack,
  Table,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { Fragment, useEffect, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import {
  confirmIntakeDraft,
  createConcept,
  getMistakeOptions,
  listConcepts,
  listIntakeDrafts,
} from "../api/endpoints";
import type {
  Concept,
  DraftConfirmResponse,
  ErrorCauseOption,
  IntakeDraft,
} from "../api/types";
import CategoryPicker from "../components/CategoryPicker";
import ImportPage from "./ImportPage";
import MathText from "../components/MathText";
import { useSubjects } from "../lib/useSubjects";

const PLACEHOLDER = "〔?〕";
const PAGE_SIZE = 20;
// 队列列头唯一真源：表头与行单元格都由 LIST_COLUMNS 派生（intakePage.test 静态断言两侧一致）。
// 排序键：草稿 id 倒序（后端 ORDER BY id DESC）；列头不提供点击排序。
const LIST_COLUMNS = [
  "草稿",
  "途径",
  "状态",
  "学科",
  "题目（卷面原文）",
  "时间",
  "出处",
  "操作",
] as const;
// D10=A：只对操作列 sticky（行尾固定），标题与其余列随滚动走。
const STICKY_OPERATION: CSSProperties = {
  position: "sticky",
  right: 0,
  backgroundColor: "var(--mantine-color-body)",
};

function Field({ label, value }: { label: string; value: string }) {
  return (
    <Card withBorder padding="sm" h="100%">
      <Text size="sub" c="dimmed" fw={600} mb={6}>
        {label}
      </Text>
      <MathText text={value || "（空）"} />
    </Card>
  );
}

function DraftCard({
  draft,
  errorCauses,
  onConfirmed,
}: {
  draft: IntakeDraft;
  errorCauses: ErrorCauseOption[];
  onConfirmed: (alreadyPromoted: boolean) => void;
}) {
  const navigate = useNavigate();
  const [topicId, setTopicId] = useState<string | null>(
    draft.suggestion.topic_id,
  );
  const [conceptIds, setConceptIds] = useState<number[]>([]);
  const [errorCause, setErrorCause] = useState<string | null>(
    draft.suggestion.error_cause,
  );
  const [standardAnswer, setStandardAnswer] = useState(
    draft.standard_answer === PLACEHOLDER ? "" : draft.standard_answer,
  );
  const [correctionNotes, setCorrectionNotes] = useState(draft.correction_notes);
  const [actor, setActor] = useState<"student" | "parent">("parent");
  const [concepts, setConcepts] = useState<Concept[]>([]);
  const [newConceptName, setNewConceptName] = useState("");
  const [creating, setCreating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<DraftConfirmResponse | null>(null);

  useEffect(() => {
    if (!topicId) {
      setConcepts([]);
      return;
    }
    let active = true;
    listConcepts({ categoryId: topicId })
      .then((response) => {
        if (active) {
          setConcepts(response.items);
        }
      })
      .catch(() => {
        // 细标签列表失败不阻断确认；后端仍会校验所选 id
      });
    return () => {
      active = false;
    };
  }, [topicId]);

  async function handleCreateConcept() {
    const name = newConceptName.trim();
    if (!topicId || !name || creating) {
      return;
    }
    setCreating(true);
    setActionError(null);
    try {
      const created = await createConcept({ name, category_id: topicId });
      setConcepts((previous) =>
        previous.some((concept) => concept.id === created.id)
          ? previous
          : [...previous, created],
      );
      setConceptIds((previous) =>
        previous.includes(created.id) ? previous : [...previous, created.id],
      );
      setNewConceptName("");
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setCreating(false);
    }
  }

  async function handleConfirm() {
    if (blockingReason || submitting) {
      return;
    }
    setSubmitting(true);
    setActionError(null);
    try {
      const response = await confirmIntakeDraft(draft.id, {
        primary_topic_id: topicId,
        standard_answer: standardAnswer.trim(),
        correction_notes: correctionNotes.trim(),
        error_cause: errorCause,
        concept_ids: conceptIds,
        actor,
      });
      setResult(response);
      onConfirmed(response.already_promoted);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setSubmitting(false);
    }
  }

  const placeholderInProblem = draft.problem_text.includes(PLACEHOLDER);
  const placeholderInStudent = draft.student_answer.includes(PLACEHOLDER);
  const blockingReason = placeholderInProblem
    ? "题目含占位符〔?〕，请重新拍照转录"
    : placeholderInStudent
      ? "错答含占位符〔?〕，请重新拍照转录"
      : !standardAnswer.trim()
        ? "缺正答：请补填卷面订正后的答案"
        : standardAnswer.includes(PLACEHOLDER)
          ? "正答仍含占位符，请补全"
          : null;

  const conceptData = concepts.map((concept) => ({
    value: String(concept.id),
    label: concept.name,
  }));
  for (const id of conceptIds) {
    if (!conceptData.some((option) => option.value === String(id))) {
      conceptData.push({ value: String(id), label: `#${id}` });
    }
  }

  return (
    <Card withBorder>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            <Badge variant="light">草稿 #{draft.id}</Badge>
            {draft.subject && <Badge variant="outline">{draft.subject}</Badge>}
            {draft.has_placeholder && (
              <Badge color="red" variant="light">
                含占位符
              </Badge>
            )}
            {draft.is_incomplete && (
              <Badge color="orange" variant="light">
                字段残缺
              </Badge>
            )}
          </Group>
          <Text size="sub" c="dimmed">
            {draft.source_ref || draft.filename || "出处未知"}
            {draft.captured_at ? ` · ${draft.captured_at}` : ""}
          </Text>
        </Group>

        <Grid gutter="sm">
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Field label="题目（卷面原文）" value={draft.problem_text} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Field label="错答（被红笔判错）" value={draft.student_answer} />
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 4 }}>
            <Field label="正答（卷面订正）" value={standardAnswer} />
          </Grid.Col>
        </Grid>

        <Group gap="xs" wrap="wrap">
          <Text size="sub" c="dimmed">
            建议来源：
            {draft.suggestion.source === "agent"
              ? "AI 转录建议（需你确认）"
              : draft.suggestion.source === "deterministic"
                ? "确定性名称匹配（需你确认）"
                : "无建议，请手动选择"}
          </Text>
          {draft.suggestion.error_cause_label && (
            <Badge color="orange" variant="light">
              建议错因：{draft.suggestion.error_cause_label}
            </Badge>
          )}
        </Group>

        <TextInput
          label="正答（可修改）"
          value={standardAnswer}
          onChange={(event) => setStandardAnswer(event.currentTarget.value)}
          placeholder="卷面没有订正答案时，请在这里补填"
          maxLength={500}
        />

        <Textarea
          label="订正笔记（可选，只抄卷面手写）"
          value={correctionNotes}
          onChange={(event) => setCorrectionNotes(event.currentTarget.value)}
          placeholder="卷面上孩子/家长手写的订正批注，没有就留空；不要自己写讲解"
          maxLength={500}
          autosize
          minRows={2}
        />

        <CategoryPicker
          value={topicId}
          onChange={(value) => {
            setTopicId(value);
            setConceptIds([]);
            setNewConceptName("");
          }}
          label="主考点 primary_topic_id（决定是否推同类题考核）"
          subject={draft.subject}
          initialLabel={
            draft.suggestion.topic_name
              ? [draft.suggestion.topic_name, draft.subject]
                  .filter(Boolean)
                  .join(" · ")
              : null
          }
        />
        <Text size="sub" c="dimmed">
          选了主考点：到期时按该知识点检索同类题（有题就考、系统判分）；
          不选：只排原题重做自评，不推考核。挂多个细概念仍可照常保存。
        </Text>

        <MultiSelect
          label="细粒度概念（可多选）"
          data={conceptData}
          value={conceptIds.map(String)}
          onChange={(values) => setConceptIds(values.map(Number))}
          disabled={!topicId}
          searchable
          clearable
          nothingFoundMessage="这个知识点下还没有细标签"
          placeholder={topicId ? "选择或搜索细标签" : "先选主考点"}
        />

        <Group align="flex-end">
          <TextInput
            label="新建 / 复用细标签"
            value={newConceptName}
            onChange={(event) => setNewConceptName(event.currentTarget.value)}
            placeholder="例如：移项变号"
            disabled={!topicId}
            style={{ flex: 1 }}
          />
          <Button
            variant="light"
            onClick={() => void handleCreateConcept()}
            loading={creating}
            disabled={!topicId || !newConceptName.trim()}
          >
            新建 / 复用
          </Button>
        </Group>

        <Group align="flex-end" wrap="wrap">
          <Select
            label="错因（确认值）"
            data={errorCauses.map((item) => ({
              value: item.id,
              label: item.label,
            }))}
            value={errorCause}
            onChange={setErrorCause}
            clearable
            placeholder="选择错因"
            w={200}
          />
          <Select
            label="确认人"
            data={[
              { value: "parent", label: "家长" },
              { value: "student", label: "孩子" },
            ]}
            value={actor}
            onChange={(value) =>
              setActor(value === "student" ? "student" : "parent")
            }
            w={120}
          />
          <Button
            onClick={() => void handleConfirm()}
            loading={submitting}
            disabled={Boolean(blockingReason) || result !== null}
          >
            确认入本
          </Button>
          {blockingReason && !result && (
            <Text size="sm" c="orange">
              {blockingReason}
            </Text>
          )}
        </Group>

        {actionError && (
          <Alert color="red" variant="light">
            {actionError}
          </Alert>
        )}

        {result && (
          <Alert
            color={result.already_promoted ? "blue" : "green"}
            variant="light"
            title={result.already_promoted ? "这条已在错题本" : "已入本"}
          >
            <Stack gap={4}>
              <Text size="sm">
                错题 #{result.mistake_id} · 主考点{" "}
                {result.primary_topic_id ?? "未指定"} · 正答{" "}
                {result.standard_answer}
              </Text>
              <Text size="sub" c="dimmed">
                {result.due_on
                  ? `首次复习到期：${result.due_on}${
                      result.primary_topic_id
                        ? ""
                        : "（未确认主考点：只做原题重做自评，不推同类题考核）"
                    }`
                  : "尚未生成复习排期"}
              </Text>
              <Group gap="xs">
                <Button
                  size="compact-sm"
                  variant="light"
                  onClick={() => navigate(`/mistakes/${result.mistake_id}`)}
                >
                  查看错题并补标签
                </Button>
                <Button
                  size="compact-sm"
                  variant="subtle"
                  onClick={() => navigate("/review")}
                >
                  去复习
                </Button>
              </Group>
            </Stack>
          </Alert>
        )}
      </Stack>
    </Card>
  );
}

export default function IntakePage() {
  const subjects = useSubjects();
  const [drafts, setDrafts] = useState<IntakeDraft[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [errorCauses, setErrorCauses] = useState<ErrorCauseOption[]>([]);
  const [refreshKey, setRefreshKey] = useState(0);
  const [subject, setSubject] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<"draft" | "promoted" | "all">(
    "draft",
  );
  const [entryKind, setEntryKind] = useState<"agent" | "manual" | null>(null);
  const [createdFrom, setCreatedFrom] = useState("");
  const [createdTo, setCreatedTo] = useState("");
  const [qInput, setQInput] = useState("");
  const [q, setQ] = useState("");
  const [offset, setOffset] = useState(0);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [entryOpen, setEntryOpen] = useState<"agent" | "manual" | null>(null);

  useEffect(() => {
    let active = true;
    getMistakeOptions()
      .then((response) => {
        if (active) {
          setErrorCauses(response.error_causes);
        }
      })
      .catch(() => {
        // 错因下拉失败不阻断核对页主流程；后端仍会校验
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listIntakeDrafts({
      status: statusFilter,
      subject: subject ?? undefined,
      q: q || undefined,
      entry_kind: entryKind ?? undefined,
      created_from: createdFrom || undefined,
      created_to: createdTo || undefined,
      limit: PAGE_SIZE,
      offset,
    })
      .then((response) => {
        if (!active) {
          return;
        }
        setDrafts(response.items);
        setTotal(response.total);
        setError(null);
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
  }, [refreshKey, subject, q, statusFilter, entryKind, createdFrom, createdTo, offset]);

  const applySearch = () => {
    setQ(qInput.trim());
    setOffset(0);
  };

  const hasFilter = Boolean(
    subject || q || entryKind || createdFrom || createdTo || statusFilter !== "draft",
  );

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center">
        <Title order={2}>错题入库</Title>
        <Group gap="xs">
          <Text size="sm" c="dimmed">
            当前筛选 {total} 条
          </Text>
          <Button
            size="compact-sm"
            variant="subtle"
            onClick={() => setRefreshKey((value) => value + 1)}
          >
            刷新
          </Button>
        </Group>
      </Group>

      <Alert color="blue" variant="light">
        错题入库 = 草稿队列 + 导入/手填入口。外部转录与手填的错题只会停在这里；
        逐行展开核对、确认后才进错题本、才排复习（转正闸门不变）。错题本页独立不动。
      </Alert>

      {/* P8-34：顶部两入口容器；入口内容拆分归 P8-35，本票先把入口立住。 */}
      <Card withBorder>
        <Group justify="space-between" align="center" wrap="wrap">
          <Group gap="xs" wrap="wrap">
            <Button
              size="sm"
              variant={entryOpen === "agent" ? "filled" : "light"}
              onClick={() =>
                setEntryOpen(entryOpen === "agent" ? null : "agent")
              }
            >
              批量导入
            </Button>
            <Button
              size="sm"
              variant={entryOpen === "manual" ? "filled" : "light"}
              onClick={() =>
                setEntryOpen(entryOpen === "manual" ? null : "manual")
              }
            >
              家长手填
            </Button>
          </Group>
          <Text size="sub" c="dimmed">
            入口内容与提示词展示由 P8-35 细化
          </Text>
        </Group>
        {entryOpen && (
          <Stack pt="sm">
            <ImportPage />
          </Stack>
        )}
      </Card>

      <Group align="flex-end" gap="xs" wrap="wrap">
        <Select
          label="学科"
          data={subjects.map((name) => ({ value: name, label: name }))}
          value={subject}
          onChange={(value) => {
            setSubject(value);
            setOffset(0);
          }}
          clearable
          placeholder="全部学科"
          w={150}
        />
        <Select
          label="状态"
          data={[
            { value: "draft", label: "未核对" },
            { value: "promoted", label: "已核对" },
            { value: "all", label: "全部" },
          ]}
          value={statusFilter}
          onChange={(value) => {
            setStatusFilter(
              value === "promoted" || value === "all" ? value : "draft",
            );
            setOffset(0);
          }}
          allowDeselect={false}
          w={130}
        />
        <Select
          label="途径"
          data={[
            { value: "agent", label: "导入" },
            { value: "manual", label: "录入" },
          ]}
          value={entryKind}
          onChange={(value) => {
            setEntryKind(value === "agent" || value === "manual" ? value : null);
            setOffset(0);
          }}
          clearable
          placeholder="全部途径"
          w={130}
        />
        <TextInput
          label="起始日期"
          type="date"
          value={createdFrom}
          onChange={(event) => {
            setCreatedFrom(event.currentTarget.value);
            setOffset(0);
          }}
          w={160}
        />
        <TextInput
          label="结束日期"
          type="date"
          value={createdTo}
          onChange={(event) => {
            setCreatedTo(event.currentTarget.value);
            setOffset(0);
          }}
          w={160}
        />
        <TextInput
          label="题目关键词"
          placeholder="按题干全文搜索"
          value={qInput}
          onChange={(event) => setQInput(event.currentTarget.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              applySearch();
            }
          }}
          w={280}
        />
        <Button size="compact-sm" variant="light" onClick={applySearch}>
          搜索
        </Button>
        {q && (
          <Button
            size="compact-sm"
            variant="subtle"
            onClick={() => {
              setQInput("");
              setQ("");
              setOffset(0);
            }}
          >
            清除搜索
          </Button>
        )}
      </Group>

      {loading && (
        <Group justify="center" py="xl">
          <Loader />
        </Group>
      )}
      {error && (
        <Alert color="red" variant="light" title="加载失败">
          {error}
        </Alert>
      )}

      {!loading && !error && drafts.length === 0 && (
        hasFilter ? (
          <Alert color="gray" variant="light" title="没有匹配的草稿">
            换个学科/途径/时间或清除筛选后再看；清除后显示全部草稿。
          </Alert>
        ) : (
          <Alert color="gray" variant="light" title="还没有草稿">
            在上方「批量导入」放 JSON（监听目录/粘贴/文件）或在「家长手填」录入，
            生成草稿后会出现在这里。
          </Alert>
        )
      )}

      {drafts.length > 0 && (
        <Table striped highlightOnHover verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              {LIST_COLUMNS.map((column) => (
                <Table.Th
                  key={column}
                  style={column === "操作" ? STICKY_OPERATION : undefined}
                >
                  {column}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {drafts.map((draft) => {
              const expanded = expandedId === draft.id;
              return (
                <Fragment key={draft.id}>
                  <Table.Tr
                    style={{ cursor: "pointer" }}
                    onClick={() => setExpandedId(expanded ? null : draft.id)}
                  >
                    <Table.Td>
                      <Group gap={6} wrap="wrap">
                        <Text size="sm" fw={600}>
                          #{draft.id}
                        </Text>
                        {draft.has_placeholder && (
                          <Badge color="red" variant="light">
                            含占位符
                          </Badge>
                        )}
                        {draft.is_incomplete && (
                          <Badge color="orange" variant="light">
                            字段残缺
                          </Badge>
                        )}
                      </Group>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={draft.entry_kind === "manual" ? "grape" : "blue"}
                        variant="light"
                      >
                        {draft.entry_kind === "manual" ? "录入" : "导入"}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Badge
                        color={draft.status === "promoted" ? "teal" : "gray"}
                        variant="light"
                      >
                        {draft.status === "promoted" ? "已核对" : "未核对"}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{draft.subject || "—"}</Text>
                    </Table.Td>
                    <Table.Td>
                      <MathText text={draft.problem_text || "（空）"} />
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">{draft.created_at.slice(0, 10)}</Text>
                    </Table.Td>
                    <Table.Td>
                      <Text size="sm">
                        {draft.source_ref || draft.filename || "出处未知"}
                      </Text>
                      {draft.captured_at && (
                        <Text size="xs" c="dimmed">
                          {draft.captured_at}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td style={STICKY_OPERATION}>
                      <Button
                        size="compact-sm"
                        variant="light"
                        onClick={(event) => {
                          event.stopPropagation();
                          setExpandedId(expanded ? null : draft.id);
                        }}
                      >
                        {expanded ? "收起核对" : "展开核对"}
                      </Button>
                    </Table.Td>
                  </Table.Tr>
                  {expanded && (
                    <Table.Tr>
                      <Table.Td colSpan={LIST_COLUMNS.length}>
                        <DraftCard
                          draft={draft}
                          errorCauses={errorCauses}
                          onConfirmed={(alreadyPromoted) => {
                            if (!alreadyPromoted) {
                              setTotal((value) => Math.max(0, value - 1));
                            }
                          }}
                        />
                      </Table.Td>
                    </Table.Tr>
                  )}
                </Fragment>
              );
            })}
          </Table.Tbody>
        </Table>
      )}

      {total > PAGE_SIZE && (
        <Group justify="center">
          <Pagination
            total={Math.ceil(total / PAGE_SIZE)}
            value={Math.floor(offset / PAGE_SIZE) + 1}
            onChange={(page) => setOffset((page - 1) * PAGE_SIZE)}
          />
        </Group>
      )}
    </Stack>
  );
}
