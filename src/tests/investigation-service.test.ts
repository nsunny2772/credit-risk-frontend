import { QueryClient } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";

import { axiosInstance } from "@src/interceptor/interceptor";
import type {
  AgentAttempt,
  InvestigationRun,
} from "@src/models/investigation.model";
import {
  investigationService,
  investigationIsRunning,
} from "@src/services/investigation.service";

const {
  getInvestigation,
  getLatestInvestigation,
  getInvestigationCapabilities,
  startInvestigation,
  retryInvestigation,
} = investigationService();
const client = new QueryClient({
  defaultOptions: { queries: { retry: false, gcTime: 0 } },
});

const attempt = (
  agent: AgentAttempt["agent"],
  status: AgentAttempt["status"],
): AgentAttempt => ({
  id: `${agent}-attempt`,
  agent,
  status,
  model: "test-model",
  startedAt: null,
  completedAt: null,
  findings: [],
  error: null,
  toolCalls: 0,
});

const run = (): InvestigationRun => ({
  id: "run-1",
  caseId: "C-2084",
  createdAt: "2026-09-04T00:00:00Z",
  completedAt: null,
  inputs: {
    borrower: {
      id: "B-2084",
      name: "Synthetic",
      assessmentDate: "2026-09-04",
      synthetic: true,
    },
    evidence: {
      accounts: [],
      loans: [],
      instalments: [],
      repayments: [],
      transfers: [],
      statements: [],
      transactions: [],
    },
  },
  agents: {
    repayment: attempt("repayment", "completed"),
    cash_flow: attempt("cash_flow", "running"),
  },
  followUp: null,
});

afterEach(() => {
  vi.restoreAllMocks();
  client.clear();
});

describe("investigation API client", () => {
  it("rejects malformed states and swapped agent identities before caching them", async () => {
    const get = vi.spyOn(axiosInstance, "get");
    const invalid = run();
    invalid.agents.cash_flow.agent = "repayment";
    get.mockResolvedValue({ data: invalid });
    await expect(
      client.fetchQuery(getInvestigation({ caseId: "C-2084", runId: "run-1" })),
    ).rejects.toThrow("Invalid investigation response");
    get.mockResolvedValue({ data: { ...run(), agents: null } });
    await expect(
      client.fetchQuery(getInvestigation({ caseId: "C-2084", runId: "run-1" })),
    ).rejects.toThrow("Invalid investigation response");
    get.mockResolvedValue({ data: null });
    await expect(
      client.fetchQuery(getInvestigation({ caseId: "C-2084", runId: "run-1" })),
    ).rejects.toThrow("Invalid investigation response");
  });

  it("does not treat malformed availability or latest responses as an enabled empty case", async () => {
    const get = vi.spyOn(axiosInstance, "get").mockResolvedValue({
      data: { enabled: "true", configured: true, syntheticOnly: true },
    });
    await expect(
      client.fetchQuery(getInvestigationCapabilities()),
    ).rejects.toThrow("Invalid investigation availability");
    get.mockResolvedValue({ data: {} });
    await expect(
      client.fetchQuery(getLatestInvestigation({ caseId: "C-2084" })),
    ).rejects.toThrow("Invalid investigation response");
    get.mockResolvedValue({ data: { run: null } });
    await expect(
      client.fetchQuery(getLatestInvestigation({ caseId: "C-2084" })),
    ).resolves.toBeNull();
  });
  it("starts with server-owned evidence and the supplied idempotency key", async () => {
    const post = vi
      .spyOn(axiosInstance, "post")
      .mockResolvedValue({ data: run() });
    await expect(
      startInvestigation({ caseId: "C-2084", requestKey: "request-1" }),
    ).resolves.toEqual(run());
    expect(post).toHaveBeenCalledWith(
      "/api/cases/C-2084/investigations",
      {},
      { headers: { "Idempotency-Key": "request-1" } },
    );
  });

  it("passes cancellation and rejects wrong-case or wrong-run responses", async () => {
    const signal = new AbortController().signal;
    const get = vi
      .spyOn(axiosInstance, "get")
      .mockResolvedValue({ data: run() });
    await client.fetchQuery(
      getInvestigation({ caseId: "C-2084", runId: "run-1", signal: signal }),
    );
    expect(get).toHaveBeenCalledWith("/api/cases/C-2084/investigations/run-1", {
      signal,
    });
    await expect(
      client.fetchQuery(getInvestigation({ caseId: "C-9999", runId: "run-1" })),
    ).rejects.toThrow(/does not match/);
    await expect(
      client.fetchQuery(getInvestigation({ caseId: "C-2084", runId: "run-2" })),
    ).rejects.toThrow(/does not match/);
  });

  it("retries only the named failed attempt without resending financial inputs", async () => {
    const post = vi
      .spyOn(axiosInstance, "post")
      .mockResolvedValue({ data: run() });
    const result = await retryInvestigation({
      caseId: "C-2084",
      runId: "run-1",
      requestKey: "retry-1",
      agent: "cash_flow",
      failedAttemptId: "old-attempt",
    });
    expect(post).toHaveBeenCalledWith(
      "/api/cases/C-2084/investigations/run-1/retry",
      { agent: "cash_flow", failedAttemptId: "old-attempt" },
      { headers: { "Idempotency-Key": "retry-1" } },
    );
    expect(result.agents.repayment).toEqual(run().agents.repayment);
  });

  it("keeps polling while either agent runs and stops when both settle", () => {
    const data = run();
    expect(investigationIsRunning(data)).toBe(true);
    data.agents.cash_flow.status = "queued";
    expect(investigationIsRunning(data)).toBe(true);
    data.agents.cash_flow.status = "failed";
    expect(investigationIsRunning(data)).toBe(false);
    expect(data.agents.repayment.status).toBe("completed");
  });

  it("propagates request failures without manufacturing a successful run", async () => {
    vi.spyOn(axiosInstance, "post").mockRejectedValue(new Error("Unavailable"));
    await expect(
      startInvestigation({ caseId: "C-2084", requestKey: "request-1" }),
    ).rejects.toThrow("Unavailable");
  });
});
