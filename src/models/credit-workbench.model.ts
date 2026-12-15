import {
  serializable,
  primitive,
  optional,
  list,
  object,
  map,
  raw,
} from "serializr";

import type { MetadataField } from "@src/types/policy-metadata.types";

export class ApplicationRecord {
  @serializable
  id: string = "";

  @serializable
  borrowerName: string = "";

  @serializable
  borrowerType: string = "";

  @serializable
  productCode: string = "";

  @serializable
  requestedAmountPaise: string = "";

  @serializable
  termMonths: number = 0;

  @serializable
  purpose: string = "";

  @serializable
  currency = "INR" as const;

  @serializable
  status: string = "";

  @serializable
  revision: number = 0;

  @serializable
  createdAt: string = "";
}

export class DocumentRecord {
  @serializable(optional(primitive()))
  uploadFirst?: boolean;

  @serializable(optional(primitive()))
  metadataStatus?: string | null;

  @serializable(optional(primitive()))
  policyStatus?: string | null;

  @serializable(optional(primitive()))
  effectiveFrom?: string | null;

  @serializable(optional(primitive()))
  effectiveTo?: string | null;

  @serializable(optional(primitive()))
  approvedAt?: string | null;

  @serializable(optional(primitive()))
  lifecycleStatus?: string | null;

  @serializable(optional(primitive()))
  indexingStatus?: string;

  @serializable
  id: string = "";

  @serializable
  type: "policy" | "borrower" = "policy";

  @serializable
  applicationId: string | null = null;

  @serializable
  documentType: string = "";

  @serializable
  title: string = "";

  @serializable
  policyKey: string | null = null;

  @serializable
  policyVersion: string | null = null;

  @serializable
  policyVersionId: string | null = null;

  @serializable
  productCode: string | null = null;

  @serializable(optional(list(primitive())))
  productCodes?: string[];

  @serializable
  fileName: string = "";

  @serializable
  mediaType: string = "";

  @serializable
  byteSize: number = 0;

  @serializable
  sha256: string = "";

  @serializable
  status: string = "";

  @serializable
  processingStatus: string = "";

  @serializable
  createdAt: string = "";
}

export class SourceReference {
  @serializable
  type: string = "";

  @serializable
  id: string = "";

  @serializable(optional(primitive()))
  quote?: string;
}

export class Finding {
  @serializable
  category: string = "";

  @serializable
  summary: string = "";

  @serializable(list(object(SourceReference)))
  references: SourceReference[] = [];
}

export class PolicyPassage {
  @serializable
  policyTitle: string = "";

  @serializable
  chunkId: string = "";

  @serializable
  text: string = "";

  @serializable
  score: number = 0;

  @serializable
  policyVersion: string = "";

  @serializable
  documentId: string = "";

  @serializable
  pageStart: number = 0;

  @serializable
  pageEnd: number = 0;

  @serializable
  clauseReference: string | null = null;

  @serializable(list(primitive()))
  sectionPath: string[] = [];
}

export class AgentResultResult {
  @serializable(list(object(Finding)))
  findings: Finding[] = [];

  @serializable(optional(list(object(PolicyPassage))))
  policySources?: PolicyPassage[];
}

export class AgentResult {
  @serializable
  status: string = "";

  @serializable(object(AgentResultResult))
  result: AgentResultResult | null = null;

  @serializable
  errorCode: string | null = null;
}

export class AssessmentRecord {
  @serializable
  id: string = "";

  @serializable
  applicationId: string = "";

  @serializable
  applicationRevision: number = 0;

  @serializable
  metricRunId: string | null = null;

  @serializable
  policyVersionId: string = "";

  @serializable
  assessmentDate: string = "";

  @serializable
  status: string = "";

  @serializable
  model: string = "";

  @serializable(map(object(AgentResult)))
  agents: Record<string, AgentResult> = {};

  @serializable
  createdAt: string = "";
}

export class Metric {
  @serializable
  id: string = "";

  @serializable
  status: string = "";

  @serializable
  unit: string = "";

  @serializable
  value: string | null = null;

  @serializable
  numerator: string | null = null;

  @serializable
  denominator: string | null = null;
}

export class MetricRunResult {
  @serializable
  formulaVersion: string = "";

  @serializable
  period: string = "";

