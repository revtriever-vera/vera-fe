import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';

export type ManualExpenseField = 'amountMinor' | 'date' | 'categoryId';

export interface ManualExpenseFailure {
    readonly field: ManualExpenseField | null;
    readonly message: string;
}

const INVALID_EXPENSE: string = 'transactions.invalid_manual_expense';

const CATEGORY_CODES: ReadonlySet<string> = new Set<string>(['categories.category_not_found', 'transactions.category_kind_mismatch']);

type ReasonKey = 'manualExpense.amountRequired' | 'manualExpense.amountTooLarge' | 'manualExpense.dateOutOfRange';

const REASONS: Readonly<Record<string, { readonly field: ManualExpenseField; readonly key: ReasonKey }>> = {
    not_positive: { field: 'amountMinor', key: 'manualExpense.amountRequired' },
    too_large: { field: 'amountMinor', key: 'manualExpense.amountTooLarge' },
    future: { field: 'date', key: 'manualExpense.dateOutOfRange' },
    too_old: { field: 'date', key: 'manualExpense.dateOutOfRange' }
};

function reasonOf(error: ApiError): string {
    const reason: unknown = error.problem.meta?.['reason'];
    return typeof reason === 'string' ? reason : '';
}

export function manualExpenseFailure(t: TFunction<'spending'>, error: Error, maxLabel: string): ManualExpenseFailure {
    if (!(error instanceof ApiError)) {
        return { field: null, message: spendingErrorMessage(t, error) };
    }
    if (CATEGORY_CODES.has(error.problem.type)) {
        return { field: 'categoryId', message: spendingErrorMessage(t, error) };
    }
    const reason: { readonly field: ManualExpenseField; readonly key: ReasonKey } | undefined =
        error.problem.type === INVALID_EXPENSE ? REASONS[reasonOf(error)] : undefined;
    if (reason === undefined) {
        return { field: null, message: spendingErrorMessage(t, error) };
    }
    return { field: reason.field, message: t(reason.key, { max: maxLabel }) };
}
