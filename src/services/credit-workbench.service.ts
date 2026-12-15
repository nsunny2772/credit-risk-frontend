import { generatePath } from "react-router-dom";
import { queryOptions } from "@tanstack/react-query";
import axios from "axios";
import { deserialize } from "serializr";

import {
  POLICY_REFRESH_INTERVAL_MS,
  POLICY_REFRESH_LIMIT,
} from "@src/constants/workbench.constants";
import type { WorkbenchRequestOptions } from "@src/types/http.types";
import { QueryKey } from "@src/constants/queryKeys";
import { axiosInstance } from "@src/interceptor/interceptor";

import type { MetadataReviewRequest } from "@src/types/policy-metadata.types";
import type { QueueStateInput } from "@src/types/operations-ui.types";
import { statementSourceSchema } from "@src/validations/statement-source.validation";
import type {
  BorrowerExtraction,
  StatementSourceInput,
} from "@src/types/financial-verification.types";
import type {
  PolicyExtractionSelection,
  MetricCalculationSelection,
  ReviewHistorySelection,
  ReportCreation,
  RuleSetCreation,
  PolicyTransition,
  RuleSetTransition,
  ApplicationCreate,
  ApplicationSelection,
  Selection,
  CursorInput,
  DocumentRecord,
  DocumentListInput,
  DocumentProgressSelection,
  PolicyUpload,
  AssessmentSelection,
  AssessmentStart,
  AssessmentRetry,
  MetricRun,
  ReviewActionInput,
  ReportSelection,
  RequestIdentity,
  PolicyQuery,
  PolicyPassage,
  PolicySelection,
} from "@src/types/credit-workbench.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import {
  DependencyStatus,
  StatementSource,
  WorkspaceResponse,
  ApplicationPage,
  ApplicationRecord,
  ApplicationResponse,
  DocumentPage,
  DocumentProgressSnapshot,
  CapabilitiesResponse,
  DocumentUploadResponse,
  DeletedResponse,
  PolicyMetadataResponse,
  QueuedResponse,
  MetadataReviewResponse,
  Download,
  ExtractionPage,
  EmbeddingRunsResponse,
  MetricRunsResponse,
  AcceptedResponse,
  BorrowerExtractionPage,
  MetricCalculationResult,
  AssessmentRecord,
  QueueActivity,
  AssessmentsResponse,
  AssessmentStartResponse,
  ReviewBundle,
  ReviewEventPage,
  ReviewEvent,
  ReportPage,
  ReportRecord,
  PolicyRetrievalResponse,
  PolicyAnswer,
  RuleSetPage,
  RuleSet,
  PolicyDetails,
  PolicyVersionRecord,
} from "@src/models/credit-workbench.model";

const workspaceId = (import.meta.env.VITE_WORKSPACE_ID ?? "").trim();
export const workbenchPreview =
  import.meta.env.VITE_WORKBENCH_PREVIEW === "true";
