import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { apiClient, unwrapEmpty } from '@/shared/lib/api/client';
import { refreshAction } from './use-resolve-action.mutations';

const NOT_FOUND: number = 404;

export function useUndoExpense(actionId: string): UseMutationResult<void, Error, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (transactionId: string): Promise<void> => {
            const { error, response } = await apiClient.DELETE('/spending/transactions/{id}', { params: { path: { id: transactionId } } });
            if (response.status !== NOT_FOUND) {
                unwrapEmpty({ error, response });
            }
        },
        onSettled: async (): Promise<void> => {
            await refreshAction(queryClient, actionId);
        }
    });
}
