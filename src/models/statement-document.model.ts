import { serializable } from "serializr";

export class StatementDocument {
  @serializable
  id = "";

  @serializable
  caseId = "";

  @serializable
  requestId = "";

  @serializable
  sha256 = "";

  @serializable
  width = 0;

  @serializable
  height = 0;

  @serializable
  createdAt = "";
}
