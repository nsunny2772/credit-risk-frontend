import { queryOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import type { SavedAssessment } from "@src/models/assessment.model";
import type { InvestigationRun } from "@src/models/investigation.model";
import type {
  ActivityEvent,
  PolicyCheckConfiguration,
  PortfolioBorrower,
  ReviewQueueData,
} from "@src/models/workbench.model";
import { investigationRunSchema } from "@src/shared/utils/investigation";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  CaseQueryParams,
  ActivityRecordQueryParams,
} from "@src/types/legacy-services.types";

export const workbenchService = () => {
  const getPortfolio = () => {
    return queryOptions({
      queryKey: [QueryKey.PORTFOLIO],
      queryFn: async () => {
        const response = await (
          await http.get<{ borrowers: PortfolioBorrower[] }>("/api/portfolio")
        ).data.borrowers;
        return response;
      },
      retry: false,
    });
  };
  const getReviewQueue = () => {
    return queryOptions({
      queryKey: [QueryKey.REVIEW_QUEUE],
      queryFn: async () => {
        const response = await (
          await http.get<ReviewQueueData>("/api/review-queue")
        ).data;
        return response;
      },
      retry: false,
    });
  };
  const getPolicyConfiguration = () => {
    return queryOptions({
      queryKey: [QueryKey.POLICY_CONFIGURATION],
      queryFn: async () => {
        const response = await (
          await http.get<{ checks: PolicyCheckConfiguration[] }>(
            "/api/policies/configuration",
          )
        ).data.checks;
        return response;
      },
      retry: false,
    });
  };
  const getActivity = (params: CaseQueryParams = {}) => {
    const { caseId } = params;
    return queryOptions({
      queryKey: [QueryKey.ACTIVITY, caseId ?? "all"],
      queryFn: async () => {
        const response = await (
          await http.get<{ events: ActivityEvent[]; limit: number }>(
            caseId
              ? `/api/cases/${encodeURIComponent(caseId)}/activity`
              : "/api/activity",
          )
        ).data;
        return response;
      },
      retry: false,
    });
  };
  const getActivityRecord = (params: ActivityRecordQueryParams = {}) => {
    const { event } = params;
    return queryOptions({
      queryKey: [QueryKey.ACTIVITY_RECORD, event?.caseId, event?.id],
      queryFn: async () => {
        if (!event) throw new Error("No activity record selected");
        if (event.kind === "assessment_recorded") {
          const assessment = (
            await http.get<SavedAssessment>(
              `/api/cases/${encodeURIComponent(event.caseId)}/assessments/${encodeURIComponent(event.recordId)}`,
            )
          ).data;
          if (
            assessment.caseId !== event.caseId ||
            assessment.id !== event.recordId
          )
            throw new Error("Assessment does not match this event");
          return { kind: "assessment" as const, assessment };
        }
        if (typeof event.detail.eventSequence !== "string")
          throw new Error("No recorded investigation snapshot");
        const record = (
          await http.get<{ run: InvestigationRun; recordedAt: string }>(
            `/api/cases/${encodeURIComponent(event.caseId)}/investigation-events/${encodeURIComponent(event.detail.eventSequence)}`,
          )
        ).data;
        if (
          !investigationRunSchema.isValidSync(record.run, { strict: true }) ||
          record.run.caseId !== event.caseId ||
          record.run.id !== event.recordId
        )
          throw new Error("Investigation snapshot does not match this event");
        return { kind: "investigation" as const, ...record };
      },
      enabled: Boolean(
        event &&
        (event.kind === "assessment_recorded" ||
          event.kind.startsWith("investigation_")),
      ),
      retry: false,
    });
  };
  return {
    getPortfolio,
    getReviewQueue,
    getPolicyConfiguration,
    getActivity,
    getActivityRecord,
  };
};
