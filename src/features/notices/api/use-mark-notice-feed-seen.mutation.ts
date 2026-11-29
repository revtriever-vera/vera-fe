import { useMutation, useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NoticeFeedSeen } from '../types';
import { noticesKeys } from './notices-keys';

export function useMarkNoticeFeedSeen(): UseMutationResult<NoticeFeedSeen, ApiError, void> {
    const queryClient: QueryClient = useQueryClient();
    return useMutation({
        mutationFn: async (): Promise<NoticeFeedSeen> => unwrap(await apiClient.POST('/notifications/feed/seen')),
        onSuccess: async (): Promise<void> => {
            await queryClient.invalidateQueries({ queryKey: noticesKeys.feed() });
        }
    });
}
