import { useMutation, type UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import type { NoticePause } from '../types';
import { useInvalidateNoticePreferences } from './use-invalidate-notice-preferences';

export function usePauseNotices(): UseMutationResult<NoticePause, ApiError, void> {
    const invalidate: () => Promise<void> = useInvalidateNoticePreferences();
    return useMutation({
        mutationFn: async (): Promise<NoticePause> => unwrap(await apiClient.POST('/notifications/pause')),
        onSuccess: invalidate
    });
}

export function useResumeNotices(): UseMutationResult<NoticePause, ApiError, void> {
    const invalidate: () => Promise<void> = useInvalidateNoticePreferences();
    return useMutation({
        mutationFn: async (): Promise<NoticePause> => unwrap(await apiClient.DELETE('/notifications/pause')),
        onSuccess: invalidate
    });
}
