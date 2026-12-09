import { apiRequest, requestJson } from "./client";
import { SEED_REQUEST_TIMEOUT_MS } from "../lib/seedVocab";
import type {
  ActivePomodoroResponse,
  AppConfig,
  AttemptListResponse,
  BackupExportResponse,
  BackupListResponse,
  BackupVerifyResponse,
  BankApproveResponse,
  BankChoice,
  BankDraftListResponse,
  BankItemCreated,
  BankItemEditPayload,
  BankItemInfo,
  BankItemListResponse,
  BankItemStatusResponse,
  BankRejectResponse,
  CalendarEvent,
  CalendarEventsResponse,
  CalendarKind,
  CompleteReviewResponse,
  Concept,
  ConceptCreateResponse,
  ConceptMergePreview,
  ConceptMergeResponse,
  ConfigUpdate,
  CoverageResponse,
  DashboardResponse,
  DeferReviewDayResponse,
  DictationAudioListResponse,
  DictationResultEntry,
  DictationResultsResponse,
  DictationSheetDetail,
  DictationSheetListResponse,
  DictationSheetStatus,
  DraftConfirmPayload,
  DraftConfirmResponse,
  DueReviewResponse,
  ImportResult,
  InboxInfo,
  IntakeDraftListResponse,
  LocalTopicCreatePayload,
  LocalTopicDeleteResponse,
  LocalTopicInfo,
  LocalTopicList,
  LocalTopicUpdatePayload,
  MistakeDetail,
  MistakeListResponse,
  MistakeOptions,
  PaperSubmitAnswer,
  PaperSubmitResponse,
  PaperAnswerKeyResponse,
  PomodoroAbandonResponse,
  PomodoroCompletionResponse,
  PomodoroResponse,
  PomodoroSession,
  PaperCreatePayload,
  PaperDetail,
  PaperItem,
  PaperListResponse,
  ParentReportsResponse,
  ParentReportView,
  PracticeListResponse,
  PracticeStatsResponse,
  PracticeStartResponse,
  PracticeSubmitItem,
  PracticeSubmitResponse,
  PrerequisiteDiagnosis,
  QuizPaperResponse,
  QuizTopicListResponse,
  RecitationCandidate,
  RecitationCandidateBatchResponse,
  RecitationDueResponse,
  RecitationImportResponse,
  RecitationItem,
  RecitationListResponse,
  RecitationReviewResponse,
  ReviewCalendarResponse,
  ReviewQuizResponse,
  ReviveInfoResponse,
  ReviveResponse,
  SeedVocabPreview,
  SeedVocabReport,
  SeedSummary,
  SessionStatus,
  SetupStatus,
  SubjectsResponse,
  TimetableCopyResponse,
  TimetableResponse,
  TimetableSlot,
  TopicListResponse,
  VocabDetailResponse,
} from "./types";

export type MistakeMasteryState = "pending" | "consolidating" | "graduated";

export interface MistakeFilters {
  status?: "active" | "voided" | "all";
  categoryId?: string | null;
  errorCause?: string | null;
  subject?: string | null;
  q?: string | null;
  masteryState?: MistakeMasteryState | null;
  limit?: number;
  offset?: number;
}

export function listMistakes(
  filters: MistakeFilters = {},
): Promise<MistakeListResponse> {
  const params = new URLSearchParams();
  params.set("status", filters.status ?? "active");
  if (filters.categoryId) {
    params.set("category_id", filters.categoryId);
  }
  if (filters.errorCause) {
    params.set("error_cause", filters.errorCause);
  }
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.q) {
    params.set("q", filters.q);
  }
  if (filters.masteryState) {
    params.set("mastery_state", filters.masteryState);
  }
  params.set("limit", String(filters.limit ?? 20));
  params.set("offset", String(filters.offset ?? 0));
  return apiRequest<MistakeListResponse>(`/api/mistakes?${params.toString()}`);
}

export function getMistake(mistakeId: number): Promise<MistakeDetail> {
  return apiRequest<MistakeDetail>(`/api/mistakes/${mistakeId}`);
}

export function getMistakeOptions(): Promise<MistakeOptions> {
  return apiRequest<MistakeOptions>("/api/mistakes/options");
}

export interface MistakeLabelPayload {
  base_version: number;
  category_id: string | null;
  concept_ids: number[];
  error_cause: string | null;
  actor?: "student" | "parent";
}

