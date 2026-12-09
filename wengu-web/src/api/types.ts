export interface ConceptInfo {
  id: number;
  name: string;
  category_id: string;
}

export interface MistakeLabels {
  confirmed: boolean;
  category_id: string | null;
  category_name: string | null;
  concepts: ConceptInfo[];
  error_cause: string | null;
  error_cause_label: string | null;
  confirmed_by: string | null;
}

export interface MistakeSuggestion {
  category_id: string | null;
  category_name: string | null;
  concepts: ConceptInfo[];
  error_cause: string | null;
  error_cause_label: string | null;
}

export interface MistakeDetail {
  id: number;
  status: string;
  source_grading_id: number;
  current_version: number;
  problem_text: string | null;
  student_answer: string | null;
  standard_answer: string | null;
  correction_notes: string | null;
  problem_images: string[];
  is_correct: boolean | null;
  primary_topic_id: string | null;
  primary_topic_subject: string;
  labels: MistakeLabels;
  suggestion: MistakeSuggestion;
  created_at: string;
  updated_at: string;
}

export interface MistakeListResponse {
  items: MistakeDetail[];
  total: number;
  limit: number;
  offset: number;
}

export interface ErrorCauseOption {
  id: string;
  label: string;
}

export interface MistakeOptions {
  error_causes: ErrorCauseOption[];
}

export interface TopicInfo {
  id: string;
  name: string;
  subject: string;
  domain: string | null;
  grade: string | null;
  semester: string | null;
  chapter: string | null;
  unaudited: boolean;
  blind_verified: boolean;
}

export interface TopicListResponse {
  items: TopicInfo[];
  total: number;
  limit: number;
  offset: number;
}

export interface LocalTopicInfo {
  id: string;
  name: string;
  subject: string;
  grade: string | null;
  semester: string | null;
  chapter: string | null;
  domain: string | null;
  description: string | null;
  type: string | null;
  mastery_criteria: string[] | null;
  unaudited: boolean;
  blind_verified: boolean;
  mistake_count: number;
  problem_count: number;
}

export interface LocalTopicList {
  items: LocalTopicInfo[];
  total: number;
}

export interface LocalTopicCreatePayload {
  subject: string;
  name: string;
  grade?: number | null;
  semester?: string | null;
  chapter?: string | null;
  domain?: string | null;
  description?: string | null;
  mastery_criteria?: string[] | null;
  type?: string | null;
}

export type LocalTopicUpdatePayload = Omit<LocalTopicCreatePayload, "subject">;

export interface LocalTopicDeleteResponse {
  id: string;
  removed: boolean;
  mistakes_unbound: number;
  problems_unbound: number;
}

export interface Concept {
  id: number;
  name: string;
  category_id: string;
  source: string;
  status: string;
  merged_into_id: number | null;
  aliases: string[];
}

export interface ConceptCreateResponse extends Concept {
  reused: boolean;
}

export interface ConceptMergePreview {
  source: Concept;
  target: Concept;
  source_aliases: string[];
  projected_aliases_moved: number;
  affected_mistakes: number;
  same_category: boolean;
}

export interface ConceptMergeResponse {
  source: Concept;
  target: Concept;
  aliases_moved: number;
}

export interface DueReviewItem {
  schedule_id: number;
  mistake_id: number;
  due_date: string;
  rung: number;
  base_interval_days: number;
  problem_text: string | null;
  primary_topic_id: string | null;
  task: "quiz" | "self_eval" | "redo";
  coverage: "ok" | "thin" | "gap";
  bank_gap: boolean;
  coverage_hint: string | null;
  quiz: QuizQuestionView | null;
}

export type ReviewTask = DueReviewItem["task"];

export interface QuizChoiceView {
  key: string;
  text: string;
  figure: string | null;
}

export interface QuizQuality {
  unaudited: boolean;
  blind_verified: boolean;
  verify_status: "verified" | "unverifiable";
  verify_reason: string | null;
}

