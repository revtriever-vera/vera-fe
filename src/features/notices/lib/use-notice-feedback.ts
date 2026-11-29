import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { noticesErrorMessage } from './notices-error-message';

export interface NoticeFeedback {
    readonly done: (title: string) => void;
    readonly failed: (error: ApiError) => void;
}

export function useNoticeFeedback(): NoticeFeedback {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const toast: ToastApi = useToast();
    return {
        done: (title: string): void => {
            toast.show({ tone: 'positive', title });
        },
        failed: (error: ApiError): void => {
            toast.show({ tone: 'critical', title: noticesErrorMessage(t, error) });
        }
    };
}
