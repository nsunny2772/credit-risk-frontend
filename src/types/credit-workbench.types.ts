import type {
  ApplicationRecord,
  RuleDefinition,
} from "@src/models/credit-workbench.model";

export type ApplicationDraft = Pick<
  ApplicationRecord,
  | "borrowerName"
  | "borrowerType"
  | "productCode"
  | "requestedAmountPaise"
  | "termMonths"
  | "purpose"
  | "currency"
>;

export interface Page<T> {
  nextCursor: string | null;
  applications?: T[];
  attachments?: T[];
}
export interface CursorInput {
  after?: string;
}
export interface Selection {
  id: string;
}
export interface ApplicationSelection {
  applicationId: string;
}
export interface AssessmentSelection extends ApplicationSelection {
  assessmentId: string;
}
export interface PolicySelection {
  policyVersionId: string;
}
export interface RequestIdentity {
  requestKey: string;
}
export interface PolicyUpload extends RequestIdentity {
  file: File;
  onProgress?: (progress: number) => void;
}

export interface MetricInput {
  type: string;
  amountPaise: string;
  documentId: string;
  extractionId: string;
  page: number;
  elementId: string;
  quote: string;
}
export interface FinancialCalculation {
  period: string;
  verificationReason: string;
  inputs: MetricInput[];
}

export interface ApplicationCreate extends RequestIdentity {
  input: ApplicationDraft;
}
export interface AssessmentStart extends ApplicationSelection, RequestIdentity {
  policyVersionId: string;
  assessmentDate: string;
}
export interface AssessmentRetry extends AssessmentSelection, RequestIdentity {
  agent: string;
}
export interface ReviewActionInput
  extends AssessmentSelection, RequestIdentity {
  action: string;
  reason: string;
  expectedRevision: number;
  acknowledgeLimitations: boolean;
}
export interface PolicyQuery {
  policyVersionId?: string;
  query: string;
  productCode: string;
  assessmentDate?: string;
}

export interface ReportSelection extends AssessmentSelection {
  reportId: string;
}
export interface DocumentListInput extends CursorInput {
  type: "policy" | "borrower";
  applicationId?: string;
}
export interface DocumentProgressSelection {
  documentId?: string;
  enabled?: boolean;
}
export type DocumentProgressConnection = "connecting" | "live" | "offline";

export interface MetricCalculationSelection extends ApplicationSelection {
  calculation: FinancialCalculation;
}
export interface ReviewHistorySelection extends AssessmentSelection {
  beforeRevision?: number;
}
export interface ReportCreation extends AssessmentSelection, RequestIdentity {}
export interface RuleSetCreation extends PolicySelection, RequestIdentity {
  definition: RuleDefinition;
}
export interface PolicyTransition extends PolicySelection {
  expectedMetadataRevision?: number;
  action: "approve" | "retire" | "reject" | "request_correction";
  requestKey?: string;
  reason: string;
  effectiveFrom?: string;
  effectiveTo?: string | null;
}

export interface RuleSetTransition extends PolicySelection {
  ruleSetId: string;
  action: "review" | "activate";
  reason: string;
}

export interface PolicyExtractionSelection extends Selection {
  page?: number;
}

export type {
  ApplicationRecord,
  DocumentRecord,
  SourceReference,
  Finding,
  AgentResult,
  AssessmentRecord,
  Metric,
  MetricRun,
  ReviewEvent,
  RuleOutcome,
  RuleEvaluation,
  ReviewBundle,
  ReportRecord,
  Download,
  PolicyPassage,
  PolicyAnswer,
  RuleDefinition,
  RuleSet,
  ExtractionPage,
  PolicyVersionRecord,
  MetricCalculationResult,
} from "@src/models/credit-workbench.model";