export interface QuizQuestionView {
  question_id: string;
  topic_id: string;
  subject: string;
  type: string;
  difficulty: string | null;
  prompt: string;
  choices: QuizChoiceView[];
  figure: string | null;
  mode: "system" | "self_eval";
  seed: number;
  pool_size: number;
  quality: QuizQuality;
}

export interface DueReviewResponse {
  items: DueReviewItem[];
  due_total: number;
  returned: number;
  today_completed: number;
  daily_limit: number;
  exam_today: boolean;
  today: string;
  limit: number;
}

export interface ReviewCalendarPlanned {
  mistake_id: number;
  due_date: string;
  kind: ReviewTask;
  overdue: boolean;
  completed: boolean;
  subject: string | null;
  problem_text: string | null;
}

export interface ReviewCalendarEvent {
  title: string;
  kind: CalendarKind;
  subject: string | null;
}

export interface ReviewCalendarDone {
  date: string;
  type: string;
  mistake_id: number | null;
}

export interface ReviewCalendarDay {
  date: string;
  planned: ReviewCalendarPlanned[];
  done: ReviewCalendarDone[];
  events: ReviewCalendarEvent[];
}

export interface ReviewCalendarResponse {
  from: string;
  to: string;
  today: string;
  days: ReviewCalendarDay[];
}

export interface DeferReviewDayResponse {
  date: string;
  days: number;
  next_date: string;
  deferred: number;
  unchanged: number;
  schedule_ids: number[];
}

export interface ReviewStateInfo {
  rung: number;
  times_wrong: number;
  trailing_correct: number;
}

export interface ScheduleInfo {
  id: number;
  due_date: string;
  rung: number;
  base_interval_days: number;
}

export interface CompleteReviewResponse {
  mistake_id: number;
  schedule_id: number;
  attempt_id: number;
  graduated: boolean;
  correct: boolean;
  mastery: number;
  interval_days: number | null;
  due_on: string | null;
  state: ReviewStateInfo;
  next_schedule: ScheduleInfo | null;
  source: string;
}

export interface ReviewQuizResponse {
  completion: CompleteReviewResponse;
  question: QuizQuestionView;
  mode: "system" | "self_eval";
  verdict: "correct" | "wrong";
  formula_fallback?: boolean;
}

export interface ReviveInfoResponse {
  mistake_id: number;
  graduated: boolean;
  state: ReviewStateInfo;
  quiz: QuizQuestionView | null;
}

export interface ReviveResponse {
  mistake_id: number;
  revived_from_schedule_id: number;
  attempt_id: number;
  schedule: ScheduleInfo;
  state: ReviewStateInfo;
  mastery: number;
  interval_days: number;
  due_on: string;
  source: string;
  verdict: "wrong";
}

export interface QuizTopicInfo {
  topic_id: string;
  name: string;
  subject: string;
  domain: string | null;
  grade: string | null;
  semester: string | null;
  total: number;
  answerable: number;
}

export interface QuizTopicListResponse {
  items: QuizTopicInfo[];
  total: number;
  limit: number;
  offset: number;
}

export interface QuizPaperResponse {
  topic_id: string;
  seed: number;
  count: number;
  coverage: "ok" | "thin" | "gap";
  bank_gap: boolean;
  shortfall: boolean;
  answerable_total: number;
  pool_total: number;
  items: QuizQuestionView[];
}

export interface PaperSubmitAnswer {
  question_id: string;
  answer?: string | null;
  correct?: boolean | null;
}

export interface PaperAnswerKeyItem {
  question_id: string;
  mode: "system" | "self_eval";
  answer: string;
  acceptable_answers: string[];
}

export interface PaperAnswerKeyResponse {
  topic_id: string;
  seed: number;
  count: number;
  items: PaperAnswerKeyItem[];
}

export interface PaperAnswerInfo {
  question_id: string;
  mode: "system" | "self_eval";
  status: "correct" | "wrong" | "uncertain" | "skipped";
  attempt_id: number | null;
  replayed: boolean;
  formula_fallback?: boolean;
}

export interface PaperSubmitResponse {
  topic_id: string;
  seed: number;
  completed_on: string;
  items: PaperAnswerInfo[];
  correct: number;
  wrong: number;
}

