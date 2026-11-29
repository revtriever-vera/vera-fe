import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap, unwrapEmpty } from '@/shared/lib/api/client';
import { invalidateSpending } from '../../api/invalidate-spending';
import type { InboxConfirmBody, InboxConfirmResult, InboxItem } from '../types';
import { inboxKeys } from './inbox-keys';
import { idPathOptions } from './inbox-path-params';

export interface ConfirmInboxItemInput {
    readonly id: string;
    readonly body: InboxConfirmBody;
}

async function invalidateInbox(queryClient: QueryClient): Promise<void> {
    await Promise.all([
        queryClient.invalidateQueries({ queryKey: inboxKeys.items() }),
        queryClient.invalidateQueries({ queryKey: inboxKeys.pendingCount() })
    ]);
}

function useInboxItemMutation<Input, Output>(
    request: (input: Input) => Promise<Output>,
    extra?: (queryClient: QueryClient) => Promise<void>
): UseMutationResult<Output, ApiError, Input> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: request,
        onSettled: async (): Promise<void> => {
            await Promise.all([invalidateInbox(queryClient), extra?.(queryClient)]);
        }
    });
}

export function useReadInboxItem(): UseMutationResult<InboxItem, ApiError, string> {
    return useInboxItemMutation(async (id: string): Promise<InboxItem> =>
        unwrap(await apiClient.POST('/spending/inbox/items/{id}/read', idPathOptions(id)))
    );
}

export function useAcceptInboxSender(): UseMutationResult<InboxItem, ApiError, string> {
    return useInboxItemMutation(
        async (id: string): Promise<InboxItem> =>
            unwrap(await apiClient.POST('/spending/inbox/items/{id}/accept-sender', idPathOptions(id))),
        async (queryClient: QueryClient): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: inboxKeys.senders() });
        }
    );
}

export function useDiscardInboxItem(): UseMutationResult<void, ApiError, string> {
    return useInboxItemMutation(async (id: string): Promise<void> => {
        unwrapEmpty(await apiClient.DELETE('/spending/inbox/items/{id}', idPathOptions(id)));
    });
}

export function useConfirmInboxItem(): UseMutationResult<InboxConfirmResult, ApiError, ConfirmInboxItemInput> {
    return useInboxItemMutation(
        async ({ id, body }: ConfirmInboxItemInput): Promise<InboxConfirmResult> =>
            unwrap(await apiClient.POST('/spending/inbox/items/{id}/confirm', idPathOptions(id, body))),
        invalidateSpending
    );
}
