const origin = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
const version = (import.meta.env.VITE_API_VERSION ?? "api").replace(
  /^\/+|\/+$/g,
  "",
);

export const API_ROUTES = {
  BASE_URL: version ? `${origin}/${version}` : origin,
  CASES_ASSESSMENTS: "/cases/:caseId/assessments",
  GET_BORROWERS: "/borrowers",
  GET_BORROWER: "/borrowers/:id",
  POLICIES: "/policies",
  DOCUMENT_UPLOAD: "/documents/:type",
  COMPLETE_DOCUMENT_UPLOAD: "/documents/:type/:documentId/complete",
  GET_EVIDENCE_REQUESTS: "/cases/:caseId/evidence-requests",
  GET_INVESTIGATION_CAPABILITIES: "/investigations/capabilities",
  GET_LATEST_INVESTIGATION: "/cases/:caseId/investigations",
  GET_INVESTIGATION: "/cases/:caseId/investigations/:runId",
  RETRY_INVESTIGATION: "/cases/:caseId/investigations/:runId/retry",
  GET_STATEMENT_DOCUMENTS:
    "/cases/:caseId/evidence-requests/:requestId/documents",
  GET_STATEMENT_SOURCE: "/cases/:caseId/documents/:documentId/content",
  GET_STATEMENT_EXTRACTIONS: "/cases/:caseId/documents/:documentId/extractions",
  GET_STATEMENT_VERIFICATIONS:
    "/cases/:caseId/documents/:documentId/verifications",
  GET_PORTFOLIO: "/portfolio",
  GET_REVIEW_QUEUE: "/review-queue",
  GET_POLICY_CONFIGURATION: "/policies/configuration",
  GET_ACTIVITY: "/cases/:caseId/activity",
  ACTIVITY: "/activity",
  GET_ACTIVITY_RECORD: "/cases/:caseId/assessments/:recordId",
  CASES_INVESTIGATION_EVENTS:
    "/cases/:caseId/investigation-events/:eventSequence",
} as const;
