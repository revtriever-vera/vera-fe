import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { track } from '@/shared/lib/analytics';
import type { ApiError } from '@/shared/lib/api/api-error';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { TransactionView } from '../../types';
import { useDeleteTransaction } from '../api/use-delete-transaction.mutation';

export type ManualExpenseAnnouncer = (transaction: TransactionView) => void;

export function useManualExpenseToast(): ManualExpenseAnnouncer {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const locale: SupportedLocale = useLocale();
    const remove: UseMutationResult<void, ApiError, string> = useDeleteTransaction();
    const undo = async (id: string): Promise<void> => {
        try {
            await remove.mutateAsync(id);
            track('spending_manual_expense_undone');
            toast.show({ tone: 'neutral', title: t('manualExpense.undone') });
        } catch (error) {
            toast.show({ tone: 'critical', title: spendingErrorMessage(t, error instanceof Error ? error : null) });
        }
    };
    return (transaction: TransactionView): void => {
        toast.show({
            tone: 'positive',
            title: t('manualExpense.created', {
                amount: formatCurrency(Math.abs(transaction.amountMinor), transaction.currency, locale),
                description: transaction.description
            }),
            action: {
                label: t('manualExpense.undo'),
                onAction: (): void => {
                    void undo(transaction.id);
                }
            }
        });
    };
}
