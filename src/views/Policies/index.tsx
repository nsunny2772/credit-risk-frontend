import { useQuery } from "@tanstack/react-query";
import {
  Alert,
  Card,
  Empty,
  List,
  Progress,
  Space,
  Tag,
  Typography,
} from "antd";

import { documentService } from "@src/services/document.service";

import { PolicyUpload } from "./PolicyUpload";

const { getPolicyDocuments } = documentService();

export const Policies = () => {
  const documents = useQuery(getPolicyDocuments());

  return (
    <section>
      <Typography.Text type="secondary">REFERENCE LIBRARY</Typography.Text>
      <Typography.Title level={1}>Policy documents</Typography.Title>
      <Typography.Paragraph type="secondary">
        Upload policy PDFs and view their processing status.
      </Typography.Paragraph>
      <PolicyUpload />
      <Card title="Uploaded policies">
        {documents.isError ? (
          <Alert type="error" showIcon message={documents.error.message} />
        ) : (
          <List
            loading={documents.isLoading}
            dataSource={documents.data ?? []}
            locale={{
              emptyText: <Empty description="No uploaded policies yet" />,
            }}
            renderItem={(document) => (
              <List.Item>
                <Space direction="vertical" style={{ width: "100%" }}>
                  <Space wrap>
                    <Typography.Text strong>{document.title}</Typography.Text>
                    <Tag>{document.processStatus ?? "Not started"}</Tag>
                  </Space>
                  <Typography.Text type="secondary">
                    {document.originalName} · Version {document.version}
                  </Typography.Text>
                  <Progress
                    percent={document.progressPercentage}
                    size="small"
                  />
                </Space>
              </List.Item>
            )}
          />
        )}
      </Card>
    </section>
  );
};
