import { queryOptions } from "@tanstack/react-query";
import axios, { type AxiosRequestConfig } from "axios";

import {
  POLICY_PROCESSING_ACTIVE,
  POLICY_REFRESH_INTERVAL_MS,
  POLICY_REFRESH_LIMIT,
} from "@src/constants/workbench.constants";
import { QueryKey } from "@src/constants/queryKeys";
import { http, storageHttp } from "@src/interceptor/interceptor";
import type { PolicyDetails } from "@src/types/policy-governance.types";
import type {
  PolicyMetadataResponse,
  MetadataReviewRequest,
} from "@src/types/policy-metadata.types";
import type {
  QueueActivity,
  QueueStateInput,
  DependencyStatus,
} from "@src/types/operations-ui.types";
import { statementSourceSchema } from "@src/models/statement-source.model";
import type {
  BorrowerExtraction,
  StatementSourceInput,
} from "@src/types/financial-verification.types";
import type {
  ExtractionPage,
  PolicyExtractionSelection,
  MetricCalculationResult,
  MetricCalculationSelection,
  ReviewHistorySelection,
  ReportCreation,
  RuleSetCreation,
  PolicyTransition,
  RuleSetTransition,
  PolicyVersionRecord,
  ApplicationRecord,
  ApplicationCreate,
  ApplicationSelection,
  Selection,
  CursorInput,
  DocumentRecord,
  DocumentListInput,
  PolicyUpload,
  AssessmentRecord,
  AssessmentSelection,
  AssessmentStart,
  AssessmentRetry,
  MetricRun,
  ReviewBundle,
  ReviewActionInput,
  ReviewEvent,
  ReportRecord,
  ReportSelection,
  RequestIdentity,
  Download,
  PolicyQuery,
  PolicyAnswer,
  PolicyPassage,
  PolicySelection,
  RuleSet,
} from "@src/types/credit-workbench.types";

const workspaceId = (import.meta.env.VITE_WORKSPACE_ID ?? "").trim();
export const workbenchPreview =
  import.meta.env.VITE_WORKBENCH_PREVIEW === "true";
