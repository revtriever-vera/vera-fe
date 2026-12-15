import { useState, type ReactElement } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { RoleGate } from '@/app/providers/role-gate';
import { Button } from '@/shared/ui/button';
import type { TransactionView } from '../../types';
import { ManualExpenseDialog } from './manual-expense-dialog';

export interface ManualExpenseButtonProps {
    readonly variant?: 'primary' | 'secondary';
    readonly size?: 'sm' | 'md';
    readonly onCreated?: (transaction: TransactionView) => void;
}

function ManualExpenseTrigger({ variant = 'primary', size = 'md', onCreated }: ManualExpenseButtonProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const [open, setOpen] = useState<boolean>(false);
    return (
        <>
            <Button
                variant={variant}
                size={size}
                className={variant === 'secondary' ? 'min-h-11 min-w-11 min-[861px]:min-h-0' : undefined}
                onClick={(): void => {
                    setOpen(true);
                }}
            >
                <Plus className="size-4" aria-hidden="true" />
                {t('manualExpense.open')}
            </Button>
            {open ? <ManualExpenseDialog onOpenChange={setOpen} onCreated={onCreated} /> : null}
        </>
    );
}

export function ManualExpenseButton(props: ManualExpenseButtonProps): ReactElement {
    return (
        <RoleGate min="editor">
            <ManualExpenseTrigger {...props} />
        </RoleGate>
    );
}
