import type { UseMutationResult } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import type { ActionSummary } from '../types';

export function UndoneExpense({ expense }: { readonly expense: ActionSummary['expense'] }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const locale: SupportedLocale = useLocale();
    return (
        <div className="flex flex-col gap-2">
            <p className="m-0 font-semibold">{t('action.undone')}</p>
            {expense ? (
                <p className="m-0 tabular-nums">
                    {t('action.expenseDetails', {
                        amount: formatCurrency(expense.amountMinor, expense.currency, locale),
                        date: formatIsoDate(expense.date, locale)
                    })}
                </p>
            ) : null}
        </div>
    );
}

interface ExpenseUndoProps {
    readonly transactionId: string;
    readonly undo: UseMutationResult<void, Error, string>;
}

export function ExpenseUndo({ transactionId, undo }: ExpenseUndoProps): ReactElement | null {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const { canEdit }: { canEdit: boolean } = useRole();
    if (!canEdit) {
        return null;
    }
    return (
        <>
            <Button
                variant="ghost"
                size="sm"
                loading={undo.isPending}
                onClick={(): void => {
                    undo.mutate(transactionId);
                }}
            >
                {t('action.undo')}
            </Button>
            {undo.error === null ? null : (
                <p role="alert" className="m-0 basis-full text-xs text-critical">
                    {t('action.undoFailed')}
                </p>
            )}
        </>
    );
}
