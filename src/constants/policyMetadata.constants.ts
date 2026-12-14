import type { MetadataField } from "@src/types/policy-metadata.types";

export const METADATA_LABELS: Record<MetadataField, string> = {
  title: "Title",
  policyReference: "Policy reference",
  version: "Version",
  loanProduct: "Applicable loan products (comma-separated when multiple)",
  effectiveFrom: "Effective from",
  effectiveUntil: "Effective until",
  supersedesPolicyReference: "Supersedes policy reference",
  supersedesVersion: "Supersedes version",
  approvalDate: "Approval date",
  issuingDepartment: "Issuing department",
  reviewDate: "Review date",
};
export const REQUIRED_METADATA_FIELDS = [
  "title",
  "policyReference",
  "version",
  "loanProduct",
  "effectiveFrom",
] as const;