export interface InboxInfo {
  path: string;
  channels: string[];
  max_items: number;
  max_body_bytes: number;
}

export interface ImportItemError {
  index: number;
  field: string;
  reason: string;
}

export interface ImportResult {
  batch_id: number;
  status: string;
  duplicate: boolean;
  draft_count: number;
  accepted_count: number;
  dropped_unknown_fields: number;
  errors: ImportItemError[];
}

export interface IntakeSuggestion {
  topic_id: string | null;
  topic_name: string | null;
  error_cause: string | null;
  error_cause_label: string | null;
  source: string | null;
}

export interface IntakeDraft {
  id: number;
  batch_id: number;
  filename: string | null;
  entry_kind: "agent" | "manual";
  seq: number;
  status: string;
  has_placeholder: boolean;
  is_incomplete: boolean;
  created_at: string;
  subject: string;
  problem_text: string;
  student_answer: string;
  standard_answer: string;
  correction_notes: string;
  source_ref: string;
  captured_at: string;
  suggestion: IntakeSuggestion;
  grading_id: number | null;
  mistake_id: number | null;
}

export interface IntakeDraftListResponse {
  items: IntakeDraft[];
  total: number;
  limit: number;
  offset: number;
}

export interface DraftConfirmPayload {
  primary_topic_id?: string | null;
  standard_answer?: string | null;
  correction_notes?: string | null;
  error_cause?: string | null;
  concept_ids?: number[];
  question_type?: "objective" | "process";
  actor?: "student" | "parent";
}

export interface DraftConfirmResponse {
  draft_id: number;
  grading_id: number;
  mistake_id: number;
  primary_topic_id: string | null;
  standard_answer: string;
  due_on: string | null;
  already_promoted: boolean;
}

export interface BankChoice {
  key: string;
  text: string;
  figure?: string | null;
}

export interface BankDraft {
  id: number;
  batch_id: number;
  filename: string | null;
  seq: number;
  status: string;
  has_placeholder: boolean;
  created_at: string;
  topic_id: string;
  topic_name: string | null;
  subject: string;
  type: string;
  difficulty: string;
  prompt: string;
  answer: string;
  acceptable: string[];
  unordered: boolean;
  verify: string;
  choices: BankChoice[];
  figure: string | null;
  source_ref: string;
}

export interface BankDraftListResponse {
  items: BankDraft[];
  total: number;
  limit: number;
  offset: number;
}

export interface BankApproveResponse {
  draft_id: number;
  status: string;
  problem_bank_id: number;
  verify_status: string;
}

export interface BankRejectResponse {
  draft_id: number;
  status: string;
}

export interface BankItemCreated {
  problem_bank_id: number;
  external_id: string;
  verify_status: string;
}

export interface BankItemInfo {
  id: number;
  external_id: string;
  topic_id: string | null;
  topic_name: string | null;
  subject: string;
  type: string | null;
  difficulty: string | null;
  prompt: string;
  answer: string;
  acceptable: string[];
  unordered: boolean;
  verify: string;
  verify_status: string;
  choices: BankChoice[];
  figure: string | null;
  hide_choice_text: boolean;
  percent: boolean;
  status: "active" | "voided";
  source: string;
  unaudited: boolean;
  blind_verified: boolean;
  created_at: string;
  updated_at: string | null;
}

export interface BankItemListResponse {
  items: BankItemInfo[];
  total: number;
  limit: number;
  offset: number;
}

export interface BankItemEditPayload {
  prompt?: string;
  answer?: string;
  acceptable?: string[];
  unordered?: boolean;
  verify?: string;
  topic_id?: string;
  type?: "choice" | "numeric" | "short" | "self";
  difficulty?: string;
  choices?: BankChoice[];
  figure?: string | null;
}

export interface BankItemStatusResponse {
  problem_bank_id: number;
  status: "active" | "voided";
  updated_at: string | null;
}

export interface PracticeRateStat {
  answered: number;
  correct: number;
}

export interface TopicPracticeStat {
  topic_id: string | null;
  subject: string | null;
  answered: number;
  objective: PracticeRateStat;
  self_eval: PracticeRateStat;
  practice: PracticeRateStat;
  fallback: number;
}

