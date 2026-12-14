import { deserialize } from "serializr";
import { generatePath } from "react-router-dom";
import { queryOptions } from "@tanstack/react-query";

import { axiosInstance } from "@src/interceptor/interceptor";
import { SavedAssessment } from "@src/models/assessment.model";
import { InvestigationRun } from "@src/models/investigation.model";
import type { ActivityEvent } from "@src/models/workbench.model";
import { investigationRunSchema } from "@src/shared/utils/investigation";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  CaseQueryParams,
  ActivityRecordQueryParams,
} from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import {
  PortfolioBorrower,
  ReviewQueueData,
  PolicyCheckConfiguration,
  ActivityPage,
} from "@src/models/workbench.model";

export const workbenchService = () => {
  const getPortfolio = () => {
    return queryOptions({
      queryKey: [QueryKey.PORTFOLIO],
      queryFn: async () => {
        const response = await (
          await axiosInstance.get<{ borrowers: PortfolioBorrower[] }>(
            API_ROUTES.GET_PORTFOLIO,
          )
        ).data.borrowers;
        const result = deserialize(PortfolioBorrower, response);
        return result;
      },
      retry: false,
    });
  };
  const getReviewQueue = () => {
    return queryOptions({
      queryKey: [QueryKey.REVIEW_QUEUE],
      queryFn: async () => {
        const response = await (
          await axiosInstance.get<ReviewQueueData>(API_ROUTES.GET_REVIEW_QUEUE)
        ).data;
        const result = deserialize(ReviewQueueData, response);
        return result;
      },
      retry: false,
    });
  };
  const getPolicyConfiguration = () => {
    return queryOptions({
      queryKey: [QueryKey.POLICY_CONFIGURATION],
      queryFn: async () => {
        const response = await (
          await axiosInstance.get<{ checks: PolicyCheckConfiguration[] }>(
            API_ROUTES.GET_POLICY_CONFIGURATION,
          )
        ).data.checks;
        const result = deserialize(PolicyCheckConfiguration, response);
        return result;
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
          await axiosInstance.get<{ events: ActivityEvent[]; limit: number }>(
            caseId
              ? generatePath(API_ROUTES.GET_ACTIVITY, {
                  caseId: encodeURIComponent(caseId),
                })
              : API_ROUTES.ACTIVITY,
          )
        ).data;
        const result = deserialize(ActivityPage, response);
        return result;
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
            await axiosInstance.get<SavedAssessment>(
              generatePath(API_ROUTES.GET_ACTIVITY_RECORD, {
                caseId: encodeURIComponent(event.caseId),
                recordId: encodeURIComponent(event.recordId),
              }),
            )
          ).data;
          if (
            assessment.caseId !== event.caseId ||
            assessment.id !== event.recordId
          )
            throw new Error("Assessment does not match this event");
          const result = deserialize(SavedAssessment, assessment);
          return { kind: "assessment" as const, assessment: result };
        }
        if (typeof event.detail.eventSequence !== "string")
          throw new Error("No recorded investigation snapshot");
        const record = (
          await axiosInstance.get<{
            run: InvestigationRun;
            recordedAt: string;
          }>(
            generatePath(API_ROUTES.CASES_INVESTIGATION_EVENTS, {
              caseId: encodeURIComponent(event.caseId),
              eventSequence: encodeURIComponent(event.detail.eventSequence),
            }),
          )
        ).data;
        if (
          !investigationRunSchema.isValidSync(record.run, { strict: true }) ||
          record.run.caseId !== event.caseId ||
          record.run.id !== event.recordId
        )
          throw new Error("Investigation snapshot does not match this event");
        const run = deserialize(InvestigationRun, record.run);
        return { kind: "investigation" as const, ...record, run };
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
