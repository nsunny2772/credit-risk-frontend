import type {
  DocumentRecord,
  PolicyVersionRecord,
} from "@src/types/credit-workbench.types";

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
export interface PolicyDetails {
  policy: PolicyVersionRecord;
  lifecycleStatus: string;
  actions: string[];
  blocking: boolean;
  indexReady: boolean;
  approvalMode: "shared_operator" | "independent";
  operatorVerified: boolean;
  history: {
    id: string;
    action: string;
    actorSubject: string;
    recordedAt: string;
    details: {
      reason?: string;
      previousStatus?: string;
      resultingStatus?: string;
    };
  }[];
  comparison: {
    previous: PolicyVersionRecord;
    complete: boolean;
    metadata: { field: string; previous: unknown; current: unknown }[];
    addedCount: number;
    removedCount: number;
    changedClauses: {
      change: string;
      clause: string | null;
      page: number;
      text: string;
    }[];
  } | null;
}

export interface PolicyReviewSelection {
  document: DocumentRecord;
  action?: PolicyReviewValues["action"];
}