export interface SubjectPracticeStat extends TopicPracticeStat {
  visible_topics: number;
  covered_topics: number;
  coverage: number | null;
}

export interface PracticeStatsResponse {
  scope: {
    subject: string | null;
    topic_id: string | null;
    days: number | null;
  };
  subjects: SubjectPracticeStat[];
  topics: TopicPracticeStat[];
}

export interface AttemptInfo {
  id: number;
  mistake_id: number | null;
  kind: string;
  source: string;
  problem_bank_id: number | null;
  answer_text: string | null;
  is_correct: boolean;
  problem_text: string | null;
  question_id: string | null;
  topic_id: string | null;
  subject: string | null;
  created_at: string;
}

export interface AttemptListResponse {
  items: AttemptInfo[];
  total: number;
  limit: number;
  offset: number;
}

export interface PracticeRecordInfo {
  id: number;
  source_mistake_id: number | null;
  problem_bank_id: number | null;
  kind: string;
  problem_text: string;
  student_answer: string | null;
  is_correct: boolean | null;
  topic_id: string | null;
  seed: number | null;
  subject: string | null;
  created_at: string;
}

export interface PracticeListResponse {
  items: PracticeRecordInfo[];
  total: number;
  limit: number;
  offset: number;
}

export interface PracticeStartResponse {
  topic_id: string | null;
  seed: number;
  count: number;
  coverage: "ok" | "thin" | "gap";
  answerable_total: number;
  pool_total: number;
  bank_gap: boolean;
  message: string | null;
  items: QuizQuestionView[];
}

export interface PracticeSubmitItem {
  question_id: string;
  answer?: string | null;
  correct?: boolean | null;
}

export interface PracticeAnswerInfo {
  question_id: string;
  mode: "system" | "self_eval";
  status: "correct" | "wrong" | "uncertain" | "skipped";
  practice_record_id: number | null;
  reused: boolean;
  formula_fallback?: boolean;
}

export interface PracticeSubmitResponse {
  topic_id: string;
  seed: number;
  count: number;
  items: PracticeAnswerInfo[];
  correct: number;
  wrong: number;
}

export interface DashboardTopicWeakness {
  topic_id: string;
  name: string | null;
  subject: string | null;
  active_mistakes: number;
}

export interface DashboardSubjectWeakness {
  subject: string;
  active_mistakes: number;
}

export interface DashboardSubjectInventory {
  subject: string;
  active: number;
  graduated: number;
  total: number;
}

export interface DashboardErrorCause {
  cause: string;
  label: string;
  count: number;
}

export interface DashboardConceptMastery {
  concept_id: number;
  name: string;
  category_id: string;
  category_name: string | null;
  subject: string | null;
  mastery: number;
}

export interface DashboardCurvePoint {
  date: string;
  mastery: number;
}

export interface DashboardInventory {
  active: number;
  voided: number;
  unassigned_active: number;
}

export interface DashboardMastery {
  overall: number;
  concepts: DashboardConceptMastery[];
  curve: DashboardCurvePoint[];
  curve_days: number;
}

export interface DashboardDue {
  today: number;
  overdue: number;
  total: number;
}

export interface DashboardCompletion {
  reviews_this_week: number;
  graduated_total: number;
  graduated_this_week: number;
}

export interface DashboardBankGapTopic {
  topic_id: string;
  name: string | null;
  subject: string | null;
  active_mistakes: number;
  open_schedules: number;
}

export interface DashboardBankGap {
  topics: DashboardBankGapTopic[];
  unassigned_open: number;
}

export interface DashboardGovernance {
  appeal_count: number;
  appealed_gradings: number;
  void_events: number;
  reactivate_events: number;
}

export interface DashboardEventStats {
  total_events: number;
  by_type: Record<string, number>;
  attempts_correct: number;
  attempts_wrong: number;
  attempt_accuracy: number | null;
}

export interface DashboardStreakDay {
  date: string;
  done: boolean;
}

export interface DashboardStreak {
  today_done: boolean;
  current_streak: number;
  longest_streak: number;
  learning_days_total: number;
  recent_days: DashboardStreakDay[];
}