export function updateMistakeLabels(
  mistakeId: number,
  payload: MistakeLabelPayload,
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/labels`,
    "POST",
    payload,
  );
}

export interface MistakeNotesPayload {
  base_version: number;
  correction_notes: string | null;
  actor?: "student" | "parent";
}

export function updateMistakeNotes(
  mistakeId: number,
  payload: MistakeNotesPayload,
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/notes`,
    "POST",
    payload,
  );
}

export interface MistakePrimaryTopicPayload {
  base_version: number;
  primary_topic_id: string | null;
  actor?: "student" | "parent";
}

export function setMistakePrimaryTopic(
  mistakeId: number,
  payload: MistakePrimaryTopicPayload,
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/primary-topic`,
    "POST",
    payload,
  );
}

export function voidMistake(
  mistakeId: number,
  payload: { actor?: "student" | "parent"; reason?: string | null } = {},
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/void`,
    "POST",
    payload,
  );
}

export function unvoidMistake(
  mistakeId: number,
  payload: { actor?: "student" | "parent" } = {},
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/unvoid`,
    "POST",
    payload,
  );
}

export function appealMistake(
  mistakeId: number,
  payload: { actor?: "student" | "parent"; reason?: string } = {},
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/appeal`,
    "POST",
    payload,
  );
}

export function uploadMistakeImage(
  mistakeId: number,
  file: File,
): Promise<MistakeDetail> {
  const form = new FormData();
  form.append("file", file);
  // 不设 Content-Type：浏览器自动补 multipart boundary。
  return apiRequest<MistakeDetail>(
    `/api/mistakes/${mistakeId}/images`,
    { method: "POST", body: form },
    60_000,
  );
}

export function deleteMistakeImage(
  mistakeId: number,
  index: number,
): Promise<MistakeDetail> {
  return requestJson<MistakeDetail>(
    `/api/mistakes/${mistakeId}/images/${index}`,
    "DELETE",
  );
}

export function mistakeImageUrl(mistakeId: number, index: number): string {
  return `/api/mistakes/${mistakeId}/images/${index}`;
}

export function searchTopics(
  q: string,
  limit = 20,
  subject?: string,
): Promise<TopicListResponse> {
  const params = new URLSearchParams();
  if (q.trim()) {
    params.set("q", q.trim());
  }
  if (subject) {
    params.set("subject", subject);
  }
  params.set("limit", String(limit));
  return apiRequest<TopicListResponse>(
    `/api/seed/topics?${params.toString()}`,
  );
}

export interface ConceptFilters {
  categoryId?: string | null;
  q?: string;
  limit?: number;
}

export function listConcepts(filters: ConceptFilters = {}): Promise<{
  items: Concept[];
}> {
  const params = new URLSearchParams();
  if (filters.categoryId) {
    params.set("category_id", filters.categoryId);
  }
  if (filters.q?.trim()) {
    params.set("q", filters.q.trim());
  }
  params.set("limit", String(filters.limit ?? 100));
  return apiRequest<{ items: Concept[] }>(`/api/concepts?${params.toString()}`);
}

export function getPrerequisites(
  topicId: string,
  options: { depth?: number; limit?: number } = {},
): Promise<PrerequisiteDiagnosis> {
  const params = new URLSearchParams();
  if (options.depth !== undefined) {
    params.set("depth", String(options.depth));
  }
  if (options.limit !== undefined) {
    params.set("limit", String(options.limit));
  }
  const query = params.toString();
  const path = `/api/knowledge/${encodeURIComponent(topicId)}/prerequisites`;
  return apiRequest<PrerequisiteDiagnosis>(query ? `${path}?${query}` : path);
}

export function createConcept(payload: {
  name: string;
  category_id: string;
  aliases?: string[];
  actor?: "student" | "parent";
}): Promise<ConceptCreateResponse> {
  return requestJson<ConceptCreateResponse>("/api/concepts", "POST", {
    aliases: [],
    actor: "student",
    ...payload,
  });
}

export function previewConceptMerge(payload: {
  source_id: number;
  target_id: number;
}): Promise<ConceptMergePreview> {
  const params = new URLSearchParams({
    source_id: String(payload.source_id),
    target_id: String(payload.target_id),
  });
  return apiRequest<ConceptMergePreview>(
    `/api/concepts/merge-preview?${params.toString()}`,
  );
}

export function mergeConcepts(payload: {
  source_id: number;
  target_id: number;
  actor?: "student" | "parent";
}): Promise<ConceptMergeResponse> {
  return requestJson<ConceptMergeResponse>("/api/concepts/merge", "POST", {
    actor: "parent",
    ...payload,
  });
}

