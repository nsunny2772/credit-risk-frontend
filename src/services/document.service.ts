import { deserialize } from "serializr";
import { mutationOptions, queryOptions } from "@tanstack/react-query";
import { generatePath } from "react-router-dom";

import { API_ROUTES } from "@src/constants/apiRoutes";
import {
  DOCUMENT_UPLOAD_MESSAGES,
  DocumentType,
  MAX_POLICY_FILE_SIZE,
} from "@src/constants/document.constants";
import { queryClient } from "@src/config/queryClient";
import { QueryKey } from "@src/constants/queryKeys";
import { PolicyDocument } from "@src/models/policy-document.model";
import { axiosInstance } from "@src/interceptor/interceptor";
import type {
  CompletedDocumentUpload,
  DocumentUploadMetadata,
  DocumentUploadUrl,
} from "@src/types/document.types";

export const documentService = () => {
  const getPolicyDocuments = () =>
    queryOptions({
      queryKey: [QueryKey.POLICY_DOCUMENTS],
      queryFn: async ({ signal }) => {
        const { data } = await axiosInstance.get<{
          documents: PolicyDocument[];
        }>(
          generatePath(API_ROUTES.DOCUMENT_UPLOAD, {
            type: DocumentType.POLICY,
          }),
          { signal },
        );
        const result = deserialize(PolicyDocument, data.documents);
        return result;
      },
    });
  const uploadDocument = async (file: File) => {
    if (
      !file.name.toLowerCase().endsWith(".pdf") ||
      !file.size ||
      file.size > MAX_POLICY_FILE_SIZE
    )
      throw new Error(DOCUMENT_UPLOAD_MESSAGES.INVALID_FILE);
    if (!globalThis.crypto?.subtle)
      throw new Error(DOCUMENT_UPLOAD_MESSAGES.SECURE_CONTEXT_REQUIRED);

    const digest = await crypto.subtle.digest(
      "SHA-256",
      await file.arrayBuffer(),
    );
    const sha256 = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const metadata: DocumentUploadMetadata = {
      originalName: file.name,
      fileSize: file.size,
      sha256,
    };
    const { data } = await axiosInstance.post<DocumentUploadUrl>(
      generatePath(API_ROUTES.DOCUMENT_UPLOAD, { type: DocumentType.POLICY }),
      metadata,
    );
    let upload: Response;
    try {
      upload = await fetch(data.uploadUrl, {
        method: "PUT",
        headers: data.headers,
        body: file,
        credentials: "omit",
      });
    } catch {
      throw new Error(DOCUMENT_UPLOAD_MESSAGES.S3_UPLOAD_FAILED);
    }
    if (!upload.ok) throw new Error(DOCUMENT_UPLOAD_MESSAGES.S3_UPLOAD_FAILED);

    const completion = await axiosInstance.post<CompletedDocumentUpload>(
      generatePath(API_ROUTES.COMPLETE_DOCUMENT_UPLOAD, {
        type: DocumentType.POLICY,
        documentId: data.documentId,
      }),
    );
    return completion.data;
  };

  const uploadDocumentOptions = () =>
    mutationOptions({
      mutationFn: uploadDocument,
      retry: false,
      onSuccess: async () => {
        await queryClient.invalidateQueries({
          queryKey: [QueryKey.POLICY_DOCUMENTS],
        });
      },
    });

  return { getPolicyDocuments, uploadDocument, uploadDocumentOptions };
};
