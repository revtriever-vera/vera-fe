import { Link } from '@tanstack/react-router';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { useUndoExpense } from '../api/use-undo-expense.mutation';
import { useAction, useActionDeadline } from '../api/use-action.query';
import { useCancelAction, useConfirmAction, type ConfirmActionVariables } from '../api/use-resolve-action.mutations';
import { actionTarget, type ActionTarget } from '../lib/action-targets';
import { assistantErrorMessage } from '../lib/assistant-error-message';
import type { ImportCorrections } from '../lib/assistant-slots';
import { EXPENSE_CREATE_TOOL, IMPORT_TOOL, type ActionCandidate, type ActionSummary, type ActionView } from '../types';
import { ActionButtons } from './assistant-action-buttons';
import { ActionAlways } from './assistant-action-always';
import { ActionCandidates } from './assistant-action-candidates';
import { ExpenseUndo, UndoneExpense } from './assistant-expense-undo';
import { ImportOpenBody } from './assistant-import-action';

export interface AssistantActionProps {
    readonly action: ActionSummary;
    readonly intro?: string;
    readonly onAskAgain: () => void;
}

function DoneActions({
    action,
    undo
}: {
    readonly action: ActionSummary;
    readonly undo: UseMutationResult<void, Error, string>;
}): ReactElement | null {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const target: ActionTarget | null = actionTarget(action);
    const undoable: string | null = action.tool === EXPENSE_CREATE_TOOL ? action.reference : null;
    if (target === null && undoable === null) {
        return null;
    }
    return (
        <div className="flex flex-wrap items-center gap-2">
            {target === null ? null : (
                <Link to={target.to} className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
                    {t(target.labelKey)}
                </Link>
            )}
            {undoable === null ? null : <ExpenseUndo transactionId={undoable} undo={undo} />}
        </div>
    );
}

function Done({ action }: { readonly action: ActionSummary }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const undo: UseMutationResult<void, Error, string> = useUndoExpense(action.id);
    if (undo.isSuccess) {
        return <UndoneExpense expense={action.expense} />;
    }
    return (
        <div className="flex flex-col items-start gap-2">
            <p className="m-0 font-semibold text-positive">{t('action.done')}</p>
            {action.resultText === null ? null : <p className="m-0">{action.resultText}</p>}
            <DoneActions action={action} undo={undo} />
        </div>
    );
}

function Closed({
    messageKey,
    onAskAgain
}: {
    readonly messageKey: 'action.canceled' | 'action.expired' | 'action.stale';
    readonly onAskAgain: (() => void) | null;
}): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <div className="flex flex-col items-start gap-2">
            <p className="m-0 text-content-muted">{t(messageKey)}</p>
            {onAskAgain === null ? null : (
                <Button variant="secondary" size="sm" onClick={onAskAgain}>
                    {t('action.again')}
                </Button>
            )}
        </div>
    );
}

interface OpenState {
    readonly candidates: readonly ActionCandidate[];
    readonly picked: string | null;
    readonly setPicked: (id: string) => void;
    readonly always: boolean | null;
    readonly setAlways: (always: boolean) => void;
    readonly loading: boolean;
    readonly busy: boolean;
    readonly confirming: boolean;
    readonly current: ActionSummary;
    readonly error: Error | null;
    readonly importPreview: Readonly<Record<string, unknown>> | null;
    readonly confirm: () => void;
    readonly confirmImport: (corrections: ImportCorrections) => void;
    readonly cancel: () => void;
}

interface AlwaysState {
    readonly always: boolean | null;
    readonly setAlways: (always: boolean) => void;
}

function useAlwaysChoice(proposed: boolean | null): AlwaysState {
    const [choice, setChoice] = useState<boolean | null>(null);
    return { always: proposed === null ? null : (choice ?? proposed), setAlways: setChoice };
}

function buildChoice(picked: string | null, version: string | undefined, always: boolean | null): Record<string, unknown> {
    return { ...(picked === null ? {} : { transactionId: picked, version }), ...(always === null ? {} : { always }) };
}

function findVersion(candidates: readonly ActionCandidate[], picked: string | null): string | undefined {
    return candidates.find((candidate: ActionCandidate): boolean => candidate.id === picked)?.version;
}

function currentAction(
    action: ActionSummary,
    detail: ActionView | undefined,
    confirmed: ActionSummary | undefined,
    canceled: ActionSummary | undefined
): ActionSummary {
    if (detail && detail.status !== 'open') {
        return detail;
    }
    return confirmed ?? canceled ?? action;
}

