import { useId, type ReactElement } from 'react';
import { useCopilotAvailable } from '@/app/layouts/use-copilot';
import { useRole } from '@/app/providers/use-role';
import { MessageCircleQuestion, Plug } from 'lucide-react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { buttonVariants } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { SampleDataButton } from '@/shared/ui/sample-data-button';

const BANKS_TAB: { readonly tab: string } = { tab: 'banks' };
const EXPENSE_SEARCH: { readonly example: 'expense' } = { example: 'expense' };

function ExpenseExample(): ReactElement | null {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const hintId: string = useId();
    const available: boolean = useCopilotAvailable();
    if (!available) {
        return null;
    }
    return (
        <div className="flex max-w-sm flex-col items-center gap-2">
            <p id={hintId} className="text-sm text-content-muted">
                {t('copilot.expenseHint')}
            </p>
            <Link
                to="/copilot"
                search={EXPENSE_SEARCH}
                aria-describedby={hintId}
                className={cn(buttonVariants({ variant: 'secondary' }), 'h-auto min-h-11 min-w-11 py-2')}
            >
                <MessageCircleQuestion className="size-4 shrink-0" aria-hidden="true" />
                {t('copilot.expenseExample')}
            </Link>
        </div>
    );
}

export interface SpendingEmptyStateProps {
    readonly showExpenseExample?: boolean;
}

export function SpendingEmptyState({ showExpenseExample = false }: SpendingEmptyStateProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const { canEdit } = useRole();
    if (!canEdit) {
        return (
            <EmptyState title={t('emptyState.title')} description={t('emptyState.viewerDescription')} icon={<Plug className="size-6" />} />
        );
    }
    return (
        <EmptyState
            title={t('emptyState.title')}
            description={t('emptyState.description')}
            icon={<Plug className="size-6" />}
            action={showExpenseExample ? <ExpenseExample /> : null}
            actions={
                <>
                    <Link to="/settings/$tab" params={BANKS_TAB} className={buttonVariants({ size: 'lg' })}>
                        <Plug className="size-4" aria-hidden="true" />
                        {t('emptyState.connect')}
                    </Link>
                    <Link
                        to="/settings/$tab"
                        params={BANKS_TAB}
                        search={{ import: true }}
                        className={buttonVariants({ variant: 'secondary', size: 'lg' })}
                    >
                        {t('emptyState.import')}
                    </Link>
                    <SampleDataButton size="lg" />
                </>
            }
        />
    );
}