export interface DashboardResponse {
  today: string;
  week_start: string;
  inventory: DashboardInventory;
  weak_topics: DashboardTopicWeakness[];
  weak_subjects: DashboardSubjectWeakness[];
  subjects: DashboardSubjectInventory[];
  error_cause_distribution: DashboardErrorCause[];
  mastery: DashboardMastery;
  due: DashboardDue;
  completion: DashboardCompletion;
  bank_gap: DashboardBankGap;
  governance: DashboardGovernance;
  event_stats: DashboardEventStats;
  streak: DashboardStreak;
  pomodoros_today: number;
  focus_minutes_this_week: number;
  pomodoros_abandoned_today: number;
  pomodoro_interrupt_rate: number;
  recitations_today: number;
  recitation_limit: number;
}

export type RecitationStatus = "active" | "retired";
export type RecitationKind = "word" | "phrase" | "passage" | "formula" | "concept";
export type RecitationVerdict = "remembered" | "forgot";

export interface PaperItem {
  id: number;
  name: string;
  subject: string;
  topic_id: string | null;
  seed: number;
  count: number;
  status: "draft" | "published";
  published_at: string | null;
  completed: boolean;
  correct: number;
  wrong: number;
  skipped: number;
  completed_on: string | null;
}

export interface PaperListResponse {
  items: PaperItem[];
  total: number;
}

export interface PaperDetail extends PaperItem {
  items: QuizQuestionView[];
}

export interface PaperCreatePayload {
  name: string;
  subject: string;
  topic_id: string;
  seed: number;
  count: number;
}

export interface PaperCompleteResponse {
  paper_id: number;
  event_id: number;
  created: boolean;
  correct: number;
  wrong: number;
  skipped: number;
  completed_on: string | null;
}

export interface RecitationItem {
  id: number;
  subject: string;
  prompt: string;
  answer: string | null;
  unit: string | null;
  kind: RecitationKind | null;
  context: string | null;
  status: RecitationStatus;
  created_by: string;
  created_at: string;
}

export interface RecitationListResponse {
  items: RecitationItem[];
  total: number;
}

export interface RecitationDueItem {
  item: RecitationItem;
  rung: number;
  scheduled_next: string | null;
  graduated: boolean;
  reviewed_on: string | null;
}

export interface RecitationDueResponse {
  items: RecitationDueItem[];
  due_total: number;
  returned: number;
  limit: number;
  today: string;
}

export interface RecitationReviewResponse {
  item: RecitationItem;
  review_id: number;
  event_id: number;
  verdict: RecitationVerdict;
  rung: number;
  reviewed_on: string;
  scheduled_next: string | null;
  graduated: boolean;
  created: boolean;
}

export interface RecitationImportDuplicate {
  line: number;
  prompt: string;
}

export interface RecitationImportError {
  line: number;
  field?: string | null;
  reason: string;
}

export interface RecitationImportResponse {
  imported: number;
  duplicates: RecitationImportDuplicate[];
  errors: RecitationImportError[];
}

export interface RecitationCandidate {
  word: string;
  mistake_count: number;
}

export interface RecitationCandidateCreated {
  id: number;
  prompt: string;
}

export interface RecitationCandidateBatchResponse {
  imported: number;
  created: RecitationCandidateCreated[];
  duplicates: RecitationImportDuplicate[];
  errors: RecitationImportError[];
}

export interface SeedVocabPreview {
  band: number;
  visible_total: number;
  seeded_total: number;
  not_installed: boolean;
}

export interface SeedVocabReport {
  band: number;
  seen: number;
  created: number;
  duplicate_exact: number;
  duplicate_casefold: number;
  null_answer: number;
}

export interface VocabRoot {
  root: string;
  path: string[];
}

export interface VocabDetailItem {
  prompt: string;
  found: boolean;
  reason: string | null;
  phonetic: string | null;
  definition: string | null;
  exchange: string | null;
  collins: string | null;
  oxford: string | null;
  exam_tags: string[];
  word_roots: VocabRoot[];
  unaudited: boolean | null;
  senior_tier: string | null;
}

