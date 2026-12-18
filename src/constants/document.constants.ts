export enum DocumentType {
  POLICY = "policy",
}

export const MAX_POLICY_FILE_SIZE = 20 * 1024 * 1024;

export const DOCUMENT_UPLOAD_MESSAGES = {
  INVALID_FILE: "Choose a PDF no larger than 20 MiB.",
  SECURE_CONTEXT_REQUIRED: "Uploads require HTTPS or localhost.",
  S3_UPLOAD_FAILED: "The file could not be uploaded to S3. Please try again.",
  UPLOAD_COMPLETE: "Policy uploaded and awaiting processing.",
} as const;
