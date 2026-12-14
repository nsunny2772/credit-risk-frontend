import { deserialize } from "serializr";
import { generatePath } from "react-router-dom";
import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { queryClient } from "@src/config/queryClient";
import { axiosInstance } from "@src/interceptor/interceptor";

import { QueryKey } from "@src/constants/queryKeys";
import type {
  CaseQueryParams,
  CreateAssessmentInput,
} from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import { SavedAssessment } from "@src/models/assessment.model";

export const assessmentService = () => {
  const fetchAssessments = async (caseId: string) => {
    const response = (
      await axiosInstance.get<{ assessments: SavedAssessment[] }>(
        generatePath(API_ROUTES.CASES_ASSESSMENTS, {
          caseId: encodeURIComponent(caseId),
        }),
      )
    ).data.assessments;
    const result = deserialize(SavedAssessment, response);
    return result;
  };
  const createAssessment = async ({
    caseId,
    requestKey,
  }: CreateAssessmentInput) => {
    const response = (
      await axiosInstance.post<SavedAssessment>(
        generatePath(API_ROUTES.CASES_ASSESSMENTS, {
          caseId: encodeURIComponent(caseId),
        }),
        {},
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    const result = deserialize(SavedAssessment, response);
    return result;
  };
  const getAssessments = (params: CaseQueryParams = {}) => {
    const { caseId } = params;
    return queryOptions({
      retry: false,
      queryKey: [QueryKey.ASSESSMENTS, caseId],
      queryFn: async () => {
        if (!caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await fetchAssessments(caseId);
        return response;
      },
      enabled: Boolean(caseId),
    });
  };
  const runAssessmentOptions = () =>
    mutationOptions({
      mutationFn: createAssessment,
      retry: false,
      onSuccess: async (_data, variables) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [QueryKey.PORTFOLIO] }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.ACTIVITY] }),
          queryClient.invalidateQueries({
            queryKey: [QueryKey.ASSESSMENTS, variables.caseId],
          }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.BORROWER] }),
        ]);
      },
    });
  return { createAssessment, getAssessments, runAssessmentOptions };
};
