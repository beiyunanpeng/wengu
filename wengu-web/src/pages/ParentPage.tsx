import {
  Alert,
  Badge,
  Button,
  Card,
  Checkbox,
  Divider,
  FileInput,
  Group,
  Modal,
  Pagination,
  Select,
  SimpleGrid,
  Stack,
  Table,
  Tabs,
  Text,
  Textarea,
  TextInput,
  Title,
} from "@mantine/core";
import { useEffect, useState, type CSSProperties } from "react";
import { useNavigate } from "react-router-dom";

import { errorMessage } from "../api/client";
import {
  addRecitationCandidates,
  clearPractice,
  createDictationSheet,
  createParentReport,
  createRecitation,
  dictationAudioUrl,
  getDictationSheet,
  getParentReports,
  importRecitations,
  listDictationAudio,
  listDictationSheets,
  listRecitationCandidates,
  listRecitations,
  recordDictationResults,
  updateRecitation,
} from "../api/endpoints";
import type {
  DictationAudioEntry,
  DictationResultsResponse,
  DictationSheet,
  DictationSheetDetail,
  ParentReportView,
  RecitationCandidate,
  RecitationCandidateBatchResponse,
  RecitationImportResponse,
  RecitationItem,
  RecitationListResponse,
  RecitationVerdict,
} from "../api/types";
import SeedVocabPanel from "../components/SeedVocabPanel";
import { toISODate } from "../lib/dates";
import { useEligibleSubjects, useSubjects } from "../lib/useSubjects";
import { useParentSession } from "../parent/ParentSession";

const KIND_OPTIONS = [
  { value: "word", label: "单词" },
  { value: "phrase", label: "短语" },
  { value: "passage", label: "背诵段" },
  { value: "formula", label: "公式" },
  { value: "concept", label: "概念" },
];

const PAGE_SIZE = 20;
// D10=A：只对操作列 sticky（行尾固定），标题与其余列随滚动走。
const STICKY_OPERATION: CSSProperties = {
  position: "sticky",
  right: 0,
  backgroundColor: "var(--mantine-color-body)",
};

export default function ParentPage() {
  const { unlocked } = useParentSession();
  const [clearOpen, setClearOpen] = useState(false);
  const [clearing, setClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);
  const [clearedCount, setClearedCount] = useState<number | null>(null);

  async function handleClearPractice() {
    if (clearing) {
      return;
    }
    setClearing(true);
    setClearError(null);
    try {
      const response = await clearPractice();
      setClearedCount(response.deleted);
      setClearOpen(false);
    } catch (cause) {
      setClearError(errorMessage(cause));
    } finally {
      setClearing(false);
    }
  }

  return (
    <Stack gap="md">
      <Title order={2}>家长区</Title>
      <Text size="sm" c="dimmed">
        维护功能集中于此：背诵维护（手填/导入/抽词/条目状态）、默写卷组卷与回录、练习记录清理。
      </Text>
      {/* 锁定提示用三元式而非取反短路：守卫全文禁止取反门控字面，防止操作区门控被反转。 */}
      {!unlocked ? (
        <Alert color="gray" variant="light" title="需家长解锁">
          请在右上角输入家长 PIN 解锁后使用本页维护功能。
        </Alert>
      ) : null}
      {unlocked && (
        <>
          <ParentReports />
          <RecitationMaintenance />
          <Card withBorder>
            <Stack gap="xs">
              <Text fw={600}>练习记录清理</Text>
              <Group justify="space-between" align="flex-start" wrap="wrap">
                <Text size="sm">
                  清空全部变式/加练记录（含历史）。错题本、掌握度、复习排期与打卡不受影响。
                </Text>
                <Button
                  size="xs"
                  color="red"
                  variant="light"
                  onClick={() => setClearOpen(true)}
                >
                  清空练习记录
                </Button>
              </Group>
              {clearedCount !== null && (
                <Alert color="green" variant="light">
                  已清空 {clearedCount} 条练习记录。
                </Alert>
              )}
            </Stack>
          </Card>
          <Modal
            opened={clearOpen}
            onClose={() => setClearOpen(false)}
            title="清空练习记录"
          >
            <Stack gap="sm">
              <Text size="sm">
                将删除全部变式/加练记录（含历史），此操作不可撤销。错题本、掌握度、
                复习排期与打卡不受影响。
              </Text>
              {clearError && (
                <Alert color="red" variant="light">
                  {clearError}
                </Alert>
              )}
              <Group justify="flex-end">
                <Button variant="subtle" onClick={() => setClearOpen(false)}>
                  取消
                </Button>
                <Button
                  color="red"
                  onClick={() => void handleClearPractice()}
                  loading={clearing}
                >
                  确认清空
                </Button>
              </Group>
            </Stack>
          </Modal>
        </>
      )}
    </Stack>
  );
}