export function getDueReviews(
  today?: string,
  subject?: string,
): Promise<DueReviewResponse> {
  const params = new URLSearchParams();
  if (today) {
    params.set("today", today);
  }
  if (subject) {
    params.set("subject", subject);
  }
  const query = params.toString();
  return apiRequest<DueReviewResponse>(
    `/api/reviews/due${query ? `?${query}` : ""}`,
  );
}

export function getReviewCalendar(
  filters: { from?: string; to?: string; today?: string } = {},
): Promise<ReviewCalendarResponse> {
  const params = new URLSearchParams();
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
  if (filters.today) {
    params.set("today", filters.today);
  }
  const query = params.toString();
  return apiRequest<ReviewCalendarResponse>(
    `/api/reviews/calendar${query ? `?${query}` : ""}`,
  );
}

export function deferReviewDay(payload: {
  date: string;
  days?: number;
  actor?: "student" | "parent";
}): Promise<DeferReviewDayResponse> {
  return requestJson<DeferReviewDayResponse>("/api/reviews/defer-day", "POST", {
    days: 1,
    actor: "student",
    ...payload,
  });
}

export function completeReview(
  mistakeId: number,
  payload: {
    schedule_id: number;
    correct: boolean;
    completed_on?: string;
    actor?: "student" | "parent";
  },
): Promise<CompleteReviewResponse> {
  return requestJson<CompleteReviewResponse>(
    `/api/reviews/${mistakeId}/complete`,
    "POST",
    { actor: "student", source: "student_self", ...payload },
  );
}

export function submitReviewQuiz(
  mistakeId: number,
  payload: {
    schedule_id: number;
    question_id?: string | null;
    answer?: string | null;
    correct?: boolean | null;
    completed_on?: string;
    actor?: "student" | "parent";
  },
): Promise<ReviewQuizResponse> {
  return requestJson<ReviewQuizResponse>(
    `/api/reviews/${mistakeId}/quiz`,
    "POST",
    { actor: "student", ...payload },
  );
}

export function getReviveInfo(
  mistakeId: number,
): Promise<ReviveInfoResponse> {
  return apiRequest<ReviveInfoResponse>(`/api/reviews/${mistakeId}/revive`);
}

export function reviveMistake(
  mistakeId: number,
  payload: {
    source: "student_self" | "system_quiz";
    answer?: string | null;
    question_id?: string | null;
    correct?: boolean | null;
    completed_on?: string;
    actor?: "student" | "parent";
  },
): Promise<ReviveResponse> {
  return requestJson<ReviveResponse>(
    `/api/reviews/${mistakeId}/revive`,
    "POST",
    { actor: "student", ...payload },
  );
}

export function recordPomodoro(payload: {
  mistake_id?: number | null;
  duration_minutes: number;
  started_at: string;
  completed_on: string;
  actor?: "student" | "parent";
}): Promise<PomodoroResponse> {
  return requestJson<PomodoroResponse>("/api/pomodoros", "POST", {
    actor: "student",
    ...payload,
  });
}

export function startPomodoro(payload: {
  planned_minutes: number;
  mistake_id?: number | null;
  actor?: "student" | "parent";
}): Promise<PomodoroSession> {
  return requestJson<PomodoroSession>("/api/pomodoros/start", "POST", {
    actor: "student",
    ...payload,
  });
}

export function getActivePomodoro(): Promise<ActivePomodoroResponse> {
  return apiRequest<ActivePomodoroResponse>("/api/pomodoros/active");
}

export function completePomodoro(
  sessionId: number,
  payload: { duration_minutes: number; completed_on?: string },
): Promise<PomodoroCompletionResponse> {
  return requestJson<PomodoroCompletionResponse>(
    `/api/pomodoros/${sessionId}/complete`,
    "POST",
    payload,
  );
}

export function abandonPomodoro(
  sessionId: number,
): Promise<PomodoroAbandonResponse> {
  return requestJson<PomodoroAbandonResponse>(
    `/api/pomodoros/${sessionId}/abandon`,
    "POST",
  );
}

export function getInboxInfo(): Promise<InboxInfo> {
  return apiRequest<InboxInfo>("/api/imports/inbox");
}

export interface TranscribeItem {
  subject?: string;
  problem_text: string;
  student_answer?: string;
  standard_answer?: string;
  correction_notes?: string;
  source_ref?: string;
  captured_at?: string;
}

