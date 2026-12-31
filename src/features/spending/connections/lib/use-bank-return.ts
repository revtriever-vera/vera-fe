import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useConnectionChecker, type CheckOutcome, type ConnectionChecker } from '../api/use-check-connection.mutation';
import { useSyncConnection } from '../api/use-sync-connection.mutation';
import { classifyConnectionPhase, type ConnectionPhase } from './bank-return-state';
import { useDeadlinePoll, type DeadlinePollState } from './use-authorization-tracker';

export interface BankReturnController {
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly initialChecking: boolean;
    readonly manualChecking: boolean;
    readonly syncPending: boolean;
    readonly timedOut: boolean;
    readonly checkAgain: () => void;
    readonly syncNow: () => void;
    readonly applyConnection: (next: ConnectionView) => void;
}

type FetchFn = (mode: 'check' | 'list', trigger: 'auto' | 'manual') => Promise<void>;

function runSignature(run: ConnectionView['lastRun']): string | null {
    return run === null ? null : `${run.startedAt}:${run.finishedAt ?? ''}:${run.status}`;
}

function resolveSyncedView(next: ConnectionView | null, ignoredRef: RefObject<string | null>): ConnectionView | null {
    const stale: boolean =
        next !== null &&
        ignoredRef.current !== null &&
        !next.syncing &&
        next.lastSuccessAt === null &&
        next.lastRun?.status === 'failed' &&
        runSignature(next.lastRun) === ignoredRef.current;
    if (stale && next !== null) {
        return { ...next, syncing: true, lastRun: null };
    }
    ignoredRef.current = null;
    return next;
}

function useReturnSync(connectionId: string, onQueued: () => void): { readonly pending: boolean; readonly syncNow: () => void } {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const sync: UseMutationResult<{ queued: boolean }, ApiError, string> = useSyncConnection();
    const syncNow: () => void = useCallback((): void => {
        sync.mutate(connectionId, {
            onSuccess: (): void => {
                toast.show({ tone: 'positive', title: t('banks.toasts.syncQueued') });
                onQueued();
            },
            onError: (error: Error): void => {
                toast.show({ tone: 'critical', title: t('banks.toasts.syncFailed'), detail: spendingErrorMessage(ts, error, 'sync') });
            }
        });
    }, [connectionId, onQueued, sync, t, ts, toast]);
    return { pending: sync.isPending, syncNow };
}

function useReturnFetcher(
    connectionId: string,
    checker: ConnectionChecker,
    ignoredRef: RefObject<string | null>,
    commit: (next: ConnectionView | null) => void,
    setFetchError: (error: Error | null) => void
): { readonly initialChecking: boolean; readonly fetchStatus: FetchFn } {
    const [initialChecking, setInitialChecking] = useState<boolean>(true);
    const initializedForRef: RefObject<string | null> = useRef<string | null>(null);
    const fetchStatus: FetchFn = useCallback(
        async (mode: 'check' | 'list', trigger: 'auto' | 'manual'): Promise<void> => {
            try {
                const outcome: CheckOutcome = await checker.run(connectionId, { mode, trigger });
                if (!outcome.skipped) {
                    commit(resolveSyncedView(outcome.connection, ignoredRef));
                }
            } catch (error: unknown) {
                setFetchError(error instanceof Error ? error : new Error('unknown'));
            }
        },
        [checker, commit, connectionId, ignoredRef, setFetchError]
    );
    useEffect((): void => {
        if (initializedForRef.current !== connectionId) {
            initializedForRef.current = connectionId;
            void fetchStatus('check', 'manual').finally((): void => {
                setInitialChecking(false);
            });
        }
    }, [connectionId, fetchStatus]);
    return { initialChecking, fetchStatus };
}

