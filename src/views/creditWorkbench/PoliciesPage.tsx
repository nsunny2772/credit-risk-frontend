import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Card,
  Checkbox,
  Collapse,
  Drawer,
  Empty,
  Form,
  Input,
  Modal,
  Progress,
  Popconfirm,
  Pagination,
  Select,
  Space,
  Table,
  Typography,
  Upload,
} from "antd";

import type {
  PolicyReviewValues,
  PolicyReviewContext,
  PolicyReviewSelection,
} from "@src/types/policy-governance.types";
import PolicyMetadata from "./PolicyMetadata";
import api, {
  workbenchError,
  workbenchPreview,
} from "@src/services/credit-workbench.service";
import {
  PREVIEW_POLICIES,
  POLICY_PROCESSING_ACTIVE,
  POLICY_REFRESH_INTERVAL_MS,
  POLICY_REFRESH_LIMIT,
} from "@src/constants/workbench.constants";
import {
  PageHeading,
  RequestState,
  Status,
} from "@src/shared/components/workbenchUi";
import { openWorkbenchDownload } from "@src/shared/utils/workbench-download";
import type {
  DocumentRecord,
  PolicyQuery,
  PolicyUpload,
} from "@src/types/credit-workbench.types";
import PolicyRules from "./PolicyRules";
import PolicyGovernance from "./PolicyGovernance";

