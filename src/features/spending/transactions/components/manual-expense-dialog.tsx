import { useId, useMemo, useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { SkeletonForm } from '@/shared/ui/skeleton-form';
import { useSpendingSettings } from '../../api/use-spending-settings.query';
import { SPENDING_CURRENCY, type SpendingSettings, type TransactionView } from '../../types';
import { companyTodayIso, manualExpenseWindow, type ManualExpenseWindow } from '../lib/manual-expense-dates';
import { useManualExpenseSubmit, type ManualExpenseSubmit } from '../lib/use-manual-expense-submit';
import { MANUAL_EXPENSE_MAX_MINOR } from '../schemas/manual-expense.schema';
import { ManualExpenseForm } from './manual-expense-form';

export interface ManualExpenseDialogProps {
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

function ReadyDialog({ onOpenChange, onCreated, today }: ManualExpenseDialogProps & { readonly today: string }): ReactElement {
    const locale: SupportedLocale = useLocale();
    const window: ManualExpenseWindow = useMemo((): ManualExpenseWindow => manualExpenseWindow(today), [today]);
    const maxLabel: string = formatCurrency(MANUAL_EXPENSE_MAX_MINOR, SPENDING_CURRENCY, locale);
    const [problem, setProblem] = useState<string | null>(null);
    const close = (): void => {
        setProblem(null);
        onOpenChange(false);
    };
    const { submit, pending } = useManualExpenseSubmit({
        maxLabel,
        onCreated: (transaction: TransactionView): void => {
            close();
            onCreated?.(transaction);
        },
        onFailure: setProblem
    });
    return <ManualExpenseBody window={window} maxLabel={maxLabel} problem={problem} pending={pending} submit={submit} onClose={close} />;
}

export function ManualExpenseDialog(props: ManualExpenseDialogProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const settings: UseQueryResult<SpendingSettings> = useSpendingSettings();
    if (settings.data !== undefined) {
        return <ReadyDialog {...props} today={companyTodayIso(settings.data.timezone)} />;
    }
    return (
        <Modal
            title={t('manualExpense.title')}
            onClose={() => {
                props.onOpenChange(false);
            }}
            footer={null}
        >
            {settings.isError ? (
                <div className="flex flex-col gap-3">
                    <Alert title={t('manualExpense.dateFailure')} />
                    <Button
                        size="lg"
                        onClick={() => {
                            void settings.refetch();
                        }}
                    >
                        {t('manualExpense.retry')}
                    </Button>
                </div>
            ) : (
                <SkeletonForm label={t('manualExpense.loading')} />
            )}
        </Modal>
    );
}
