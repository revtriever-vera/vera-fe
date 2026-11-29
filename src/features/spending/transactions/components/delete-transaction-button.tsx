import { useState, type ReactElement } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { ConfirmDialog } from '@/shared/ui/confirm-dialog';
import type { TransactionView } from '../../types';
import { useDeleteTransaction } from '../api/use-delete-transaction.mutation';
import { canDeleteTransaction } from '../lib/manual-transaction';
import { transactionTitle } from '../lib/transaction-label';

interface DeleteDialogProps {
    readonly transaction: TransactionView;
    readonly onClose: () => void;
}

function DeleteTransactionDialog({ transaction, onClose }: DeleteDialogProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingTransactions', undefined> = useTranslation('spendingTransactions');
    const locale: SupportedLocale = useLocale();
    const toast: ToastApi = useToast();
    const remove: UseMutationResult<void, ApiError, string> = useDeleteTransaction();
    const confirm = async (): Promise<void> => {
        try {
            await remove.mutateAsync(transaction.id);
            toast.show({ tone: 'positive', title: t('delete.toastDeleted') });
        } catch {
            toast.show({ tone: 'critical', title: t('delete.toastFailed'), detail: t('delete.toastFailedDetail') });
        }
        onClose();
    };
    return (
        <ConfirmDialog
            title={t('delete.title')}
            description={t('delete.description', {
                amount: formatCurrency(Math.abs(transaction.amountMinor), transaction.currency, locale),
                description: transactionTitle(transaction),
                date: formatIsoDate(transaction.date, locale)
            })}
            confirmLabel={t('delete.confirm')}
            cancelLabel={t('delete.cancel')}
            destructive
            pending={remove.isPending}
            onConfirm={(): void => {
                void confirm();
            }}
            onCancel={onClose}
        />
    );
}

export function DeleteTransactionButton({ transaction }: { readonly transaction: TransactionView }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingTransactions', undefined> = useTranslation('spendingTransactions');
    const { canEdit } = useRole();
    const [open, setOpen] = useState<boolean>(false);
    if (!canDeleteTransaction(transaction, canEdit)) {
        return null;
    }
    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                aria-haspopup="dialog"
                aria-label={t('delete.action', { description: transactionTitle(transaction) })}
                onClick={(): void => {
                    setOpen(true);
                }}
            >
                {t('delete.button')}
            </Button>
            {open ? (
                <DeleteTransactionDialog
                    transaction={transaction}
                    onClose={(): void => {
                        setOpen(false);
                    }}
                />
            ) : null}
        </>
    );
}