const PoliciesPage = () => {
  const cache = useQueryClient();
  const [after, setAfter] = useState<string>();
  const [cursors, setCursors] = useState<(string | undefined)[]>([]);
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState<File>();
  const [progress, setProgress] = useState(0);
  const [page, setPage] = useState(1);
  const [reviewAction, setReviewAction] =
    useState<PolicyReviewValues["action"]>();
  const [reviewContext, setReviewContext] = useState<PolicyReviewContext>({
    reason: "",
    confirmed: false,
  });
  const [source, setSource] = useState<DocumentRecord>();
  const [policyForm] = Form.useForm();
  const documents = useQuery({
    queryKey: ["cw", "policies", after],
    queryFn: () => api.documents({ type: "policy", after }),
    enabled: !workbenchPreview,
    refetchInterval: (query) =>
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
  const extraction = useQuery({
    queryKey: ["cw", "extraction", source?.id, page],
    queryFn: () => {
      if (!source) throw new Error("Select a document");
      return api.extraction({ id: source.id, page });
    },
    enabled: !workbenchPreview && Boolean(source),
  });
  const embeddings = useQuery({
    queryKey: ["cw", "policy-embeddings", source?.id],
    queryFn: () => {
      if (!source) throw new Error("Select a document");
      return api.embeddings({ id: source.id });
    },
    enabled: !workbenchPreview && Boolean(source),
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
  const upload = useMutation({
    mutationFn: (input: PolicyUpload) => api.uploadPolicy(input),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["cw", "policies"] });
      setShowUpload(false);
      setFile(undefined);
      policyForm.resetFields();
    },
  });
  const remove = useMutation({
    mutationFn: api.removePolicy,
    onSuccess: async (_result, input) => {
      if (source?.id === input.id) setSource(undefined);
      await cache.invalidateQueries({ queryKey: ["cw", "policies"] });
    },
  });
  const retryProcessing = useMutation({
    mutationFn: async (row: DocumentRecord) => {
      if (row.processingStatus === "FAILED")
        return api.retryPolicyProcessing({ id: row.id });
      if (row.indexingStatus === "FAILED") {
        const current = await api.embeddings({ id: row.id });
        const failed = current.runs.find(
          (run) => run.status === "FAILED" && run.chunkRunId,
        );
        if (failed?.chunkRunId)
          return api.retryPolicyIndexing({
            id: row.id,
            chunkRunId: failed.chunkRunId,
          });
      }
      return api.retryPolicyMetadata({ id: row.id });
    },
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: ["cw", "policies"] });
    },
  });
  const answer = useMutation({ mutationFn: api.answer });
  const download = useMutation({
    mutationFn: api.documentDownload,
    onSuccess: openWorkbenchDownload,
  });
  const rows = workbenchPreview
    ? PREVIEW_POLICIES
    : (documents.data?.attachments ?? []);
  const openPolicy = ({ document, action }: PolicyReviewSelection) => {
    if (source?.id !== document.id)
      setReviewContext({ reason: "", confirmed: false });
    setReviewAction(action);
    setPage(1);
    setSource(document);
  };
  return (
    <>
      <PageHeading
        eyebrow="POLICY KNOWLEDGE"
        title="Policies & source evidence"
        description="Manage lending documents and find answers grounded in the exact policy version."
        action={
          <Button type="primary" onClick={() => setShowUpload(true)}>
            + Upload policy
          </Button>
        }
      />
      <RequestState
        loading={documents.isFetching}
        error={documents.error}
        retry={() => void documents.refetch()}
      />
      {retryProcessing.isError && (
        <Alert type="error" message={workbenchError(retryProcessing.error)} />
      )}
      {remove.isError && (
        <Alert
          className="cw-section"
          type="error"
          message={workbenchError(remove.error)}
        />
      )}
      <Card title="Policy documents">
        <Table
          rowKey="id"
          dataSource={rows}
          pagination={false}
          scroll={{ x: 700 }}
          columns={[
            {
              title: "Policy title",
              render: (_, row) => (
                <Button
                  type="link"
                  onClick={() =>
                    openPolicy({ document: row, action: undefined })
                  }
                >
                  {row.title}
                </Button>
              ),
            },
            { title: "Version", dataIndex: "policyVersion" },
            {
              title: "Loan product",
              dataIndex: "productCode",
              render: (value) => value ?? "Needs review",
            },
            {
              title: "Effective date",
              dataIndex: "effectiveFrom",
              render: (value) => value ?? "Not confirmed",
            },
            {
              title: "Processing status",
              render: (_, row) => (
                <Space direction="vertical">
                  <Status value={row.processingStatus} />
                  {row.indexingStatus && <Status value={row.indexingStatus} />}
                </Space>
              ),
            },
            {
              title: "Approval status",
              render: (_, row) => (
                <Status
                  value={
                    row.lifecycleStatus ??
                    row.policyStatus ??
                    "pending_approval"
                  }
                />
              ),
            },
            {
              title: "Actions",
              fixed: "right",
              render: (_, row) => (
                <Space wrap>
                  <Button
                    type="link"
                    onClick={() =>
                      openPolicy({ document: row, action: undefined })
                    }
                  >
                    View details
                  </Button>
                  {["draft", "correction_requested"].includes(
                    row.policyStatus ?? "",
                  ) && (
                    <Button
                      type="link"
                      onClick={() =>
                        openPolicy({ document: row, action: "approve" })
                      }
                    >
                      Review and approve
                    </Button>
                  )}
                  {row.policyStatus === "approved" && (
                    <Button
                      type="link"
                      onClick={() =>
                        openPolicy({ document: row, action: "retire" })
                      }
                    >
                      Retire policy
                    </Button>
                  )}
                  <Button
                    type="link"
                    onClick={() => download.mutate({ id: row.id })}
                    disabled={workbenchPreview}
                  >
                    View original PDF
                  </Button>
                  {row.policyStatus === "draft" && (
                    <Button
                      type="link"
                      onClick={() =>
                        openPolicy({
                          document: row,
                          action: "request_correction",
                        })
                      }
                    >
                      Request correction
                    </Button>
                  )}
                  {(row.processingStatus === "FAILED" ||
                    row.metadataStatus === "FAILED" ||
                    row.indexingStatus === "FAILED") && (
                    <Button
                      type="link"
                      loading={retryProcessing.isPending}
                      onClick={() => retryProcessing.mutate(row)}
                    >
                      Retry processing
                    </Button>
                  )}
                  <Popconfirm
                    title={`Delete ${row.title}?`}
                    description="Removes this policy from the active list. Original files and audit history are retained."
                    okText="Delete"
                    cancelText="Cancel"
                    okButtonProps={{ danger: true }}
                    onConfirm={() => remove.mutateAsync({ id: row.id })}
                    disabled={
                      workbenchPreview ||
                      remove.isPending ||
                      row.policyStatus === "approved" ||
                      POLICY_PROCESSING_ACTIVE.includes(row.processingStatus)
                    }
                  >
                    <Button
                      danger
                      type="text"
                      disabled={
                        workbenchPreview ||
                        remove.isPending ||
                        row.policyStatus === "approved" ||
                        POLICY_PROCESSING_ACTIVE.includes(row.processingStatus)
                      }
                      title={
                        row.policyStatus === "approved"
                          ? "Retire this policy before deleting it"
                          : undefined
                      }
                    >
                      Delete
                    </Button>
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
          locale={{
            emptyText: <Empty description="Upload your first policy PDF" />,
          }}
        />
        <Space className="cw-section">
          <Button
            disabled={!cursors.length}
            onClick={() => {
              setAfter(cursors.at(-1));
              setCursors(cursors.slice(0, -1));
            }}
          >
            Previous
          </Button>
          <Button
            disabled={!documents.data?.nextCursor}
            onClick={() => {
              setCursors([...cursors, after]);
              setAfter(documents.data?.nextCursor ?? undefined);
            }}
          >
            Next
          </Button>
        </Space>
      </Card>
      <Card className="cw-section" title="Ask your approved policies">
        <Typography.Paragraph type="secondary">
          Answers cite policy passages. They do not approve a loan or turn
          document text into an executable rule.
        </Typography.Paragraph>
        <Form
          layout="vertical"
          onFinish={(values: PolicyQuery) => answer.mutate(values)}
        >
          <Form.Item
            name="productCode"
            label="Loan product"
            rules={[{ required: true }]}
          >
            <Select
              showSearch
              placeholder="Select a loan product"
              options={[
                ...new Set(
                  rows
                    .flatMap((row) =>
                      row.productCodes?.length
                        ? row.productCodes
                        : [row.productCode],
                    )
                    .filter((code): code is string => Boolean(code)),
                ),
              ].map((value) => ({ value, label: value }))}
            />
          </Form.Item>
          <Collapse
            className="cw-section"
            items={[
              {
                key: "advanced",
                label: "Advanced filters",
                children: (
                  <>
                    <Form.Item
                      name="policyVersionId"
                      label="Specific policy version (optional)"
                    >
                      <Select
                        allowClear
                        options={rows
                          .filter((doc) =>
                            ["approved", "retired"].includes(
                              doc.policyStatus ?? "",
                            ),
                          )
                          .map((doc) => ({
                            label: `${doc.title} · ${doc.policyVersion}`,
                            value: doc.policyVersionId ?? doc.id,
                          }))}
                      />
                    </Form.Item>
                    <Form.Item
                      name="assessmentDate"
                      label="Historical effective date (optional)"
                    >
                      <Input type="date" />
                    </Form.Item>
                    <p className="cw-muted">
                      Uses today's business date in India unless a historical
                      date is selected. Only policies approved and applicable on
                      that date are searched.
                    </p>
                  </>
                ),
              },
            ]}
          />
          <Form.Item
            name="query"
            label="Question"
            rules={[{ required: true, max: 2000 }]}
          >
            <Input.TextArea
              rows={3}
              placeholder="What evidence is required to assess repayment capacity?"
            />
          </Form.Item>
          <Button
            htmlType="submit"
            type="primary"
            disabled={workbenchPreview}
            loading={answer.isPending}
          >
            Find a sourced answer
          </Button>
        </Form>
        {answer.isError && (
          <Alert
            className="cw-section"
            type="error"
            message={workbenchError(answer.error)}
          />
        )}
        {answer.data && (
          <div className="cw-section">
            {answer.data.status === "insufficient_evidence" ? (
              <Alert
                type="info"
                message="No applicable indexed policy evidence supports an answer for this product and date."
              />
            ) : (
              answer.data.claims.map((claim, index) => (
                <div key={index}>
                  <p>{claim.text}</p>
                  {claim.citations.map((citation) => (
                    <blockquote className="cw-source" key={citation.chunkId}>
                      {citation.quote}
                      <br />
                      <small>
                        {(() => {
                          const source = answer.data?.sources.find(
                            (item) => item.chunkId === citation.chunkId,
                          );
                          return source
                            ? `${source.policyTitle} · Version ${source.policyVersion} · ${source.clauseReference ?? "Policy passage"} · Pages ${source.pageStart}–${source.pageEnd}`
                            : "Source unavailable";
                        })()}
                      </small>
                      <Button
                        type="link"
                        onClick={() => {
                          const source = answer.data?.sources.find(
                            (item) => item.chunkId === citation.chunkId,
                          );
                          if (source)
                            download.mutate({ id: source.documentId });
                        }}
                      >
                        View original source
                      </Button>
                    </blockquote>
                  ))}
                </div>
              ))
            )}
          </div>
        )}
      </Card>
      <section className="cw-section">
        <PolicyRules documents={rows} />
      </section>
      <Modal
        title="Upload a policy document"
        open={showUpload}
        onCancel={() => {
          if (!upload.isPending) setShowUpload(false);
        }}
        footer={null}
        maskClosable={!upload.isPending}
        destroyOnHidden
      >
        <p className="cw-muted">
          Upload the PDF first. We extract its metadata automatically and ask
          you only about missing or uncertain information. Maximum file size: 20
          MB.
        </p>
        <Form
          form={policyForm}
          disabled={upload.isPending}
          layout="vertical"
          onValuesChange={() => {
            upload.reset();
          }}
          onFinish={() => {
            if (file) {
              setProgress(0);
              upload.mutate({
                file,
                requestKey: crypto.randomUUID(),
                onProgress: setProgress,
              });
            }
          }}
        >
          <Upload.Dragger
            accept=".pdf,application/pdf"
            multiple={false}
            maxCount={1}
            showUploadList={false}
            disabled={upload.isPending}
            beforeUpload={(selected) => {
              setFile(selected);
              upload.reset();
              return false;
            }}
          >
            <Typography.Text strong>
              Drag and drop the policy PDF
            </Typography.Text>
            <Typography.Paragraph>
              or click to choose a file · Maximum 20 MB
            </Typography.Paragraph>
          </Upload.Dragger>
          {file && (
            <p>
              {file.name} · {(file.size / 1024 / 1024).toFixed(2)} MB
            </p>
          )}
          {upload.isPending && <Progress percent={progress} />}
          {upload.isError && (
            <Alert
              type="error"
              message={workbenchError(upload.error)}
              action={
                <Button
                  onClick={() =>
                    upload.variables && upload.mutate(upload.variables)
                  }
                >
                  Retry same upload
                </Button>
              }
            />
          )}
          <Button
            className="cw-section"
            type="primary"
            htmlType="submit"
            disabled={workbenchPreview || !file || upload.isError}
            loading={upload.isPending}
          >
            Upload policy
          </Button>
        </Form>
      </Modal>
      <Drawer
        title={source?.title ?? "Policy source"}
        width={920}
        open={Boolean(source)}
        onClose={() => {
          setSource(undefined);
          setReviewAction(undefined);
        }}
      >
        <Space>
          <Status
            value={
              documents.data?.attachments.find((row) => row.id === source?.id)
                ?.processingStatus ??
              source?.processingStatus ??
              "not_started"
            }
          />
          <Button
            onClick={() => {
              void documents.refetch();
              void extraction.refetch();
              void embeddings.refetch();
            }}
          >
            Refresh processing
          </Button>
          <Button
            disabled={workbenchPreview || !source}
            loading={download.isPending}
            onClick={() => source && download.mutate({ id: source.id })}
          >
            Open original PDF
          </Button>
        </Space>
        {!workbenchPreview && source && (
          <section className="cw-section">
            <Typography.Title level={4}>Review notes</Typography.Title>
            <label htmlFor="policy-review-reason">Review reason</label>
            <Input.TextArea
              id="policy-review-reason"
              rows={3}
              maxLength={1000}
              value={reviewContext.reason}
              onChange={(event) =>
                setReviewContext({
                  ...reviewContext,
                  reason: event.target.value,
                })
              }
              placeholder="Record the source checks and reason for your action (at least 10 characters)."
            />
            <Checkbox
              className="cw-section"
              checked={reviewContext.confirmed}
              onChange={(event) =>
                setReviewContext({
                  ...reviewContext,
                  confirmed: event.target.checked,
                })
              }
            >
              I reviewed the original PDF and any flagged extracted information.
            </Checkbox>
          </section>
        )}
        {!workbenchPreview && source?.uploadFirst && (
          <PolicyMetadata
            reviewContext={reviewContext}
            document={rows.find((row) => row.id === source.id) ?? source}
          />
        )}
        {!workbenchPreview && source && (
          <PolicyGovernance
            key={`${source.id}:${reviewAction ?? "details"}`}
            initialAction={reviewAction}
            reviewContext={reviewContext}
            document={rows.find((row) => row.id === source.id) ?? source}
          />
        )}
        {!workbenchPreview && (
          <div className="cw-section">
            <Typography.Text strong>Search indexing</Typography.Text>
            {embeddings.data?.runs.length ? (
              embeddings.data.runs.map((run) => (
                <p key={run.id}>
                  <Status value={run.status} />
                  {run.errorCode && <span> {run.errorCode}</span>}
                </p>
              ))
            ) : (
              <p>Indexing has not started.</p>
            )}
            <RequestState
              loading={embeddings.isFetching}
              error={embeddings.error}
              retry={() => void embeddings.refetch()}
            />
          </div>
        )}
        {download.isError && (
          <Alert type="error" message={workbenchError(download.error)} />
        )}
        <RequestState
          loading={extraction.isFetching}
          error={extraction.error}
          retry={() => void extraction.refetch()}
        />
        {workbenchPreview ? (
          <div className="cw-source">
            Sample policy preview. No lending clause or threshold has been
            approved.
          </div>
        ) : (
          extraction.data?.page.elements.map((element) => (
            <section key={element.id}>
              <small className="cw-muted">
                Page {extraction.data?.page.pageNumber} ·{" "}
                {element.sectionPath.join(" / ")}
              </small>
              <div className="cw-source">{element.text}</div>
            </section>
          ))
        )}
        {extraction.data && extraction.data.totalPages > 1 && (
          <Pagination
            current={page}
            pageSize={1}
            total={extraction.data.totalPages}
            showSizeChanger={false}
            onChange={setPage}
          />
        )}
        <p className="cw-muted">
          Review the original source when text or table extraction needs
          clarification. Local indexing starts after structural validation;
          indexing does not approve the policy. Processing refreshes for up to
          two minutes, then use Refresh processing.
        </p>
      </Drawer>
    </>
  );
};
export default PoliciesPage;
