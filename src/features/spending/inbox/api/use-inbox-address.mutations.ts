import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { InboxAddress } from '../types';
import { inboxKeys } from './inbox-keys';

function useAddressMutation<Input>(request: (input: Input) => Promise<InboxAddress>): UseMutationResult<InboxAddress, ApiError, Input> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: request,
        onSuccess: (address: InboxAddress): void => {
            queryClient.setQueryData(inboxKeys.address(), address);
        }
    });
}

export function useRotateInboxAddress(): UseMutationResult<InboxAddress, ApiError, void> {
    return useAddressMutation(async (): Promise<InboxAddress> => unwrap(await apiClient.POST('/spending/inbox/address/rotate')));
}

export function useSetInboxReceiving(): UseMutationResult<InboxAddress, ApiError, boolean> {
    return useAddressMutation(async (enabled: boolean): Promise<InboxAddress> =>
        unwrap(await apiClient.PATCH('/spending/inbox/address', { body: { enabled } }))
    );
}
