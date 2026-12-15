import type { UseMutationResult } from '@tanstack/react-query';
import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { ApiError } from '@/shared/lib/api/api-error';
import { Button } from '@/shared/ui/button';
import { useUndoExpense } from '../api/use-undo-expense.mutation';

const NOT_FOUND: number = 404;

function alreadyGone(error: Error | null): boolean {
    return error instanceof ApiError && error.status === NOT_FOUND;
}

export function ExpenseUndo({ transactionId }: { readonly transactionId: string }): ReactElement | null {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const { canEdit }: { canEdit: boolean } = useRole();
    const undo: UseMutationResult<void, Error, string> = useUndoExpense();
    if (undo.isSuccess || alreadyGone(undo.error)) {
        return <p className="m-0 basis-full text-content-muted">{t('action.undone')}</p>;
    }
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
