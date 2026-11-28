import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { Sustain } from '../types';
import { sustainKeys } from './sustain-keys';

export function useSustain(): UseQueryResult<Sustain> {
    return useQuery({
        queryKey: sustainKeys.detail(),
        queryFn: async ({ signal }): Promise<Sustain> => unwrap(await apiClient.GET('/sustain', { signal })),
        staleTime: 0
    });
}