  @serializable(list(object(Metric)))
  metrics: Metric[] = [];
}

export class MetricRun {
  @serializable
  id: string = "";

  @serializable
  applicationRevision: number = 0;

  @serializable(object(MetricRunResult))
  result: MetricRunResult = new MetricRunResult();

  @serializable
  createdAt: string = "";
}

export class ReviewEvent {
  @serializable
  id: string = "";

  @serializable
  revision: number = 0;

  @serializable
  action: string = "";

  @serializable
  stateAfter: string = "";

  @serializable
  reason: string = "";

  @serializable
  actorSubject: string = "";

  @serializable
  createdAt: string = "";

  @serializable
  acknowledgedLimitations: boolean = false;

  @serializable(optional(list(primitive())))
  warnings?: string[];

  @serializable(optional(primitive()))
  metricRunId?: string | null;

  @serializable(optional(primitive()))
  ruleEvaluationId?: string | null;

  @serializable(optional(primitive()))
  applicationRevision?: number;
}

export class RuleOutcomeSource {
  @serializable
  chunkId: string = "";

  @serializable
  quote: string = "";
}

export class RuleOutcome {
  @serializable
  ruleId: string = "";

  @serializable
  metric: string = "";

  @serializable
  threshold: string = "";

  @serializable
  unit: string = "";

  @serializable
  operator: string = "";

  @serializable
  outcome: string = "";

  @serializable
  points: number = 0;

  @serializable
  possiblePoints: number = 0;

  @serializable
  observedValue: string | null = null;

  @serializable(object(RuleOutcomeSource))
  source: RuleOutcomeSource = new RuleOutcomeSource();
}

export class RuleEvaluationResult {
  @serializable
  status: string = "";

  @serializable
  score: number | null = null;

  @serializable
  maximumScore: number = 0;

  @serializable
  signal: string = "";

  @serializable(list(object(RuleOutcome)))
  results: RuleOutcome[] = [];
}

export class RuleEvaluation {
  @serializable
  id: string = "";

  @serializable(object(RuleEvaluationResult))
  result: RuleEvaluationResult | null = null;
}

export class ReviewBundleReview {
  @serializable
  state: string = "";

  @serializable
  revision: number = 0;

  @serializable(object(ReviewEvent))
  latest: ReviewEvent | null = null;

  @serializable(object(ReviewEvent))
  decision: ReviewEvent | null = null;
}

export class ReviewBundle {
  @serializable(object(AssessmentRecord))
  assessment: AssessmentRecord = new AssessmentRecord();

  @serializable(object(ApplicationRecord))
  application: ApplicationRecord = new ApplicationRecord();

  @serializable(list(primitive()))
  warnings: string[] = [];

  @serializable(object(MetricRun))
  metric: MetricRun | null = null;

  @serializable(object(RuleEvaluation))
  evaluation: RuleEvaluation | null = null;

  @serializable(object(ReviewBundleReview))
  review: ReviewBundleReview = new ReviewBundleReview();
}

export class ReportRecord {
  @serializable
  id: string = "";

  @serializable
  version: number = 0;

  @serializable
  status: string = "";

  @serializable
  sha256: string | null = null;

  @serializable
  createdAt: string = "";
}

export class Download {
  @serializable
  url: string = "";

  @serializable
  expiresAt: string = "";
}

export class PolicyAnswerClaimsItemCitationsItem {
  @serializable
  chunkId: string = "";

  @serializable
  quote: string = "";
}

export class PolicyAnswerClaimsItem {
  @serializable
  text: string = "";

  @serializable(list(object(PolicyAnswerClaimsItemCitationsItem)))
  citations: PolicyAnswerClaimsItemCitationsItem[] = [];
}

export class PolicyAnswer {
  @serializable
  status: string = "";

  @serializable(list(object(PolicyAnswerClaimsItem)))
  claims: PolicyAnswerClaimsItem[] = [];

  @serializable(list(object(PolicyPassage)))
  sources: PolicyPassage[] = [];
}

export class RuleDefinitionRulesItemSource {
  @serializable
  chunkId: string = "";

  @serializable
  quote: string = "";
}

export class RuleDefinitionRulesItem {
  @serializable
  id: string = "";

  @serializable
  metric: string = "";

  @serializable
  operator: string = "";

