import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import type { ManualExpenseBody, TransactionView } from '../../types';

export function useCreateManualExpense(): UseMutationResult<TransactionView, ApiError, ManualExpenseBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: ManualExpenseBody): Promise<TransactionView> =>
            unwrap(await apiClient.POST('/spending/transactions', { body })),
        onSuccess: async (): Promise<void> => {
            await invalidateSpending(queryClient);
        }
    });
}
