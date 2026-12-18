import { serializable } from "serializr";

export class PolicyDocument {
  @serializable
  id = "";

  @serializable
  policyId = "";

  @serializable
  title = "";

  @serializable
  version = 0;

  @serializable
  originalName = "";

  @serializable
  processStatus: string | null = null;

  @serializable
  currentStep: string | null = null;

  @serializable
  progressPercentage = 0;

  @serializable
  createdAt = "";

  @serializable
  uploadedAt = "";
}
