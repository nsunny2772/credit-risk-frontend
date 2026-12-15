const origin = (import.meta.env.VITE_API_BASE_URL ?? "").replace(/\/+$/, "");
const version = (import.meta.env.VITE_API_VERSION ?? "api").replace(
  /^\/+|\/+$/g,
  "",
);

export const API_ROUTES = {
  API_VERSION: version,
  ORIGIN_URL: origin,
  BASE_URL: version ? `${origin}/${version}` : origin,
  GET_WORKSPACE: "/workbench/workspace",
  GET_DOCUMENT_STATUS:
    "/workbench/organizations/:organizationId/documents/:documentId/status",
  GET_DOCUMENT_EVENTS:
    "/workbench/organizations/:organizationId/documents/:documentId/events",
  GET_APPLICATIONS: "/workbench/organizations/:organizationId/applications",
  GET_APPLICATION:
    "/workbench/organizations/:organizationId/applications/:applicationId",
  GET_DOCUMENTS: "/workbench/organizations/:organizationId/documents",
  GET_CAPABILITIES:
    "/workbench/organizations/:organizationId/documents/capabilities",
  UPLOAD_POLICY:
    "/workbench/organizations/:organizationId/documents/:documentId/complete",
  REMOVE_POLICY: "/workbench/organizations/:organizationId/documents/:id",
  GET_POLICY_METADATA:
    "/workbench/organizations/:organizationId/documents/:id/metadata",
  RETRY_POLICY_INDEXING:
    "/workbench/organizations/:organizationId/documents/:id/embeddings",
  RETRY_POLICY_PROCESSING:
    "/workbench/organizations/:organizationId/documents/:id/complete",
  RETRY_POLICY_METADATA:
    "/workbench/organizations/:organizationId/documents/:id/metadata/retry",
  REVIEW_POLICY_METADATA:
    "/workbench/organizations/:organizationId/documents/:id/metadata/review",
  GET_DOCUMENT_DOWNLOAD:
    "/workbench/organizations/:organizationId/documents/:id/download",
  GET_EXTRACTION:
    "/workbench/organizations/:organizationId/documents/:id/extraction",
  GET_METRICS:
    "/workbench/organizations/:organizationId/applications/:applicationId/metrics",
  START_BORROWER_EXTRACTION:
    "/workbench/organizations/:organizationId/documents/:id/borrower-extraction",
  GET_ASSESSMENT_DETAIL:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId",
  GET_QUEUE_ACTIVITY:
    "/workbench/organizations/:organizationId/operations/jobs",
  GET_DEPENDENCY_STATUS: "/health/dependencies",
  GET_ASSESSMENTS:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments",
  RETRY_AGENT:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/retry",
  GET_REVIEW:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/review",
  GET_REVIEW_EVENTS:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/review/events",
  REVIEW_ACTION:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/review/actions",
  GET_REPORTS:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/reports",
  GET_REPORT_DOWNLOAD:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/reports/:reportId/download",
  RETRIEVE: "/workbench/organizations/:organizationId/policies/retrieve",
  ANSWER: "/workbench/organizations/:organizationId/policies/answer",
  GET_RULE_SETS:
    "/workbench/organizations/:organizationId/policy-versions/:policyVersionId/rule-sets",
  GET_POLICY_DETAILS:
    "/workbench/organizations/:organizationId/policy-versions/:policyVersionId",
  TRANSITION_POLICY:
    "/workbench/organizations/:organizationId/policy-versions/:policyVersionId/transition",
  TRANSITION_RULE_SET:
    "/workbench/organizations/:organizationId/policy-versions/:policyVersionId/rule-sets/:ruleSetId/transition",
  EVALUATE_RULES:
    "/workbench/organizations/:organizationId/applications/:applicationId/assessments/:assessmentId/rule-evaluations",
  CASES_ASSESSMENTS: "/cases/:caseId/assessments",
  GET_BORROWERS: "/borrowers",
  GET_BORROWER: "/borrowers/:id",
  POLICIES: "/policies",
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