function useOpenAction(action: ActionSummary): OpenState {
    const view: UseQueryResult<ActionView> = useAction(action.id, true);
    const confirm: UseMutationResult<ActionSummary, Error, ConfirmActionVariables> = useConfirmAction();
    const cancel: UseMutationResult<ActionSummary, Error, string> = useCancelAction();
    const [picked, setPicked] = useState<string | null>(null);
    const { always, setAlways }: AlwaysState = useAlwaysChoice(view.data?.always ?? null);
    const candidates: readonly ActionCandidate[] = view.data?.candidates ?? [];
    const version: string | undefined = findVersion(candidates, picked);
    const current: ActionSummary = currentAction(action, view.data, confirm.data, cancel.data);
    return {
        candidates,
        picked,
        setPicked,
        always,
        setAlways,
        loading: view.isPending,
        busy: confirm.isPending || cancel.isPending,
        confirming: confirm.isPending,
        current: useActionDeadline(current, view.data),
        error: confirm.error ?? cancel.error,
        importPreview: view.data?.importPreview ?? null,
        confirm: (): void => {
            confirm.mutate({
                id: action.id,
                choice: buildChoice(picked, version, always)
            });
        },
        confirmImport: (corrections: ImportCorrections): void => {
            confirm.mutate({ id: action.id, choice: { edits: [...corrections.edits], fixedIncome: [...corrections.fixedIncome] } });
        },
        cancel: (): void => {
            cancel.mutate(action.id);
        }
    };
}

function ChoiceControls({ state }: { readonly state: OpenState }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const { canEdit }: { canEdit: boolean } = useRole();
    const { candidates, picked, busy, loading } = state;
    return (
        <>
            {candidates.length === 0 ? null : (
                <ActionCandidates candidates={candidates} picked={picked} disabled={busy} onPick={state.setPicked} />
            )}
            {state.always === null ? null : <ActionAlways checked={state.always} disabled={busy} onChange={state.setAlways} />}
            {canEdit ? (
                <ActionButtons
                    confirmPending={state.confirming}
                    busy={busy}
                    canConfirm={!loading && (candidates.length === 0 || picked !== null)}
                    onConfirm={state.confirm}
                    onCancel={state.cancel}
                />
            ) : (
                <p className="m-0 text-xs text-content-subtle">{t('action.readOnly')}</p>
            )}
        </>
    );
}

function OpenBody({ action, state }: { readonly action: ActionSummary; readonly state: OpenState }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const isImport: boolean = action.tool === IMPORT_TOOL;
    return (
        <div className="flex flex-col gap-2">
            <p className="m-0">{action.summary}</p>
            {state.loading ? <Skeleton className="h-10 w-full" /> : null}
            {isImport && !state.loading ? <ImportOpenBody state={state} /> : null}
            {isImport ? null : <ChoiceControls state={state} />}
            {state.error === null ? null : <Alert tone="critical" title={assistantErrorMessage(t, state.error, null)} />}
        </div>
    );
}

function Open({ action, intro, onAskAgain }: AssistantActionProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const state: OpenState = useOpenAction(action);
    if (state.current.status !== 'open') {
        return <Resolved action={state.current} onAskAgain={onAskAgain} />;
    }
    const lead: string | undefined = intro?.trim() === action.summary.trim() ? t('action.expenseIntro') : intro;
    return (
        <>
            {lead ? <p className="m-0">{lead}</p> : null}
            <OpenBody action={action} state={state} />
        </>
    );
}

function Resolved({ action, onAskAgain }: Omit<AssistantActionProps, 'intro'>): ReactElement {
    if (action.status === 'undone') {
        return <UndoneExpense expense={action.expense} />;
    }
    if (action.status === 'confirmed') {
        return <Done action={action} />;
    }
    if (action.status === 'canceled') {
        return <Closed messageKey="action.canceled" onAskAgain={null} />;
    }
    return <Closed messageKey={action.status === 'stale' ? 'action.stale' : 'action.expired'} onAskAgain={onAskAgain} />;
}

export function AssistantAction({ action, intro, onAskAgain }: AssistantActionProps): ReactElement {
    if (action.status === 'open') {
        return <Open action={action} intro={intro} onAskAgain={onAskAgain} />;
    }
    return <Resolved action={action} onAskAgain={onAskAgain} />;
}
