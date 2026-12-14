import {
  Alert,
  Button,
  Checkbox,
  Form,
  Input,
  Space,
  Tag,
  Typography,
} from "antd";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import axios from "axios";

import api, { workbenchError } from "@src/services/credit-workbench.service";
import type {
  MetadataField,
  MetadataReviewValues,
  PolicyMetadataProps,
} from "@src/types/policy-metadata.types";
import {
  METADATA_LABELS,
  REQUIRED_METADATA_FIELDS,
} from "@src/constants/policyMetadata.constants";

const PolicyMetadata = ({ document, reviewContext }: PolicyMetadataProps) => {
  const cache = useQueryClient();
  const query = useQuery({
    queryKey: ["cw", "metadata", document.id],
    queryFn: () => api.policyMetadata({ id: document.id }),
    retry: false,
    refetchInterval: (query) =>
      query.state.dataUpdateCount < 120 &&
      (!query.state.data?.metadata ||
        ["PENDING", "PROCESSING"].includes(query.state.data.metadata.status))
        ? 5000
        : false,
  });
  const review = useMutation({
    mutationFn: api.reviewPolicyMetadata,
    onSettled: async () => {
      await cache.invalidateQueries({
        queryKey: ["cw", "metadata", document.id],
      });
      await cache.invalidateQueries({ queryKey: ["cw", "policies"] });
      await cache.invalidateQueries({ queryKey: ["cw", "policy-details"] });
    },
  });
  const retry = useMutation({
    mutationFn: () => api.retryPolicyMetadata({ id: document.id }),
    onSuccess: () => query.refetch(),
  });
  if (query.isPending)
    return (
      <Typography.Paragraph>Reading policy metadata…</Typography.Paragraph>
    );
  if (query.error)
    return (
      <Alert
        className="cw-section"
        type="info"
        message={
          axios.isAxiosError(query.error) &&
          query.error.response?.status === 409
            ? "Waiting for saved document extraction"
            : workbenchError(query.error)
        }
        action={<Button onClick={() => void query.refetch()}>Refresh</Button>}
      />
    );
  const record = query.data?.metadata;
  if (!record)
    return (
      <Alert
        className="cw-section"
        type="info"
        message="Metadata processing has not started"
        action={
          <Button loading={retry.isPending} onClick={() => retry.mutate()}>
            Queue metadata processing
          </Button>
        }
      />
    );
  const correctionRequested =
    query.data?.approval.status === "correction_requested";
  const needsReview =
    record.status === "REVIEW_REQUIRED" || correctionRequested;
  const duplicate = record.issues.includes("DUPLICATE_POLICY_VERSION");
  const needsCorrection = (field: MetadataField) =>
    needsReview &&
    Boolean(
      correctionRequested ||
      record.extracted?.[field].issues.length ||
      (duplicate && ["policyReference", "version"].includes(field)),
    );
  const fields = (Object.keys(METADATA_LABELS) as MetadataField[]).filter(
    (field) =>
      (REQUIRED_METADATA_FIELDS as readonly string[]).includes(field) ||
      field === "effectiveUntil" ||
      record.extracted?.[field].value ||
      record.extracted?.[field].issues.length,
  );
  const corrections = Object.fromEntries(
    fields
      .filter(needsCorrection)
      .map((field) => [
        field,
        record.values?.[field] ?? record.extracted?.[field].value ?? "",
      ]),
  );
  return (
    <section className="cw-section">
      <Typography.Title level={4}>Policy metadata</Typography.Title>
      <Typography.Paragraph type="secondary">
        Values come from this document. Confidence indicators are extraction
        heuristics, not measured accuracy. Metadata confirmation does not
        approve a policy.
      </Typography.Paragraph>
      <Tag>{record.status}</Tag>
      {Boolean(query.data?.quality?.warnings.length) && (
        <Alert
          className="cw-section"
          type="warning"
          message="Source extraction warnings"
          description={
            <ul>
              {query.data?.quality?.warnings.map((warning, index) => (
                <li key={index}>
                  {warning.pageNumber ? `Page ${warning.pageNumber}: ` : ""}
                  {warning.code.toLowerCase().replaceAll("_", " ")}
                </li>
              ))}
            </ul>
          }
        />
      )}

      {record.issues.length > 0 && (
        <Alert
          className="cw-section"
          type="warning"
          message="Some information needs review"
          description={record.issues.join(" · ")}
        />
      )}
      <Form
        key={`${record.id}-${record.revision}`}
        layout="vertical"
        initialValues={{ corrections, reason: "", confirmExtraction: false }}
        onFinish={(values: MetadataReviewValues) =>
          review.mutate({
            id: document.id,
            revision: record.revision,
            ...values,
            ...(reviewContext
              ? {
                  reason: reviewContext.reason,
                  confirmExtraction: reviewContext.confirmed,
                }
              : {}),
          })
        }
      >
        {fields.map((field) => {
          const extracted = record.extracted?.[field];
          const date = [
            "effectiveFrom",
            "effectiveUntil",
            "approvalDate",
            "reviewDate",
          ].includes(field);
          return (
            <div className="cw-section" key={field}>
              <Space>
                <Typography.Text strong>
                  {METADATA_LABELS[field]}
                </Typography.Text>
                <Tag color={needsCorrection(field) ? "warning" : "success"}>
                  {needsCorrection(field)
                    ? "Needs confirmation"
                    : record.status === "READY" && extracted?.issues.length
                      ? "Confirmed by shared operator"
                      : (record.values?.[field] ?? extracted?.value)
                        ? "Extracted"
                        : "Not specified"}
                </Tag>
              </Space>
              {needsReview && needsCorrection(field) ? (
                <Form.Item
                  name={["corrections", field]}
                  rules={[
                    {
                      required: (
                        REQUIRED_METADATA_FIELDS as readonly string[]
                      ).includes(field),
                      message: "Confirm this value against the source",
                    },
                  ]}
                >
                  <Input
                    type={date ? "date" : "text"}
                    maxLength={field === "title" ? 200 : 100}
                  />
                </Form.Item>
              ) : (
                <Typography.Paragraph>
                  {record.values?.[field] ??
                    extracted?.value ??
                    "Not specified"}
                </Typography.Paragraph>
              )}
              {extracted?.evidence.map((evidence, index) => (
                <details key={`${evidence.pageNumber}-${index}`}>
                  <summary>
                    Page {evidence.pageNumber} · {evidence.method.toLowerCase()}{" "}
                    · {Math.round(evidence.confidence * 100)}% confidence
                  </summary>
                  <blockquote style={{ whiteSpace: "pre-wrap" }}>
                    {evidence.quote}
                  </blockquote>
                </details>
              ))}
            </div>
          );
        })}
        {needsReview && (
          <>
            {!reviewContext && (
              <>
                <Form.Item
                  name="reason"
                  label="Review reason"
                  rules={[{ required: true, min: 10, max: 1000 }]}
                >
                  <Input.TextArea rows={3} />
                </Form.Item>
                <Form.Item
                  name="confirmExtraction"
                  valuePropName="checked"
                  rules={[
                    {
                      validator: async (_rule, value: boolean) => {
                        if (!value)
                          throw new Error(
                            "Confirm the flagged source information",
                          );
                      },
                    },
                  ]}
                >
                  <Checkbox>
                    I checked the flagged metadata and extraction warnings
                    against the original PDF.
                  </Checkbox>
                </Form.Item>
              </>
            )}
            <Button
              type="primary"
              htmlType="submit"
              loading={review.isPending}
              disabled={Boolean(
                reviewContext &&
                (reviewContext.reason.trim().length < 10 ||
                  !reviewContext.confirmed),
              )}
            >
              Confirm flagged information
            </Button>
          </>
        )}
      </Form>
      {record.status === "FAILED" && (
        <Button loading={retry.isPending} onClick={() => retry.mutate()}>
          Retry metadata from saved extraction
        </Button>
      )}
      {(review.error || retry.error) && (
        <Alert
          className="cw-section"
          type="error"
          message={workbenchError(review.error || retry.error)}
        />
      )}
      {record.status === "READY" && (
        <Button loading={retry.isPending} onClick={() => retry.mutate()}>
          Resume processing from saved metadata
        </Button>
      )}
      {record.status === "READY" && (
        <Alert
          className="cw-section"
          type="success"
          message="Metadata ready; validated chunking continues automatically. Policy approval is a separate action."
        />
      )}
    </section>
  );
};
export default PolicyMetadata;
