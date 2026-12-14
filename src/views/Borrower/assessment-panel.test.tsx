import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, it, vi } from "vitest";

import { axiosInstance } from "@src/interceptor/interceptor";
import { savedAssessment } from "@src/tests/assessment.fixture";
import { AssessmentPanel } from "./AssessmentPanel";

afterEach(() => vi.restoreAllMocks());
it("reuses the request key while a run has not been confirmed", async () => {
  vi.spyOn(axiosInstance, "get").mockResolvedValue({
    data: { assessments: [savedAssessment] },
  });
  const post = vi
    .spyOn(axiosInstance, "post")
    .mockRejectedValue(new Error("The response was not confirmed"));
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  render(
    <QueryClientProvider client={client}>
      <AssessmentPanel caseId="C-2084" />
    </QueryClientProvider>,
  );
  const user = userEvent.setup();
  const button = await screen.findByRole("button", {
    name: "Rerun assessment",
  });
  await user.click(button);
  await waitFor(() => expect(post).toHaveBeenCalledTimes(1));
  await waitFor(() => expect(button).toBeEnabled());
  await user.click(button);
  await waitFor(() => expect(post).toHaveBeenCalledTimes(2));
  expect(post.mock.calls[0]?.[2]?.headers?.["Idempotency-Key"]).toEqual(
    post.mock.calls[1]?.[2]?.headers?.["Idempotency-Key"],
  );
  expect(post.mock.calls[0]?.[0]).toBe("/api/cases/C-2084/assessments");
  client.clear();
});
