import type { DocumentRecord } from "@src/types/credit-workbench.types";

export type MetadataField =
  | "title"
  | "policyReference"
  | "version"
  | "loanProduct"
  | "effectiveFrom"
  | "effectiveUntil"
  | "supersedesPolicyReference"
  | "supersedesVersion"
  | "approvalDate"
  | "issuingDepartment"
  | "reviewDate";

export interface MetadataReviewValues {
  corrections: Partial<Record<MetadataField, string | null>>;
  reason: string;
  confirmExtraction: boolean;
}
export interface MetadataReviewRequest extends MetadataReviewValues {
  id: string;
  revision: number;
}
export interface PolicyMetadataProps {
  reviewContext?: import("@src/types/policy-governance.types").PolicyReviewContext;
  document: DocumentRecord;
}

export type {
  MetadataEvidence,
  MetadataFieldResult,
  MetadataRecord,
  PolicyMetadataResponse,
} from "@src/models/credit-workbench.model";
