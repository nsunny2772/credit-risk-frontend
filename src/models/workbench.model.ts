import { serializable, object, list, raw } from "serializr";

import type { CheckStatus } from "@src/models/assessment.model";
import { Borrower } from "@src/models/borrower.model";
import { EvidenceRequest } from "@src/models/evidence-request.model";

export class PortfolioBorrower extends Borrower {
  @serializable
  overduePaise: string = "";

  @serializable
  daysOverdue: number = 0;

  @serializable
  missingStatementMonths: number = 0;

  @serializable
  openCaseCount: number = 0;

  @serializable
  openRequestCount: number = 0;

  @serializable
  lastAssessmentId: string | null = null;

  @serializable
  lastAssessmentStatus: CheckStatus | null = null;
}

export class ReviewQueueDataCasesItem {
  @serializable
  id: string = "";

  @serializable
  borrowerId: string = "";

  @serializable
  borrowerName: string = "";

  @serializable
  title: string = "";

  @serializable
  status: "open" | "closed" = "open";

  @serializable
  createdAt: string = "";

  @serializable
  openRequestCount: number = 0;

  @serializable
  unallocatedTransferCount: number = 0;
}

export class ReviewQueueRequest extends EvidenceRequest {
  @serializable
  borrowerId: string = "";

  @serializable
  accountId: string = "";

  @serializable
  period: string = "";

  @serializable
  documentCount: number = 0;
}

export class ReviewQueueData {
  @serializable(list(object(ReviewQueueDataCasesItem)))
  cases: ReviewQueueDataCasesItem[] = [];

  @serializable(list(object(ReviewQueueRequest)))
  requests: ReviewQueueRequest[] = [];
}

export class ActivityEvent {
  @serializable
  id: string = "";

  @serializable
  kind: string = "";

  @serializable
  occurredAt: string = "";

  @serializable
  caseId: string = "";

  @serializable
  borrowerId: string = "";

  @serializable
  recordId: string = "";

  @serializable(raw())
  detail: Record<string, unknown> = {};
}

export class PolicyCheckConfiguration {
  @serializable
  id: string = "";

  @serializable
  name: string = "";

  @serializable
  status: "configured" | "not_configured" = "configured";

  @serializable
  policyVersionId: string | null = null;

  @serializable
  assessmentDate: string | null = null;

  @serializable
  description: string = "";
}

export class ActivityPage {
  @serializable(list(object(ActivityEvent)))
  events: ActivityEvent[] = [];

  @serializable
  limit = 0;
}