export function importTranscribe(
  items: TranscribeItem[],
): Promise<ImportResult> {
  // P8-34：家长手填路径带 entry_kind=manual；监听目录/粘贴/文件导入不带（默认 agent）。
  return requestJson<ImportResult>(
    "/api/imports?entry_kind=manual",
    "POST",
    { channel: "agent_transcribe_v1", items },
    60_000,
  );
}

export function importRawText(text: string): Promise<ImportResult> {
  // 原文直发：requestJson 会 JSON.stringify，把粘贴的报文二次编码成字符串。
  return apiRequest<ImportResult>(
    "/api/imports",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: text,
    },
    60_000,
  );
}

export function listQuizTopics(filters: {
  subject?: string;
  q?: string;
  limit?: number;
}): Promise<QuizTopicListResponse> {
  const params = new URLSearchParams();
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.q?.trim()) {
    params.set("q", filters.q.trim());
  }
  params.set("limit", String(filters.limit ?? 100));
  return apiRequest<QuizTopicListResponse>(
    `/api/quizzes/topics?${params.toString()}`,
  );
}

export function getQuizPaper(filters: {
  topicId: string;
  count: number;
  seed?: number;
}): Promise<QuizPaperResponse> {
  const params = new URLSearchParams();
  params.set("topic_id", filters.topicId);
  params.set("count", String(filters.count));
  if (filters.seed !== undefined) {
    params.set("seed", String(filters.seed));
  }
  return apiRequest<QuizPaperResponse>(
    `/api/quizzes/paper?${params.toString()}`,
  );
}

export function getPaperAnswers(filters: {
  topicId: string;
  count: number;
  seed: number;
}): Promise<PaperAnswerKeyResponse> {
  const params = new URLSearchParams();
  params.set("topic_id", filters.topicId);
  params.set("count", String(filters.count));
  params.set("seed", String(filters.seed));
  return apiRequest<PaperAnswerKeyResponse>(
    `/api/quizzes/paper/answers?${params.toString()}`,
  );
}

export function submitQuizPaper(payload: {
  topic_id: string;
  seed: number;
  count: number;
  answers: PaperSubmitAnswer[];
  completed_on?: string;
  actor?: "student" | "parent";
}): Promise<PaperSubmitResponse> {
  return requestJson<PaperSubmitResponse>("/api/quizzes/paper/submit", "POST", {
    actor: "student",
    ...payload,
  });
}

export interface IntakeDraftFilters {
  status?: "draft" | "promoted" | "all";
  subject?: string;
  q?: string;
  entry_kind?: "agent" | "manual";
  created_from?: string;
  created_to?: string;
  limit?: number;
  offset?: number;
}

export function listIntakeDrafts(
  filters: IntakeDraftFilters = {},
): Promise<IntakeDraftListResponse> {
  const params = new URLSearchParams();
  params.set("status", filters.status ?? "draft");
  params.set("limit", String(filters.limit ?? 50));
  params.set("offset", String(filters.offset ?? 0));
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.q) {
    params.set("q", filters.q);
  }
  if (filters.entry_kind) {
    params.set("entry_kind", filters.entry_kind);
  }
  if (filters.created_from) {
    params.set("created_from", filters.created_from);
  }
  if (filters.created_to) {
    params.set("created_to", filters.created_to);
  }
  return apiRequest<IntakeDraftListResponse>(
    `/api/imports/drafts?${params.toString()}`,
  );
}

export function confirmIntakeDraft(
  draftId: number,
  payload: DraftConfirmPayload,
): Promise<DraftConfirmResponse> {
  return requestJson<DraftConfirmResponse>(
    `/api/imports/drafts/${draftId}/confirm`,
    "POST",
    { actor: "student", question_type: "objective", ...payload },
    60_000,
  );
}

export interface BankDraftFilters {
  status?: "draft" | "approved" | "rejected" | "all";
  limit?: number;
  offset?: number;
}

export function listBankDrafts(
  filters: BankDraftFilters = {},
): Promise<BankDraftListResponse> {
  const params = new URLSearchParams();
  params.set("status", filters.status ?? "draft");
  params.set("limit", String(filters.limit ?? 50));
  params.set("offset", String(filters.offset ?? 0));
  return apiRequest<BankDraftListResponse>(
    `/api/bank/drafts?${params.toString()}`,
  );
}

export interface BankApprovePayload {
  prompt?: string;
  answer?: string;
  acceptable?: string[];
  unordered?: boolean;
  verify?: string;
  topic_id?: string;
  difficulty?: string;
  source_ref?: string;
  choices?: BankChoice[];
  figure?: string | null;
  hide_choice_text?: boolean;
  percent?: boolean;
}

