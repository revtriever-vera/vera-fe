import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ContributionEvolution } from '../types';
import { contributionKeys } from './contribution-keys';

export function useContributionEvolution(): UseQueryResult<ContributionEvolution> {
    return useQuery({
        queryKey: contributionKeys.evolution(),
        queryFn: async ({ signal }): Promise<ContributionEvolution> => unwrap(await apiClient.GET('/portfolio/evolution', { signal }))
    });
}
