import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { MonthlySummary } from '../../types';

export function useSurplusSummary(month: string | undefined, enabled: boolean = true): UseQueryResult<MonthlySummary> {
    return useQuery({
        queryKey: spendingKeys.surplusSummary(month ?? null),
        enabled,
        placeholderData: keepPreviousData,
        queryFn: async ({ signal }): Promise<MonthlySummary> =>
            unwrap(
                await apiClient.GET('/spending/summary', {
                    params: { query: month === undefined ? { includeSurplus: 'true' } : { month, includeSurplus: 'true' } },
                    signal
                })
            )
    });
}
