import type { DocumentRecord } from "@src/types/credit-workbench.types";

export interface PolicyReviewContext {
  reason: string;
  confirmed: boolean;
}

export interface PolicyGovernanceProps {
  reviewContext?: PolicyReviewContext;
  document: DocumentRecord;
  initialAction?: PolicyReviewValues["action"];
}
export interface PolicyReviewValues {
  action: "approve" | "retire" | "reject" | "request_correction";
  effectiveFrom?: string;
  effectiveTo?: string;
  reason: string;
  confirm: boolean;
}

export interface PolicyReviewSelection {
  document: DocumentRecord;
  action?: PolicyReviewValues["action"];
}

export type { PolicyDetails } from "@src/models/credit-workbench.model";
