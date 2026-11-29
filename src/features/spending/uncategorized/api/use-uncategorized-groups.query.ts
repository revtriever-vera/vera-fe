import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { UncategorizedGroups } from '../../types';

export interface UncategorizedGroupsOptions {
    readonly enabled?: boolean;
}

export function useUncategorizedGroups(
    month: string,
    { enabled = true }: UncategorizedGroupsOptions = {}
): UseQueryResult<UncategorizedGroups, ApiError> {
    return useQuery<UncategorizedGroups, ApiError>({
        enabled,
        queryKey: spendingKeys.uncategorizedGroups(month),
        queryFn: async ({ signal }): Promise<UncategorizedGroups> =>
            unwrap(
                await apiClient.GET('/spending/transactions/uncategorized-groups', {
                    params: { query: { month, direction: 'out' } },
                    signal
                })
            )
    });
}
