import {
  Alert,
  Badge,
  Button,
  Card,
  CloseButton,
  Group,
  Loader,
  Modal,
  Pagination,
  SegmentedControl,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Title,
} from "@mantine/core";
import { useDebouncedValue } from "@mantine/hooks";
import { useEffect, useState, type CSSProperties } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";

import { errorMessage } from "../api/client";
import {
  getMistakeOptions,
  listMistakes,
  unvoidMistake,
  type MistakeMasteryState,
} from "../api/endpoints";
import type { ErrorCauseOption, MistakeDetail } from "../api/types";
import CategoryPicker from "../components/CategoryPicker";
import MathText from "../components/MathText";
import { buildPrintMistakesQuery } from "../lib/printQuery";
import { useSubjects } from "../lib/useSubjects";
import { useParentSession } from "../parent/ParentSession";

const PAGE_SIZE = 20;
// 列头唯一真源：表头与行单元格都由 LIST_COLUMNS 派生（mistakesPage.test 静态断言两侧一致）。
// 排序键：错题 id 倒序（后端 filtered.sort(id, reverse=True)）；列头不提供点击排序。
const LIST_COLUMNS = ["编号", "题目", "知识点", "错因", "入本时间", "操作"] as const;
// D10=A：只对操作列 sticky（行尾固定），标题与其余列随滚动走。
const STICKY_OPERATION: CSSProperties = {
  position: "sticky",
  right: 0,
  backgroundColor: "var(--mantine-color-body)",
};