export function approveBankDraft(
  draftId: number,
  payload: BankApprovePayload,
): Promise<BankApproveResponse> {
  return requestJson<BankApproveResponse>(
    `/api/bank/drafts/${draftId}/approve`,
    "POST",
    payload,
  );
}

export function rejectBankDraft(draftId: number): Promise<BankRejectResponse> {
  return requestJson<BankRejectResponse>(
    `/api/bank/drafts/${draftId}/reject`,
    "POST",
    {},
  );
}

export interface BankManualItemPayload {
  topic_id: string;
  type: "choice" | "numeric" | "short" | "self";
  difficulty?: string;
  prompt: string;
  answer: string;
  acceptable?: string[];
  unordered?: boolean;
  verify?: string;
  choices?: BankChoice[];
  figure?: string | null;
  source_ref?: string;
  hide_choice_text?: boolean;
  percent?: boolean;
}

export function createBankItem(
  payload: BankManualItemPayload,
): Promise<BankItemCreated> {
  return requestJson<BankItemCreated>("/api/bank/items", "POST", {
    difficulty: "",
    acceptable: [],
    unordered: false,
    verify: "",
    choices: [],
    source_ref: "",
    hide_choice_text: false,
    percent: false,
    ...payload,
  });
}

export interface BankItemFilters {
  status?: "active" | "voided" | "all";
  topic_id?: string;
  subject?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export function listBankItems(
  filters: BankItemFilters = {},
): Promise<BankItemListResponse> {
  const params = new URLSearchParams();
  params.set("status", filters.status ?? "active");
  params.set("limit", String(filters.limit ?? 100));
  params.set("offset", String(filters.offset ?? 0));
  if (filters.topic_id) {
    params.set("topic_id", filters.topic_id);
  }
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.q) {
    params.set("q", filters.q);
  }
  return apiRequest<BankItemListResponse>(
    `/api/bank/items?${params.toString()}`,
  );
}

export function updateBankItem(
  itemId: number,
  payload: BankItemEditPayload,
): Promise<BankItemInfo> {
  return requestJson<BankItemInfo>(`/api/bank/items/${itemId}`, "PATCH", payload);
}

export function voidBankItem(
  itemId: number,
): Promise<BankItemStatusResponse> {
  return requestJson<BankItemStatusResponse>(
    `/api/bank/items/${itemId}/void`,
    "POST",
    {},
  );
}

export function unvoidBankItem(
  itemId: number,
): Promise<BankItemStatusResponse> {
  return requestJson<BankItemStatusResponse>(
    `/api/bank/items/${itemId}/unvoid`,
    "POST",
    {},
  );
}

export interface AttemptFilters {
  source?: "manual" | "student_self" | "system_quiz";
  mistakeId?: number | null;
  subject?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export function listAttempts(
  filters: AttemptFilters = {},
): Promise<AttemptListResponse> {
  const params = new URLSearchParams();
  if (filters.source) {
    params.set("source", filters.source);
  }
  if (filters.mistakeId) {
    params.set("mistake_id", String(filters.mistakeId));
  }
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.q) {
    params.set("q", filters.q);
  }
  params.set("limit", String(filters.limit ?? 50));
  params.set("offset", String(filters.offset ?? 0));
  return apiRequest<AttemptListResponse>(`/api/attempts?${params.toString()}`);
}

export interface PracticeFilters {
  kind?: "variant" | "extra";
  sourceMistakeId?: number;
  topicId?: string;
  seed?: number;
  subject?: string;
  q?: string;
  limit?: number;
  offset?: number;
}

export function listPapers(subject?: string): Promise<PaperListResponse> {
  const params = new URLSearchParams();
  if (subject) {
    params.set("subject", subject);
  }
  const query = params.toString();
  return apiRequest<PaperListResponse>(
    `/api/papers${query ? `?${query}` : ""}`,
  );
}

export function getPaper(paperId: number): Promise<PaperDetail> {
  return apiRequest<PaperDetail>(`/api/papers/${paperId}`);
}

export function createPaper(
  payload: PaperCreatePayload,
): Promise<PaperItem> {
  return requestJson<PaperItem>("/api/papers", "POST", payload);
}

