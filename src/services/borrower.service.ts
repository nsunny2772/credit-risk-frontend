import { queryOptions } from "@tanstack/react-query";

import { http } from "@src/interceptor/interceptor";
import type {
  Borrower,
  BorrowerWorkspace,
  Policy,
} from "@src/models/borrower.model";
import { QueryKey } from "@src/constants/queryKeys";
import type { IdQueryParams } from "@src/types/legacy-services.types";

export const borrowerService = () => {
  const fetchBorrowers = async () => {
    const response = (
      await http.get<{ borrowers: Borrower[] }>("/api/borrowers")
    ).data.borrowers;
    return response;
  };
  const fetchBorrower = async (id: string) => {
    const response = (
      await http.get<BorrowerWorkspace>(
        `/api/borrowers/${encodeURIComponent(id)}`,
      )
    ).data;
    return response;
  };
  const fetchPolicies = async () => {
    const response = (await http.get<{ policies: Policy[] }>("/api/policies"))
      .data.policies;
    return response;
  };
  const getBorrowers = () => {
    return queryOptions({
      retry: false,
      queryKey: [QueryKey.BORROWERS],
      queryFn: async () => {
        const response = await fetchBorrowers();
        return response;
      },
    });
  };
  const getBorrower = (params: IdQueryParams = {}) => {
    const { id } = params;
    return queryOptions({
      retry: false,
      queryKey: [QueryKey.BORROWER, id],
      queryFn: async () => {
        if (!id)
          throw new Error(
            "Select the required record before loading its information",
          );
        const response = await fetchBorrower(id);
        return response;
      },
      enabled: Boolean(id),
    });
  };
  const getPolicies = () => {
    return queryOptions({
      retry: false,
      queryKey: [QueryKey.POLICIES],
      queryFn: async () => {
        const response = await fetchPolicies();
        return response;
      },
    });
  };
  return { getBorrowers, getBorrower, getPolicies };
};
