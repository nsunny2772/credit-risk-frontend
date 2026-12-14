import { serializable } from "serializr";

export class EvidenceRequest {
  @serializable
  id = "";

  @serializable
  caseId = "";

  @serializable
  statementId = "";

  @serializable
  status: "open" | "fulfilled" = "open";

  @serializable
  createdAt = "";

  @serializable
  fulfilledAt: string | null = null;
}
