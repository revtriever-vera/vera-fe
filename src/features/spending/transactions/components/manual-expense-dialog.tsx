import { useId, useMemo, useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { SPENDING_CURRENCY, type TransactionView } from '../../types';
import { localTodayIso, manualExpenseWindow, type ManualExpenseWindow } from '../lib/manual-expense-dates';
import { useManualExpenseSubmit, type ManualExpenseSubmit } from '../lib/use-manual-expense-submit';
import { MANUAL_EXPENSE_MAX_MINOR } from '../schemas/manual-expense.schema';
import { ManualExpenseForm } from './manual-expense-form';

export interface ManualExpenseDialogProps {
    readonly open: boolean;
    readonly onOpenChange: (open: boolean) => void;
    readonly onCreated?: (transaction: TransactionView) => void;
}

interface BodyProps {
    readonly window: ManualExpenseWindow;
    readonly maxLabel: string;
    readonly problem: string | null;
    readonly pending: boolean;
    readonly submit: ManualExpenseSubmit;
    readonly onClose: () => void;
}

function ManualExpenseBody({ window, maxLabel, problem, pending, submit, onClose }: BodyProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const formId: string = useId();
    return (
        <Modal
            title={t('manualExpense.title')}
            description={t('manualExpense.description')}
            onClose={onClose}
            footer={
                <>
                    <Button variant="secondary" onClick={onClose}>
                        {t('manualExpense.cancel')}
                    </Button>
                    <Button type="submit" form={formId} loading={pending}>
                        {pending ? t('manualExpense.saving') : t('manualExpense.save')}
                    </Button>
                </>
            }
        >
            <div className="flex flex-col gap-4">
                {problem === null ? null : <Alert title={problem} />}
                <ManualExpenseForm formId={formId} window={window} maxLabel={maxLabel} onSubmit={submit} />
            </div>
        </Modal>
    );
}

export function ManualExpenseDialog({ open, onOpenChange, onCreated }: ManualExpenseDialogProps): ReactElement | null {
    const locale: SupportedLocale = useLocale();
    const today: string = localTodayIso();
    const window: ManualExpenseWindow = useMemo((): ManualExpenseWindow => manualExpenseWindow(today), [today]);
    const maxLabel: string = formatCurrency(MANUAL_EXPENSE_MAX_MINOR, SPENDING_CURRENCY, locale);
    const [problem, setProblem] = useState<string | null>(null);
    const close = (): void => {
        setProblem(null);
        onOpenChange(false);
    };
    const { submit, pending } = useManualExpenseSubmit({
        today,
        maxLabel,
        onCreated: (transaction: TransactionView): void => {
            close();
            onCreated?.(transaction);
        },
        onFailure: setProblem
    });
    if (!open) {
        return null;
    }
    return <ManualExpenseBody window={window} maxLabel={maxLabel} problem={problem} pending={pending} submit={submit} onClose={close} />;
}
