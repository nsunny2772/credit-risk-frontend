import { queryOptions } from "@tanstack/react-query";

import { underwritingHttp } from "@src/interceptor/interceptor";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  UploadedDocument,
  LegacyOrganizationSelection,
  LegacyDocumentsQueryParams,
  LegacyDocumentReservation,
  LegacyDocumentUpload,
  LegacyDocumentSelection,
} from "@src/types/legacy-services.types";

export const documentUploadService = () => {
  const getCapabilities = (params: LegacyOrganizationSelection = {}) => {
    const { subject, organizationId } = params;
    return queryOptions({
      retry: false,
      queryKey: [
        QueryKey.UNDERWRITING,
        subject,
        organizationId,
        QueryKey.DOCUMENT_CAPABILITIES,
      ],
      enabled: Boolean(organizationId),
      queryFn: async () => {
        if (!organizationId)
          throw new Error("Select the required document or organization");
        const result = (
          await underwritingHttp.get<{
            storage: "configured" | "not_configured";
            maxBytes: number;
            policyFormats: string[];
            borrowerFormats: string[];
          }>(`/organizations/${organizationId}/documents/capabilities`)
        ).data;
        return result;
      },
    });
  };
  const getDocuments = (params: LegacyDocumentsQueryParams = {}) => {
    const { subject, organizationId, kind, applicationId, after } = params;
    return queryOptions({
      retry: false,
      queryKey: [
        QueryKey.UNDERWRITING,
        subject,
        organizationId,
        QueryKey.DOCUMENTS,
        kind,
        applicationId,
        after,
      ],
      enabled: Boolean(organizationId) && Boolean(kind),
      queryFn: async () => {
        if (!organizationId || !kind)
          throw new Error("Select the required document or organization");
        const result = (
          await underwritingHttp.get<{
            documents: UploadedDocument[];
            nextCursor: string | null;
          }>(`/organizations/${organizationId}/documents`, {
            params: { kind, applicationId, after },
          })
        ).data;
        return result;
      },
    });
  };
  const reserveDocument = async (params: LegacyDocumentReservation) => {
    const { organizationId, input, requestKey: key } = params;
    const result = (
      await underwritingHttp.post<UploadedDocument>(
        `/organizations/${organizationId}/documents`,
        input,
        { headers: { "Idempotency-Key": key } },
      )
    ).data;
    return result;
  };
  const uploadDocument = async (params: LegacyDocumentUpload) => {
    const { organizationId, id, file, onProgress } = params;
    const result = (
      await underwritingHttp.put<UploadedDocument>(
        `/organizations/${organizationId}/documents/${id}/content`,
        file,
        {
          headers: { "Content-Type": "application/octet-stream" },
          timeout: 120000,
          onUploadProgress: (event) => {
            if (event.total)
              onProgress(
                Math.min(99, Math.round((event.loaded / event.total) * 100)),
              );
          },
        },
      )
    ).data;
    return result;
  };
  const getDocumentDownload = (params: Partial<LegacyDocumentSelection> = {}) =>
    queryOptions({
      queryKey: [
        QueryKey.UNDERWRITING,
        QueryKey.DOCUMENT_DOWNLOAD,
        params.organizationId,
        params.id,
      ],
      retry: false,
      gcTime: 0,
      staleTime: 0,
      queryFn: async () => {
        const { organizationId, id } = params;
        if (!organizationId || !id)
          throw new Error("Select a document to download");
        const result = (
          await underwritingHttp.get<{ url: string; expiresAt: string }>(
            `/organizations/${organizationId}/documents/${id}/download`,
          )
        ).data;
        return result;
      },
    });

  return {
    getCapabilities,
    getDocuments,
    reserveDocument,
    uploadDocument,
    getDocumentDownload,
  };
};
export type {
  UploadedDocument,
  NewDocument,
} from "@src/types/legacy-services.types";
