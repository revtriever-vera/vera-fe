import { useState, type ReactElement } from 'react';
import { CircleCheck } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Button } from '@/shared/ui/button';
import { useUndoImport } from '../../imports/api/use-undo-import.mutation';
import { inboxErrorMessage } from '../lib/inbox-error-message';
import type { InboxConfirmResult, InboxConfirmedImport } from '../types';

interface UndoState {
    readonly undone: boolean;
    readonly pending: boolean;
    readonly run: () => void;
}

function useUndoSaved(importId: string): UndoState {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const toast: ToastApi = useToast();
    const undo: ReturnType<typeof useUndoImport> = useUndoImport();
    const [undone, setUndone] = useState<boolean>(false);
    const run = (): void => {
        undo.mutate(importId, {
            onSuccess: (): void => {
                setUndone(true);
                toast.show({ tone: 'positive', title: t('save.undone') });
            },
            onError: (error: unknown): void => {
                toast.show({ tone: 'critical', title: inboxErrorMessage(t, error) });
            }
        });
    };
    return { undone, pending: undo.isPending, run };
}

function ImportLine({ saved }: { readonly saved: InboxConfirmedImport }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const undo: UndoState = useUndoSaved(saved.importId);
    return (
        <li className="flex flex-wrap items-start justify-between gap-2 py-3">
            <div className="flex min-w-0 flex-col gap-0.5 text-sm">
                <span className="font-semibold text-content">
                    {t('save.inserted', { count: saved.inserted, account: saved.accountName })}
                </span>
                {saved.duplicates > 0 ? (
                    <span className="text-content-muted">{t('save.duplicates', { count: saved.duplicates })}</span>
                ) : null}
                {saved.uncategorized > 0 ? (
                    <span className="text-content-muted">{t('save.uncategorized', { count: saved.uncategorized })}</span>
                ) : null}
            </div>
            {undo.undone ? null : (
                <Button
                    variant="secondary"
                    size="sm"
                    loading={undo.pending}
                    aria-label={t('save.undoFor', { account: saved.accountName })}
                    onClick={undo.run}
                >
                    {t('save.undo')}
                </Button>
            )}
        </li>
    );
}

export function SaveResult({ result }: { readonly result: InboxConfirmResult }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    return (
        <output className="flex flex-col gap-2">
            <span className="flex items-center gap-2 text-positive">
                <CircleCheck className="size-5" aria-hidden="true" />
                <span className="text-base font-semibold">{t('save.resultTitle')}</span>
            </span>
            <ul className="flex flex-col divide-y divide-border">
                {result.imports.map((saved: InboxConfirmedImport): ReactElement => (
                    <ImportLine key={saved.importId} saved={saved} />
                ))}
            </ul>
        </output>
    );
}
