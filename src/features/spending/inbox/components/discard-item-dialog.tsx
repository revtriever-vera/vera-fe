import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { useDiscardInboxItem } from '../api/use-inbox-item.mutations';
import { inboxErrorMessage } from '../lib/inbox-error-message';

export function DiscardItemDialog({ itemId, onClose }: { readonly itemId: string; readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const discard: ReturnType<typeof useDiscardInboxItem> = useDiscardInboxItem();
    const confirm = (): void => {
        discard.mutate(itemId, {
            onSuccess: (): void => {
                toast.show({ tone: 'positive', title: t('discard.done') });
                onClose();
            },
            onError: (error: unknown): void => {
                toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
            }
        });
    };
    return (
        <ConfirmDialog
            title={t('discard.title')}
            description={t('discard.body')}
            confirmLabel={t('discard.confirm')}
            destructive
            pending={discard.isPending}
            onConfirm={confirm}
            onCancel={onClose}
        />
    );
}
