import { generatePath } from "react-router-dom";
import { queryOptions } from "@tanstack/react-query";
import { deserialize } from "serializr";

import { axiosInstance } from "@src/interceptor/interceptor";

import { PolicyModel } from "@src/models/policy.model";
import { QueryKey } from "@src/constants/queryKeys";
import type { IdQueryParams } from "@src/types/legacy-services.types";
import { API_ROUTES } from "@src/constants/apiRoutes";
import { Borrower, BorrowerWorkspace } from "@src/models/borrower.model";

export const borrowerService = () => {
  const fetchBorrowers = async () => {
    const response = (
      await axiosInstance.get<{ borrowers: Borrower[] }>(
        API_ROUTES.GET_BORROWERS,
      )
    ).data.borrowers;
    const result = deserialize(Borrower, response);
    return result;
  };
  const fetchBorrower = async (id: string) => {
    const response = (
      await axiosInstance.get<BorrowerWorkspace>(
        generatePath(API_ROUTES.GET_BORROWER, { id: encodeURIComponent(id) }),
      )
    ).data;
    const result = deserialize(BorrowerWorkspace, response);
    return result;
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
        const response = await axiosInstance.get<{ policies: unknown[] }>(
          API_ROUTES.POLICIES,
        );
        const policies = deserialize(PolicyModel, response.data.policies);
        return policies;
      },
    });
  };

  return { getBorrowers, getBorrower, getPolicies };
};