interface ReturnActionDeps {
    readonly connectionId: string;
    readonly checker: ConnectionChecker;
    readonly mode: 'check' | 'list';
    readonly fetchStatus: FetchFn;
    readonly ignoredRef: RefObject<string | null>;
    readonly latestRef: RefObject<ConnectionView | null>;
    readonly commit: (next: ConnectionView | null, bump?: boolean) => void;
    readonly resetErrorAndBump: () => void;
}

function useReturnActions(
    deps: ReturnActionDeps
): Pick<BankReturnController, 'manualChecking' | 'syncPending' | 'checkAgain' | 'syncNow' | 'applyConnection'> {
    const { connectionId, checker, mode, fetchStatus, ignoredRef, latestRef, commit, resetErrorAndBump } = deps;
    const [manualChecking, setManualChecking] = useState<boolean>(false);
    const seqRef: RefObject<number> = useRef<number>(0);
    const onQueued: () => void = useCallback((): void => {
        checker.cancel(connectionId);
        ignoredRef.current = runSignature(latestRef.current?.lastRun ?? null);
        commit(latestRef.current === null ? null : { ...latestRef.current, syncing: true, lastRun: null }, true);
    }, [checker, commit, connectionId, ignoredRef, latestRef]);
    const applyConnection: (next: ConnectionView) => void = useCallback(
        (next: ConnectionView): void => {
            checker.cancel(connectionId);
            ignoredRef.current = null;
            commit(next, true);
        },
        [checker, commit, connectionId, ignoredRef]
    );
    const checkAgain: () => void = useCallback((): void => {
        const seq: number = seqRef.current + 1;
        seqRef.current = seq;
        setManualChecking(true);
        resetErrorAndBump();
        void fetchStatus(mode, 'manual').finally((): void => {
            if (seqRef.current === seq) {
                setManualChecking(false);
            }
        });
    }, [fetchStatus, mode, resetErrorAndBump]);
    const sync: { readonly pending: boolean; readonly syncNow: () => void } = useReturnSync(connectionId, onQueued);
    return { manualChecking, syncPending: sync.pending, checkAgain, syncNow: sync.syncNow, applyConnection };
}

export function useBankReturn(connectionId: string): BankReturnController {
    const checker: ConnectionChecker = useConnectionChecker();
    const [connection, setConnection] = useState<ConnectionView | null>(null);
    const [error, setError] = useState<Error | null>(null);
    const [attempt, setAttempt] = useState<number>(0);
    const ignoredRef: RefObject<string | null> = useRef<string | null>(null);
    const latestRef: RefObject<ConnectionView | null> = useRef<ConnectionView | null>(null);
    const commit: (next: ConnectionView | null, bump?: boolean) => void = useCallback(
        (next: ConnectionView | null, bump: boolean = false): void => {
            latestRef.current = next;
            setConnection(next);
            setError(null);
            if (bump) {
                setAttempt((current: number): number => current + 1);
            }
        },
        []
    );
    const resetErrorAndBump: () => void = useCallback((): void => {
        setError(null);
        setAttempt((current: number): number => current + 1);
    }, []);
    const { initialChecking, fetchStatus } = useReturnFetcher(connectionId, checker, ignoredRef, commit, setError);
    const phase: ConnectionPhase | null = connection === null ? null : classifyConnectionPhase(connection);
    const mode: 'check' | 'list' = phase === 'syncing' ? 'list' : 'check';
    const poll: DeadlinePollState = useDeadlinePoll({
        scope: `${connectionId}:${String(attempt)}`,
        active: !initialChecking && error === null && (phase === 'awaiting' || phase === 'syncing'),
        onTick: (): Promise<void> => fetchStatus(mode, 'auto')
    });
    const actions: Pick<BankReturnController, 'manualChecking' | 'syncPending' | 'checkAgain' | 'syncNow' | 'applyConnection'> =
        useReturnActions({ connectionId, checker, mode, fetchStatus, ignoredRef, latestRef, commit, resetErrorAndBump });
    return { connection, error, initialChecking, timedOut: poll.timedOut, ...actions };
}
