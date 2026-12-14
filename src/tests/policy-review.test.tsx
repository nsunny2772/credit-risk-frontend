import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import PoliciesPage from "@src/views/creditWorkbench/PoliciesPage";
import type { DocumentRecord } from "@src/types/credit-workbench.types";

const api = vi.hoisted(() => ({
  getDocuments: vi.fn(),
  getRuleSets: vi.fn(),
  getExtraction: vi.fn(),
  getEmbeddings: vi.fn(),
  getDocumentPreview: vi.fn(),
  getPolicyDetails: vi.fn(),
  answer: vi.fn(),
}));
vi.mock("@src/services/credit-workbench.service", async (importOriginal) => {
  const actual =
    await importOriginal<
      typeof import("@src/services/credit-workbench.service")
    >();
  const real = actual.creditWorkbenchService();
  return { ...actual, creditWorkbenchService: () => ({ ...real, ...api }) };
});
const mockServiceQuery = (
  method: ReturnType<typeof vi.fn>,
  result: unknown,
  key: string,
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

const document: DocumentRecord = {
  id: "synthetic-policy",
  policyVersionId: "synthetic-policy",
  type: "policy",
  applicationId: null,
  documentType: "policy",
  title: "Synthetic Lending Policy",
  policyKey: "SYNTHETIC",
  policyVersion: "1",
  productCode: "SME_TERM",
  fileName: "synthetic.pdf",
  mediaType: "application/pdf",
  byteSize: 100,
  sha256: "a".repeat(64),
  status: "uploaded",
  processingStatus: "PARSED",
  createdAt: "2026-12-14T00:00:00Z",
  policyStatus: "approved",
  lifecycleStatus: "active",
  effectiveFrom: "2026-12-01",
};
const show = () =>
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
      <PoliciesPage />
    </QueryClientProvider>,
  );
afterEach(() => vi.restoreAllMocks());
const setup = () => {
  mockServiceQuery(
    api.getDocuments,
    {
      attachments: [document],
      nextCursor: null,
    },
    "getDocuments",
    false,
  );
  mockServiceQuery(api.getRuleSets, [], "getRuleSets", false);
  mockServiceQuery(
    api.getExtraction,
    new Error("Synthetic extraction not loaded"),
    "getExtraction",
    true,
  );
  mockServiceQuery(api.getEmbeddings, { runs: [] }, "getEmbeddings", false);
  mockServiceQuery(
    api.getDocumentPreview,
    {
      url: "https://example.invalid/synthetic.pdf",
      expiresAt: "2026-12-14T00:10:00Z",
    },
    "getDocumentPreview",
    false,
  );
  mockServiceQuery(
    api.getPolicyDetails,
    {
      policy: {
        id: document.id,
        version: "1",
        status: "approved",
        effectiveFrom: "2026-12-01",
        effectiveTo: null,
        approvedBy: "local-workbench-operator",
        approvedAt: "2026-12-14T00:00:00Z",
      },
      lifecycleStatus: "active",
      actions: ["view_details", "view_original", "retire"],
      blocking: false,
      indexReady: true,
      approvalMode: "shared_operator",
      operatorVerified: false,
      comparison: null,
      history: [
        {
          id: "audit-1",
          action: "policy.approve",
          actorSubject: "local-workbench-operator",
          recordedAt: "2026-12-14T00:00:00Z",
          details: {
            previousStatus: "draft",
            resultingStatus: "approved",
            reason: "Verified synthetic source evidence",
          },
        },
      ],
    },
    "getPolicyDetails",
    false,
  );
};
it("shows saved status and moves governance/history into the selected-policy drawer", async () => {
  setup();
  show();
  const user = userEvent.setup();
  expect(
    await screen.findByText("Synthetic Lending Policy"),
  ).toBeInTheDocument();
  expect(
    screen.queryByText("Policy approval & version governance"),
  ).not.toBeInTheDocument();
  await user.click(screen.getByRole("button", { name: "View details" }));
  expect(
    await screen.findByText("Verified synthetic source evidence"),
  ).toBeInTheDocument();
  expect(screen.getByText(/Shared-operator approval/)).toBeInTheDocument();
  expect(
    screen.queryByLabelText("Policy version for governance"),
  ).not.toBeInTheDocument();
  expect(screen.getAllByLabelText("Review reason")).toHaveLength(1);
  expect(
    screen.getByRole("checkbox", {
      name: "I reviewed the original PDF and any flagged extracted information.",
    }),
  ).toBeInTheDocument();
  expect(api.getPolicyDetails).toHaveBeenCalledWith({
    policyVersionId: document.id,
  });
});
it("keeps version and historical-date selection in advanced filters and submits the simple question", async () => {
  setup();
  const answer = api.answer.mockResolvedValue({
    status: "insufficient_evidence",
    claims: [],
    sources: [],
  });
  show();
  const user = userEvent.setup();
  await screen.findByText("Synthetic Lending Policy");
  expect(
    screen.queryByLabelText("Historical effective date (optional)"),
  ).not.toBeInTheDocument();
  await user.click(screen.getByLabelText("Loan product"));
  await user.click(await screen.findByTitle("SME_TERM"));
  await user.type(
    screen.getByLabelText("Question"),
    "What documents are required?",
  );
  await user.click(
    screen.getByRole("button", { name: "Find a sourced answer" }),
  );
  await waitFor(() => expect(answer).toHaveBeenCalled());
  expect(answer.mock.calls[0]?.[0]).toMatchObject({
    productCode: "SME_TERM",
    query: "What documents are required?",
  });
  expect(answer.mock.calls[0]?.[0]?.policyVersionId).toBeUndefined();
  expect(answer.mock.calls[0]?.[0]?.assessmentDate).toBeUndefined();
});
