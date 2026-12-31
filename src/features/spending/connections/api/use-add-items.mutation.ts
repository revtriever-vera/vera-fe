import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { AddItemsBody, AddItemsResponse } from '../types';
import { invalidateConnections } from './invalidate-connections';
import { legacyPluggyRequest } from './legacy-pluggy-request';

export function useAddItems(): UseMutationResult<AddItemsResponse, ApiError, AddItemsBody> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (body: AddItemsBody): Promise<AddItemsResponse> =>
            legacyPluggyRequest<AddItemsResponse>('/spending/connections', { method: 'POST', body }),
        onSuccess: async (): Promise<void> => {
            await invalidateConnections(queryClient);
        }
    });
}