  @serializable
  threshold: string = "";

  @serializable
  unit: string = "";

  @serializable
  points: number = 0;

  @serializable
  mandatory: boolean = false;

  @serializable(object(RuleDefinitionRulesItemSource))
  source: RuleDefinitionRulesItemSource = new RuleDefinitionRulesItemSource();
}

export class RuleDefinition {
  @serializable
  version: string = "";

  @serializable
  methodology = "sum_passed_points" as const;

  @serializable(list(object(RuleDefinitionRulesItem)))
  rules: RuleDefinitionRulesItem[] = [];
}

export class RuleSet {
  @serializable
  id: string = "";

  @serializable
  version: string = "";

  @serializable
  status: string = "";

  @serializable(object(RuleDefinition))
  definition: RuleDefinition = new RuleDefinition();
}

export class ExtractionPagePageElementsItem {
  @serializable
  id: string = "";

  @serializable
  type: string = "";

  @serializable
  text: string = "";

  @serializable
  confidence: number | null = null;

  @serializable(list(primitive()))
  sectionPath: string[] = [];
}

export class ExtractionPagePage {
  @serializable
  pageNumber: number = 0;

  @serializable(list(object(ExtractionPagePageElementsItem)))
  elements: ExtractionPagePageElementsItem[] = [];
}

export class ExtractionPage {
  @serializable
  totalPages: number = 0;

  @serializable(object(ExtractionPagePage))
  page: ExtractionPagePage = new ExtractionPagePage();
}

export class PolicyVersionRecord {
  @serializable
  id: string = "";

  @serializable
  version: string = "";

  @serializable
  status: string = "";

  @serializable
  effectiveFrom: string | null = null;

  @serializable
  effectiveTo: string | null = null;

  @serializable
  approvedBy: string | null = null;

  @serializable
  approvedAt: string | null = null;
}

export class PolicyDetailsHistoryItemDetails {
  @serializable(optional(primitive()))
  reason?: string;

  @serializable(optional(primitive()))
  previousStatus?: string;

  @serializable(optional(primitive()))
  resultingStatus?: string;
}

export class PolicyDetailsHistoryItem {
  @serializable
  id: string = "";

  @serializable
  action: string = "";

  @serializable
  actorSubject: string = "";

  @serializable
  recordedAt: string = "";

  @serializable(object(PolicyDetailsHistoryItemDetails))
  details: PolicyDetailsHistoryItemDetails =
    new PolicyDetailsHistoryItemDetails();
}

export class PolicyDetailsComparisonMetadataItem {
  @serializable
  field: string = "";

  @serializable(raw())
  previous: unknown = undefined;

  @serializable(raw())
  current: unknown = undefined;
}

export class PolicyDetailsComparisonChangedClausesItem {
  @serializable
  change: string = "";

  @serializable
  clause: string | null = null;

  @serializable
  page: number = 0;

  @serializable
  text: string = "";
}

export class PolicyDetailsComparison {
  @serializable(object(PolicyVersionRecord))
  previous: PolicyVersionRecord = new PolicyVersionRecord();

  @serializable
  complete: boolean = false;

  @serializable(list(object(PolicyDetailsComparisonMetadataItem)))
  metadata: PolicyDetailsComparisonMetadataItem[] = [];

  @serializable
  addedCount: number = 0;

  @serializable
  removedCount: number = 0;

  @serializable(list(object(PolicyDetailsComparisonChangedClausesItem)))
  changedClauses: PolicyDetailsComparisonChangedClausesItem[] = [];
}

export class PolicyDetails {
  @serializable(object(PolicyVersionRecord))
  policy: PolicyVersionRecord = new PolicyVersionRecord();

  @serializable
  lifecycleStatus: string = "";

  @serializable(list(primitive()))
  actions: string[] = [];

  @serializable
  blocking: boolean = false;

  @serializable
  indexReady: boolean = false;

  @serializable
  approvalMode: "shared_operator" | "independent" = "shared_operator";

  @serializable
  operatorVerified: boolean = false;

  @serializable(list(object(PolicyDetailsHistoryItem)))
  history: PolicyDetailsHistoryItem[] = [];

  @serializable(object(PolicyDetailsComparison))
  comparison: PolicyDetailsComparison | null = null;
}

