export interface DocumentUploadMetadata {
  originalName: string;
  fileSize: number;
  sha256: string;
}

export interface DocumentUploadUrl {
  documentId: string;
  policyId: string;
  uploadUrl: string;
  expiresInSeconds: number;
  headers: Record<string, string>;
}

export interface CompletedDocumentUpload {
  documentId: string;
  policyId: string;
  uploadedAt: string;
  processStatus: string;
}
