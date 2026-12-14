import { deserialize } from "serializr";
import { generatePath } from "react-router-dom";
import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { queryClient } from "@src/config/queryClient";
import { axiosInstance } from "@src/interceptor/interceptor";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  CaseQueryParams,
  RequestStatementInput,
} from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import { EvidenceRequest } from "@src/models/evidence-request.model";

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
          await axiosInstance.get<{ requests: EvidenceRequest[] }>(
            generatePath(API_ROUTES.GET_EVIDENCE_REQUESTS, {
              caseId: encodeURIComponent(caseId),
            }),
          )
        ).data.requests;
        const result = deserialize(EvidenceRequest, response);
        return result;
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
      await axiosInstance.post<EvidenceRequest>(
        generatePath(API_ROUTES.GET_EVIDENCE_REQUESTS, {
          caseId: encodeURIComponent(caseId),
        }),
        { statementId },
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    const result = deserialize(EvidenceRequest, response);
    return result;
  };
  const requestStatementOptions = () =>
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
