import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import { useRotateInboxAddress } from '../api/use-inbox-address.mutations';
import { inboxErrorMessage } from '../lib/inbox-error-message';

export function RotateAddressDialog({ onClose }: { readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const rotate: ReturnType<typeof useRotateInboxAddress> = useRotateInboxAddress();
    const confirm = async (): Promise<void> => {
        try {
            await rotate.mutateAsync();
            toast.show({ tone: 'positive', title: t('address.rotated') });
            onClose();
        } catch (error: unknown) {
            toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
        }
    };
    return (
        <ConfirmDialog
            title={t('address.rotateTitle')}
            description={t('address.rotateBody')}
            confirmLabel={t('address.rotate')}
            pending={rotate.isPending}
            onConfirm={(): void => {
                void confirm();
            }}
            onCancel={onClose}
        />
    );
}
