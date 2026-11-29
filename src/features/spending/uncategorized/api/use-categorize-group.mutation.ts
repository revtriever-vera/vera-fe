import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateRules } from '../../rules/api/invalidate-rules';
import type { CategorizeGroupBody, CategorizeGroupResult } from '../../types';

export function useCategorizeGroup(): UseMutationResult<CategorizeGroupResult, ApiError, CategorizeGroupBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: CategorizeGroupBody): Promise<CategorizeGroupResult> =>
            unwrap(await apiClient.POST('/spending/transactions/uncategorized-groups/categorize', { body })),
        onSuccess: async (): Promise<void> => {
            await invalidateRules(queryClient);
        }
    });
}
