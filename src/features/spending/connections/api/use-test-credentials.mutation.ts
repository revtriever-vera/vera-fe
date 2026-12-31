import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { CredentialsView } from '../../types';
import { invalidateConnections } from './invalidate-connections';
import { legacyPluggyRequest } from './legacy-pluggy-request';

export function useTestCredentials(): UseMutationResult<CredentialsView, ApiError, void> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (): Promise<CredentialsView> =>
            legacyPluggyRequest<CredentialsView>('/spending/connections/credentials/test', { method: 'POST' }),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
