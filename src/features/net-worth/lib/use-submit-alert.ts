import { useState } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { netWorthErrorMessage } from './net-worth-error-message';

export type SuccessToastKey =
    'toasts.created' | 'toasts.updated' | 'toasts.confirmed' | 'toasts.edited' | 'toasts.linked' | 'toasts.ended' | 'toasts.deleted';

export interface SubmitAlert {
    readonly alertMessage: string | null;
    readonly run: (action: () => Promise<unknown>, success: SuccessToastKey | null) => Promise<boolean>;
}

export function useSubmitAlert(): SubmitAlert {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const toast: ToastApi = useToast();
    const [alertMessage, setAlertMessage] = useState<string | null>(null);
    const run = async (action: () => Promise<unknown>, success: SuccessToastKey | null): Promise<boolean> => {
        setAlertMessage(null);
        try {
            await action();
        } catch (error) {
            setAlertMessage(netWorthErrorMessage(t, error instanceof Error ? error : null));
            return false;
        }
        if (success !== null) {
            toast.show({ tone: 'positive', title: t(success) });
        }
        return true;
    };
    return { alertMessage, run };
}
