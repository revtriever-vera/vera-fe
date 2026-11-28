import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { ConnectToken } from '../types';

export function useConnectToken(): UseMutationResult<ConnectToken, ApiError, undefined> {
    return useMutation({
        gcTime: 0,
        mutationFn: async (): Promise<ConnectToken> => unwrap(await apiClient.POST('/spending/connections/connect-token'))
    });
}