export interface VocabDetailResponse {
  requested: number;
  found_count: number;
  vocab_available: boolean;
  items: VocabDetailItem[];
}

export type DictationSheetStatus = "open" | "recorded";

export interface DictationSheet {
  id: number;
  created_on: string;
  created_by: string;
  subject: string;
  unit: string | null;
  item_ids: number[];
  status: DictationSheetStatus;
  recorded_on: string | null;
  audio_ref: string | null;
}

export interface DictationAudioEntry {
  index: number;
  name: string;
  size_bytes: number;
}

export interface DictationAudioListResponse {
  items: DictationAudioEntry[];
  truncated: boolean;
}

export interface DictationSheetItem {
  item_id: number;
  prompt: string;
  unit: string | null;
  kind: RecitationKind | null;
  status: RecitationStatus;
}

export interface DictationSheetDetail {
  sheet: DictationSheet;
  items: DictationSheetItem[];
  missing_item_ids: number[];
}

export interface DictationSheetListResponse {
  items: DictationSheet[];
  total: number;
  limit: number;
  offset: number;
}

export interface DictationResultEntry {
  item_id: number;
  verdict: RecitationVerdict;
}

export interface DictationResultView {
  item_id: number;
  prompt: string;
  verdict: RecitationVerdict;
  review_id: number;
  rung: number;
  reviewed_on: string;
  scheduled_next: string | null;
  graduated: boolean;
  created: boolean;
}

export interface DictationSkippedEntry {
  item_id: number;
  reason: "missing" | "retired";
}

export interface DictationResultsResponse {
  sheet: DictationSheet;
  results: DictationResultView[];
  skipped: DictationSkippedEntry[];
}

export interface SessionStatus {
  pin_set: boolean;
  parent_unlocked: boolean;
}

export type CalendarKind = "exam" | "competition" | "leave" | "deadline" | "other";

export interface TimetableSlot {
  id: number;
  weekday: number;
  period: number;
  subject: string;
  note: string | null;
  date_start: string;
  date_end: string;
}

export interface TimetableResponse {
  items: TimetableSlot[];
  date: string | null;
}

export interface TimetableCopyResponse {
  copied: number;
  skipped: number;
  date_start: string;
  date_end: string;
}

export interface CalendarEvent {
  id: number;
  date: string;
  title: string;
  kind: CalendarKind;
  subject: string | null;
  note: string | null;
}

export interface CalendarEventsResponse {
  items: CalendarEvent[];
}

export interface PomodoroResponse {
  id: number;
  duration_minutes: number;
}

export type PomodoroSessionStatus = "active" | "completed" | "abandoned";

export interface PomodoroSession {
  id: number;
  started_at: string;
  planned_minutes: number;
  mistake_id: number | null;
  actor: string;
  status: PomodoroSessionStatus;
  remaining_seconds: number;
  server_now: string;
}

export interface ActivePomodoroResponse {
  session: PomodoroSession | null;
  tick_seconds: number;
  remind_below_pct: number;
  urgent_below_pct: number;
}

export interface PomodoroCompletionResponse {
  id: number;
  duration_minutes: number;
  session_id: number;
  status: PomodoroSessionStatus;
}

export interface PomodoroAbandonResponse {
  session_id: number;
  status: PomodoroSessionStatus;
  event_id: number;
  actual_seconds: number;
  created: boolean;
}

export interface BackupManifestSummary {
  version: number;
  created_at: string;
  alembic_version: string | null;
  counts: Record<string, number>;
  file_count: number;
}

export interface BackupExportResponse {
  filename: string;
  sha256: string;
  size_bytes: number;
  manifest: BackupManifestSummary;
}

export interface BackupFileInfo {
  filename: string;
  created_at: string;
  size_bytes: number;
  sha256: string;
}

export interface BackupListResponse {
  items: BackupFileInfo[];
  total: number;
  keep: number;
}

export interface BackupVerifyResponse {
  filename: string;
  ok: boolean;
  sha256: string;
  size_bytes: number;
  manifest: BackupManifestSummary | null;
  checked_files: number;
  problems: string[];
}

