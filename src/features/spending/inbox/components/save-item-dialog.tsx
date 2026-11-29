import { useId, useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useAccounts } from '../../api/use-accounts.query';
import type { AccountsResponse } from '../../types';
import { useConfirmInboxItem } from '../api/use-inbox-item.mutations';
import { inboxErrorMessage } from '../lib/inbox-error-message';
import { firstPreview } from '../lib/item-view';
import type { InboxConfirmBody, InboxConfirmResult, InboxItem } from '../types';
import { SaveResult } from './save-result';
import { SaveTargetForm } from './save-target-form';

export interface SaveItemDialogProps {
    readonly item: InboxItem;
    readonly onClose: () => void;
}

function SaveFooter({
    formId,
    pending,
    onClose
}: {
    readonly formId: string;
    readonly pending: boolean;
    readonly onClose: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const { t: tc }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <>
            <Button variant="ghost" onClick={onClose}>
                {tc('cancel')}
            </Button>
            <Button type="submit" form={formId} loading={pending}>
                {pending ? t('save.saving') : t('save.submit')}
            </Button>
        </>
    );
}

function SaveForm({
    item,
    formId,
    onSaved
}: {
    readonly item: InboxItem;
    readonly formId: string;
    readonly onSaved: SaveHandler;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const accounts: UseQueryResult<AccountsResponse> = useAccounts();
    if (accounts.isError) {
        return <Alert title={inboxErrorMessage(t, accounts.error)} />;
    }
    if (accounts.data === undefined) {
        return (
            <Loading label={t('save.loadingAccounts')}>
                <Skeleton className="h-20 w-full" />
            </Loading>
        );
    }
    return <SaveTargetForm formId={formId} accounts={accounts.data.accounts} preview={firstPreview(item.attachments)} onSubmit={onSaved} />;
}

type SaveHandler = (body: InboxConfirmBody) => void;

export function SaveItemDialog({ item, onClose }: SaveItemDialogProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const formId: string = useId();
    const confirm: ReturnType<typeof useConfirmInboxItem> = useConfirmInboxItem();
    const [result, setResult] = useState<InboxConfirmResult | null>(null);
    const save = (body: InboxConfirmBody): void => {
        confirm.mutate(
            { id: item.id, body },
            {
                onSuccess: setResult,
                onError: (error: unknown): void => {
                    toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
                }
            }
        );
    };
    if (result !== null) {
        const close: ReactElement = <Button onClick={onClose}>{t('save.close')}</Button>;
        return (
            <Modal title={t('save.resultTitle')} onClose={onClose} footer={close}>
                <SaveResult result={result} />
            </Modal>
        );
    }
    return (
        <Modal
            title={t('save.title')}
            description={t('save.description')}
            onClose={onClose}
            footer={<SaveFooter formId={formId} pending={confirm.isPending} onClose={onClose} />}
        >
            <SaveForm item={item} formId={formId} onSaved={save} />
        </Modal>
    );
}
