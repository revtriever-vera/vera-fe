import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { spendingKeys } from '../../api/spending-keys';
import type { CoverageChangeBody, CoverageResult } from '../../types';

export function useConfirmCoverage(): UseMutationResult<CoverageResult, ApiError, CoverageChangeBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: CoverageChangeBody): Promise<CoverageResult> =>
            unwrap(await apiClient.PUT('/spending/summary/coverage', { body })),
        onSuccess: async (): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: spendingKeys.summaries() });
        }
    });
}
