import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { CredentialsView } from '../../types';
import type { SaveCredentialsBody } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { legacyPluggyRequest } from './legacy-pluggy-request';

export function useSaveCredentials(): UseMutationResult<CredentialsView, ApiError, SaveCredentialsBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        gcTime: 0,
        mutationFn: async (body: SaveCredentialsBody): Promise<CredentialsView> =>
            legacyPluggyRequest<CredentialsView>('/spending/connections/credentials', { method: 'PUT', body }),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
