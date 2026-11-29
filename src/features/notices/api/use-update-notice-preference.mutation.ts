import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NoticePreference, UpdateNoticeBody } from '../types';
import { useInvalidateNoticePreferences } from './use-invalidate-notice-preferences';

export function useUpdateNoticePreference(): UseMutationResult<NoticePreference, ApiError, UpdateNoticeBody> {
    const invalidate: () => Promise<void> = useInvalidateNoticePreferences();
    return useMutation({
        mutationFn: async (body: UpdateNoticeBody): Promise<NoticePreference> =>
            unwrap(await apiClient.PATCH('/notifications/preferences', { body })),
        onSuccess: invalidate
    });
}