export class MetadataEvidence {
  @serializable
  pageNumber: number = 0;

  @serializable
  quote: string = "";

  @serializable
  method: string = "";

  @serializable
  confidence: number = 0;
}

export class MetadataFieldResult {
  @serializable
  value: string | null = null;

  @serializable
  confidence: number = 0;

  @serializable(list(primitive()))
  issues: string[] = [];

  @serializable(list(object(MetadataEvidence)))
  evidence: MetadataEvidence[] = [];
}

export class MetadataRecord {
  @serializable
  id: string = "";

  @serializable
  status: "PENDING" | "PROCESSING" | "REVIEW_REQUIRED" | "READY" | "FAILED" =
    "PENDING";

  @serializable
  revision: number = 0;

  @serializable
  errorCode: string | null = null;

  @serializable(list(primitive()))
  issues: string[] = [];

  @serializable(map(primitive()))
  values: Record<MetadataField, string | null> | null = null;

  @serializable(map(object(MetadataFieldResult)))
  extracted: Record<MetadataField, MetadataFieldResult> | null = null;
}

export class PolicyMetadataResponseQualityWarningsItem {
  @serializable
  code: string = "";

  @serializable
  pageNumber: number | null = null;
}

export class PolicyMetadataResponseQuality {
  @serializable
  status: string = "";

  @serializable(list(object(PolicyMetadataResponseQualityWarningsItem)))
  warnings: PolicyMetadataResponseQualityWarningsItem[] = [];
}

export class PolicyMetadataResponseApproval {
  @serializable
  status: string = "";

  @serializable
  independentReviewerRequired: boolean = false;

  @serializable
  operatorVerified: boolean = false;
}

export class PolicyMetadataResponse {
  @serializable(object(MetadataRecord))
  metadata: MetadataRecord | null = null;

  @serializable(object(PolicyMetadataResponseQuality))
  quality: PolicyMetadataResponseQuality | null = null;

  @serializable(object(PolicyMetadataResponseApproval))
  approval: PolicyMetadataResponseApproval =
    new PolicyMetadataResponseApproval();
}

export class QueueJob {
  @serializable
  id: string = "";

  @serializable
  type: string = "";

  @serializable
  state: string = "";

  @serializable
  attempts: number = 0;

  @serializable
  errorCode: string | null = null;
}

export class QueueActivity {
  @serializable(list(object(QueueJob)))
  jobs: QueueJob[] = [];

  @serializable
  sampled = true as const;

  @serializable
  scanned: number = 0;
}

export class DependencyStatus {
  @serializable
  status: string = "";

  @serializable
  database: string = "";

  @serializable
  queue: string = "";
}

export class SignedStatementArtifact {
  @serializable
  url: string = "";

  @serializable
  expiresAt: string = "";

  @serializable
  sha256: string = "";
}

export class BorrowerExtraction {
  @serializable
  id: string = "";

  @serializable
  documentId: string = "";

  @serializable
  status: string = "";

  @serializable
  sourceSha256: string = "";

  @serializable(object(SignedStatementArtifact))
  normalized: SignedStatementArtifact | null = null;

  @serializable
  errorCode: string | null = null;
}

export class StatementCell {
  @serializable
  blockId: string = "";

  @serializable
  text: string = "";

  @serializable
  row: number = 0;

  @serializable
  column: number = 0;

  @serializable
  confidence: number | null = null;
}

export class StatementElementTable {
  @serializable(list(object(StatementCell)))
  cells: StatementCell[] = [];
}

export class StatementElement {
  @serializable
  id: string = "";

  @serializable
  text: string = "";

  @serializable
  confidence: number | null = null;

  @serializable(object(StatementElementTable))
  table: StatementElementTable | null = null;
}

export class StatementPage {
  @serializable
  pageNumber: number = 0;

  @serializable(list(object(StatementElement)))
  elements: StatementElement[] = [];
}

export class StatementSource {
  @serializable
  documentId: string = "";

  @serializable
  sourceSha256: string = "";

  @serializable(list(object(StatementPage)))
  pages: StatementPage[] = [];
}

export class MetricCalculationResult extends MetricRunResult {
  @serializable
  id: string = "";

  @serializable
  applicationId: string = "";

  @serializable
  applicationRevision: number = 0;

  @serializable
  verification: string = "";

