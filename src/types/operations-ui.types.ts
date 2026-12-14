export interface QueueStateInput {
  state: "failed" | "active" | "waiting" | "delayed";
}

export type {
  QueueJob,
  QueueActivity,
  DependencyStatus,
} from "@src/models/credit-workbench.model";