export function listPractice(
  filters: PracticeFilters = {},
): Promise<PracticeListResponse> {
  const params = new URLSearchParams();
  if (filters.kind) {
    params.set("kind", filters.kind);
  }
  if (filters.sourceMistakeId) {
    params.set("mistake_id", String(filters.sourceMistakeId));
  }
  if (filters.topicId) {
    params.set("topic_id", filters.topicId);
  }
  if (filters.seed !== undefined) {
    params.set("seed", String(filters.seed));
  }
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.q) {
    params.set("q", filters.q);
  }
  params.set("limit", String(filters.limit ?? 50));
  params.set("offset", String(filters.offset ?? 0));
  return apiRequest<PracticeListResponse>(
    `/api/practice?${params.toString()}`,
  );
}

export interface PracticeStatsFilters {
  subject?: string;
  topic_id?: string;
  days?: number;
}

export function getPracticeStats(
  filters: PracticeStatsFilters = {},
): Promise<PracticeStatsResponse> {
  const params = new URLSearchParams();
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.topic_id) {
    params.set("topic_id", filters.topic_id);
  }
  if (filters.days) {
    params.set("days", String(filters.days));
  }
  const query = params.toString();
  return apiRequest<PracticeStatsResponse>(
    `/api/practice/stats${query ? `?${query}` : ""}`,
  );
}

export interface PracticeStartFilters {
  mistakeId?: number;
  topicId?: string;
  count?: number;
  seed?: number;
}

export function startPractice(
  filters: PracticeStartFilters = {},
): Promise<PracticeStartResponse> {
  const payload: Record<string, number | string> = {
    count: filters.count ?? 3,
  };
  if (filters.mistakeId !== undefined) {
    payload.mistake_id = filters.mistakeId;
  }
  if (filters.topicId) {
    payload.topic_id = filters.topicId;
  }
  if (filters.seed !== undefined) {
    payload.seed = filters.seed;
  }
  return requestJson<PracticeStartResponse>(
    "/api/practice/start",
    "POST",
    payload,
  );
}

export function submitPractice(payload: {
  topic_id: string;
  seed: number;
  count: number;
  mistake_id?: number;
  items: PracticeSubmitItem[];
}): Promise<PracticeSubmitResponse> {
  return requestJson<PracticeSubmitResponse>(
    "/api/practice/submit",
    "POST",
    payload,
  );
}

export function clearPractice(): Promise<{ deleted: number }> {
  return requestJson<{ deleted: number }>("/api/practice", "DELETE");
}

export function exportBackup(): Promise<BackupExportResponse> {
  return requestJson<BackupExportResponse>(
    "/api/backup/export",
    "POST",
    {},
    180_000,
  );
}

export function listBackups(): Promise<BackupListResponse> {
  return apiRequest<BackupListResponse>("/api/backup/list", {}, 180_000);
}

export function backupDownloadUrl(filename: string): string {
  return `/api/backup/download/${encodeURIComponent(filename)}`;
}

export function verifyBackup(filename: string): Promise<BackupVerifyResponse> {
  return apiRequest<BackupVerifyResponse>(
    `/api/backup/verify/${encodeURIComponent(filename)}`,
    {},
    180_000,
  );
}

export function getDashboard(
  params: { today?: string; curveDays?: number } = {},
): Promise<DashboardResponse> {
  const search = new URLSearchParams();
  if (params.today) {
    search.set("today", params.today);
  }
  if (params.curveDays) {
    search.set("curve_days", String(params.curveDays));
  }
  const query = search.toString();
  return apiRequest<DashboardResponse>(
    `/api/dashboard${query ? `?${query}` : ""}`,
  );
}

export interface RecitationFilters {
  subject?: string;
  status?: "active" | "retired";
  limit?: number;
  offset?: number;
}

export function listRecitations(
  filters: RecitationFilters = {},
): Promise<RecitationListResponse> {
  const params = new URLSearchParams();
  if (filters.subject) {
    params.set("subject", filters.subject);
  }
  if (filters.status) {
    params.set("status", filters.status);
  }
  params.set("limit", String(filters.limit ?? 50));
  params.set("offset", String(filters.offset ?? 0));
  return apiRequest<RecitationListResponse>(
    `/api/recitations?${params.toString()}`,
  );
}

export function getDueRecitations(
  today?: string,
  subject?: string,
  limit?: number,
): Promise<RecitationDueResponse> {
  const params = new URLSearchParams();
  if (today) {
    params.set("today", today);
  }
  if (subject) {
    params.set("subject", subject);
  }
  if (limit) {
    params.set("limit", String(limit));
  }
  const query = params.toString();
  return apiRequest<RecitationDueResponse>(
    `/api/recitations/due${query ? `?${query}` : ""}`,
  );
}

