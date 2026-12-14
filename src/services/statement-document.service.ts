import { deserialize } from "serializr";
import { generatePath } from "react-router-dom";
import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { queryClient } from "@src/config/queryClient";
import { axiosInstance } from "@src/interceptor/interceptor";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  StatementDocumentsQueryParams,
  StatementQueryParams,
  UploadStatementInput,
} from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import { StatementDocument } from "@src/models/statement-document.model";

export const statementDocumentService = () => {
  const getStatementDocuments = (
    params: StatementDocumentsQueryParams = {},
  ) => {
    const { caseId, requestId, enabled = true } = params;
    return queryOptions({
      queryKey: [QueryKey.STATEMENT_DOCUMENTS, caseId, requestId],
      queryFn: async () => {
        if (!requestId || !caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await (
          await axiosInstance.get<{ documents: StatementDocument[] }>(
            generatePath(API_ROUTES.GET_STATEMENT_DOCUMENTS, {
              caseId: encodeURIComponent(caseId),
              requestId: encodeURIComponent(requestId),
            }),
          )
        ).data.documents;
        const result = deserialize(StatementDocument, response);
        return result;
      },
      enabled,
      retry: false,
    });
  };
  const getStatementSource = (params: StatementQueryParams = {}) => {
    const { caseId, documentId } = params;
    return queryOptions({
      queryKey: [QueryKey.STATEMENT_SOURCE, caseId, documentId],
      queryFn: async ({ signal }) => {
        if (!documentId || !caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await (
          await axiosInstance.get<Blob>(
            generatePath(API_ROUTES.GET_STATEMENT_SOURCE, {
              caseId: encodeURIComponent(caseId),
              documentId: encodeURIComponent(documentId!),
            }),
            { responseType: "blob", signal },
          )
        ).data;
        return response;
      },
      enabled: Boolean(documentId),
      retry: false,
      gcTime: 0,
    });
  };
  const uploadStatement = async ({
    caseId,
    requestId,
    file,
    requestKey,
  }: UploadStatementInput) => {
    const response = (
      await axiosInstance.post<StatementDocument>(
        generatePath(API_ROUTES.GET_STATEMENT_DOCUMENTS, {
          caseId: encodeURIComponent(caseId),
          requestId: encodeURIComponent(requestId),
        }),
        file,
        {
          headers: {
            "Content-Type": "image/png",
            "Idempotency-Key": requestKey,
          },
        },
      )
    ).data;
    const result = deserialize(StatementDocument, response);
    return result;
  };
  const uploadStatementOptions = () =>
    mutationOptions({
      mutationFn: uploadStatement,
      retry: false,
      onSuccess: async (_data, variables) => {
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: [QueryKey.REVIEW_QUEUE] }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.ACTIVITY] }),
          queryClient.invalidateQueries({
            queryKey: [
              QueryKey.STATEMENT_DOCUMENTS,
              variables.caseId,
              variables.requestId,
            ],
          }),
          queryClient.invalidateQueries({ queryKey: [QueryKey.BORROWER] }),
        ]);
      },
    });
  return {
    getStatementDocuments,
    getStatementSource,
    uploadStatement,
    uploadStatementOptions,
  };
};
export type { StatementDocument } from "@src/types/legacy-services.types";
