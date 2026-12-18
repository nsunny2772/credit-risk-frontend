import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Alert, Button, Card, Space, Typography, Upload } from "antd";

import {
  DOCUMENT_UPLOAD_MESSAGES,
  MAX_POLICY_FILE_SIZE,
} from "@src/constants/document.constants";
import { documentService } from "@src/services/document.service";

const { uploadDocumentOptions } = documentService();

export const PolicyUpload = () => {
  const [file, setFile] = useState<File | null>(null);
  const upload = useMutation(uploadDocumentOptions());

  const selectFile = (selected: File) => {
    upload.reset();
    setFile(selected);
    return Upload.LIST_IGNORE;
  };

  const uploadPolicy = () => {
    if (!file) return;
    upload.mutate(file, { onSuccess: () => setFile(null) });
  };

  const invalid = Boolean(
    file &&
    (!file.name.toLowerCase().endsWith(".pdf") ||
      !file.size ||
      file.size > MAX_POLICY_FILE_SIZE),
  );

  return (
    <Card title="Upload policy PDF" style={{ marginBottom: 24 }}>
      <Space direction="vertical" size="middle" style={{ width: "100%" }}>
        <Typography.Text type="secondary">
          Select a PDF up to 20 MiB. The file uploads directly to S3.
        </Typography.Text>
        <Space wrap>
          <Upload
            accept=".pdf,application/pdf"
            beforeUpload={selectFile}
            showUploadList={false}
            disabled={upload.isPending}
          >
            <Button disabled={upload.isPending}>Choose PDF</Button>
          </Upload>
          {file && <Typography.Text>{file.name}</Typography.Text>}
          <Button
            type="primary"
            onClick={uploadPolicy}
            disabled={!file || invalid}
            loading={upload.isPending}
          >
            Upload policy
          </Button>
        </Space>
        {invalid && (
          <Alert
            type="error"
            message={DOCUMENT_UPLOAD_MESSAGES.INVALID_FILE}
            showIcon
          />
        )}
        {upload.isError && (
          <Alert type="error" showIcon message={upload.error.message} />
        )}
        {upload.isSuccess && (
          <Alert
            type="success"
            showIcon
            message={DOCUMENT_UPLOAD_MESSAGES.UPLOAD_COMPLETE}
          />
        )}
      </Space>
    </Card>
  );
};
