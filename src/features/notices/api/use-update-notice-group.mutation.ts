import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NoticeGroupSetting, UpdateNoticeGroupBody } from '../types';
import { useInvalidateNoticePreferences } from './use-invalidate-notice-preferences';

export function useUpdateNoticeGroup(): UseMutationResult<NoticeGroupSetting, ApiError, UpdateNoticeGroupBody> {
    const invalidate: () => Promise<void> = useInvalidateNoticePreferences();
    return useMutation({
        mutationFn: async (body: UpdateNoticeGroupBody): Promise<NoticeGroupSetting> =>
            unwrap(await apiClient.PATCH('/notifications/groups', { body })),
        onSuccess: invalidate
    });
}
