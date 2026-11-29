import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { useDeleteNetWorthItem } from '../api/use-net-worth-item.mutations';
import { itemName } from '../lib/item-name';
import { netWorthErrorMessage } from '../lib/net-worth-error-message';
import type { ItemModalProps } from './update-value-modal';

export function DeleteItemDialog({ item, onClose }: ItemModalProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const toast: ToastApi = useToast();
    const mutation: ReturnType<typeof useDeleteNetWorthItem> = useDeleteNetWorthItem();
    const confirm = (): void => {
        mutation.mutate(item.id, {
            onSuccess: (): void => {
                toast.show({ tone: 'positive', title: t('toasts.deleted') });
                onClose();
            },
            onError: (error: Error): void => {
                toast.show({ tone: 'critical', title: netWorthErrorMessage(t, error) });
            }
        });
    };
    return (
        <ConfirmDialog
            title={t('form.deleteTitle', { name: itemName(t, item) })}
            description={t('form.deleteDescription')}
            confirmLabel={t('form.deleteConfirm')}
            destructive
            pending={mutation.isPending}
            onConfirm={confirm}
            onCancel={onClose}
        />
    );
}
