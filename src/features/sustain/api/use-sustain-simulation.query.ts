import { keepPreviousData, useQuery, type UseQueryResult } from '@tanstack/react-query';
import { useModules } from '@/app/providers/use-modules';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { Sustain } from '../types';
import { sustainKeys } from './sustain-keys';

export function useSustainSimulation(contributionMinor: number | null): UseQueryResult<Sustain> {
    const { modules } = useModules();
    return useQuery({
        queryKey: sustainKeys.simulation(modules, contributionMinor ?? 0),
        queryFn: async ({ signal }): Promise<Sustain> =>
            unwrap(
                await apiClient.GET('/sustain', {
                    params: { query: { contributionMinor: String(contributionMinor ?? 0) } },
                    signal
                })
            ),
        enabled: contributionMinor !== null,
        placeholderData: keepPreviousData
    });
}
