import {
  serializable,
  primitive,
  custom,
  deserialize,
  list,
  object,
} from "serializr";

import { Borrower, Evidence } from "@src/models/borrower.model";

export type AgentName = "repayment" | "cash_flow";

export type AgentStatus = "queued" | "running" | "completed" | "failed";

export type InvestigationCitation = RecordCitation | PolicyCitation;

export class RecordCitation {
  @serializable
  kind = "record" as const;

  @serializable
  collection: keyof Evidence = "accounts";

  @serializable
  recordId: string = "";

  @serializable
  sourceRef: string | null = null;
}

export class PolicyCitation {
  @serializable
  kind = "policy" as const;

  @serializable
  policyVersionId: string = "";

  @serializable
  version: string = "";

  @serializable
  clauseRef: string = "";

  @serializable
  contentSha256: string = "";
}

export class InvestigationFinding {
  @serializable
  id: string = "";

  @serializable
  summary: string = "";

  @serializable
  conclusion: "observation" | "needs_verification" | "inconclusive" =
    "observation";

  @serializable(
    list(
      custom(
        (value) => value,
        (value) =>
          value.kind === "record"
            ? deserialize(RecordCitation, value)
            : deserialize(PolicyCitation, value),
      ),
    ),
  )
  citations: InvestigationCitation[] = [];

  @serializable(list(primitive()))
  openQuestions: string[] = [];
}

export class InvestigationError {
  @serializable
  code: string = "";

  @serializable
  message: string = "";

  @serializable
  retryable: boolean = false;
}

export class AgentAttempt {
  @serializable
  id: string = "";

  @serializable
  agent: AgentName = "repayment";

  @serializable
  status: AgentStatus = "queued";

  @serializable
  model: string = "";

  @serializable
  startedAt: string | null = null;

  @serializable
  completedAt: string | null = null;

  @serializable(list(object(InvestigationFinding)))
  findings: InvestigationFinding[] = [];

  @serializable(object(InvestigationError))
  error: InvestigationError | null = null;

  @serializable
  toolCalls: number = 0;
}

export class InvestigationFollowUp {
  @serializable
  from: AgentName = "repayment";

  @serializable
  to: AgentName = "repayment";

  @serializable
  question: string = "";

  @serializable
  triggeringFindingId: string = "";
}

export class InvestigationRunInputs {
  @serializable(object(Borrower))
  borrower: Borrower = new Borrower();

  @serializable(object(Evidence))
  evidence: Evidence = new Evidence();
}

export class InvestigationAgents {
  @serializable(object(AgentAttempt))
  repayment: AgentAttempt = new AgentAttempt();

  @serializable(object(AgentAttempt))
  cash_flow: AgentAttempt = new AgentAttempt();
}

export class InvestigationRun {
  @serializable
  id: string = "";

  @serializable
  caseId: string = "";

  @serializable
  createdAt: string = "";

  @serializable
  completedAt: string | null = null;

  @serializable(object(InvestigationRunInputs))
  inputs: InvestigationRunInputs = new InvestigationRunInputs();

  @serializable(object(InvestigationAgents))
  agents: Record<AgentName, AgentAttempt> = new InvestigationAgents();

  @serializable(object(InvestigationFollowUp))
  followUp: InvestigationFollowUp | null = null;
}

export class InvestigationRetry {
  @serializable
  agent: AgentName = "repayment";

  @serializable
  failedAttemptId: string = "";
}