export function createRecitation(payload: {
  subject: string;
  prompt: string;
  answer?: string | null;
  unit?: string | null;
  kind?: string | null;
  context?: string | null;
}): Promise<RecitationItem> {
  return requestJson<RecitationItem>("/api/recitations", "POST", payload);
}

export function updateRecitation(
  itemId: number,
  payload: {
    prompt?: string;
    answer?: string | null;
    unit?: string | null;
    kind?: string | null;
    context?: string | null;
    status?: "active" | "retired";
  },
): Promise<RecitationItem> {
  return requestJson<RecitationItem>(
    `/api/recitations/${itemId}`,
    "PATCH",
    payload,
  );
}

export function reviewRecitation(
  itemId: number,
  payload: {
    verdict: "remembered" | "forgot";
    reviewed_on?: string;
    actor?: "student" | "parent";
  },
): Promise<RecitationReviewResponse> {
  return requestJson<RecitationReviewResponse>(
    `/api/recitations/${itemId}/review`,
    "POST",
    { actor: "student", ...payload },
  );
}

export function importRecitations(payload: {
  subject: string;
  text: string;
}): Promise<RecitationImportResponse> {
  return requestJson<RecitationImportResponse>(
    "/api/recitations/import",
    "POST",
    payload,
  );
}

export function listRecitationCandidates(
  limit = 50,
): Promise<RecitationCandidate[]> {
  return apiRequest<RecitationCandidate[]>(
    `/api/recitations/candidates?limit=${limit}`,
  );
}

export function addRecitationCandidates(payload: {
  words: string[];
  unit?: string | null;
}): Promise<RecitationCandidateBatchResponse> {
  return requestJson<RecitationCandidateBatchResponse>(
    "/api/recitations/candidates/batch",
    "POST",
    payload,
  );
}

export function getSeedVocabPreview(): Promise<SeedVocabPreview> {
  return apiRequest<SeedVocabPreview>(
    "/api/recitations/seed-vocab/preview",
  );
}

export function seedVocab(
  timeoutMs = SEED_REQUEST_TIMEOUT_MS,
): Promise<SeedVocabReport> {
  return requestJson<SeedVocabReport>(
    "/api/recitations/seed-vocab",
    "POST",
    undefined,
    timeoutMs,
  );
}

export function getVocabDetail(prompts: string[]): Promise<VocabDetailResponse> {
  const params = new URLSearchParams();
  params.set("prompts", prompts.join(","));
  return apiRequest<VocabDetailResponse>(
    `/api/recitations/vocab-detail?${params.toString()}`,
  );
}

export function createDictationSheet(payload: {
  item_ids: number[];
  unit?: string | null;
  audio_ref?: string | null;
}): Promise<DictationSheetDetail> {
  return requestJson<DictationSheetDetail>(
    "/api/recitations/sheets",
    "POST",
    payload,
  );
}

export function listDictationAudio(): Promise<DictationAudioListResponse> {
  return apiRequest<DictationAudioListResponse>("/api/recitations/audio");
}

export function dictationAudioUrl(sheetId: number): string {
  return `/api/dictation/sheets/${sheetId}/audio`;
}

export function listDictationSheets(
  status?: DictationSheetStatus,
  subject?: string,
): Promise<DictationSheetListResponse> {
  const params = new URLSearchParams();
  if (status) {
    params.set("status", status);
  }
  if (subject) {
    params.set("subject", subject);
  }
  const query = params.toString();
  return apiRequest<DictationSheetListResponse>(
    `/api/recitations/sheets${query ? `?${query}` : ""}`,
  );
}

export function getDictationSheet(
  sheetId: number,
): Promise<DictationSheetDetail> {
  return apiRequest<DictationSheetDetail>(`/api/recitations/sheets/${sheetId}`);
}

export function recordDictationResults(
  sheetId: number,
  payload: {
    results: DictationResultEntry[];
    reviewed_on?: string;
  },
): Promise<DictationResultsResponse> {
  return requestJson<DictationResultsResponse>(
    `/api/recitations/sheets/${sheetId}/results`,
    "POST",
    payload,
  );
}

export function listLocalTopics(subject?: string): Promise<LocalTopicList> {
  const params = new URLSearchParams();
  if (subject) {
    params.set("subject", subject);
  }
  const query = params.toString();
  return apiRequest<LocalTopicList>(
    `/api/local-seed/topics${query ? `?${query}` : ""}`,
  );
}

export function createLocalTopic(
  payload: LocalTopicCreatePayload,
): Promise<LocalTopicInfo> {
  return requestJson<LocalTopicInfo>("/api/local-seed/topics", "POST", payload);
}

