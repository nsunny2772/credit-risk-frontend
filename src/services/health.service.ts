import { queryOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import type { HealthResponse } from "@src/models/health.model";
import { QueryKey } from "@src/constants/queryKeys";

export const healthService = () => {
  const fetchHealth = async () => {
    const response = (await http.get<HealthResponse>("/health/ready")).data;
    return response;
  };
  const getHealth = () => {
    return queryOptions({
      retry: false,
      queryKey: [QueryKey.HEALTH],
      queryFn: async () => {
        const response = await fetchHealth();
        return response;
      },
    });
  };
  return { getHealth };
};
