import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NetWorthOverview } from '../types';
import { netWorthKeys } from './net-worth-keys';

export function useNetWorth(holder?: string): UseQueryResult<NetWorthOverview> {
    return useQuery({
        queryKey: netWorthKeys.overview(holder),
        queryFn: async ({ signal }): Promise<NetWorthOverview> =>
            unwrap(await apiClient.GET('/net-worth', { params: { query: holder === undefined ? {} : { holder } }, signal }))
    });
}
