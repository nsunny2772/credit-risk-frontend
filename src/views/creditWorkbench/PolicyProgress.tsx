import {
  Alert,
  Button,
  Progress,
  Space,
  Tag,
  Timeline,
  Typography,
} from "antd";

import { DOCUMENT_STAGE_LABELS } from "@src/constants/workbench.constants";
import { useDocumentProgress } from "@src/hooks/useDocumentProgress";
import { workbenchError } from "@src/services/credit-workbench.service";
import type { PolicyProgressProps } from "@src/types/workbench-ui.types";

const STAGE_COLORS: Record<string, string> = {
  COMPLETED: "green",
  PROCESSING: "blue",
  FAILED: "red",
  REVIEW_REQUIRED: "gold",
  SKIPPED: "gray",
  PENDING: "gray",
};
const CONNECTION_LABELS = {
  connecting: "Connecting to live updates",
  live: "Live updates connected",
  offline: "Live updates unavailable",
} as const;

const PolicyProgress = ({ documentId }: PolicyProgressProps) => {
  const { snapshot, connection, loading, error, refresh } = useDocumentProgress(
    { documentId },
  );
  if (loading)
    return (
      <Typography.Paragraph className="cw-section">
        Loading processing progress…
      </Typography.Paragraph>
    );
  if (!snapshot)
    return error ? (
      <Alert
        className="cw-section"
        type="error"
        message="Unable to load processing progress"
        description={workbenchError(error)}
        action={<Button onClick={() => void refresh()}>Retry</Button>}
      />
    ) : null;
  const completed = snapshot.stages.filter((stage) =>
    ["COMPLETED", "SKIPPED"].includes(stage.status),
  ).length;
  const percent = snapshot.stages.length
    ? Math.round((completed / snapshot.stages.length) * 100)
    : 0;
  const alert =
    snapshot.overallStatus === "FAILED"
      ? {
          type: "error" as const,
          message: "Processing failed",
          description:
            snapshot.failure?.message ??
            "The document could not be processed. Retry processing after checking the source file.",
        }
      : snapshot.overallStatus === "REVIEW_REQUIRED"
        ? {
            type: "warning" as const,
            message: "Processing paused for analyst review",
            description:
              "Confirm the flagged policy metadata before structure-aware chunking continues.",
          }
        : snapshot.overallStatus === "COMPLETED"
          ? {
              type: "success" as const,
              message: "Document processing completed",
              description:
                "Text extraction, validation and structure-aware chunking are complete. Search indexing and policy approval remain separate steps.",
            }
          : {
              type: "info" as const,
              message: snapshot.message,
              description:
                "Processing continues in the background. This page can be closed and reopened without losing the current stage.",
            };
  return (
    <section className="cw-section">
      <Space wrap>
        <Typography.Title level={4} style={{ margin: 0 }}>
          Processing progress
        </Typography.Title>
        <Tag color={connection === "live" ? "green" : "default"}>
          {CONNECTION_LABELS[connection]}
        </Tag>
        <Tag>{snapshot.overallStatus.replaceAll("_", " ")}</Tag>
      </Space>
      <Progress
        className="cw-section"
        percent={percent}
        status={
          snapshot.overallStatus === "FAILED"
            ? "exception"
            : snapshot.overallStatus === "COMPLETED"
              ? "success"
              : "active"
        }
      />
      <Alert
        showIcon
        type={alert.type}
        message={alert.message}
        description={alert.description}
      />
      {connection === "offline" && (
        <Alert
          className="cw-section"
          type="warning"
          message="Live updates are offline"
          description="The saved status is still shown. Reconnect or refresh to recover the latest stage; processing continues on the server."
          action={
            <Button onClick={() => void refresh()}>Refresh status</Button>
          }
        />
      )}
      <Timeline
        className="cw-section"
        items={snapshot.stages.map((stage) => ({
          key: stage.stage,
          color: STAGE_COLORS[stage.status] ?? "gray",
          children: (
            <>
              <Space wrap>
                <Typography.Text
                  strong={["PROCESSING", "FAILED", "REVIEW_REQUIRED"].includes(
                    stage.status,
                  )}
                >
                  {DOCUMENT_STAGE_LABELS[stage.stage] ??
                    stage.stage.replaceAll("_", " ")}
                </Typography.Text>
                {stage.status !== "PENDING" && (
                  <Tag color={STAGE_COLORS[stage.status]}>
                    {stage.status.replaceAll("_", " ")}
                  </Tag>
                )}
              </Space>
              {stage.errorCode && (
                <p className="cw-muted">
                  {stage.errorCode.replaceAll("_", " ").toLowerCase()}
                </p>
              )}
              {stage.completedAt && (
                <small className="cw-muted">
                  {new Date(stage.completedAt).toLocaleString()}
                </small>
              )}
            </>
          ),
        }))}
      />
      <Typography.Paragraph type="secondary" className="cw-muted">
        PostgreSQL records each stage before an update is published. Reopening
        this policy restores the latest saved status.
      </Typography.Paragraph>
    </section>
  );
};
export default PolicyProgress;
