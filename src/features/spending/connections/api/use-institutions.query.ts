import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { InstitutionsResponse } from '../types';

const INSTITUTIONS_STALE_MS: number = 5 * 60_000;

export function useInstitutions(enabled: boolean = true): UseQueryResult<InstitutionsResponse> {
    return useQuery({
        queryKey: spendingKeys.institutions(),
        enabled,
        staleTime: INSTITUTIONS_STALE_MS,
        queryFn: async ({ signal }): Promise<InstitutionsResponse> =>
            unwrap(await apiClient.GET('/spending/connections/institutions', { signal }))
    });
}
