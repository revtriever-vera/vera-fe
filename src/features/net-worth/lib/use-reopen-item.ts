import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { useUpdateNetWorthItem } from '../api/use-net-worth-item.mutations';
import type { NetWorthItem } from '../types';
import { netWorthErrorMessage } from './net-worth-error-message';

export function useReopenItem(): (item: NetWorthItem) => void {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const toast: ToastApi = useToast();
    const mutation: ReturnType<typeof useUpdateNetWorthItem> = useUpdateNetWorthItem();
    return (item: NetWorthItem): void => {
        mutation.mutate(
            { id: item.id, body: { endedOn: null } },
            {
                onSuccess: (): void => {
                    toast.show({ tone: 'positive', title: t('toasts.reopened') });
                },
                onError: (error: Error): void => {
                    toast.show({ tone: 'critical', title: netWorthErrorMessage(t, error) });
                }
            }
        );
    };
}
