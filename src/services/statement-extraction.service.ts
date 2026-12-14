import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import type {
  StatementExtraction,
  StatementVerification,
} from "@src/models/statement-extraction.model";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  StatementQueryParams,
  ExtractStatementInput,
  MutationServiceParams,
  VerifyStatementInput,
} from "@src/types/legacy-services.types";

export const statementExtractionService = () => {
  const path = (caseId: string, documentId: string) =>
    `/api/cases/${encodeURIComponent(caseId)}/documents/${encodeURIComponent(documentId)}`;
  const getStatementExtractions = (params: StatementQueryParams = {}) => {
    const { caseId, documentId } = params;
    return queryOptions({
      queryKey: [QueryKey.STATEMENT_EXTRACTIONS, caseId, documentId],
      queryFn: async () => {
        if (!documentId || !caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await (
          await http.get<{ extractions: StatementExtraction[] }>(
            `${path(caseId, documentId)}/extractions`,
          )
        ).data.extractions;
        return response;
      },
      refetchInterval: (query) =>
        query.state.data?.some((row) => row.status === "running")
          ? 2000
          : false,
      retry: false,
      enabled: Boolean(documentId) && Boolean(caseId),
    });
  };
  const extractStatement = async ({
    caseId,
    documentId,
    requestKey,
  }: ExtractStatementInput) => {
    const response = (
      await http.post<StatementExtraction>(
        `${path(caseId, documentId)}/extractions`,
        {},
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    return response;
  };
  const extractStatementOptions = ({ queryClient }: MutationServiceParams) =>
    mutationOptions({
      mutationFn: extractStatement,
      retry: false,
      onSuccess: async (_data, variables) => {
        await queryClient.invalidateQueries({
          queryKey: [
            QueryKey.STATEMENT_EXTRACTIONS,
            variables.caseId,
            variables.documentId,
          ],
        });
      },
    });
  const getStatementVerifications = (params: StatementQueryParams = {}) => {
    const { caseId, documentId } = params;
    return queryOptions({
      queryKey: [QueryKey.STATEMENT_VERIFICATIONS, caseId, documentId],
      queryFn: async () => {
        if (!documentId || !caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await (
          await http.get<{ verifications: StatementVerification[] }>(
            `${path(caseId, documentId)}/verifications`,
          )
        ).data.verifications;
        return response;
      },
      retry: false,
      enabled: Boolean(documentId) && Boolean(caseId),
    });
  };
  const verifyStatement = async ({
    caseId,
    documentId,
    extractionId,
    values,
    requestKey,
  }: VerifyStatementInput) => {
    const response = (
      await http.post<StatementVerification>(
        `${path(caseId, documentId)}/verifications`,
        { extractionId, ...values, confirmed: true },
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    return response;
  };
  const verifyStatementOptions = ({ queryClient }: MutationServiceParams) =>
    mutationOptions({
      mutationFn: verifyStatement,
      retry: false,
      onSuccess: async (_data, variables) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [QueryKey.REVIEW_QUEUE] }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.PORTFOLIO] }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.ACTIVITY] }),
          queryClient.invalidateQueries({
            queryKey: [
              QueryKey.STATEMENT_VERIFICATIONS,
              variables.caseId,
              variables.documentId,
            ],
          }),
          queryClient.invalidateQueries({
            queryKey: [QueryKey.EVIDENCE_REQUESTS, variables.caseId],
          }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.BORROWER] }),
        ]);
      },
    });
  return {
    getStatementExtractions,
    extractStatement,
    extractStatementOptions,
    getStatementVerifications,
    verifyStatement,
    verifyStatementOptions,
  };
};
