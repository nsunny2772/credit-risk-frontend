import { serializable, primitive, list, object, optional } from "serializr";

import { Borrower, Evidence, Policy } from "@src/models/borrower.model";

export type CheckStatus =
  "criterion_met" | "criterion_not_met" | "out_of_scope" | "not_configured";

export class CalculationRow {
  @serializable
  instalmentId: string = "";

  @serializable
  loanId: string = "";

  @serializable
  dueOn: string = "";

  @serializable
  scheduledPaise: string = "";

  @serializable
  paidPaise: string = "";

  @serializable
  remainingPaise: string = "";

  @serializable
  daysOverdue: number = 0;

  @serializable(list(primitive()))
  repaymentIds: string[] = [];

  @serializable(list(primitive()))
  evidenceRefs: string[] = [];
}

export class LoanCheck {
  @serializable
  loanId: string = "";

  @serializable
  status: CheckStatus = "not_configured";

  @serializable
  reason: string = "";

  @serializable
  overduePaise: string = "";

  @serializable
  daysOverdue: number = 0;

  @serializable(list(object(CalculationRow)))
  rows: CalculationRow[] = [];
}

export class CashFlowObservation {
  @serializable
  statementId: string = "";

  @serializable
  inflowChangePercent: string | null = null;

  @serializable
  accountId: string = "";

  @serializable
  period: string = "";

  @serializable
  status: "verified" | "missing" | "pending_verification" = "verified";

  @serializable
  inflowPaise: string | null = null;

  @serializable
  outflowPaise: string | null = null;

  @serializable(list(primitive()))
  evidenceRefs: string[] = [];
}

export class AssessmentInputs {
  @serializable(optional(primitive()))
  evidenceRecordedAt?: string;

  @serializable
  assessmentDate: string = "";

  @serializable(object(Borrower))
  borrower: Borrower = new Borrower();

  @serializable(object(Evidence))
  evidence: Evidence = new Evidence();

  @serializable(object(Policy))
  policy: Policy = new Policy();
}

export class AssessmentResult {
  @serializable
  engineVersion = "term-loan-overdue-v1" as const;

  @serializable
  status: CheckStatus = "not_configured";

  @serializable
  policyVersionId: string = "";

  @serializable
  assessmentDate: string = "";

  @serializable
  thresholdDays = 90 as const;

  @serializable
  comparison = ">" as const;

  @serializable
  overduePaise: string = "";

  @serializable
  daysOverdue: number = 0;

  @serializable(list(object(LoanCheck)))
  loans: LoanCheck[] = [];

  @serializable
  axisCheck = "not_configured" as const;

  @serializable(list(object(CashFlowObservation)))
  observations: CashFlowObservation[] = [];

  @serializable
  limitation: string = "";
}

export class SavedAssessment {
  @serializable
  id: string = "";

  @serializable
  caseId: string = "";

  @serializable
  assessedAt: string = "";

  @serializable
  policyVersionId: string = "";

  @serializable(object(AssessmentInputs))
  inputs: AssessmentInputs = new AssessmentInputs();

  @serializable(object(AssessmentResult))
  results: AssessmentResult = new AssessmentResult();

  @serializable(list(primitive()))
  evidenceRefs: string[] = [];
}
