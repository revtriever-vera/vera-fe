import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NoticeChannelState, UpdateNoticeChannelBody } from '../types';
import { useInvalidateNoticePreferences } from './use-invalidate-notice-preferences';

export function useUpdateNoticeChannel(): UseMutationResult<NoticeChannelState, ApiError, UpdateNoticeChannelBody> {
    const invalidate: () => Promise<void> = useInvalidateNoticePreferences();
    return useMutation({
        mutationFn: async (body: UpdateNoticeChannelBody): Promise<NoticeChannelState> =>
            unwrap(await apiClient.PATCH('/notifications/channel', { body })),
        onSuccess: invalidate
    });
}
