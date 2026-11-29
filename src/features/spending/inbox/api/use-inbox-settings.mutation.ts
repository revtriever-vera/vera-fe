import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { InboxSettings } from '../types';
import { inboxKeys } from './inbox-keys';

export function useSetReadWithModel(): UseMutationResult<InboxSettings, ApiError, boolean> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (readAttachmentsWithModel: boolean): Promise<InboxSettings> =>
            unwrap(await apiClient.PATCH('/spending/inbox/settings', { body: { readAttachmentsWithModel } })),
        onSuccess: (settings: InboxSettings): void => {
            queryClient.setQueryData(inboxKeys.settings(), settings);
        }
    });
}
