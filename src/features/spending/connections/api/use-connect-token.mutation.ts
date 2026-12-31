import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { ConnectToken } from '../types';
import { legacyPluggyRequest } from './legacy-pluggy-request';

export function useConnectToken(): UseMutationResult<ConnectToken, ApiError, undefined> {
    return useMutation({
        gcTime: 0,
        mutationFn: async (): Promise<ConnectToken> =>
            legacyPluggyRequest<ConnectToken>('/spending/connections/connect-token', { method: 'POST' })
    });
}
