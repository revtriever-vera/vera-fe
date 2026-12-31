import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse, StartConnectionBody } from '../types';
import { invalidateConnections } from './invalidate-connections';

export function useStartConnection(): UseMutationResult<ConnectionAuthorizationResponse, ApiError, StartConnectionBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        gcTime: 0,
        mutationFn: async (body: StartConnectionBody): Promise<ConnectionAuthorizationResponse> =>
            unwrap(await apiClient.POST('/spending/connections', { body })),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
