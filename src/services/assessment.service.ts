import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import type { SavedAssessment } from "@src/models/assessment.model";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  CaseQueryParams,
  MutationServiceParams,
  CreateAssessmentInput,
} from "@src/types/legacy-services.types";

export const assessmentService = () => {
  const fetchAssessments = async (caseId: string) => {
    const response = (
      await http.get<{ assessments: SavedAssessment[] }>(
        `/api/cases/${encodeURIComponent(caseId)}/assessments`,
      )
    ).data.assessments;
    return response;
  };
  const createAssessment = async ({
    caseId,
    requestKey,
  }: CreateAssessmentInput) => {
    const response = (
      await http.post<SavedAssessment>(
        `/api/cases/${encodeURIComponent(caseId)}/assessments`,
        {},
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    return response;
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
  const runAssessmentOptions = ({ queryClient }: MutationServiceParams) =>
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
