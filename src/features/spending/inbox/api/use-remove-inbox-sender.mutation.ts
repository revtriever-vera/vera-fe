import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrapEmpty } from '@/shared/lib/api/client';
import { inboxKeys } from './inbox-keys';
import { idPathOptions } from './inbox-path-params';

export function useRemoveInboxSender(): UseMutationResult<void, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string): Promise<void> => {
            unwrapEmpty(await apiClient.DELETE('/spending/inbox/senders/{id}', idPathOptions(id)));
        },
        onSuccess: async (): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: inboxKeys.senders() });
        }
    });
}
