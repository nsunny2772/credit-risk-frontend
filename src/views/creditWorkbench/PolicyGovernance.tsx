import { useEffect, useRef } from "react";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Alert,
  Button,
  Checkbox,
  Collapse,
  Descriptions,
  Form,
  Input,
  Select,
  Space,
  Timeline,
  Typography,
} from "antd";

import { POLICY_ACTION_LABELS as LABELS } from "@src/constants/policyGovernance.constants";
import api, {
  workbenchError,
  workbenchPreview,
} from "@src/services/credit-workbench.service";
import { Status, RequestState } from "@src/shared/components/workbenchUi";
import type {
  PolicyGovernanceProps,
  PolicyReviewValues,
} from "@src/types/policy-governance.types";

const PolicyGovernance = ({
  document,
  initialAction,
  reviewContext,
}: PolicyGovernanceProps) => {
  const cache = useQueryClient();
  const [form] = Form.useForm<PolicyReviewValues>();
  const operation = useRef({ payload: "", key: crypto.randomUUID() });
  const details = useQuery({
    queryKey: ["cw", "policy-details", document.id],
    queryFn: () =>
      api.policyDetails({
        policyVersionId: document.policyVersionId ?? document.id,
      }),
    enabled: !workbenchPreview,
    refetchInterval: (query) =>
      !query.state.error &&
      query.state.data?.blocking &&
      query.state.dataUpdateCount < 120
        ? 5000
        : false,
  });
  const metadata = useQuery({
    queryKey: ["cw", "metadata", document.id],
    queryFn: () => api.policyMetadata({ id: document.id }),
    enabled: Boolean(document.uploadFirst) && !workbenchPreview,
    retry: false,
  });
  const original = useQuery({
    queryKey: ["cw", "policy-pdf", document.id],
    queryFn: () => api.documentPreview({ id: document.id }),
    enabled: !workbenchPreview,
    staleTime: 30000,
    gcTime: 60000,
  });
  const action = Form.useWatch("action", form) ?? initialAction ?? "approve";
  const transition = useMutation({
    mutationFn: api.transitionPolicy,
    onSuccess: async () => {
      form.resetFields();
      await Promise.all([
        cache.invalidateQueries({ queryKey: ["cw", "policies"] }),
        cache.invalidateQueries({
          queryKey: ["cw", "policy-details", document.id],
        }),
        cache.invalidateQueries({ queryKey: ["cw", "metadata", document.id] }),
      ]);
    },
  });
  const values = metadata.data?.metadata?.values;
  useEffect(() => {
    if (!form.isFieldTouched("effectiveFrom"))
      form.setFieldsValue({
        effectiveFrom:
          details.data?.policy.effectiveFrom ??
          values?.effectiveFrom ??
          undefined,
        effectiveTo:
          details.data?.policy.effectiveTo ??
          values?.effectiveUntil ??
          undefined,
      });
  }, [details.data, values, form]);
  const allowed = details.data?.actions ?? [];
  const choices = (Object.keys(LABELS) as (keyof typeof LABELS)[]).filter(
    (key) => allowed.includes(key),
  );
  useEffect(() => {
    if (
      details.data?.policy.status === "approved" &&
      details.data.actions.includes("retire")
    )
      form.setFieldsValue({ action: "retire" });
  }, [details.data?.policy.status, details.data?.actions, form]);
  const displayedChoices = choices.includes(action)
    ? choices
    : [action, ...choices];
  const blocked =
    !allowed.includes(action) ||
    (action === "approve" && details.data?.blocking);
  return (
    <section className="cw-section">
      <Typography.Title level={4}>Review & governance</Typography.Title>
      <RequestState
        loading={details.isFetching && !details.data}
        error={details.error}
        retry={() => void details.refetch()}
      />
      {details.data && (
        <>
          <Alert
            type="info"
            message={
              details.data.approvalMode === "shared_operator"
                ? "Shared-operator approval — no authenticated or independent reviewer"
                : "Independent review required"
            }
            description="Source approval makes the document eligible for policy answers. Executable rules require separate validation and activation."
          />
          <Descriptions
            className="cw-section"
            column={1}
            items={[
              {
                key: "approval",
                label: "Saved approval",
                children: <Status value={details.data.policy.status} />,
              },
              {
                key: "applicability",
                label: "Applicability",
                children: <Status value={details.data.lifecycleStatus} />,
              },
              {
                key: "index",
                label: "Search indexing",
                children: details.data.indexReady ? "Ready" : "Not ready",
              },
            ]}
          />
        </>
      )}
      {original.data && /^https?:\/\//.test(original.data.url) && (
        <div className="cw-section">
          <Typography.Title level={5}>Original policy PDF</Typography.Title>
          <iframe
            title={`Original PDF: ${document.title}`}
            src={original.data.url}
            style={{ width: "100%", height: 540, border: "1px solid #deded8" }}
          />
          <Button onClick={() => void original.refetch()}>
            Refresh PDF access
          </Button>
        </div>
      )}
      {original.error && (
        <Alert type="warning" message={workbenchError(original.error)} />
      )}
      {details.data?.comparison && (
        <Collapse
          className="cw-section"
          items={[
            {
              key: "comparison",
              label: `Changes from version ${details.data.comparison.previous.version}`,
              children: (
                <>
                  {!details.data.comparison.complete && (
                    <Alert
                      type="info"
                      message="Clause comparison is waiting for both versions to finish chunking."
                    />
                  )}
                  {details.data.comparison.metadata.map((change) => (
                    <p key={change.field}>
                      <strong>{change.field}</strong>:{" "}
                      {String(change.previous ?? "Not specified")} →{" "}
                      {String(change.current ?? "Not specified")}
                    </p>
                  ))}
                  <p>
                    {details.data.comparison.addedCount} added or changed chunks
                    · {details.data.comparison.removedCount} removed or changed
                    chunks
                  </p>
                  <p className="cw-muted">
                    Text changes are detected by checksum; this is not a
                    semantic or regulatory assessment. Up to 20 changes per side
                    are shown.
                  </p>
                  {details.data.comparison.changedClauses.map(
                    (clause, index) => (
                      <blockquote key={index} className="cw-source">
                        <small>
                          {clause.change} · {clause.clause ?? "Policy passage"}{" "}
                          · Page {clause.page}
                        </small>
                        <p>{clause.text}</p>
                      </blockquote>
                    ),
                  )}
                </>
              ),
            },
          ]}
        />
      )}
      {details.data?.blocking && (
        <Alert
          className="cw-section"
          type="warning"
          message="Approval is blocked until metadata, extraction review and search indexing are complete."
        />
      )}
      {choices.length > 0 && (
        <Form
          form={form}
          layout="vertical"
          initialValues={{
            action: initialAction ?? choices[0],
            confirm: false,
          }}
          disabled={transition.isPending}
          onValuesChange={() => {
            transition.reset();
          }}
          onFinish={(input: PolicyReviewValues) => {
            const payload = {
              policyVersionId: document.policyVersionId ?? document.id,
              action: input.action,
              reason: reviewContext?.reason ?? input.reason,
              ...(input.action === "approve"
                ? {
                    effectiveFrom: input.effectiveFrom,
                    effectiveTo: input.effectiveTo || null,
                    expectedMetadataRevision: metadata.data?.metadata?.revision,
                  }
                : {}),
            };
            const fingerprint = JSON.stringify(payload);
            if (operation.current.payload !== fingerprint)
              operation.current = {
                payload: fingerprint,
                key: crypto.randomUUID(),
              };
            transition.mutate({
              ...payload,
              requestKey: operation.current.key,
            });
          }}
        >
          <Form.Item
            name="action"
            label="Review action"
            rules={[{ required: true }]}
          >
            <Select
              options={displayedChoices.map((value) => ({
                value,
                label: LABELS[value],
                disabled: !allowed.includes(value),
              }))}
            />
          </Form.Item>
          {action === "approve" && (
            <Space wrap align="start">
              <Form.Item
                name="effectiveFrom"
                label="Effective from"
                rules={[{ required: true }]}
              >
                <Input type="date" />
              </Form.Item>
              <Form.Item name="effectiveTo" label="Effective until (optional)">
                <Input type="date" />
              </Form.Item>
            </Space>
          )}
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
                name="confirm"
                valuePropName="checked"
                rules={[
                  {
                    validator: async (_rule, value: boolean) => {
                      if (!value)
                        throw new Error(
                          "Confirm that you reviewed the source document",
                        );
                    },
                  },
                ]}
              >
                <Checkbox>
                  I reviewed the original document and extracted information.
                </Checkbox>
              </Form.Item>
            </>
          )}
          <Button
            type="primary"
            htmlType="submit"
            disabled={
              Boolean(blocked) ||
              workbenchPreview ||
              Boolean(
                reviewContext &&
                (reviewContext.reason.trim().length < 10 ||
                  !reviewContext.confirmed),
              )
            }
            loading={transition.isPending}
          >
            {LABELS[action]}
          </Button>
        </Form>
      )}
      {transition.isError && (
        <Alert
          className="cw-section"
          type="error"
          message={workbenchError(transition.error)}
        />
      )}
      {transition.isSuccess && (
        <Alert
          className="cw-section"
          type="success"
          message="Policy action saved"
        />
      )}
      <Typography.Title level={5}>Approval history</Typography.Title>
      {details.data?.history.length ? (
        <Timeline
          items={details.data.history.map((event) => ({
            key: event.id,
            children: (
              <>
                <strong>
                  {event.action
                    .replace("policy_metadata.", "Metadata ")
                    .replace("policy.", "")
                    .replaceAll("_", " ")}
                </strong>
                {event.details.previousStatus &&
                  event.details.resultingStatus && (
                    <p>
                      {event.details.previousStatus} →{" "}
                      {event.details.resultingStatus}
                    </p>
                  )}
                <p>{event.details.reason}</p>
                <small>
                  {new Date(event.recordedAt).toLocaleString()} ·{" "}
                  {event.actorSubject} (unverified operator)
                </small>
              </>
            ),
          }))}
        />
      ) : (
        <p>No policy actions have been recorded.</p>
      )}
    </section>
  );
};
export default PolicyGovernance;
