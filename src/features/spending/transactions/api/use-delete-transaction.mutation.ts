import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { invalidateAssistantExpense } from '@/app/providers/invalidate-assistant-expense';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrapEmpty } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';

export function useDeleteTransaction(): UseMutationResult<void, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string): Promise<void> => {
            unwrapEmpty(await apiClient.DELETE('/spending/transactions/{id}', { params: { path: { id } } }));
        },
        onSuccess: async (_data: ReturnType<typeof unwrapEmpty>, id: string): Promise<void> => {
            await Promise.all([invalidateSpending(queryClient), invalidateAssistantExpense(queryClient, id)]);
        }
    });
}