let workspace: Promise<string> | undefined;
const root = async () => {
  if (workbenchPreview) throw new Error("Preview mode does not save changes");
  let id = workspaceId;
  if (!id) {
    workspace ??= request<{ workspaceId: string; authentication: string }>({
      url: "/workspace",
    })
      .then((result) => {
        if (
          result.authentication !== "local_operator" ||
          !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(
            result.workspaceId,
          )
        )
          throw new Error("The backend did not return a local workspace");
        return result.workspaceId;
      })
      .catch((error) => {
        workspace = undefined;
        throw error;
      });
    id = await workspace;
  }
  if (
    !/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(id)
  )
    throw new Error("The workspace identifier is invalid");
  return `/organizations/${encodeURIComponent(id)}`;
};
const request = async <T>(options: AxiosRequestConfig) => {
  const response = await http.request<T>({
    ...options,
    timeout: 20000,
    url: `/api/underwriting${options.url}`,
  });
  return response.data;
};
const appPath = async ({ applicationId }: ApplicationSelection) => {
  const response = `${await root()}/applications/${encodeURIComponent(applicationId)}`;
  return response;
};
const assessmentPath = async (input: AssessmentSelection) => {
  const response = `${await appPath(input)}/assessments/${encodeURIComponent(input.assessmentId)}`;
  return response;
};
const keyHeaders = ({ requestKey }: RequestIdentity) => ({
  "Idempotency-Key": requestKey,
});
export const creditWorkbenchService = () => {
  const getApplications = (params: Partial<CursorInput> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.APPLICATIONS, params.after],
      enabled: !workbenchPreview,
      queryFn: async ({ signal }) => {
        const { after } = params;

        const result = await request<{
          applications: ApplicationRecord[];
          nextCursor: string | null;
        }>({
          signal,
          url: `${await root()}/applications`,
          params: { after },
        });
        return result;
      },
    });
  const createApplication = async ({
    input,
    requestKey,
  }: ApplicationCreate) => {
    const result = await request<ApplicationRecord>({
      method: "POST",
      url: `${await root()}/applications`,
      data: input,
      headers: keyHeaders({ requestKey }),
    });
    return result;
  };
  const getApplication = (params: Partial<ApplicationSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.APPLICATION,
        params.applicationId,
      ],
      enabled: !workbenchPreview && Boolean(params.applicationId),
      queryFn: async ({ signal }) => {
        const { applicationId } = params;
        if (!applicationId)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<{ application: ApplicationRecord }>({
          signal,
          url: await appPath({ applicationId }),
        });
        return result.application;
      },
    });
  const getDocuments = (params: Partial<DocumentListInput> = {}) =>
    queryOptions({
      retry: false,
      queryKey:
        params.type === "policy"
          ? [QueryKey.WORKBENCH, QueryKey.POLICIES, params.after]
          : [
              QueryKey.WORKBENCH,
              QueryKey.EVIDENCE,
              params.applicationId,
              params.after,
            ],
      enabled: !workbenchPreview && Boolean(params.type),
      queryFn: async ({ signal }) => {
        const { type } = params;
        if (!type)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, type };

        const result = await request<{
          attachments: DocumentRecord[];
          nextCursor: string | null;
        }>({
          signal,
          url: `${await root()}/documents`,
          params: input,
        });
        return result;
      },
      refetchInterval: (query) =>
        params.type === "policy" &&
        !query.state.error &&
        query.state.dataUpdateCount < POLICY_REFRESH_LIMIT &&
        query.state.data?.attachments.some(
          (row) =>
            POLICY_PROCESSING_ACTIVE.includes(row.processingStatus) ||
            (row.uploadFirst &&
              ["PENDING", "PROCESSING"].includes(
                row.metadataStatus ?? "PENDING",
              )),
        )
          ? POLICY_REFRESH_INTERVAL_MS
          : false,
    });
  const getCapabilities = () =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.CAPABILITIES],
      enabled: !workbenchPreview,
      queryFn: async ({ signal }) => {
        const result = await request<{
          storage: string;
          maxBytes: number;
          borrowerFormats: string[];
        }>({
          signal,
          url: `${await root()}/documents/capabilities`,
        });
        return result;
      },
    });
  const uploadPolicy = async ({
    file,
    requestKey,
    onProgress,
  }: PolicyUpload) => {
    if (
      !file.size ||
      file.size > 20 * 1024 * 1024 ||
      !file.name.toLowerCase().endsWith(".pdf")
    )
      throw new Error("Choose a nonempty PDF up to 20 MB");
    const digest = await crypto.subtle.digest(
      "SHA-256",
      await file.arrayBuffer(),
    );
    const sha256 = Array.from(new Uint8Array(digest), (byte) =>
      byte.toString(16).padStart(2, "0"),
    ).join("");
    const document = await request<
      DocumentRecord & {
        upload: { url: string; headers: Record<string, string> } | null;
      }
    >({
      method: "POST",
      url: `${await root()}/documents`,
      headers: keyHeaders({ requestKey }),
      data: {
        type: "policy",
        documentType: "policy",
        fileName: file.name,
        mediaType: "application/pdf",
        byteSize: file.size,
        sha256,
      },
    });
    let completed = document;
    if (document.upload) {
      await storageHttp.put(document.upload.url, file, {
        headers: document.upload.headers,
        timeout: 120000,
        onUploadProgress: (event) => {
          if (event.total)
            onProgress?.(Math.round((event.loaded / event.total) * 95));
        },
      });
      completed = await request<typeof document>({
        method: "POST",
        url: `${await root()}/documents/${document.id}/complete`,
      });
    }
    onProgress?.(100);
    return completed;
  };
  const removePolicy = async ({ id }: Selection) => {
    const result = await request<{ deleted: boolean }>({
      method: "DELETE",
      url: `${await root()}/documents/${encodeURIComponent(id)}`,
    });
    return result;
  };
  const getPolicyMetadata = (params: Partial<Selection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.METADATA, params.id],
      enabled: !workbenchPreview && Boolean(params.id),
      queryFn: async ({ signal }) => {
        const { id } = params;
        if (!id)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<PolicyMetadataResponse>({
          signal,
          url: `${await root()}/documents/${encodeURIComponent(id)}/metadata`,
        });
        return result;
      },
      refetchInterval: (query) =>
        query.state.dataUpdateCount < 120 &&
        (!query.state.data?.metadata ||
          ["PENDING", "PROCESSING"].includes(query.state.data.metadata.status))
          ? 5000
          : false,
    });
  const retryPolicyIndexing = async ({
    id,
    chunkRunId,
  }: Selection & { chunkRunId: string }) => {
    const result = await request({
      method: "POST",
      url: `${await root()}/documents/${encodeURIComponent(id)}/embeddings`,
      data: { chunkRunId },
    });
    return result;
  };
  const retryPolicyProcessing = async ({ id }: Selection) => {
    const result = await request({
      method: "POST",
      url: `${await root()}/documents/${encodeURIComponent(id)}/complete`,
      data: {},
    });
    return result;
  };
  const retryPolicyMetadata = async ({ id }: Selection) => {
    const result = await request<{ queued: boolean }>({
      method: "POST",
      url: `${await root()}/documents/${encodeURIComponent(id)}/metadata/retry`,
      data: {},
    });
    return result;
  };
  const reviewPolicyMetadata = async ({
    id,
    ...input
  }: MetadataReviewRequest) => {
    const result = await request<{
      metadata: PolicyMetadataResponse["metadata"];
    }>({
      method: "POST",
      url: `${await root()}/documents/${encodeURIComponent(id)}/metadata/review`,
      data: input,
    });
    return result;
  };
  const getDocumentDownload = (params: Partial<Selection> = {}) =>
    queryOptions({
      queryKey: [QueryKey.WORKBENCH, QueryKey.DOCUMENT_DOWNLOAD, params.id],
      retry: false,
      gcTime: 0,
      staleTime: 0,
      enabled: !workbenchPreview && Boolean(params.id),
      queryFn: async ({ signal }) => {
        const { id } = params;
        if (!id) throw new Error("Select the document to download");
        const result = await request<Download>({
          signal,
          url: `${await root()}/documents/${encodeURIComponent(id)}/download`,
        });
        return result;
      },
    });
  const getDocumentPreview = (params: Partial<Selection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.POLICY_PDF, params.id],
      enabled: !workbenchPreview && Boolean(params.id),
      queryFn: async ({ signal }) => {
        const { id } = params;
        if (!id)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<Download>({
          signal,
          url: `${await root()}/documents/${encodeURIComponent(id)}/download`,
          params: { view: "inline" },
        });
        return result;
      },
      staleTime: 30000,
      gcTime: 60000,
    });
  const getExtraction = (params: Partial<PolicyExtractionSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.EXTRACTION,
        params.id,
        params.page ?? 1,
      ],
      enabled: !workbenchPreview && Boolean(params.id),
      queryFn: async ({ signal }) => {
        const { id, page = 1 } = params;
        if (!id)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<ExtractionPage>({
          signal,
          url: `${await root()}/documents/${encodeURIComponent(id)}/extraction`,
          params: { page },
        });
        return result;
      },
    });
  const getEmbeddings = (params: Partial<Selection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.POLICY_EMBEDDINGS, params.id],
      enabled: !workbenchPreview && Boolean(params.id),
      queryFn: async ({ signal }) => {
        const { id } = params;
        if (!id)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<{
          runs: {
            id: string;
            chunkRunId?: string;
            status: string;
            errorCode: string | null;
          }[];
        }>({
          signal,
          url: `${await root()}/documents/${encodeURIComponent(id)}/embeddings`,
        });
        return result;
      },
      refetchInterval: (query) =>
        !query.state.error &&
        query.state.dataUpdateCount < POLICY_REFRESH_LIMIT &&
        (!query.state.data?.runs.length ||
          query.state.data.runs.some((run) =>
            ["PENDING", "EMBEDDING"].includes(run.status),
          ))
          ? POLICY_REFRESH_INTERVAL_MS
          : false,
    });
  const getMetrics = (params: Partial<ApplicationSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.METRICS, params.applicationId],
      enabled: !workbenchPreview && Boolean(params.applicationId),
      queryFn: async ({ signal }) => {
        const { applicationId } = params;
        if (!applicationId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, applicationId };

        const result = await request<{ runs: MetricRun[] }>({
          signal,
          url: `${await appPath(input)}/metrics`,
        });
        return result.runs;
      },
    });
  const startBorrowerExtraction = async ({ id }: Selection) => {
    const result = await request<{ accepted: boolean; runId: string }>({
      method: "POST",
      url: `${await root()}/documents/${encodeURIComponent(id)}/borrower-extraction`,
      data: {},
    });
    return result;
  };
  const getBorrowerExtractions = (params: Partial<Selection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.BORROWER_EXTRACTIONS, params.id],
      enabled: !workbenchPreview && Boolean(params.id),
      queryFn: async ({ signal }) => {
        const { id } = params;
        if (!id)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<{ extractions: BorrowerExtraction[] }>({
          signal,
          url: `${await root()}/documents/${encodeURIComponent(id)}/borrower-extraction`,
        });
        return result.extractions;
      },
      refetchInterval: (query) =>
        query.state.data?.some((record) =>
          ["PENDING", "PROCESSING"].includes(record.status),
        )
          ? 3000
          : false,
    });
  const getStatementSource = (params: Partial<StatementSourceInput> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.STATEMENT_SOURCE,
        params.documentId,
        params.sourceSha256,
        params.artifact?.sha256,
        params.artifact?.expiresAt,
      ],
      enabled:
        !workbenchPreview &&
        Boolean(params.documentId) &&
        Boolean(params.sourceSha256) &&
        Boolean(params.artifact),
      queryFn: async ({ signal }) => {
        const { documentId, sourceSha256, artifact } = params;
        if (!documentId || !sourceSha256 || !artifact)
          throw new Error(
            "Select the required record before loading its information",
          );

        const address = new URL(artifact.url);
        if (!["http:", "https:"].includes(address.protocol))
          throw new Error("Invalid source download address");
        const response = await storageHttp.get<ArrayBuffer>(address.href, {
          responseType: "arraybuffer",
          timeout: 30000,
          signal,
        });
        if (response.data.byteLength > 10000000)
          throw new Error("The source exceeds the supported size");
        const digest = await crypto.subtle.digest("SHA-256", response.data);
        const hash = Array.from(new Uint8Array(digest), (byte) =>
          byte.toString(16).padStart(2, "0"),
        ).join("");
        if (hash !== artifact.sha256)
          throw new Error(
            "The source checksum does not match; reload the evidence",
          );
        const body: unknown = JSON.parse(
          new TextDecoder().decode(response.data),
        );
        if (!body || typeof body !== "object" || !("document" in body))
          throw new Error("The statement source is unavailable");
        const source = await statementSourceSchema.validate(body.document, {
          strict: true,
        });
        if (
          source.documentId !== documentId ||
          source.sourceSha256 !== sourceSha256
        )
          throw new Error("The statement does not match the selected document");
        return source;
      },
    });
  const calculate = async (input: MetricCalculationSelection) => {
    const result = await request<MetricCalculationResult>({
      method: "POST",
      url: `${await appPath(input)}/metrics`,
      data: input.calculation,
    });
    return result;
  };
  const getAssessmentDetail = (params: Partial<AssessmentSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.ASSESSMENT,
        params.applicationId,
        params.assessmentId,
      ],
      enabled:
        !workbenchPreview &&
        Boolean(params.applicationId) &&
        Boolean(params.assessmentId),
      queryFn: async ({ signal }) => {
        const { applicationId, assessmentId } = params;
        if (!applicationId || !assessmentId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, applicationId, assessmentId };

        const result = await request<AssessmentRecord>({
          signal,
          url: await assessmentPath(input),
        });
        return result;
      },
    });
  const getQueueActivity = (params: Partial<QueueStateInput> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.QUEUE, params.state],
      enabled: !workbenchPreview && Boolean(params.state),
      queryFn: async ({ signal }) => {
        const { state } = params;
        if (!state)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<QueueActivity>({
          signal,
          url: `${await root()}/operations/jobs`,
          params: { state },
        });
        return result;
      },
    });
  const getDependencyStatus = () =>
    queryOptions({
      retry: false,
      queryKey: [QueryKey.WORKBENCH, QueryKey.DEPENDENCIES],
      enabled: !workbenchPreview,
      queryFn: async ({ signal }) => {
        const response = await http.get<DependencyStatus>(
          "/health/dependencies",
          {
            timeout: 15000,
            signal,
            validateStatus: (status) => status === 200 || status === 503,
          },
        );
        return response.data;
      },
    });
  const getAssessments = (params: Partial<ApplicationSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.ASSESSMENTS,
        params.applicationId,
      ],
      enabled: !workbenchPreview && Boolean(params.applicationId),
      queryFn: async ({ signal }) => {
        const { applicationId } = params;
        if (!applicationId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, applicationId };

        const result = await request<{ assessments: AssessmentRecord[] }>({
          signal,
          url: `${await appPath(input)}/assessments`,
        });
        return result.assessments;
      },
      refetchInterval: (query) =>
        query.state.data?.some((record) =>
          ["queued", "running"].includes(record.status),
        )
          ? 3000
          : false,
    });
  const startAssessment = async (input: AssessmentStart) => {
    const result = await request<{ assessmentId: string }>({
      method: "POST",
      url: `${await appPath(input)}/assessments`,
      data: {
        policyVersionId: input.policyVersionId,
        assessmentDate: input.assessmentDate,
      },
      headers: keyHeaders(input),
    });
    return result;
  };
  const retryAgent = async (input: AssessmentRetry) => {
    const result = await request<{ assessmentId: string }>({
      method: "POST",
      url: `${await assessmentPath(input)}/retry`,
      data: { agent: input.agent },
      headers: keyHeaders(input),
    });
    return result;
  };
  const getReview = (params: Partial<AssessmentSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.REVIEW,
        params.applicationId,
        params.assessmentId,
      ],
      enabled:
        !workbenchPreview &&
        Boolean(params.applicationId) &&
        Boolean(params.assessmentId),
      queryFn: async ({ signal }) => {
        const { applicationId, assessmentId } = params;
        if (!applicationId || !assessmentId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, applicationId, assessmentId };

        const result = await request<ReviewBundle>({
          signal,
          url: `${await assessmentPath(input)}/review`,
        });
        return result;
      },
    });
  const getReviewEvents = (params: Partial<ReviewHistorySelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.REVIEW_EVENTS,
        params.assessmentId,
        params.applicationId,
        params.beforeRevision,
      ],
      enabled:
        !workbenchPreview &&
        Boolean(params.applicationId) &&
        Boolean(params.assessmentId),
      queryFn: async ({ signal }) => {
        const { applicationId, assessmentId } = params;
        if (!applicationId || !assessmentId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, applicationId, assessmentId };

        const result = await request<{
          events: ReviewEvent[];
          nextCursor: number | null;
        }>({
          signal,
          url: `${await assessmentPath(input)}/review/events`,
          params: { beforeRevision: input.beforeRevision },
        });
        return result;
      },
    });
  const reviewAction = async (input: ReviewActionInput) => {
    const result = await request<ReviewEvent>({
      method: "POST",
      url: `${await assessmentPath(input)}/review/actions`,
      headers: keyHeaders(input),
      data: {
        action: input.action,
        reason: input.reason,
        expectedRevision: input.expectedRevision,
        acknowledgeLimitations: input.acknowledgeLimitations,
      },
    });
    return result;
  };
  const getReports = (params: Partial<AssessmentSelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.REPORTS,
        params.assessmentId,
        params.applicationId,
      ],
      enabled:
        !workbenchPreview &&
        Boolean(params.applicationId) &&
        Boolean(params.assessmentId),
      queryFn: async ({ signal }) => {
        const { applicationId, assessmentId } = params;
        if (!applicationId || !assessmentId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const input = { ...params, applicationId, assessmentId };

        const result = await request<{ reports: ReportRecord[] }>({
          signal,
          url: `${await assessmentPath(input)}/reports`,
        });
        return result.reports;
      },
    });
  const createReport = async (input: ReportCreation) => {
    const result = await request<ReportRecord>({
      method: "POST",
      url: `${await assessmentPath(input)}/reports`,
      data: {},
      headers: keyHeaders(input),
    });
    return result;
  };
  const getReportDownload = (params: Partial<ReportSelection> = {}) =>
    queryOptions({
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.REPORT_DOWNLOAD,
        params.applicationId,
        params.assessmentId,
        params.reportId,
      ],
      retry: false,
      gcTime: 0,
      staleTime: 0,
      enabled:
        !workbenchPreview &&
        Boolean(params.applicationId) &&
        Boolean(params.assessmentId) &&
        Boolean(params.reportId),
      queryFn: async ({ signal }) => {
        const { applicationId, assessmentId, reportId } = params;
        if (!applicationId || !assessmentId || !reportId)
          throw new Error("Select the document to download");
        const input = { ...params, applicationId, assessmentId, reportId };
        const result = await request<Download>({
          signal,
          url: `${await assessmentPath(input)}/reports/${encodeURIComponent(input.reportId)}/download`,
        });
        return result;
      },
    });
  const retrieve = async (input: PolicyQuery) => {
    const result = await request<{ passages: PolicyPassage[] }>({
      method: "POST",
      url: `${await root()}/policies/retrieve`,
      data: { ...input, topK: 5 },
    });
    return result;
  };
  const answer = async (input: PolicyQuery) => {
    const result = await request<PolicyAnswer>({
      method: "POST",
      url: `${await root()}/policies/answer`,
      data: input,
    });
    return result;
  };
  const getRuleSets = (params: Partial<PolicySelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.RULE_SETS,
        params.policyVersionId,
      ],
      enabled: !workbenchPreview && Boolean(params.policyVersionId),
      queryFn: async ({ signal }) => {
        const { policyVersionId } = params;
        if (!policyVersionId)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<{ ruleSets: RuleSet[] }>({
          signal,
          url: `${await root()}/policy-versions/${encodeURIComponent(policyVersionId)}/rule-sets`,
        });
        return result.ruleSets;
      },
    });
  const createRuleSet = async (input: RuleSetCreation) => {
    const result = await request<RuleSet>({
      method: "POST",
      url: `${await root()}/policy-versions/${encodeURIComponent(input.policyVersionId)}/rule-sets`,
      headers: keyHeaders(input),
      data: input.definition,
    });
    return result;
  };
  const getPolicyDetails = (params: Partial<PolicySelection> = {}) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.POLICY_DETAILS,
        params.policyVersionId,
      ],
      enabled: !workbenchPreview && Boolean(params.policyVersionId),
      queryFn: async ({ signal }) => {
        const { policyVersionId } = params;
        if (!policyVersionId)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<PolicyDetails>({
          signal,
          url: `${await root()}/policy-versions/${encodeURIComponent(policyVersionId)}`,
        });
        return result;
      },
      refetchInterval: (query) =>
        !query.state.error &&
        query.state.data?.blocking &&
        query.state.dataUpdateCount < 120
          ? 5000
          : false,
    });
  const transitionPolicy = async (input: PolicyTransition) => {
    const { policyVersionId, requestKey, ...data } = input;
    const result = await request<PolicyVersionRecord>({
      method: "POST",
      url: `${await root()}/policy-versions/${encodeURIComponent(policyVersionId)}/transition`,
      headers: requestKey ? { "Idempotency-Key": requestKey } : undefined,
      data,
    });
    return result;
  };
  const transitionRuleSet = async (input: RuleSetTransition) => {
    const result = await request<RuleSet>({
      method: "POST",
      url: `${await root()}/policy-versions/${encodeURIComponent(input.policyVersionId)}/rule-sets/${encodeURIComponent(input.ruleSetId)}/transition`,
      data: { action: input.action, reason: input.reason },
    });
    return result;
  };
  const evaluateRules = async (input: AssessmentSelection) => {
    const result = await request({
      method: "POST",
      url: `${await assessmentPath(input)}/rule-evaluations`,
      data: {},
    });
    return result;
  };
  return {
    getApplications,
    createApplication,
    getApplication,
    getDocuments,
    getCapabilities,
    uploadPolicy,
    removePolicy,
    getPolicyMetadata,
    retryPolicyMetadata,
    retryPolicyProcessing,
    retryPolicyIndexing,
    reviewPolicyMetadata,
    getDocumentDownload,
    getDocumentPreview,
    getExtraction,
    getEmbeddings,
    getMetrics,
    startBorrowerExtraction,
    getBorrowerExtractions,
    getStatementSource,
    calculate,
    getAssessmentDetail,
    getQueueActivity,
    getDependencyStatus,
    getAssessments,
    startAssessment,
    retryAgent,
    getReview,
    getReviewEvents,
    reviewAction,
    getReports,
    createReport,
    getReportDownload,
    retrieve,
    answer,
    getRuleSets,
    createRuleSet,
    transitionPolicy,
    getPolicyDetails,
    transitionRuleSet,
    evaluateRules,
  };
};
export const workbenchError = (error: unknown) =>
  axios.isAxiosError(error)
    ? (error.response?.data?.error?.message ??
      "The backend could not be reached")
    : error instanceof Error
      ? error.message
      : "The action could not be completed";
