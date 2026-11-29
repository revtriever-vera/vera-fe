import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { capReachedOf } from '@/shared/lib/billing/cap-reached';
import { useAcceptInboxSender, useReadInboxItem } from '../api/use-inbox-item.mutations';
import { inboxErrorMessage } from './inbox-error-message';

export interface ItemActions {
    readonly busy: boolean;
    readonly read: () => void;
    readonly accept: () => void;
}

export function useItemActions(itemId: string): ItemActions {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const reading: ReturnType<typeof useReadInboxItem> = useReadInboxItem();
    const accepting: ReturnType<typeof useAcceptInboxSender> = useAcceptInboxSender();
    const fail = (error: unknown): void => {
        if (error instanceof Error && capReachedOf(error) !== null) {
            return;
        }
        toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
    };
    return {
        busy: reading.isPending || accepting.isPending,
        read: (): void => {
            reading.mutate(itemId, { onError: fail });
        },
        accept: (): void => {
            accepting.mutate(itemId, {
                onSuccess: (): void => {
                    toast.show({ tone: 'positive', title: t('accepted') });
                },
                onError: fail
            });
        }
    };
}
