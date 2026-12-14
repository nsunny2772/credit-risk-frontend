import { deserialize } from "serializr";
import { generatePath } from "react-router-dom";
import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { queryClient } from "@src/config/queryClient";
import { axiosInstance } from "@src/interceptor/interceptor";

import { QueryKey } from "@src/constants/queryKeys";
import type {
  StatementQueryParams,
  ExtractStatementInput,
  VerifyStatementInput,
} from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import {
  StatementExtraction,
  StatementVerification,
} from "@src/models/statement-extraction.model";

export const statementExtractionService = () => {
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
          await axiosInstance.get<{ extractions: StatementExtraction[] }>(
            generatePath(API_ROUTES.GET_STATEMENT_EXTRACTIONS, {
              caseId: encodeURIComponent(caseId),
              documentId: encodeURIComponent(documentId),
            }),
          )
        ).data.extractions;
        const result = deserialize(StatementExtraction, response);
        return result;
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
      await axiosInstance.post<StatementExtraction>(
        generatePath(API_ROUTES.GET_STATEMENT_EXTRACTIONS, {
          caseId: encodeURIComponent(caseId),
          documentId: encodeURIComponent(documentId),
        }),
        {},
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    const result = deserialize(StatementExtraction, response);
    return result;
  };
  const extractStatementOptions = () =>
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
          await axiosInstance.get<{ verifications: StatementVerification[] }>(
            generatePath(API_ROUTES.GET_STATEMENT_VERIFICATIONS, {
              caseId: encodeURIComponent(caseId),
              documentId: encodeURIComponent(documentId),
            }),
          )
        ).data.verifications;
        const result = deserialize(StatementVerification, response);
        return result;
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
      await axiosInstance.post<StatementVerification>(
        generatePath(API_ROUTES.GET_STATEMENT_VERIFICATIONS, {
          caseId: encodeURIComponent(caseId),
          documentId: encodeURIComponent(documentId),
        }),
        { extractionId, ...values, confirmed: true },
        { headers: { "Idempotency-Key": requestKey } },
      )
    ).data;
    const result = deserialize(StatementVerification, response);
    return result;
  };
  const verifyStatementOptions = () =>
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
