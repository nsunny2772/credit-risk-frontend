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
export interface MetadataEvidence {
  pageNumber: number;
  quote: string;
  method: string;
  confidence: number;
}
export interface MetadataFieldResult {
  value: string | null;
  confidence: number;
  issues: string[];
  evidence: MetadataEvidence[];
}
export interface MetadataRecord {
  id: string;
  status: "PENDING" | "PROCESSING" | "REVIEW_REQUIRED" | "READY" | "FAILED";
  revision: number;
  errorCode: string | null;
  issues: string[];
  values: Record<MetadataField, string | null> | null;
  extracted: Record<MetadataField, MetadataFieldResult> | null;
}
export interface PolicyMetadataResponse {
  metadata: MetadataRecord | null;
  quality: {
    status: string;
    warnings: { code: string; pageNumber: number | null }[];
  } | null;
  approval: {
    status: string;
    independentReviewerRequired: boolean;
    operatorVerified: boolean;
  };
}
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
