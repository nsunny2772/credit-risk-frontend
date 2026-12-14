import type {
  SignedStatementArtifact,
  StatementPage,
} from "@src/models/credit-workbench.model";

export interface StatementSourceInput {
  documentId: string;
  sourceSha256: string;
  artifact: SignedStatementArtifact;
}

export interface FinancialSourceChoice {
  id: string;
  page: number;
  elementId: string;
  quote: string;
  amountPaise: string;
  confidence: number | null;
  label: string;
}
export interface FinancialSourceChoicesInput {
  page?: StatementPage;
}
export interface VerificationValues {
  period: string;
  verificationReason: string;
  inputs: { type: string; sourceId: string }[];
}

export type {
  SignedStatementArtifact,
  BorrowerExtraction,
  StatementCell,
  StatementElement,
  StatementPage,
  StatementSource,
} from "@src/models/credit-workbench.model";
