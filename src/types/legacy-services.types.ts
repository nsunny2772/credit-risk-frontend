import type { QueryClient } from "@tanstack/react-query";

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
export interface EvidenceRequest {
  id: string;
  caseId: string;
  statementId: string;
  status: "open" | "fulfilled";
  createdAt: string;
  fulfilledAt: string | null;
}
export interface StatementDocument {
  id: string;
  caseId: string;
  requestId: string;
  sha256: string;
  width: number;
  height: number;
  createdAt: string;
}

export interface MutationServiceParams {
  queryClient: QueryClient;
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

export interface Organization {
  id: string;
  name: string;
  role: string;
}
export interface LoanApplication {
  id: string;
  organizationId: string;
  borrowerName: string;
  borrowerType: string;
  productCode: string;
  requestedAmountPaise: string;
  termMonths: number;
  purpose: string;
  currency: "INR";
  status: string;
  createdAt: string;
}
export interface ApplicationWorkspace {
  application: LoanApplication;
  score: { status: string; value: number | null; reason: string };
  eligibility: { status: string; recommendation: string | null };
  agents: { id: string; name: string; status: string }[];
  limitations: string[];
}
export type NewApplication = Omit<
  LoanApplication,
  "id" | "organizationId" | "status" | "createdAt"
>;
export interface UploadedDocument {
  id: string;
  kind: "policy" | "borrower";
  applicationId: string | null;
  documentType: string;
  title: string;
  policyKey: string | null;
  policyVersion: string | null;
  productCode: string | null;
  fileName: string;
  mediaType: string;
  byteSize: number;
  sha256: string;
  status: "awaiting_upload" | "stored";
  createdAt: string;
  storedAt: string | null;
  processingStatus: "not_started";
}
export interface NewDocument {
  kind: "policy" | "borrower";
  applicationId?: string;
  documentType: string;
  title: string;
  policyKey?: string;
  policyVersion?: string;
  productCode?: string;
  fileName: string;
  mediaType: string;
  byteSize: number;
  sha256: string;
}

export interface LegacyOrganizationQueryParams {
  subject?: string;
}
export interface LegacyOrganizationSelection extends LegacyOrganizationQueryParams {
  organizationId?: string;
}
export interface LegacyApplicationsQueryParams extends LegacyOrganizationSelection {
  after?: string;
}
export interface LegacyApplicationQueryParams extends LegacyOrganizationSelection {
  id?: string;
}
export interface NewOrganizationInput {
  name: string;
}
export interface LegacyApplicationCreation {
  organizationId: string;
  input: NewApplication;
  requestKey: string;
}
export interface LegacyDocumentsQueryParams extends LegacyOrganizationSelection {
  kind?: string;
  applicationId?: string;
  after?: string;
}
export interface LegacyDocumentReservation {
  organizationId: string;
  input: NewDocument;
  requestKey: string;
}
export interface LegacyDocumentSelection {
  organizationId: string;
  id: string;
}
export interface LegacyDocumentUpload extends LegacyDocumentSelection {
  file: File;
  onProgress: (progress: number) => void;
}
export interface DocumentFileMetadataInput {
  file: File;
  kind: "policy" | "borrower";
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