export interface SubjectSeedSummary {
  topics: number;
  unaudited: number;
  blind_verified: number;
}

export interface SeedMappingInfo {
  edition: string;
  label: string;
  status: string;
  entry_count: number;
}

export interface SeedSummary {
  topics_total: number;
  edges_total: number;
  subjects: Record<string, SubjectSeedSummary>;
  mappings: SeedMappingInfo[];
}

export interface SubjectInfo {
  name: string;
  topic_count: number;
  in_scope_count: number;
  sources: string[];
  local_seed_eligible: boolean;
  vocab_import_eligible: boolean;
}

export interface SubjectsResponse {
  subjects: SubjectInfo[];
  derived_at: string;
}

export interface CoverageTopicInfo {
  id: string;
  name: string;
  unaudited: boolean;
  blind_verified: boolean;
  covered: boolean;
}

export interface CoverageChapterInfo {
  name: string | null;
  visible_topics: number;
  covered_topics: number;
  coverage: number | null;
  topics: CoverageTopicInfo[];
}

export interface CoverageSemesterInfo {
  name: string | null;
  visible_topics: number;
  covered_topics: number;
  coverage: number | null;
  chapters: CoverageChapterInfo[];
}

export interface CoverageGradeInfo {
  name: string | null;
  visible_topics: number;
  covered_topics: number;
  coverage: number | null;
  semesters: CoverageSemesterInfo[];
}

export interface CoverageSubjectInfo {
  name: string;
  visible_topics: number;
  covered_topics: number;
  coverage: number | null;
  grades: CoverageGradeInfo[];
}

export interface SeedVersionInfo {
  available: boolean;
  upstream_url: string | null;
  upstream_commit: string | null;
  upstream_commit_date: string | null;
  imported_at: string | null;
  upstream_license: string | null;
  commit_evidence: string[];
}

export interface CoverageResponse {
  subjects: CoverageSubjectInfo[];
  version: SeedVersionInfo;
  visible_topics: number;
  covered_topics: number;
  coverage: number | null;
  unaudited_topics: number;
}

export interface PrerequisiteNode {
  topic_id: string;
  name: string;
  subject: string;
  depth: number;
  edge_type: string;
  mastery: number;
  diagnostic_question: string | null;
  diagnostic_source: "seed" | "bank" | null;
  diagnostic_bank_item_id: number | null;
  diagnostic_unaudited: boolean | null;
  diagnostic_blind_verified: boolean | null;
  has_prerequisites: boolean;
}

export interface PrerequisiteDiagnosis {
  topic_id: string;
  name: string;
  subject: string;
  mastery: number;
  depth: number;
  items: PrerequisiteNode[];
  truncated: boolean;
  low_mastery: boolean;
  weakest_topic_id: string | null;
}

export interface AppConfigValues {
  daily_review_limit: number;
  daily_recitation_limit: number;
  exam_day_limit_factor: number;
  setup_completed: boolean;
  seed_grade_ceiling: number;
  pomodoro_tick_seconds: number;
  pomodoro_remind_below_pct: number;
  pomodoro_urgent_below_pct: number;
}

export interface AppConfig {
  values: AppConfigValues;
  sources: Record<string, "file" | "default">;
  read_path: string;
  write_path: string;
  file_source: "env" | "data" | "legacy" | "default";
  legacy: boolean;
  hint: string | null;
}

export interface ConfigUpdate {
  daily_review_limit?: number;
  daily_recitation_limit?: number;
  exam_day_limit_factor?: number;
  setup_completed?: boolean;
  seed_grade_ceiling?: number;
  pomodoro_tick_seconds?: number;
  pomodoro_remind_below_pct?: number;
  pomodoro_urgent_below_pct?: number;
}

export interface SetupStatus {
  setup_completed: boolean;
  seed_loaded: boolean;
  seed_error: string | null;
}


export interface ParentReportView {
  id: number;
  week_start: string;
  narrative: string;
  source: string;
  created_at: string;
}

export interface ParentReportsResponse {
  items: ParentReportView[];
}
