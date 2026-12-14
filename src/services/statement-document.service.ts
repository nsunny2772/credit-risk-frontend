import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  StatementDocument,
  StatementDocumentsQueryParams,
  StatementQueryParams,
  UploadStatementInput,
  MutationServiceParams,
} from "@src/types/legacy-services.types";

export const statementDocumentService = () => {
  const documentPath = (caseId: string, requestId: string) =>
    `/api/cases/${encodeURIComponent(caseId)}/evidence-requests/${encodeURIComponent(requestId)}/documents`;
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
          await http.get<{ documents: StatementDocument[] }>(
            documentPath(caseId, requestId),
          )
        ).data.documents;
        return response;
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
          await http.get<Blob>(
            `/api/cases/${encodeURIComponent(caseId)}/documents/${encodeURIComponent(documentId!)}/content`,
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
      await http.post<StatementDocument>(
        documentPath(caseId, requestId),
        file,
        {
          headers: {
            "Content-Type": "image/png",
            "Idempotency-Key": requestKey,
          },
        },
      )
    ).data;
    return response;
  };
  const uploadStatementOptions = ({ queryClient }: MutationServiceParams) =>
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