export function updateLocalTopic(
  topicId: string,
  payload: LocalTopicUpdatePayload,
): Promise<LocalTopicInfo> {
  return requestJson<LocalTopicInfo>(
    `/api/local-seed/topics/${encodeURIComponent(topicId)}`,
    "PATCH",
    payload,
  );
}

export function deleteLocalTopic(
  topicId: string,
): Promise<LocalTopicDeleteResponse> {
  return requestJson<LocalTopicDeleteResponse>(
    `/api/local-seed/topics/${encodeURIComponent(topicId)}`,
    "DELETE",
  );
}

export function getSessionStatus(): Promise<SessionStatus> {
  return apiRequest<SessionStatus>("/api/session/status");
}

export function setParentPin(pin: string): Promise<SessionStatus> {
  return requestJson<SessionStatus>("/api/session/pin/set", "POST", { pin });
}

export function unlockParent(pin: string): Promise<SessionStatus> {
  return requestJson<SessionStatus>("/api/session/unlock", "POST", { pin });
}

export function lockParent(): Promise<SessionStatus> {
  return requestJson<SessionStatus>("/api/session/lock", "POST", {});
}

export function getTimetable(date?: string): Promise<TimetableResponse> {
  const query = date ? `?${new URLSearchParams({ date }).toString()}` : "";
  return apiRequest<TimetableResponse>(`/api/timetable${query}`);
}

export function copyTimetable(payload: {
  mode: "term" | "week";
  source_date: string;
  target_date_start?: string;
  target_date_end?: string;
  target_date?: string;
}): Promise<TimetableCopyResponse> {
  return requestJson<TimetableCopyResponse>(
    "/api/timetable/copy",
    "POST",
    payload,
  );
}

export interface TimetableSlotPayload {
  weekday: number;
  period: number;
  subject: string;
  note?: string | null;
  date_start: string;
  date_end: string;
}

export function createTimetableSlot(
  payload: TimetableSlotPayload,
): Promise<TimetableSlot> {
  return requestJson<TimetableSlot>("/api/timetable/slots", "POST", payload);
}

export function deleteTimetableSlot(
  slotId: number,
): Promise<{ deleted: number }> {
  return requestJson<{ deleted: number }>(
    `/api/timetable/slots/${slotId}`,
    "DELETE",
  );
}

export function getCalendarEvents(
  filters: { from?: string; to?: string } = {},
): Promise<CalendarEventsResponse> {
  const params = new URLSearchParams();
  if (filters.from) {
    params.set("from", filters.from);
  }
  if (filters.to) {
    params.set("to", filters.to);
  }
  const query = params.toString();
  return apiRequest<CalendarEventsResponse>(
    `/api/calendar/events${query ? `?${query}` : ""}`,
  );
}

export interface CalendarEventPayload {
  date: string;
  title: string;
  kind: CalendarKind;
  subject?: string | null;
  note?: string | null;
}

export function createCalendarEvent(
  payload: CalendarEventPayload,
): Promise<CalendarEvent> {
  return requestJson<CalendarEvent>("/api/calendar/events", "POST", payload);
}

export function deleteCalendarEvent(
  eventId: number,
): Promise<{ deleted: number }> {
  return requestJson<{ deleted: number }>(
    `/api/calendar/events/${eventId}`,
    "DELETE",
  );
}

export function getSeedSummary(): Promise<SeedSummary> {
  return apiRequest<SeedSummary>("/api/seed/summary");
}

export function getSeedCoverage(): Promise<CoverageResponse> {
  return apiRequest<CoverageResponse>("/api/seed/coverage");
}

export function listSubjects(): Promise<SubjectsResponse> {
  return apiRequest<SubjectsResponse>("/api/subjects");
}

export function getAppConfig(): Promise<AppConfig> {
  return apiRequest<AppConfig>("/api/config");
}

export function putAppConfig(update: ConfigUpdate): Promise<AppConfig> {
  return requestJson<AppConfig>("/api/config", "PUT", update);
}

export function getSetupStatus(): Promise<SetupStatus> {
  return apiRequest<SetupStatus>("/api/setup/status");
}


export function getParentReports(): Promise<ParentReportsResponse> {
  return apiRequest<ParentReportsResponse>("/api/parent/reports");
}

export function createParentReport(payload: {
  week_start: string;
  narrative: string;
}): Promise<ParentReportView> {
  return requestJson<ParentReportView>("/api/parent/reports", "POST", payload);
}
