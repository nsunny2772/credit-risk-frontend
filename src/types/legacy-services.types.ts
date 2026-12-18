import type { ActivityEvent } from "@src/models/workbench.model";
import type {
  InvestigationRun,
  InvestigationRetry,
} from "@src/models/investigation.model";
import type { StatementValues } from "@src/models/statement-extraction.model";

export interface StartInvestigation {
  caseId: string;
  requestKey: string;
}
export interface RetryInvestigation
  extends StartInvestigation, InvestigationRetry {
  runId: string;
}

export interface IdQueryParams {
  id?: string;
}
export interface CaseQueryParams {
  caseId?: string;
  enabled?: boolean;
}
export interface ActivityRecordQueryParams {
  event?: ActivityEvent | null;
}
export interface InvestigationQueryParams extends CaseQueryParams {
  runId?: string;
  signal?: AbortSignal;
}
export interface RequiredInvestigationInput {
  caseId: string;
  runId: string;
  signal?: AbortSignal;
}
export interface StatementQueryParams extends CaseQueryParams {
  documentId?: string | null;
}
export interface StatementDocumentsQueryParams extends CaseQueryParams {
  requestId?: string;
}
export interface RequestStatementInput {
  caseId: string;
  statementId: string;
  requestKey: string;
}
export interface UploadStatementInput {
  caseId: string;
  requestId: string;
  file: File;
  requestKey: string;
}
export interface ExtractStatementInput {
  caseId: string;
  documentId: string;
  requestKey: string;
}
export interface VerifyStatementInput extends ExtractStatementInput {
  extractionId: string;
  values: StatementValues;
}

export interface CheckedInvestigationInput {
  run: InvestigationRun;
  caseId: string;
  runId?: string;
}
export interface CreateAssessmentInput {
  caseId: string;
  requestKey: string;
}

export type { EvidenceRequest } from "@src/models/evidence-request.model";
export type { StatementDocument } from "@src/models/statement-document.model";