function currentMondayISO(): string {
  const now = new Date();
  const weekday = now.getDay();
  const delta = weekday === 0 ? 6 : weekday - 1;
  return toISODate(
    new Date(now.getFullYear(), now.getMonth(), now.getDate() - delta),
  );
}

function ParentReports() {
  const [items, setItems] = useState<ParentReportView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [weekStart, setWeekStart] = useState(currentMondayISO());
  const [narrative, setNarrative] = useState("");
  const [saving, setSaving] = useState(false);

  async function load() {
    setLoading(true);
    try {
      const response = await getParentReports();
      setItems(response.items);
      setError(null);
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void load();
  }, []);

  async function save() {
    if (saving) {
      return;
    }
    if (!narrative.trim()) {
      setError("请先粘贴周报正文");
      return;
    }
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await createParentReport({
        week_start: weekStart,
        narrative: narrative.trim(),
      });
      setNarrative("");
      setNotice("本周周报已保存");
      await load();
    } catch (cause) {
      setError(errorMessage(cause));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Card withBorder>
      <Stack gap="sm">
        <Group justify="space-between" align="flex-start" wrap="wrap">
          <Text fw={600}>每周周报（家长只读展示）</Text>
          <Badge color="grape" variant="outline">
            外部叙述 · 来源 ai
          </Badge>
        </Group>
        <Text c="dimmed" fz="sm">
          叙述由外部 agent 生成，家长在这里手动粘贴保存；系统不生成、不改写，
          也不参与判分、复习排期或掌握度。
        </Text>
        <Group align="flex-end" wrap="wrap">
          <TextInput
            label="周起始日（周一）"
            type="date"
            value={weekStart}
            onChange={(event) => setWeekStart(event.currentTarget.value)}
            w={180}
          />
        </Group>
        <Textarea
          label="粘贴周报正文"
          value={narrative}
          onChange={(event) => setNarrative(event.currentTarget.value)}
          minRows={4}
          autosize
          maxLength={10000}
          placeholder="把外部 agent 生成的周报粘贴到这里"
        />
        {error && (
          <Alert color="red" variant="light">
            {error}
          </Alert>
        )}
        {notice && (
          <Alert color="green" variant="light">
            {notice}
          </Alert>
        )}
        <Group>
          <Button
            onClick={() => void save()}
            loading={saving}
            disabled={!narrative.trim()}
          >
            保存周报
          </Button>
        </Group>
        <Divider my="xs" />
        {loading ? (
          <Text c="dimmed" fz="sm">
            正在读取周报…
          </Text>
        ) : items.length === 0 ? (
          <Text c="dimmed" fz="sm">
            还没有周报。粘贴外部叙述并保存后会显示在这里。
          </Text>
        ) : (
          <Stack gap="sm">
            {items.map((item) => (
              <Card key={item.id} withBorder>
                <Stack gap="xs">
                  <Group justify="space-between" align="center" wrap="wrap">
                    <Text fw={600}>{item.week_start} 起</Text>
                    <Badge color="grape" variant="light">
                      来源 {item.source}
                    </Badge>
                  </Group>
                  <Text style={{ whiteSpace: "pre-wrap" }}>
                    {item.narrative}
                  </Text>
                </Stack>
              </Card>
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
}

function RecitationMaintenance() {
  const navigate = useNavigate();
  const subjects = useSubjects();
  const [actionError, setActionError] = useState<string | null>(null);
  const [lastResult, setLastResult] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<number | null>(null);

  const [subject, setSubject] = useState("英语");
  const [itemKind, setItemKind] = useState<string | null>(null);
  const [itemContext, setItemContext] = useState("");
  const [prompt, setPrompt] = useState("");
  const [answer, setAnswer] = useState("");
  const [unit, setUnit] = useState("");
  const [adding, setAdding] = useState(false);

  // P8-30：词表灌库学科由 /api/subjects 的 vocab_import_eligible 派生。
  const importSubjects = useEligibleSubjects("vocab_import");
  const [importSubject, setImportSubject] = useState("英语");
  const [importText, setImportText] = useState("");
  const [importFileName, setImportFileName] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] =
    useState<RecitationImportResponse | null>(null);

  const [items, setItems] = useState<RecitationListResponse | null>(null);
  const [activePool, setActivePool] = useState<RecitationItem[]>([]);
  const [itemsSubject, setItemsSubject] = useState<string | null>(null);
  const [itemsOffset, setItemsOffset] = useState(0);
  const [sheetsSubject, setSheetsSubject] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const [candidates, setCandidates] = useState<RecitationCandidate[]>([]);
  const [candidateLoading, setCandidateLoading] = useState(false);
  const [selectedWords, setSelectedWords] = useState<string[]>([]);
  const [candidateUnit, setCandidateUnit] = useState("");
  const [candidateBusy, setCandidateBusy] = useState(false);
  const [candidateReport, setCandidateReport] =
    useState<RecitationCandidateBatchResponse | null>(null);
  const [batchIds, setBatchIds] = useState<number[]>([]);
  const [undoingBatch, setUndoingBatch] = useState(false);

  const [sheets, setSheets] = useState<DictationSheet[]>([]);
  const [audioFiles, setAudioFiles] = useState<DictationAudioEntry[]>([]);
  const [audioTruncated, setAudioTruncated] = useState(false);
  const [sheetAudioRef, setSheetAudioRef] = useState("");
  const [recording, setRecording] = useState<DictationSheetDetail | null>(null);
  const [verdicts, setVerdicts] = useState<Record<number, RecitationVerdict>>({});
  const [recordingBusy, setRecordingBusy] = useState(false);
  const [recordReport, setRecordReport] =
    useState<DictationResultsResponse | null>(null);
  const [sheetSelection, setSheetSelection] = useState<number[]>([]);
  const [creatingSheet, setCreatingSheet] = useState(false);

  // 组卷选择池与条目表分页解耦：池子取全部 active 条目，避免只选到当前页。
  async function loadPool() {
    try {
      const response = await listRecitations({ status: "active", limit: 200 });
      setActivePool(response.items);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  }

  useEffect(() => {
    void loadPool();
    void loadCandidates();
    void loadSheets();
    void loadAudio();
  }, []);

  // 条目管理表：20/页 + 学科筛选。
  useEffect(() => {
    let active = true;
    listRecitations({
      subject: itemsSubject ?? undefined,
      limit: PAGE_SIZE,
      offset: itemsOffset,
    })
      .then((response) => {
        if (active) {
          setItems(response);
        }
      })
      .catch((cause: unknown) => {
        if (active) {
          setActionError(errorMessage(cause));
        }
      });
    return () => {
      active = false;
    };
  }, [itemsSubject, itemsOffset, refreshKey]);

  useEffect(() => {
    void loadSheets();
  }, [sheetsSubject]);

  const reloadAfterWrite = async () => {
    await loadPool();
    setRefreshKey((value) => value + 1);
  };

  async function addItem() {
    if (adding) {
      return;
    }
    if (!subject.trim() || !prompt.trim()) {
      setActionError("请填写学科与背诵条目");
      return;
    }
    setAdding(true);
    setActionError(null);
    try {
      await createRecitation({
        subject: subject.trim(),
        prompt: prompt.trim(),
        answer: answer.trim() || null,
        unit: unit.trim() || null,
        kind: itemKind,
        context: itemContext.trim() || null,
      });
      setPrompt("");
      setAnswer("");
      setUnit("");
      setItemKind(null);
      setItemContext("");
      await reloadAfterWrite();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setAdding(false);
    }
  }

  async function pickImportFile(file: File | null) {
    if (!file) {
      return;
    }
    setActionError(null);
    try {
      setImportText(await file.text());
      setImportFileName(file.name);
    } catch {
      setActionError("读取文件失败，请重试或改为粘贴文本");
    }
  }

  async function runImport() {
    if (importing) {
      return;
    }
    if (!importText.trim()) {
      setActionError("请先选择 CSV/TSV 文件或粘贴词表文本");
      return;
    }
    setImporting(true);
    setActionError(null);
    setImportReport(null);
    try {
      const report = await importRecitations({
        subject: importSubject,
        text: importText,
      });
      setImportReport(report);
      await reloadAfterWrite();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setImporting(false);
    }
  }

  async function loadCandidates() {
    setCandidateLoading(true);
    try {
      const rows = await listRecitationCandidates(50);
      setCandidates(rows);
      setSelectedWords((current) =>
        current.filter((word) => rows.some((row) => row.word === word)),
      );
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setCandidateLoading(false);
    }
  }

  async function addSelectedCandidates() {
    if (candidateBusy || selectedWords.length === 0) {
      return;
    }
    setCandidateBusy(true);
    setActionError(null);
    setCandidateReport(null);
    try {
      const report = await addRecitationCandidates({
        words: selectedWords,
        unit: candidateUnit.trim() || null,
      });
      setCandidateReport(report);
      setBatchIds(report.created.map((item) => item.id));
      setSelectedWords([]);
      setCandidateUnit("");
      await reloadAfterWrite();
      await loadCandidates();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setCandidateBusy(false);
    }
  }

  async function undoBatch() {
    if (undoingBatch || batchIds.length === 0) {
      return;
    }
    setUndoingBatch(true);
    setActionError(null);
    try {
      for (const id of batchIds) {
        await updateRecitation(id, { status: "retired" });
      }
      setLastResult(`已停用本批 ${batchIds.length} 条背诵条目。`);
      setBatchIds([]);
      await reloadAfterWrite();
      await loadCandidates();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setUndoingBatch(false);
    }
  }

  async function toggleStatus(item: RecitationItem) {
    if (busyId !== null) {
      return;
    }
    setBusyId(item.id);
    setActionError(null);
    try {
      await updateRecitation(item.id, {
        status: item.status === "active" ? "retired" : "active",
      });
      await reloadAfterWrite();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setBusyId(null);
    }
  }

  async function loadSheets() {
    try {
      const response = await listDictationSheets(
        "open",
        sheetsSubject ?? undefined,
      );
      setSheets(response.items);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  }

  async function loadAudio() {
    try {
      const response = await listDictationAudio();
      setAudioFiles(response.items);
      setAudioTruncated(response.truncated);
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  }

  async function generateSheet() {
    if (creatingSheet || sheetSelection.length === 0) {
      return;
    }
    setCreatingSheet(true);
    setActionError(null);
    try {
      const ordered = activePool
        .filter(
          (item) =>
            item.status === "active" && sheetSelection.includes(item.id),
        )
        .map((item) => item.id);
      const detail = await createDictationSheet({
        item_ids: ordered,
        audio_ref: sheetAudioRef || null,
      });
      setSheetSelection([]);
      setSheetAudioRef("");
      await loadSheets();
      navigate(`/print/dictation?sheet_id=${detail.sheet.id}`);
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setCreatingSheet(false);
    }
  }

  async function openRecording(sheetId: number) {
    setActionError(null);
    setRecordReport(null);
    try {
      const detail = await getDictationSheet(sheetId);
      setRecording(detail);
      setVerdicts({});
    } catch (cause) {
      setActionError(errorMessage(cause));
    }
  }

  async function submitRecording() {
    if (!recording || recordingBusy) {
      return;
    }
    const entries = recording.items
      .filter((item) => verdicts[item.item_id] !== undefined)
      .map((item) => ({
        item_id: item.item_id,
        verdict: verdicts[item.item_id],
      }));
    if (entries.length === 0) {
      setActionError("请先按卷面词序逐词勾选 对/错，再批量回录。");
      return;
    }
    setRecordingBusy(true);
    setActionError(null);
    try {
      const report = await recordDictationResults(recording.sheet.id, {
        results: entries,
      });
      setRecordReport(report);
      setRecording(null);
      setVerdicts({});
      await reloadAfterWrite();
      await loadSheets();
    } catch (cause) {
      setActionError(errorMessage(cause));
    } finally {
      setRecordingBusy(false);
    }
  }

  const activeItems = activePool.filter((item) => item.status === "active");

  return (
    <>
      {actionError && (
        <Alert color="red" variant="light">
          {actionError}
        </Alert>
      )}
      {lastResult && (
        <Alert color="teal" variant="light">
          {lastResult}
        </Alert>
      )}

      <Card withBorder>
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap">
            <Text fw={600}>背诵维护</Text>
            <Text size="sub" c="dimmed">
              同科同条目唯一；停用后不再出现在今日卡片
            </Text>
          </Group>
          <SimpleGrid cols={{ base: 1, sm: 2, md: 4, lg: 4, xl: 4 }}>
            <Select
              label="学科"
              data={subjects}
              value={subject}
              onChange={(value) => setSubject(value ?? "英语")}
              allowDeselect={false}
              searchable
              placeholder="选择学科"
            />
            <TextInput
              label="背诵条目"
              value={prompt}
              onChange={(event) => setPrompt(event.currentTarget.value)}
              placeholder="abandon"
            />
            <TextInput
              label="答案（可选）"
              value={answer}
              onChange={(event) => setAnswer(event.currentTarget.value)}
              placeholder="放弃；抛弃"
              description="一词一条；多义用「；」分隔（看英默中写任一义即可）"
            />
            <TextInput
              label="单元（可选）"
              value={unit}
              onChange={(event) => setUnit(event.currentTarget.value)}
              placeholder="Unit 1"
            />
            <Select
              label="形态（可选）"
              data={KIND_OPTIONS}
              value={itemKind}
              onChange={setItemKind}
              clearable
              placeholder="未分类"
            />
          </SimpleGrid>
          <Textarea
            label="例句 / 上下文（可选）"
            value={itemContext}
            onChange={(event) => setItemContext(event.currentTarget.value)}
            placeholder="例句或公式用途说明；纯展示，不进判分"
            autosize
            minRows={2}
            maxRows={4}
          />
          <Group>
            <Button
              onClick={() => void addItem()}
              loading={adding}
              disabled={!subject.trim() || !prompt.trim()}
            >
              添加条目
            </Button>
          </Group>

          <Divider my="xs" label="批量导入（CSV / TSV）" labelPosition="left" />
          <Group align="flex-end" gap="sm" wrap="wrap">
            <Select
              label="导入到学科"
              data={importSubjects}
              value={importSubject}
              onChange={(value) => setImportSubject(value ?? "英语")}
              allowDeselect={false}
              w={160}
            />
            <FileInput
              label="选择文件"
              placeholder=".csv / .tsv / .txt"
              accept=".csv,.tsv,.txt,text/csv,text/tab-separated-values,text/plain"
              value={null}
              onChange={(file) => void pickImportFile(file)}
              w={240}
            />
            <Button
              variant="light"
              onClick={() => void runImport()}
              loading={importing}
            >
              导入词表
            </Button>
          </Group>
          <Textarea
            label="或直接粘贴词表"
            description="每行 prompt, answer, unit；首行表头可省略。空行与 # 开头的注释行会跳过。选择文件会覆盖此处文本。"
            placeholder={"prompt,answer,unit\nabandon,放弃,Unit 1"}
            value={importText}
            onChange={(event) => {
              setImportText(event.currentTarget.value);
              setImportFileName(null);
            }}
            autosize
            minRows={3}
            maxRows={10}
          />
          <Text size="sub" c="dimmed">
            只能导入 UTF-8 文本：Excel 请用“CSV UTF-8”导出，记事本另存为
            UTF-8；GBK/ANSI 会乱码并被整批拒绝。
          </Text>
          {importFileName && (
            <Text size="xs">已读取文件：{importFileName}</Text>
          )}
          {importReport && (
            <Alert
              color={importReport.errors.length > 0 ? "yellow" : "teal"}
              variant="light"
              title={`导入完成：成功 ${importReport.imported} 条`}
            >
              <Stack gap={4}>
                <Text size="sm">
                  重复 {importReport.duplicates.length} 条（未覆盖已有条目）
                  {importReport.duplicates.length > 0
                    ? `：${importReport.duplicates
                        .slice(0, 5)
                        .map((row) => `${row.prompt}（第 ${row.line} 行）`)
                        .join("、")}${
                        importReport.duplicates.length > 5 ? " 等" : ""
                      }`
                    : ""}
                </Text>
                {importReport.errors.map((issue) => (
                  <Text
                    key={`${issue.line}-${issue.field ?? "none"}`}
                    size="sm"
                  >
                    第 {issue.line} 行
                    {issue.field ? `（${issue.field}）` : ""}：{issue.reason}
                  </Text>
                ))}
                {importReport.errors.length === 0 && (
                  <Text size="sm">没有坏行。</Text>
                )}
              </Stack>
            </Alert>
          )}

          <Divider
            my="xs"
            label="从错题抽词（英语）"
            labelPosition="left"
          />
          <Group justify="space-between" align="center" wrap="wrap">
            <Text size="sm" c="dimmed">
              来自 active 英语错题的当前题面，按出现错题数排序；每次现算，
              不会自动入库。勾选后才会写入背诵池。
              语文古诗文请用手填 / 批量导入整句，抽词只适用于英语词形。
            </Text>
            <Button
              size="compact-sm"
              variant="subtle"
              onClick={() => void loadCandidates()}
              loading={candidateLoading}
            >
              刷新候选
            </Button>
          </Group>
          {candidates.length === 0 ? (
            <Text size="sm" c="dimmed">
              暂无新候选：需要已确认的英语错题，且词不能已在背诵池里。
            </Text>
          ) : (
            <>
              <Table.ScrollContainer minWidth={360}>
                <Table striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th w={48}>选</Table.Th>
                      <Table.Th>词</Table.Th>
                      <Table.Th>出现错题数</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {candidates.map((candidate) => (
                      <Table.Tr key={candidate.word}>
                        <Table.Td>
                          <Checkbox
                            aria-label={`选择 ${candidate.word}`}
                            checked={selectedWords.includes(candidate.word)}
                            onChange={() =>
                              setSelectedWords((current) =>
                                current.includes(candidate.word)
                                  ? current.filter(
                                      (word) => word !== candidate.word,
                                    )
                                  : [...current, candidate.word],
                              )
                            }
                          />
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" ff="monospace">
                            {candidate.word}
                          </Text>
                        </Table.Td>
                        <Table.Td>{candidate.mistake_count}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              <Group align="flex-end" gap="sm" wrap="wrap">
                <Button
                  size="compact-sm"
                  variant="subtle"
                  onClick={() =>
                    setSelectedWords(candidates.map((row) => row.word))
                  }
                >
                  全选
                </Button>
                <Button
                  size="compact-sm"
                  variant="subtle"
                  onClick={() => setSelectedWords([])}
                >
                  清空勾选
                </Button>
                <TextInput
                  label="单元（可选）"
                  value={candidateUnit}
                  onChange={(event) =>
                    setCandidateUnit(event.currentTarget.value)
                  }
                  placeholder="Unit 1"
                  w={160}
                />
                <Button
                  onClick={() => void addSelectedCandidates()}
                  loading={candidateBusy}
                  disabled={selectedWords.length === 0}
                >
                  入库选中的 {selectedWords.length} 个词
                </Button>
              </Group>
              <Text size="sub" c="dimmed">
                候选词入库时释义留空（系统不翻译、不生成释义），
                需要时可在下方条目表里手动补。
              </Text>
            </>
          )}
          {candidateReport && (
            <Alert
              color={candidateReport.errors.length > 0 ? "yellow" : "teal"}
              variant="light"
              title={`抽词入库：成功 ${candidateReport.imported} 条`}
            >
              <Stack gap={4}>
                <Text size="sm">
                  重复 {candidateReport.duplicates.length} 条（已跳过，不覆盖）
                  {candidateReport.duplicates.length > 0
                    ? `：${candidateReport.duplicates
                        .slice(0, 5)
                        .map((row) => row.prompt)
                        .join("、")}${
                        candidateReport.duplicates.length > 5 ? " 等" : ""
                      }`
                    : ""}
                </Text>
                {candidateReport.errors.map((issue) => (
                  <Text
                    key={`${issue.line}-${issue.field ?? "none"}`}
                    size="sm"
                  >
                    第 {issue.line} 个词
                    {issue.field ? `（${issue.field}）` : ""}：{issue.reason}
                  </Text>
                ))}
                {batchIds.length > 0 && (
                  <Group>
                    <Button
                      size="compact-sm"
                      color="orange"
                      variant="light"
                      onClick={() => void undoBatch()}
                      loading={undoingBatch}
                    >
                      撤销本批（{batchIds.length} 条）
                    </Button>
                  </Group>
                )}
              </Stack>
            </Alert>
          )}

          <Divider my="xs" label="条目列表" labelPosition="left" />
          {/* P8-36：维护列表按学科分 tab（全部 + 各学科）。 */}
          <Group justify="space-between" align="flex-end" wrap="wrap">
            <Tabs
              value={itemsSubject ?? "all"}
              onChange={(value) => {
                setItemsSubject(value === "all" ? null : value);
                setItemsOffset(0);
              }}
            >
              <Tabs.List>
                <Tabs.Tab value="all">全部</Tabs.Tab>
                {subjects.map((name) => (
                  <Tabs.Tab key={name} value={name}>
                    {name}
                  </Tabs.Tab>
                ))}
              </Tabs.List>
            </Tabs>
            {items && (
              <Text size="sm" c="dimmed">
                共 {items.total} 条
              </Text>
            )}
          </Group>

          {items && items.items.length > 0 && (
            <Table.ScrollContainer minWidth={520}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>学科</Table.Th>
                    <Table.Th>形态</Table.Th>
                    <Table.Th>条目</Table.Th>
                    <Table.Th>答案</Table.Th>
                    <Table.Th>单元</Table.Th>
                    <Table.Th>状态</Table.Th>
                    <Table.Th style={STICKY_OPERATION}>操作</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {items.items.map((item) => (
                    <Table.Tr key={item.id}>
                      <Table.Td>{item.subject}</Table.Td>
                      <Table.Td>
                        <Badge variant="light">
                          {KIND_OPTIONS.find((option) => option.value === item.kind)
                            ?.label ?? "未分类"}
                        </Badge>
                      </Table.Td>
                      <Table.Td>
                        <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                          {item.prompt}
                        </Text>
                        {item.context && (
                          <Text size="sub" c="dimmed">
                            例句：{item.context}
                          </Text>
                        )}
                      </Table.Td>
                      <Table.Td>{item.answer ?? "—"}</Table.Td>
                      <Table.Td>{item.unit ?? "—"}</Table.Td>
                      <Table.Td>
                        <Badge
                          color={item.status === "active" ? "teal" : "gray"}
                          variant="light"
                        >
                          {item.status === "active" ? "启用" : "已停用"}
                        </Badge>
                      </Table.Td>
                      <Table.Td style={STICKY_OPERATION}>
                        <Button
                          size="compact-sm"
                          variant="light"
                          color={item.status === "active" ? "orange" : "teal"}
                          onClick={() => void toggleStatus(item)}
                          loading={busyId === item.id}
                          disabled={busyId !== null}
                        >
                          {item.status === "active" ? "停用" : "启用"}
                        </Button>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}
          {items && items.items.length === 0 && (
            itemsSubject ? (
              <Alert color="gray" variant="light" title="没有匹配的背诵条目">
                换个学科筛选（或清除）再看。
              </Alert>
            ) : (
              <Alert color="gray" variant="light" title="还没有背诵条目">
                在上方手动添加或批量导入词表后，条目会出现在这里。
              </Alert>
            )
          )}
          {items && items.total > PAGE_SIZE && (
            <Group justify="center">
              <Pagination
                total={Math.ceil(items.total / PAGE_SIZE)}
                value={Math.floor(itemsOffset / PAGE_SIZE) + 1}
                onChange={(page) => setItemsOffset((page - 1) * PAGE_SIZE)}
              />
            </Group>
          )}
        </Stack>
      </Card>

      <SeedVocabPanel />

      <Card withBorder>
        <Stack gap="sm">
          <Group justify="space-between" align="center" wrap="wrap">
            <Text fw={600}>默写卷</Text>
            <Text size="sub" c="dimmed">
              生成卷面 → 打印 → 孩子默写 → 家长红笔批改 → 在这里勾选回录
            </Text>
          </Group>
          <Text size="sm" c="dimmed">
            勾选 active 条目生成默写卷（词序按条目池顺序固化）；
            卷面只有提示，不含答案。回录的对/错直接进既有记忆阶梯，
            错词不进错题本。
          </Text>
          <Group align="flex-end" gap="sm" wrap="wrap">
            <Select
              label="按学科筛选"
              data={subjects.map((name) => ({
                value: name,
                label: name,
              }))}
              value={sheetsSubject}
              onChange={setSheetsSubject}
              clearable
              placeholder="全部学科"
              w={160}
            />
          </Group>
          {activeItems.length === 0 ? (
            <Text size="sm" c="dimmed">
              暂无 active 条目，请先在上方添加或导入词表。
            </Text>
          ) : (
            <>
              <Table.ScrollContainer minWidth={360}>
                <Table striped highlightOnHover>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th w={48}>选</Table.Th>
                      <Table.Th>条目</Table.Th>
                      <Table.Th>学科</Table.Th>
                      <Table.Th>单元</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {activeItems.map((item) => (
                      <Table.Tr key={item.id}>
                        <Table.Td>
                          <Checkbox
                            aria-label={`选择 ${item.prompt}`}
                            checked={sheetSelection.includes(item.id)}
                            onChange={() =>
                              setSheetSelection((current) =>
                                current.includes(item.id)
                                  ? current.filter((id) => id !== item.id)
                                  : [...current, item.id],
                              )
                            }
                          />
                        </Table.Td>
                        <Table.Td>
                          <Text size="sm" style={{ whiteSpace: "pre-wrap" }}>
                            {item.prompt}
                          </Text>
                        </Table.Td>
                        <Table.Td>{item.subject}</Table.Td>
                        <Table.Td>{item.unit ?? "—"}</Table.Td>
                      </Table.Tr>
                    ))}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              <Select
                label="听写音频（可选）"
                placeholder="不挂音频 = 默写卷"
                clearable
                data={audioFiles.map((entry) => ({
                  value: entry.name,
                  label: entry.name,
                }))}
                value={sheetAudioRef || null}
                onChange={(value) => setSheetAudioRef(value ?? "")}
              />
              {audioTruncated && (
                <Text size="sub" c="dimmed">
                  音频文件过多，仅列出前 500 个。
                </Text>
              )}
              <Group gap="sm" wrap="wrap">
                <Button
                  size="compact-sm"
                  variant="subtle"
                  onClick={() =>
                    setSheetSelection(activeItems.map((item) => item.id))
                  }
                >
                  全选
                </Button>
                <Button
                  size="compact-sm"
                  variant="subtle"
                  onClick={() => setSheetSelection([])}
                >
                  清空勾选
                </Button>
                <Button
                  onClick={() => void generateSheet()}
                  loading={creatingSheet}
                  disabled={sheetSelection.length === 0}
                >
                  生成{sheetAudioRef ? "听写" : "默写"}卷（
                  {sheetSelection.length} 词）
                </Button>
              </Group>
              <Text size="sub" c="dimmed">
                一张卷只能含同一学科的条目；生成后自动跳转打印页。
                听写音频由家长手动放入 data/audio/ 目录（mp3/m4a/wav）；
                挂音频的卷面只印序号与空行，不印提示。
              </Text>
            </>
          )}

          <Divider my="xs" label="待回录的卷" labelPosition="left" />
          {sheets.length === 0 ? (
            sheetsSubject ? (
              <Alert color="gray" variant="light" title="没有匹配的默写卷">
                换个学科筛选（或清除）再看。
              </Alert>
            ) : (
              <Alert color="gray" variant="light" title="还没有待回录的默写卷">
                生成默写卷并打印后，卷面会出现在这里等待回录。
              </Alert>
            )
          ) : (
            <Table.ScrollContainer minWidth={480}>
              <Table striped highlightOnHover>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>卷号</Table.Th>
                    <Table.Th>生成日期</Table.Th>
                    <Table.Th>学科</Table.Th>
                    <Table.Th>单元</Table.Th>
                    <Table.Th>词数</Table.Th>
                    <Table.Th style={STICKY_OPERATION}>操作</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {sheets.map((sheet) => (
                    <Table.Tr key={sheet.id}>
                      <Table.Td>
                        <Group gap={4}>
                          #{sheet.id}
                          {sheet.audio_ref && (
                            <Badge size="xs" variant="light">
                              听写
                            </Badge>
                          )}
                        </Group>
                      </Table.Td>
                      <Table.Td>{sheet.created_on}</Table.Td>
                      <Table.Td>{sheet.subject}</Table.Td>
                      <Table.Td>{sheet.unit ?? "—"}</Table.Td>
                      <Table.Td>{sheet.item_ids.length}</Table.Td>
                      <Table.Td style={STICKY_OPERATION}>
                        <Group gap={4}>
                          <Button
                            size="compact-sm"
                            variant="light"
                            onClick={() =>
                              navigate(`/print/dictation?sheet_id=${sheet.id}`)
                            }
                          >
                            打印
                          </Button>
                          <Button
                            size="compact-sm"
                            onClick={() => void openRecording(sheet.id)}
                          >
                            回录
                          </Button>
                        </Group>
                      </Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          )}

          {recording && (
            <Card withBorder bg="gray.0">
              <Stack gap="sm">
                <Group justify="space-between" align="center" wrap="wrap">
                  <Text fw={600}>
                    回录卷 #{recording.sheet.id}（{recording.sheet.created_on}）
                  </Text>
                  <Button
                    size="compact-xs"
                    variant="subtle"
                    onClick={() => {
                      setRecording(null);
                      setVerdicts({});
                    }}
                  >
                    取消回录
                  </Button>
                </Group>
                <Text size="sub" c="dimmed">
                  对照红笔批改结果逐词勾选；已停用条目会自动跳过。
                  同一天已有自评的词沿用既有结果，不重复计数。
                </Text>
                {recording.sheet.audio_ref && (
                  <Stack gap={4}>
                    <Text size="sub" c="dimmed">
                      听写音频：{recording.sheet.audio_ref}
                    </Text>
                    <audio
                      controls
                      preload="metadata"
                      src={dictationAudioUrl(recording.sheet.id)}
                      style={{ width: "100%" }}
                    />
                  </Stack>
                )}
                {recording.items.map((item) => (
                  <Group
                    key={item.item_id}
                    justify="space-between"
                    align="center"
                    wrap="wrap"
                  >
                    <Text size="sm">
                      {item.prompt}
                      {item.status === "retired" ? "（已停用）" : ""}
                    </Text>
                    {item.status === "active" && (
                      <Group gap={4}>
                        <Button
                          size="compact-sm"
                          color="teal"
                          variant={
                            verdicts[item.item_id] === "remembered"
                              ? "filled"
                              : "light"
                          }
                          onClick={() =>
                            setVerdicts((current) => ({
                              ...current,
                              [item.item_id]: "remembered",
                            }))
                          }
                        >
                          对
                        </Button>
                        <Button
                          size="compact-sm"
                          color="orange"
                          variant={
                            verdicts[item.item_id] === "forgot"
                              ? "filled"
                              : "light"
                          }
                          onClick={() =>
                            setVerdicts((current) => ({
                              ...current,
                              [item.item_id]: "forgot",
                            }))
                          }
                        >
                          错
                        </Button>
                      </Group>
                    )}
                  </Group>
                ))}
                {recording.missing_item_ids.length > 0 && (
                  <Text size="sub" c="dimmed">
                    {recording.missing_item_ids.length} 个条目已被删除，回录时自动跳过。
                  </Text>
                )}
                <Group>
                  <Button
                    onClick={() => void submitRecording()}
                    loading={recordingBusy}
                    disabled={Object.keys(verdicts).length === 0}
                  >
                    批量回录（{Object.keys(verdicts).length} 词）
                  </Button>
                </Group>
              </Stack>
            </Card>
          )}

          {recordReport && (
            <Alert
              color="teal"
              variant="light"
              title={`卷 #${recordReport.sheet.id} 已回录：${recordReport.results.length} 词入档`}
              withCloseButton
              onClose={() => setRecordReport(null)}
            >
              <Stack gap={4}>
                {recordReport.results.map((entry) => (
                  <Text key={entry.item_id} size="sm">
                    「{entry.prompt}」
                    {entry.verdict === "remembered" ? "对" : "错"} →{" "}
                    {entry.graduated
                      ? "已背熟毕业，不再排期"
                      : `第 ${entry.rung + 1} 档 · 下次 ${entry.scheduled_next ?? "—"}`}
                    {entry.created ? "" : "（今日已有自评，沿用既有结果）"}
                  </Text>
                ))}
                {recordReport.skipped.map((entry) => (
                  <Text key={entry.item_id} size="sm" c="dimmed">
                    条目 #{entry.item_id}{" "}
                    {entry.reason === "retired" ? "已停用" : "已删除"}
                    ，本次跳过。
                  </Text>
                ))}
              </Stack>
            </Alert>
          )}
        </Stack>
      </Card>
    </>
  );
}
