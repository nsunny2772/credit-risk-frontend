import { deserialize } from "serializr";
import { generatePath } from "react-router-dom";
import { queryOptions, mutationOptions } from "@tanstack/react-query";

import { queryClient } from "@src/config/queryClient";
import { axiosInstance } from "@src/interceptor/interceptor";
import { InvestigationRun } from "@src/models/investigation.model";
import { investigationRunSchema } from "@src/shared/utils/investigation";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  CaseQueryParams,
  StartInvestigation,
  RetryInvestigation,
  RequiredInvestigationInput,
  CheckedInvestigationInput,
  InvestigationQueryParams,
} from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";

export const investigationIsRunning = (run: InvestigationRun) =>
  Object.values(run.agents).some(
    (agent) => agent.status === "queued" || agent.status === "running",
  );
export const investigationService = () => {
  const key = (caseId?: string, runId?: string) => [
    QueryKey.INVESTIGATION,
    caseId,
    runId,
  ];
  const fetchInvestigationCapabilities = async () => {
    const capabilities = (
      await axiosInstance.get<{
        enabled: boolean;
        configured: boolean;
        syntheticOnly: boolean;
      }>(API_ROUTES.GET_INVESTIGATION_CAPABILITIES)
    ).data;
    if (
      !capabilities ||
      typeof capabilities.enabled !== "boolean" ||
      typeof capabilities.configured !== "boolean" ||
      capabilities.syntheticOnly !== true
    )
      throw new Error("Invalid investigation availability response");
    return capabilities;
  };
  const fetchLatestInvestigation = async (caseId: string) => {
    const { data } = await axiosInstance.get<{ run: InvestigationRun | null }>(
      generatePath(API_ROUTES.GET_LATEST_INVESTIGATION, {
        caseId: encodeURIComponent(caseId),
      }),
    );
    if (!data || !("run" in data))
      throw new Error("Invalid investigation response");
    return data.run === null ? null : checkedRun({ run: data.run, caseId });
  };
  const getInvestigationCapabilities = () => {
    return queryOptions({
      queryKey: [QueryKey.INVESTIGATION_CAPABILITIES],
      queryFn: async () => {
        const response = await fetchInvestigationCapabilities();
        return response;
      },
      retry: false,
    });
  };
  const getLatestInvestigation = (params: CaseQueryParams = {}) => {
    const { caseId, enabled = true } = params;
    return queryOptions({
      queryKey: [QueryKey.LATEST_INVESTIGATION, caseId],
      queryFn: async () => {
        if (!caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await fetchLatestInvestigation(caseId);
        return response;
      },
      enabled: Boolean(caseId && enabled),
      retry: false,
    });
  };
  const checkedRun = ({ run, caseId, runId }: CheckedInvestigationInput) => {
    if (!investigationRunSchema.isValidSync(run, { strict: true }))
      throw new Error("Invalid investigation response");
    if (run.caseId !== caseId || !run.id || (runId && run.id !== runId))
      throw new Error(
        "Investigation response does not match this case and run",
      );
    const result = deserialize(InvestigationRun, run);
    return result;
  };
  const startInvestigation = async ({
    caseId,
    requestKey,
  }: StartInvestigation) => {
    const { data } = await axiosInstance.post<InvestigationRun>(
      generatePath(API_ROUTES.GET_LATEST_INVESTIGATION, {
        caseId: encodeURIComponent(caseId),
      }),
      {},
      {
        headers: { "Idempotency-Key": requestKey },
      },
    );
    return checkedRun({ run: data, caseId });
  };
  const fetchInvestigation = async ({
    caseId,
    runId,
    signal,
  }: RequiredInvestigationInput) => {
    const { data } = await axiosInstance.get<InvestigationRun>(
      generatePath(API_ROUTES.GET_INVESTIGATION, {
        caseId: encodeURIComponent(caseId),
        runId: encodeURIComponent(runId),
      }),
      { signal },
    );
    return checkedRun({ run: data, caseId, runId });
  };
  const retryInvestigation = async ({
    caseId,
    runId,
    requestKey,
    agent,
    failedAttemptId,
  }: RetryInvestigation) => {
    const { data } = await axiosInstance.post<InvestigationRun>(
      generatePath(API_ROUTES.RETRY_INVESTIGATION, {
        caseId: encodeURIComponent(caseId),
        runId: encodeURIComponent(runId),
      }),
      {
        agent,
        failedAttemptId,
      },
      { headers: { "Idempotency-Key": requestKey } },
    );
    return checkedRun({ run: data, caseId, runId });
  };
  const getInvestigation = (params: InvestigationQueryParams = {}) => {
    const { caseId, runId, signal: externalSignal } = params;
    return queryOptions({
      queryKey: key(caseId, runId),
      queryFn: async ({ signal }) => {
        if (!runId || !caseId)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await fetchInvestigation({
          caseId,
          runId,
          signal: externalSignal ?? signal,
        });
        return response;
      },
      enabled: Boolean(caseId && runId),
      refetchInterval: (query) =>
        query.state.data && investigationIsRunning(query.state.data)
          ? 2000
          : false,
      retry: false,
    });
  };
  const startInvestigationOptions = () =>
    mutationOptions({
      mutationFn: startInvestigation,
      retry: false,
      onSuccess: (run) => {
        queryClient.setQueryData(key(run.caseId, run.id), run);
        queryClient.setQueryData(
          [QueryKey.LATEST_INVESTIGATION, run.caseId],
          run,
        );
      },
    });
  const retryInvestigationOptions = () =>
    mutationOptions({
      mutationFn: retryInvestigation,
      retry: false,
      onMutate: async ({ caseId, runId }) => {
        await queryClient.cancelQueries({ queryKey: key(caseId, runId) });
      },
      onSuccess: async (run) => {
        await queryClient.cancelQueries({ queryKey: key(run.caseId, run.id) });
        queryClient.setQueryData(key(run.caseId, run.id), run);
        queryClient.setQueryData(
          [QueryKey.LATEST_INVESTIGATION, run.caseId],
          run,
        );
      },
    });
  return {
    getInvestigationCapabilities,
    getLatestInvestigation,
    startInvestigation,
    retryInvestigation,
    getInvestigation,
    startInvestigationOptions,
    retryInvestigationOptions,
  };
};
export type {
  StartInvestigation,
  RetryInvestigation,
} from "@src/types/legacy-services.types";
