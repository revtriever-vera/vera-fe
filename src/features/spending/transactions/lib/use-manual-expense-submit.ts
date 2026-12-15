import type { UseMutationResult } from '@tanstack/react-query';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { track } from '@/shared/lib/analytics';
import type { ApiError } from '@/shared/lib/api/api-error';
import type { ManualExpenseBody, TransactionView } from '../../types';
import { useCreateManualExpense } from '../api/use-create-manual-expense.mutation';
import type { ManualExpenseFormInput } from '../schemas/manual-expense.schema';
import { manualExpenseFailure, type ManualExpenseFailure } from './manual-expense-failure';
import { useManualExpenseToast, type ManualExpenseAnnouncer } from './use-manual-expense-toast';

export type ManualExpenseSubmit = (input: ManualExpenseFormInput, form: UseFormReturn<ManualExpenseFormInput>) => Promise<void>;

export interface ManualExpenseSubmitParams {
    readonly today: string;
    readonly maxLabel: string;
    readonly onCreated: (transaction: TransactionView) => void;
    readonly onFailure: (message: string) => void;
}

export function toManualExpenseBody(input: ManualExpenseFormInput, today: string): ManualExpenseBody {
    return {
        amountMinor: input.amountMinor ?? 0,
        description: input.description.trim(),
        categoryId: input.categoryId,
        ...(input.date === null || input.date === today ? {} : { date: input.date })
    };
}

export function useManualExpenseSubmit(params: ManualExpenseSubmitParams): {
    readonly submit: ManualExpenseSubmit;
    readonly pending: boolean;
} {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const create: UseMutationResult<TransactionView, ApiError, ManualExpenseBody> = useCreateManualExpense();
    const announce: ManualExpenseAnnouncer = useManualExpenseToast();
    const submit: ManualExpenseSubmit = async (input, form): Promise<void> => {
        try {
            const created: TransactionView = await create.mutateAsync(toManualExpenseBody(input, params.today));
            track('spending_manual_expense_created', { withCategory: input.categoryId !== null });
            announce(created);
            params.onCreated(created);
        } catch (error) {
            const failure: ManualExpenseFailure = manualExpenseFailure(
                t,
                error instanceof Error ? error : new Error('unknown'),
                params.maxLabel
            );
            if (failure.field === null) {
                params.onFailure(failure.message);
                return;
            }
            form.setError(failure.field, { message: failure.message }, { shouldFocus: failure.field !== 'categoryId' });
        }
    };
    return { submit, pending: create.isPending };
}
