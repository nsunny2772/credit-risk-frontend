import { serializable } from "serializr";

export class PolicyModel {
  @serializable
  id = "";

  @serializable
  issuer = "";

  @serializable
  title = "";

  @serializable
  version = "";

  @serializable
  sourceUrl = "";

  @serializable
  retrievedOn = "";

  @serializable
  effectiveFrom: string | null = null;

  @serializable
  assessmentDate: string | null = null;

  @serializable
  clauseRef = "";

  @serializable
  passage = "";

  @serializable
  scope = "";

  @serializable
  configurationStatus: "source_verified" | "not_configured" = "not_configured";

  @serializable
  contentSha256 = "";
}
