import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NetWorthHistory } from '../types';
import { netWorthKeys } from './net-worth-keys';

export function useNetWorthHistory(): UseQueryResult<NetWorthHistory> {
    return useQuery({
        queryKey: netWorthKeys.history(),
        queryFn: async ({ signal }): Promise<NetWorthHistory> => unwrap(await apiClient.GET('/net-worth/history', { signal }))
    });
}