  @serializable
  verifiedBy: string = "";
}

export class ApplicationPage {
  @serializable(list(object(ApplicationRecord)))
  applications: ApplicationRecord[] = [];

  @serializable
  nextCursor: string | null = null;
}

export class ApplicationResponse {
  @serializable(object(ApplicationRecord))
  application: ApplicationRecord = new ApplicationRecord();
}

export class DocumentPage {
  @serializable(list(object(DocumentRecord)))
  attachments: DocumentRecord[] = [];

  @serializable
  nextCursor: string | null = null;
}

export class ReportPage {
  @serializable(list(object(ReportRecord)))
  reports: ReportRecord[] = [];
}

export class ReviewEventPage {
  @serializable(list(object(ReviewEvent)))
  events: ReviewEvent[] = [];

  @serializable
  nextCursor: number | null = null;
}

export class RuleSetPage {
  @serializable(list(object(RuleSet)))
  ruleSets: RuleSet[] = [];
}

export class PolicyRetrievalResponse {
  @serializable(list(object(PolicyPassage)))
  passages: PolicyPassage[] = [];
}

export class BorrowerExtractionPage {
  @serializable(list(object(BorrowerExtraction)))
  extractions: BorrowerExtraction[] = [];
}

export class MetadataReviewResponse {
  @serializable(object(MetadataRecord))
  metadata: MetadataRecord | null = null;
}

export class UploadTarget {
  @serializable
  url: string = "";

  @serializable(map(primitive()))
  headers: Record<string, string> = {};
}

export class DocumentUploadResponse extends DocumentRecord {
  @serializable(object(UploadTarget))
  upload: UploadTarget | null = null;
}

export class DocumentProgressStageSnapshot {
  @serializable
  stage: string = "";

  @serializable
  status: string = "";

  @serializable
  errorCode: string | null = null;

  @serializable
  startedAt: string | null = null;

  @serializable
  completedAt: string | null = null;

  @serializable
  updatedAt: string = "";
}

export class DocumentProgressFailure {
  @serializable
  stage: string = "";

  @serializable
  code: string = "";

  @serializable
  message: string = "";

  @serializable
  at: string = "";
}

export class DocumentProgressSnapshot {
  @serializable
  documentId: string = "";

  @serializable
  overallStatus: string = "";

  @serializable
  currentStage: string = "";

  @serializable
  stage: string = "";

  @serializable
  status: string = "";

  @serializable(list(object(DocumentProgressStageSnapshot)))
  stages: DocumentProgressStageSnapshot[] = [];

  @serializable
  startedAt: string = "";

  @serializable
  completedAt: string | null = null;

  @serializable
  updatedAt: string = "";

  @serializable
  message: string = "";

  @serializable(object(DocumentProgressFailure))
  failure: DocumentProgressFailure | null = null;

  @serializable
  metadataStatus: string | null = null;

  @serializable
  reviewRequired: boolean = false;
}

export class WorkspaceResponse {
  @serializable
  workspaceId: string = "";

  @serializable
  authentication: string = "";
}

export class CapabilitiesResponse {
  @serializable
  storage: string = "";

  @serializable
  maxBytes: number = 0;

  @serializable(list(primitive()))
  borrowerFormats: string[] = [];
}

export class EmbeddingRunsResponseRunsItem {
  @serializable
  id: string = "";

  @serializable(optional(primitive()))
  chunkRunId?: string;

  @serializable
  status: string = "";

  @serializable
  errorCode: string | null = null;
}

export class EmbeddingRunsResponse {
  @serializable(list(object(EmbeddingRunsResponseRunsItem)))
  runs: EmbeddingRunsResponseRunsItem[] = [];
}

export class MetricRunsResponse {
  @serializable(list(object(MetricRun)))
  runs: MetricRun[] = [];
}

export class AssessmentsResponse {
  @serializable(list(object(AssessmentRecord)))
  assessments: AssessmentRecord[] = [];
}

export class DeletedResponse {
  @serializable
  deleted: boolean = false;
}

export class QueuedResponse {
  @serializable
  queued: boolean = false;
}

export class AcceptedResponse {
  @serializable
  accepted: boolean = false;

  @serializable
  runId: string = "";
}

export class AssessmentStartResponse {
  @serializable
  assessmentId: string = "";
}
