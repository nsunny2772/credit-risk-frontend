import { queryOptions } from "@tanstack/react-query";

import { underwritingHttp } from "@src/interceptor/interceptor";
import { QueryKey } from "@src/constants/queryKeys";
import type {
  Organization,
  LoanApplication,
  ApplicationWorkspace,
  LegacyOrganizationQueryParams,
  NewOrganizationInput,
  LegacyApplicationsQueryParams,
  LegacyApplicationQueryParams,
  LegacyApplicationCreation,
} from "@src/types/legacy-services.types";

export const underwritingService = () => {
  const getOrganizations = (params: LegacyOrganizationQueryParams = {}) => {
    const { subject } = params;
    return queryOptions({
      retry: false,
      queryKey: [QueryKey.UNDERWRITING, subject, QueryKey.ORGANIZATIONS],
      enabled: true,
      queryFn: async () => {
        const result = (
          await underwritingHttp.get<{ organizations: Organization[] }>(
            "/organizations",
          )
        ).data.organizations;
        return result;
      },
    });
  };
  const createOrganization = async (params: NewOrganizationInput) => {
    const { name } = params;
    const result = (
      await underwritingHttp.post<Organization>("/organizations", { name })
    ).data;
    return result;
  };
  const getApplications = (params: LegacyApplicationsQueryParams = {}) => {
    const { subject, organizationId, after } = params;
    return queryOptions({
      retry: false,
      queryKey: [
        QueryKey.UNDERWRITING,
        subject,
        organizationId,
        QueryKey.APPLICATIONS,
        after,
      ],
      enabled: Boolean(organizationId),
      queryFn: async () => {
        if (!organizationId)
          throw new Error("Select the required document or organization");
        const result = (
          await underwritingHttp.get<{
            applications: LoanApplication[];
            nextCursor: string | null;
          }>(`/organizations/${organizationId}/applications`, {
            params: { after },
          })
        ).data;
        return result;
      },
    });
  };
  const getApplication = (params: LegacyApplicationQueryParams = {}) => {
    const { subject, organizationId, id } = params;
    return queryOptions({
      retry: false,
      queryKey: [
        QueryKey.UNDERWRITING,
        subject,
        organizationId,
        QueryKey.APPLICATION,
        id,
      ],
      enabled: Boolean(organizationId) && Boolean(id),
      queryFn: async () => {
        if (!organizationId || !id)
          throw new Error("Select the required document or organization");
        const result = (
          await underwritingHttp.get<ApplicationWorkspace>(
            `/organizations/${organizationId}/applications/${id}`,
          )
        ).data;
        return result;
      },
    });
  };
  const createApplication = async (params: LegacyApplicationCreation) => {
    const { organizationId, input, requestKey: key } = params;
    const result = (
      await underwritingHttp.post<LoanApplication>(
        `/organizations/${organizationId}/applications`,
        input,
        { headers: { "Idempotency-Key": key } },
      )
    ).data;
    return result;
  };
  return {
    getOrganizations,
    createOrganization,
    getApplications,
    getApplication,
    createApplication,
  };
};
export type {
  Organization,
  LoanApplication,
  ApplicationWorkspace,
  NewApplication,
} from "@src/types/legacy-services.types";
