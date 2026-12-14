import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  EvidenceRequest,
  CaseQueryParams,
  RequestStatementInput,
  MutationServiceParams,
} from "@src/types/legacy-services.types";

export const evidenceRequestService = () => {
  const getEvidenceRequests = (params: CaseQueryParams = {}) => {
    const { caseId } = params;
    return queryOptions({
      queryKey: [QueryKey.EVIDENCE_REQUESTS, caseId],
      queryFn: async () => {
        if (!caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await (
          await http.get<{ requests: EvidenceRequest[] }>(
            `/api/cases/${encodeURIComponent(caseId)}/evidence-requests`,
          )
        ).data.requests;
        return response;
      },
      retry: false,
      enabled: Boolean(caseId),
    });
  };
  const requestStatement = async ({
    caseId,
    statementId,
    requestKey,
  }: RequestStatementInput) => {
    const response = (
      await http.post<EvidenceRequest>(
        `/api/cases/${encodeURIComponent(caseId)}/evidence-requests`,
        { statementId },
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    return response;
  };
  const requestStatementOptions = ({ queryClient }: MutationServiceParams) =>
    mutationOptions({
      mutationFn: requestStatement,
      retry: false,
      onSuccess: async (_result, variables) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [QueryKey.REVIEW_QUEUE] }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.PORTFOLIO] }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.ACTIVITY] }),
        ]);
        await queryClient.invalidateQueries({
          queryKey: [QueryKey.EVIDENCE_REQUESTS, variables.caseId],
        });
      },
    });
  return { getEvidenceRequests, requestStatement, requestStatementOptions };
};
export type { EvidenceRequest } from "@src/types/legacy-services.types";