function csvCell(value: string): string {
  return /[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
}

function mistakesCsv(items: MistakeDetail[]): string {
  const header = [
    "ID",
    "题目",
    "错答",
    "正答",
    "学科",
    "知识点",
    "细概念",
    "错因",
    "入本时间",
  ];
  const lines = [header.map(csvCell).join(",")];
  for (const item of items) {
    lines.push(
      [
        String(item.id),
        item.problem_text ?? "",
        item.student_answer ?? "",
        item.standard_answer ?? "",
        item.primary_topic_subject || "",
        item.labels.category_name ?? "",
        item.labels.concepts.map((concept) => concept.name).join("、"),
        item.labels.error_cause_label ?? "",
        item.created_at,
      ]
        .map(csvCell)
        .join(","),
    );
  }
  return lines.join("\r\n") + "\r\n";
}

type MistakeView = "active" | "voided";

const MASTERY_STATE_OPTIONS: { value: MistakeMasteryState; label: string }[] = [
  { value: "pending", label: "待复习" },
  { value: "consolidating", label: "巩固中" },
  { value: "graduated", label: "已掌握" },
];

export default function MistakesPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { unlocked } = useParentSession();
  const subjects = useSubjects();
  const [view, setView] = useState<MistakeView>("active");
  const [items, setItems] = useState<MistakeDetail[]>([]);
  const [total, setTotal] = useState(0);
  const [offset, setOffset] = useState(0);
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [errorCauses, setErrorCauses] = useState<ErrorCauseOption[]>([]);
  const [search, setSearch] = useState("");
  const [masteryState, setMasteryState] = useState<MistakeMasteryState | null>(
    null,
  );
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [debouncedSearch] = useDebouncedValue(search, 300);

  const [counts, setCounts] = useState<{
    active: number | null;
    voided: number | null;
  }>({ active: null, voided: null });
  const [refreshKey, setRefreshKey] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);
  const [restoring, setRestoring] = useState<MistakeDetail | null>(null);
  const [restoreBusy, setRestoreBusy] = useState(false);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const [exporting, setExporting] = useState(false);

  // 学科筛选的唯一真源是 URL：看板卡片深链进来即已筛选，清除时回写 URL。
  const subject = searchParams.get("subject");
  // 错因筛选同样以 URL 为唯一真源：看板错因卡深链 ?error_cause=<键>，页内 Select 回写 URL。
  const errorCause = searchParams.get("error_cause");

  function clearSubject() {
    const next = new URLSearchParams(searchParams);
    next.delete("subject");
    setSearchParams(next, { replace: true });
    setOffset(0);
  }

  function writeErrorCause(value: string | null) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set("error_cause", value);
    } else {
      next.delete("error_cause");
    }
    setSearchParams(next, { replace: true });
    setOffset(0);
  }

  // P8-17/D29：学科筛选同以 URL 为唯一真源（纯筛选，不入库）。
  function writeSubject(value: string | null) {
    const next = new URLSearchParams(searchParams);
    if (value) {
      next.set("subject", value);
    } else {
      next.delete("subject");
    }
    setSearchParams(next, { replace: true });
    setOffset(0);
  }

  // 回收站只对家长解锁开放；未解锁时既不算 trash 视图，也不渲染入口。
  const isTrash = unlocked && view === "voided";
  const hasFilters = Boolean(
    categoryId || errorCause || debouncedSearch || masteryState || subject,
  );

  // 孩子区永远只看在本：锁定后强制回到 active，避免停留在回收站。
  useEffect(() => {
    if (!unlocked) {
      setView("active");
    }
  }, [unlocked]);

  useEffect(() => {
    let active = true;
    getMistakeOptions()
      .then((response) => {
        if (active) {
          setErrorCauses(response.error_causes);
        }
      })
      .catch(() => {
        // 错因下拉失败不影响列表主流程
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    setOffset(0);
  }, [debouncedSearch, masteryState, subject, errorCause, view]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    listMistakes({
      status: isTrash ? "voided" : "active",
      categoryId,
      errorCause,
      subject,
      q: debouncedSearch || null,
      masteryState,
      limit: PAGE_SIZE,
      offset,
    })
      .then((response) => {
        if (!active) {
          return;
        }
        setItems(response.items);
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
  }, [
    categoryId,
    errorCause,
    subject,
    debouncedSearch,
    masteryState,
    offset,
    isTrash,
    refreshKey,
  ]);

  // 两视图计数（不受筛选影响）：恢复后随 refreshKey 一起刷新。
  useEffect(() => {
    if (!unlocked) {
      return;
    }
    let active = true;
    Promise.all([
      listMistakes({ status: "active", limit: 1 }),
      listMistakes({ status: "voided", limit: 1 }),
    ])
      .then(([activeRes, voidedRes]) => {
        if (active) {
          setCounts({ active: activeRes.total, voided: voidedRes.total });
        }
      })
      .catch(() => {
        // 计数失败不影响列表主流程
      });
    return () => {
      active = false;
    };
  }, [unlocked, refreshKey]);

  async function confirmRestore() {
    if (!restoring || restoreBusy) {
      return;
    }
    setRestoreBusy(true);
    setRestoreError(null);
    try {
      const response = await unvoidMistake(restoring.id, { actor: "parent" });
      setNotice(
        `#${response.id} 已恢复：回到在本列表；未完成排期到期后会重新进入复习队列`,
      );
      setRestoring(null);
      setRefreshKey((value) => value + 1);
    } catch (cause) {
      setRestoreError(errorMessage(cause));
    } finally {
      setRestoreBusy(false);
    }
  }

  async function handleExport() {
    if (exporting) {
      return;
    }
    setExporting(true);
    try {
      const all: MistakeDetail[] = [];
      let fetched = 0;
      while (true) {
        const page = await listMistakes({
          status: isTrash ? "voided" : "active",
          categoryId,
          errorCause,
          subject,
          q: debouncedSearch || null,
          masteryState,
          limit: 200,
          offset: fetched,
        });
        all.push(...page.items);
        fetched += page.items.length;
        if (page.items.length === 0 || fetched >= page.total) {
          break;
        }
      }
      const blob = new Blob([`\uFEFF${mistakesCsv(all)}`], {
        type: "text/csv;charset=utf-8",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `mistakes-${all.length}-${Date.now()}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setNotice(`已导出 ${all.length} 条（当前筛选）`);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setExporting(false);
    }
  }

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap">
        <Group gap="sm" align="center">
          <Title order={2}>错题本</Title>
          {unlocked && (
            <SegmentedControl
              size="xs"
              value={view}
              onChange={(value) => setView(value as MistakeView)}
              data={[
                {
                  value: "active",
                  label:
                    counts.active != null ? `在本 (${counts.active})` : "在本",
                },
                {
                  value: "voided",
                  label:
                    counts.voided != null
                      ? `回收站 (${counts.voided})`
                      : "回收站",
                },
              ]}
            />
          )}
        </Group>
        <Group gap="sm">
          <Text size="sm" c="dimmed">
            共 {total} 道
          </Text>
          <Button
            size="compact-sm"
            variant="light"
            onClick={() => void handleExport()}
            loading={exporting}
            disabled={total === 0}
          >
            导出当前筛选全部
          </Button>
          {!isTrash && (
            <Button
              size="compact-sm"
              variant="light"
              onClick={() => {
                const query = buildPrintMistakesQuery({
                  subject,
                  categoryId,
                  errorCause,
                });
                navigate(`/print/mistakes${query ? `?${query}` : ""}`);
              }}
            >
              导出打印
            </Button>
          )}
        </Group>
      </Group>

      {notice && (
        <Alert
          color="green"
          variant="light"
          title="操作完成"
          withCloseButton
          onClose={() => setNotice(null)}
        >
          {notice}
        </Alert>
      )}

      {isTrash && (
        <Alert color="orange" variant="light" title="回收站（家长专属）">
          这里只放已作废的错题：它们已退出在本列表与到期复习队列，但历史版本与复习记录全部保留。
          逐条「恢复」即可撤销作废，回到在本列表。
        </Alert>
      )}

      <Card withBorder>
        <Stack gap="sm">
          <Group align="flex-end" wrap="wrap">
            <div style={{ flex: "1 1 240px", minWidth: 220 }}>
              <TextInput
                label="搜索题干 / 答案"
                placeholder="输入关键词"
                value={search}
                onChange={(event) => setSearch(event.currentTarget.value)}
                maxLength={100}
              />
            </div>
            <div style={{ flex: "1 1 240px", minWidth: 220 }}>
              <CategoryPicker
                value={categoryId}
                onChange={(value) => {
                  setCategoryId(value);
                  setOffset(0);
                }}
                label="按知识点筛选"
                placeholder="搜索知识点"
                subject={subject ?? undefined}
              />
            </div>
            <div style={{ flex: "1 1 160px", minWidth: 150 }}>
              <Select
                label="按学科筛选"
                data={subjects.map((name) => ({ value: name, label: name }))}
                value={subject}
                onChange={(value) => {
                  writeSubject(value);
                }}
                clearable
                placeholder="全部学科"
              />
            </div>
            <div style={{ flex: "1 1 180px", minWidth: 160 }}>
              <Select
                label="按错因筛选"
                data={errorCauses.map((item) => ({
                  value: item.id,
                  label: item.label,
                }))}
                value={errorCause}
                onChange={(value) => {
                  writeErrorCause(value);
                }}
                clearable
                placeholder="全部错因"
              />
            </div>
            <div style={{ flex: "1 1 160px", minWidth: 150 }}>
              <Select
                label="按掌握状态筛选"
                data={MASTERY_STATE_OPTIONS}
                value={masteryState}
                onChange={(value) => {
                  setMasteryState(value as MistakeMasteryState | null);
                  setOffset(0);
                }}
                clearable
                placeholder="全部状态"
              />
            </div>
            {subject && (
              <Group gap={4} wrap="nowrap">
                <Badge variant="light" color="blue">
                  学科：{subject}
                </Badge>
                <CloseButton
                  size="sm"
                  aria-label="清除学科筛选"
                  onClick={clearSubject}
                />
              </Group>
            )}
            {(categoryId || errorCause || search || masteryState || subject) && (
              <Button
                variant="subtle"
                onClick={() => {
                  setCategoryId(null);
                  setSearch("");
                  setMasteryState(null);
                  // subject 与 error_cause 同以 URL 为真源：一次性删除，避免两次
                  // setSearchParams 各自基于旧闭包互相覆盖。
                  const next = new URLSearchParams(searchParams);
                  next.delete("subject");
                  next.delete("error_cause");
                  setSearchParams(next, { replace: true });
                  setOffset(0);
                }}
              >
                清除筛选
              </Button>
            )}
          </Group>
        </Stack>
      </Card>

      <Alert color="orange" variant="light" title="导出含题目全文">
        导出含全部题目与作答全文，请勿上传到任何外部服务。
      </Alert>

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

      {!loading && !error && items.length === 0 && (
        <Alert
          color="blue"
          variant="light"
          title={
            isTrash
              ? hasFilters
                ? "没有匹配的已作废错题"
                : "回收站是空的"
              : hasFilters
                ? "没有匹配的错题"
                : "还没有错题"
          }
        >
          {isTrash
            ? hasFilters
              ? "换个关键词或清除筛选试试。"
              : "作废的错题会出现在这里，可逐条恢复到在本列表。"
            : hasFilters
              ? "换个关键词或清除筛选试试。"
              : "先在导入页把外部转录的已批改错题生成草稿，再到核对页确认入本。"}
        </Alert>
      )}

      {items.length > 0 && (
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
            {items.map((item) => (
              <Table.Tr key={item.id}>
                <Table.Td>
                  <Group gap={6} wrap="nowrap">
                    <Text size="sm" fw={600}>
                      #{item.id}
                    </Text>
                    {isTrash && (
                      <Badge color="gray" variant="light">
                        已作废
                      </Badge>
                    )}
                  </Group>
                </Table.Td>
                <Table.Td>
                  <Text size="md" component="div">
                    <div style={{ maxHeight: 96, overflow: "hidden" }}>
                      <MathText text={item.problem_text || "（无题目文本）"} />
                    </div>
                  </Text>
                </Table.Td>
                <Table.Td>
                  <Group gap={4} wrap="wrap">
                    {item.labels.category_name ? (
                      <Badge color="blue" variant="light">
                        {item.labels.category_name}
                      </Badge>
                    ) : item.suggestion.category_name ? (
                      <Badge color="gray" variant="light">
                        建议：{item.suggestion.category_name}
                      </Badge>
                    ) : (
                      <Badge color="yellow" variant="light">
                        未挂知识点
                      </Badge>
                    )}
                    {item.labels.concepts.map((concept) => (
                      <Badge key={concept.id} variant="outline">
                        {concept.name}
                      </Badge>
                    ))}
                  </Group>
                </Table.Td>
                <Table.Td>
                  {item.labels.error_cause_label ? (
                    <Badge color="orange" variant="light">
                      {item.labels.error_cause_label}
                    </Badge>
                  ) : (
                    <Text size="sm" c="dimmed">
                      —
                    </Text>
                  )}
                </Table.Td>
                <Table.Td>
                  <Text size="sm">
                    {new Date(item.created_at).toLocaleString()}
                  </Text>
                </Table.Td>
                <Table.Td style={STICKY_OPERATION}>
                  <Group gap="xs" wrap="nowrap">
                    <Button
                      size="compact-sm"
                      variant="light"
                      onClick={() => navigate(`/mistakes/${item.id}`)}
                    >
                      {isTrash ? "查看" : "查看 / 补标签"}
                    </Button>
                    {isTrash && (
                      <Button
                        size="compact-sm"
                        variant="light"
                        color="green"
                        onClick={() => {
                          setRestoreError(null);
                          setRestoring(item);
                        }}
                      >
                        恢复
                      </Button>
                    )}
                  </Group>
                </Table.Td>
              </Table.Tr>
            ))}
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

      {restoring && (
        <Modal
          opened
          onClose={() => setRestoring(null)}
          title={`恢复错题 #${restoring.id}`}
          size="md"
        >
          <Stack gap="sm">
            <Alert color="blue" variant="light" title="恢复后果">
              撤销作废：错题回到在本列表；未完成的复习排期到期后会重新进入复习队列。
              历史版本与复习记录全部保留，不会删除任何数据。
            </Alert>
            <div style={{ maxHeight: 120, overflow: "hidden" }}>
              <MathText text={restoring.problem_text || "（无题目文本）"} />
            </div>
            {restoreError && (
              <Alert color="red" variant="light" title="恢复失败">
                {restoreError}
              </Alert>
            )}
            <Group justify="flex-end">
              <Button
                variant="default"
                onClick={() => setRestoring(null)}
                disabled={restoreBusy}
              >
                取消
              </Button>
              <Button
                color="green"
                onClick={() => void confirmRestore()}
                loading={restoreBusy}
              >
                确认恢复
              </Button>
            </Group>
          </Stack>
        </Modal>
      )}
    </Stack>
  );
}
