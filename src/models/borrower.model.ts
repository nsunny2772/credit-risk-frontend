import { serializable, primitive, object, list, raw } from "serializr";

import { PolicyModel as Policy } from "@src/models/policy.model";

export { Policy };

export class Borrower {
  @serializable
  id: string = "";

  @serializable
  name: string = "";

  @serializable
  assessmentDate: string = "";

  @serializable
  synthetic: boolean = false;
}

export class Account {
  @serializable
  id: string = "";

  @serializable
  label: string = "";

  @serializable
  maskedNumber: string = "";

  @serializable
  currency = "INR" as const;
}

export class LoanScope {
  @serializable
  lenderType = "commercial_bank" as const;

  @serializable
  agricultural: boolean = false;

  @serializable
  restructured: boolean = false;

  @serializable
  governmentGuaranteed: boolean = false;
}

export class Loan {
  @serializable
  id: string = "";

  @serializable
  product = "business_term_loan" as const;

  @serializable
  principalPaise: string = "";

  @serializable
  openedOn: string = "";

  @serializable(object(LoanScope))
  scope: LoanScope = new LoanScope();
}

export class Instalment {
  @serializable
  id: string = "";

  @serializable
  loanId: string = "";

  @serializable
  dueOn: string = "";

  @serializable
  principalPaise: string = "";

  @serializable
  interestPaise: string = "";

  @serializable
  sourceRef: string = "";
}

export class Repayment {
  @serializable
  id: string = "";

  @serializable
  instalmentId: string = "";

  @serializable
  amountPaise: string = "";

  @serializable
  postedOn: string = "";

  @serializable
  verifiedAt: string = "";

  @serializable
  sourceRef: string = "";
}

export class Transfer {
  @serializable
  id: string = "";

  @serializable
  accountId: string = "";

  @serializable
  amountPaise: string = "";

  @serializable
  receivedOn: string = "";

  @serializable
  reference: string = "";

  @serializable
  status = "unallocated" as const;

  @serializable
  sourceRef: string = "";
}

export class StatementPeriod {
  @serializable
  id: string = "";

  @serializable
  accountId: string = "";

  @serializable
  period: string = "";

  @serializable
  status: "missing" | "pending_verification" | "verified" = "missing";

  @serializable
  sourceRef: string | null = null;

  @serializable
  verifiedAt: string | null = null;
}

export class StatementTransaction {
  @serializable
  id: string = "";

  @serializable
  statementId: string = "";

  @serializable
  bookedOn: string = "";

  @serializable
  amountPaise: string = "";

  @serializable
  description: string = "";

  @serializable
  sourceRef: string = "";
}

export class Evidence {
  @serializable(list(object(Account)))
  accounts: Account[] = [];

  @serializable(list(object(Loan)))
  loans: Loan[] = [];

  @serializable(list(object(Instalment)))
  instalments: Instalment[] = [];

  @serializable(list(object(Repayment)))
  repayments: Repayment[] = [];

  @serializable(list(object(Transfer)))
  transfers: Transfer[] = [];

  @serializable(list(object(StatementPeriod)))
  statements: StatementPeriod[] = [];

  @serializable(list(object(StatementTransaction)))
  transactions: StatementTransaction[] = [];
}

export class Assessment {
  @serializable
  id: string = "";

  @serializable
  assessedAt: string = "";

  @serializable
  policyVersionId: string = "";

  @serializable(raw())
  inputs: Record<string, unknown> = {};

  @serializable(raw())
  results: Record<string, unknown> = {};

  @serializable(list(primitive()))
  evidenceRefs: string[] = [];
}

export class InvestigationFindingsItem {
  @serializable
  summary: string = "";

  @serializable(list(primitive()))
  evidenceRefs: string[] = [];

  @serializable(list(primitive()))
  openQuestions: string[] = [];
}

export class Investigation {
  @serializable
  id: string = "";

  @serializable
  agent: "repayment" | "cash_flow" = "repayment";

  @serializable
  status: "running" | "completed" | "failed" = "running";

  @serializable(list(object(InvestigationFindingsItem)))
  findings: InvestigationFindingsItem[] = [];

  @serializable
  startedAt: string = "";

  @serializable
  completedAt: string | null = null;
}

export class ReviewCase {
  @serializable
  id: string = "";

  @serializable
  borrowerId: string = "";

  @serializable
  status: "open" | "closed" = "open";

  @serializable
  title: string = "";

  @serializable
  createdAt: string = "";
}

export class BorrowerWorkspaceSummary {
  @serializable
  overduePaise: string = "";

  @serializable
  daysOverdue: number = 0;

  @serializable
  missingStatementMonths: number = 0;
}

export class BorrowerWorkspace {
  @serializable(object(Borrower))
  borrower: Borrower = new Borrower();

  @serializable(object(ReviewCase))
  reviewCase: ReviewCase = new ReviewCase();

  @serializable(object(BorrowerWorkspaceSummary))
  summary: BorrowerWorkspaceSummary = new BorrowerWorkspaceSummary();

  @serializable(object(Evidence))
  evidence: Evidence = new Evidence();

  @serializable(list(object(Assessment)))
  assessments: Assessment[] = [];

  @serializable(list(object(Investigation)))
  investigations: Investigation[] = [];

  @serializable
  axisCheck = "not_configured" as const;
}