let workspace: Promise<string> | undefined;
const getWorkspaceId = async () => {
  if (workbenchPreview) throw new Error("Preview mode does not save changes");
  let id = workspaceId;
  if (!id) {
    workspace ??= request<{ workspaceId: string; authentication: string }>({
      model: WorkspaceResponse,
      url: API_ROUTES.GET_WORKSPACE,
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
  return id;
};
const request = async <T>(options: WorkbenchRequestOptions<T>) => {
  const { model, ...config } = options;
  const response = await axiosInstance.request<T>({
    ...config,
    timeout: 20000,
  });
  const result = model ? deserialize(model, response.data) : response.data;
  return result;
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
          model: ApplicationPage,
          signal,
          url: generatePath(API_ROUTES.GET_APPLICATIONS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
          }),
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
      model: ApplicationRecord,
      method: "POST",
      url: generatePath(API_ROUTES.GET_APPLICATIONS, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
      }),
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
          model: ApplicationResponse,
          signal,
          url: generatePath(API_ROUTES.GET_APPLICATION, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(applicationId),
          }),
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
          model: DocumentPage,
          signal,
          url: generatePath(API_ROUTES.GET_DOCUMENTS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
          }),
          params: input,
        });
        return result;
      },
    });
  const getDocumentProgress = (
    params: Partial<DocumentProgressSelection> = {},
  ) =>
    queryOptions({
      retry: false,
      queryKey: [
        QueryKey.WORKBENCH,
        QueryKey.DOCUMENT_PROGRESS,
        params.documentId,
      ],
      enabled:
        !workbenchPreview &&
        Boolean(params.documentId) &&
        params.enabled !== false,
      queryFn: async ({ signal }) => {
        const { documentId } = params;
        if (!documentId)
          throw new Error(
            "Select the required record before loading its information",
          );

        const result = await request<DocumentProgressSnapshot>({
          model: DocumentProgressSnapshot,
          signal,
          url: generatePath(API_ROUTES.GET_DOCUMENT_STATUS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            documentId: encodeURIComponent(documentId),
          }),
        });
        return result;
      },
    });
  const getDocumentEventsUrl = async ({ id }: Selection) => {
    const path = generatePath(API_ROUTES.GET_DOCUMENT_EVENTS, {
      organizationId: encodeURIComponent(await getWorkspaceId()),
      documentId: encodeURIComponent(id),
    });
    return `${API_ROUTES.BASE_URL}${path}`;
  };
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
          model: CapabilitiesResponse,
          signal,
          url: generatePath(API_ROUTES.GET_CAPABILITIES, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
          }),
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
      model: DocumentUploadResponse,
      method: "POST",
      url: generatePath(API_ROUTES.GET_DOCUMENTS, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
      }),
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
      await axios.put(document.upload.url, file, {
        headers: document.upload.headers,
        timeout: 120000,
        onUploadProgress: (event) => {
          if (event.total)
            onProgress?.(Math.round((event.loaded / event.total) * 95));
        },
      });
      completed = await request<typeof document>({
        model: DocumentUploadResponse,
        method: "POST",
        url: generatePath(API_ROUTES.UPLOAD_POLICY, {
          organizationId: encodeURIComponent(await getWorkspaceId()),
          documentId: encodeURIComponent(document.id),
        }),
      });
    }
    onProgress?.(100);
    return completed;
  };
  const removePolicy = async ({ id }: Selection) => {
    const result = await request<{ deleted: boolean }>({
      model: DeletedResponse,
      method: "DELETE",
      url: generatePath(API_ROUTES.REMOVE_POLICY, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        id: encodeURIComponent(id),
      }),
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
          model: PolicyMetadataResponse,
          signal,
          url: generatePath(API_ROUTES.GET_POLICY_METADATA, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            id: encodeURIComponent(id),
          }),
        });
        return result;
      },
    });
  const retryPolicyIndexing = async ({
    id,
    chunkRunId,
  }: Selection & { chunkRunId: string }) => {
    const result = await request({
      method: "POST",
      url: generatePath(API_ROUTES.RETRY_POLICY_INDEXING, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        id: encodeURIComponent(id),
      }),
      data: { chunkRunId },
    });
    return result;
  };
  const retryPolicyProcessing = async ({ id }: Selection) => {
    const result = await request({
      method: "POST",
      url: generatePath(API_ROUTES.RETRY_POLICY_PROCESSING, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        id: encodeURIComponent(id),
      }),
      data: {},
    });
    return result;
  };
  const retryPolicyMetadata = async ({ id }: Selection) => {
    const result = await request<{ queued: boolean }>({
      model: QueuedResponse,
      method: "POST",
      url: generatePath(API_ROUTES.RETRY_POLICY_METADATA, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        id: encodeURIComponent(id),
      }),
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
      model: MetadataReviewResponse,
      method: "POST",
      url: generatePath(API_ROUTES.REVIEW_POLICY_METADATA, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        id: encodeURIComponent(id),
      }),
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
          model: Download,
          signal,
          url: generatePath(API_ROUTES.GET_DOCUMENT_DOWNLOAD, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            id: encodeURIComponent(id),
          }),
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
          model: Download,
          signal,
          url: generatePath(API_ROUTES.GET_DOCUMENT_DOWNLOAD, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            id: encodeURIComponent(id),
          }),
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
          model: ExtractionPage,
          signal,
          url: generatePath(API_ROUTES.GET_EXTRACTION, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            id: encodeURIComponent(id),
          }),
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
          model: EmbeddingRunsResponse,
          signal,
          url: generatePath(API_ROUTES.RETRY_POLICY_INDEXING, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            id: encodeURIComponent(id),
          }),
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
          model: MetricRunsResponse,
          signal,
          url: generatePath(API_ROUTES.GET_METRICS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
          }),
        });
        return result.runs;
      },
    });
  const startBorrowerExtraction = async ({ id }: Selection) => {
    const result = await request<{ accepted: boolean; runId: string }>({
      model: AcceptedResponse,
      method: "POST",
      url: generatePath(API_ROUTES.START_BORROWER_EXTRACTION, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        id: encodeURIComponent(id),
      }),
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
          model: BorrowerExtractionPage,
          signal,
          url: generatePath(API_ROUTES.START_BORROWER_EXTRACTION, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            id: encodeURIComponent(id),
          }),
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
        const response = await axios.get<ArrayBuffer>(address.href, {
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
        const statement = deserialize(StatementSource, source);
        return statement;
      },
    });
  const calculate = async (input: MetricCalculationSelection) => {
    const result = await request<MetricCalculationResult>({
      model: MetricCalculationResult,
      method: "POST",
      url: generatePath(API_ROUTES.GET_METRICS, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        applicationId: encodeURIComponent(input.applicationId),
      }),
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
          model: AssessmentRecord,
          signal,
          url: generatePath(API_ROUTES.GET_ASSESSMENT_DETAIL, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
            assessmentId: encodeURIComponent(input.assessmentId),
          }),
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
          model: QueueActivity,
          signal,
          url: generatePath(API_ROUTES.GET_QUEUE_ACTIVITY, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
          }),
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
        const response = await axiosInstance.get<DependencyStatus>(
          API_ROUTES.GET_DEPENDENCY_STATUS,
          {
            baseURL: API_ROUTES.ORIGIN_URL,
            timeout: 15000,
            signal,
            validateStatus: (status) => status === 200 || status === 503,
          },
        );
        const dependencies = deserialize(DependencyStatus, response.data);
        return dependencies;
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
          model: AssessmentsResponse,
          signal,
          url: generatePath(API_ROUTES.GET_ASSESSMENTS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
          }),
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
      model: AssessmentStartResponse,
      method: "POST",
      url: generatePath(API_ROUTES.GET_ASSESSMENTS, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        applicationId: encodeURIComponent(input.applicationId),
      }),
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
      model: AssessmentStartResponse,
      method: "POST",
      url: generatePath(API_ROUTES.RETRY_AGENT, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        applicationId: encodeURIComponent(input.applicationId),
        assessmentId: encodeURIComponent(input.assessmentId),
      }),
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
          model: ReviewBundle,
          signal,
          url: generatePath(API_ROUTES.GET_REVIEW, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
            assessmentId: encodeURIComponent(input.assessmentId),
          }),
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
          model: ReviewEventPage,
          signal,
          url: generatePath(API_ROUTES.GET_REVIEW_EVENTS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
            assessmentId: encodeURIComponent(input.assessmentId),
          }),
          params: { beforeRevision: input.beforeRevision },
        });
        return result;
      },
    });
  const reviewAction = async (input: ReviewActionInput) => {
    const result = await request<ReviewEvent>({
      model: ReviewEvent,
      method: "POST",
      url: generatePath(API_ROUTES.REVIEW_ACTION, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        applicationId: encodeURIComponent(input.applicationId),
        assessmentId: encodeURIComponent(input.assessmentId),
      }),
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
          model: ReportPage,
          signal,
          url: generatePath(API_ROUTES.GET_REPORTS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
            assessmentId: encodeURIComponent(input.assessmentId),
          }),
        });
        return result.reports;
      },
    });
  const createReport = async (input: ReportCreation) => {
    const result = await request<ReportRecord>({
      model: ReportRecord,
      method: "POST",
      url: generatePath(API_ROUTES.GET_REPORTS, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        applicationId: encodeURIComponent(input.applicationId),
        assessmentId: encodeURIComponent(input.assessmentId),
      }),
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
          model: Download,
          signal,
          url: generatePath(API_ROUTES.GET_REPORT_DOWNLOAD, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            applicationId: encodeURIComponent(input.applicationId),
            assessmentId: encodeURIComponent(input.assessmentId),
            reportId: encodeURIComponent(input.reportId),
          }),
        });
        return result;
      },
    });
  const retrieve = async (input: PolicyQuery) => {
    const result = await request<{ passages: PolicyPassage[] }>({
      model: PolicyRetrievalResponse,
      method: "POST",
      url: generatePath(API_ROUTES.RETRIEVE, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
      }),
      data: { ...input, topK: 5 },
    });
    return result;
  };
  const answer = async (input: PolicyQuery) => {
    const result = await request<PolicyAnswer>({
      model: PolicyAnswer,
      method: "POST",
      url: generatePath(API_ROUTES.ANSWER, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
      }),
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
          model: RuleSetPage,
          signal,
          url: generatePath(API_ROUTES.GET_RULE_SETS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            policyVersionId: encodeURIComponent(policyVersionId),
          }),
        });
        return result.ruleSets;
      },
    });
  const createRuleSet = async (input: RuleSetCreation) => {
    const result = await request<RuleSet>({
      model: RuleSet,
      method: "POST",
      url: generatePath(API_ROUTES.GET_RULE_SETS, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        policyVersionId: encodeURIComponent(input.policyVersionId),
      }),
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
          model: PolicyDetails,
          signal,
          url: generatePath(API_ROUTES.GET_POLICY_DETAILS, {
            organizationId: encodeURIComponent(await getWorkspaceId()),
            policyVersionId: encodeURIComponent(policyVersionId),
          }),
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
      model: PolicyVersionRecord,
      method: "POST",
      url: generatePath(API_ROUTES.TRANSITION_POLICY, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        policyVersionId: encodeURIComponent(policyVersionId),
      }),
      headers: requestKey ? { "Idempotency-Key": requestKey } : undefined,
      data,
    });
    return result;
  };
  const transitionRuleSet = async (input: RuleSetTransition) => {
    const result = await request<RuleSet>({
      model: RuleSet,
      method: "POST",
      url: generatePath(API_ROUTES.TRANSITION_RULE_SET, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        policyVersionId: encodeURIComponent(input.policyVersionId),
        ruleSetId: encodeURIComponent(input.ruleSetId),
      }),
      data: { action: input.action, reason: input.reason },
    });
    return result;
  };
  const evaluateRules = async (input: AssessmentSelection) => {
    const result = await request({
      method: "POST",
      url: generatePath(API_ROUTES.EVALUATE_RULES, {
        organizationId: encodeURIComponent(await getWorkspaceId()),
        applicationId: encodeURIComponent(input.applicationId),
        assessmentId: encodeURIComponent(input.assessmentId),
      }),
      data: {},
    });
    return result;
  };
  return {
    getApplications,
    createApplication,
    getApplication,
    getDocuments,
    getDocumentProgress,
    getDocumentEventsUrl,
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
