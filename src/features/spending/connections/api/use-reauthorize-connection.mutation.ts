import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectionAuthorizationResponse } from '../types';
import { invalidateConnections } from './invalidate-connections';

export function useReauthorizeConnection(): UseMutationResult<ConnectionAuthorizationResponse, ApiError, string> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (id: string): Promise<ConnectionAuthorizationResponse> =>
            unwrap(await apiClient.POST('/spending/connections/{id}/reauthorize', { params: { path: { id } } })),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
