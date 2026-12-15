import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrapEmpty } from '@/shared/lib/api/client';
import { SPENDING_DATA_KEY } from './assistant-keys';

export function useUndoExpense(): UseMutationResult<void, Error, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (transactionId: string): Promise<void> => {
            unwrapEmpty(await apiClient.DELETE('/spending/transactions/{id}', { params: { path: { id: transactionId } } }));
        },
        onSettled: async (): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: SPENDING_DATA_KEY });
        }
    });
}
