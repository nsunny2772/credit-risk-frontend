import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { type UploadedDocument } from "@src/services/document-upload.service";
import { DocumentUploads } from "@src/views/Underwriting/DocumentUploads";

const documentApi = vi.hoisted(() => ({
  getCapabilities: vi.fn(),
  getDocuments: vi.fn(),
  getDocumentDownload: vi.fn(),
  reserveDocument: vi.fn(),
  uploadDocument: vi.fn(),
}));
vi.mock("@src/services/document-upload.service", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@src/services/document-upload.service")
    >();
  const real = actual.documentUploadService();
  return {
    ...actual,
    documentUploadService: () => ({ ...real, ...documentApi }),
  };
});
const mockServiceQuery = (
  method: ReturnType<typeof vi.fn>,
  result: unknown,
  key: string = "getDocumentDownload",
  fail = false,
) => {
  const fetch = fail
    ? vi.fn().mockRejectedValue(result)
    : vi.fn().mockResolvedValue(result);
  method.mockImplementation((params: unknown) => ({
    queryKey: ["service-fixture", key, params],
    queryFn: () => fetch(params),
  }));
  return fetch;
};

const document: UploadedDocument = {
  id: "doc-1",
  kind: "policy",
  applicationId: null,
  documentType: "policy",
  title: "SME policy",
  policyKey: "SME",
  policyVersion: "v1",
  productCode: "SME",
  fileName: "policy.pdf",
  mediaType: "application/pdf",
  byteSize: 100,
  sha256: "a".repeat(64),
  status: "stored",
  createdAt: "2026-12-09T10:00:00Z",
  storedAt: "2026-12-09T10:01:00Z",
  processingStatus: "not_started",
};
const show = (role = "owner") =>
  render(
    <QueryClientProvider
      client={
        new QueryClient({
          defaultOptions: {
            queries: { retry: false },
            mutations: { retry: false },
          },
        })
      }
    >
      <DocumentUploads
        subject="user-a"
        organizationId="bank-a"
        role={role}
        kind="policy"
      />
    </QueryClientProvider>,
  );
afterEach(() => vi.restoreAllMocks());
it("disables uploads honestly when private storage is not configured", async () => {
  mockServiceQuery(
    documentApi.getCapabilities,
    {
      storage: "not_configured",
      maxBytes: 20971520,
      policyFormats: ["application/pdf"],
      borrowerFormats: [],
    },
    "getCapabilities",
    false,
  );
  mockServiceQuery(
    documentApi.getDocuments,
    {
      documents: [],
      nextCursor: null,
    },
    "getDocuments",
    false,
  );
  show();
  expect(
    await screen.findByText("Document uploads are not configured yet"),
  ).toBeInTheDocument();
  expect(screen.getByLabelText("Choose policy document")).toBeDisabled();
  expect(
    screen.getByRole("button", { name: "Upload original" }),
  ).toBeDisabled();
});
it("preserves read-only access and keeps stored originals unprocessed rather than approved", async () => {
  mockServiceQuery(
    documentApi.getCapabilities,
    {
      storage: "configured",
      maxBytes: 20971520,
      policyFormats: ["application/pdf"],
      borrowerFormats: [],
    },
    "getCapabilities",
    false,
  );
  mockServiceQuery(
    documentApi.getDocuments,
    {
      documents: [document],
      nextCursor: null,
    },
    "getDocuments",
    false,
  );
  mockServiceQuery(documentApi.getDocumentDownload, {
    url: "https://example.test/temporary-signed-link",
    expiresAt: new Date(Date.now() + 60000).toISOString(),
  });
  show("viewer");
  expect(await screen.findByText("Original stored")).toBeInTheDocument();
  expect(screen.getByText("Unprocessed · unverified")).toBeInTheDocument();
  expect(
    screen.queryByRole("button", { name: "Upload original" }),
  ).not.toBeInTheDocument();
  await userEvent.click(
    screen.getByRole("button", { name: "Get download link" }),
  );
  expect(
    await screen.findByRole("link", {
      name: "Download original · expires shortly",
    }),
  ).toHaveAttribute("rel", "noopener noreferrer");
  expect(documentApi.getDocumentDownload).toHaveBeenCalledWith({
    organizationId: "bank-a",
    id: "doc-1",
  });
});
