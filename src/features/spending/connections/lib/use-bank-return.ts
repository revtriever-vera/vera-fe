import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import type { ConnectionView } from '../../types';
import { useConnectionChecker, type CheckOutcome, type ConnectionChecker } from '../api/use-check-connection.mutation';
import { classifyConnectionPhase, type ConnectionPhase } from './bank-return-state';
import { clearSyncRetry, rememberSyncRetry } from './sync-polling';
import { useDeadlinePoll } from './use-authorization-tracker';
import { useConnectionSync, type ConnectionSync } from './use-connection-sync';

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

function useReturnFetcher(
    connectionId: string,
    checker: ConnectionChecker,
    commit: (next: ConnectionView | null) => void,
    setFetchError: (error: Error | null) => void
): { readonly initialChecking: boolean; readonly fetchStatus: FetchFn } {
    const [checkedId, setCheckedId] = useState<string | null>(null);
    const fetchStatus: FetchFn = useCallback(
        async (mode: 'check' | 'list', trigger: 'auto' | 'manual'): Promise<void> => {
            try {
                const outcome: CheckOutcome = await checker.run(connectionId, { mode, trigger });
                if (!outcome.skipped) {
                    commit(outcome.connection);
                }
            } catch (error: unknown) {
                setFetchError(error instanceof Error ? error : new Error('unknown'));
            }
        },
        [checker, commit, connectionId, setFetchError]
    );
    useEffect((): (() => void) => {
        let active: boolean = true;
        void fetchStatus('check', 'manual').finally((): void => {
            if (active) {
                setCheckedId(connectionId);
            }
        });
        return (): void => {
            active = false;
            checker.cancel(connectionId);
        };
    }, [checker, connectionId, fetchStatus]);
    return { initialChecking: checkedId !== connectionId, fetchStatus };
}

type ReturnActions = Pick<BankReturnController, 'manualChecking' | 'syncPending' | 'checkAgain' | 'syncNow' | 'applyConnection'>;

type ReturnActionDeps = {
    readonly connectionId: string;
    readonly checker: ConnectionChecker;
    readonly mode: 'check' | 'list';
    readonly fetchStatus: FetchFn;
    readonly latestRef: RefObject<ConnectionView | null>;
    readonly commit: (next: ConnectionView | null, bump?: boolean) => void;
    readonly resetErrorAndBump: () => void;
};

function useReturnActions(deps: ReturnActionDeps): ReturnActions {
    const { connectionId, checker, mode, fetchStatus, latestRef, commit, resetErrorAndBump } = deps;
    const queryClient: QueryClient = useQueryClient();
    const [manualChecking, setManualChecking] = useState<boolean>(false);
    const seqRef: RefObject<number> = useRef<number>(0);
    const onQueued: () => void = useCallback((): void => {
        checker.cancel(connectionId);
        rememberSyncRetry(queryClient, latestRef.current);
        commit(latestRef.current === null ? null : { ...latestRef.current, syncing: true, lastRun: null }, true);
    }, [checker, commit, connectionId, latestRef, queryClient]);
    const applyConnection: (next: ConnectionView) => void = useCallback(
        (next: ConnectionView): void => {
            checker.cancel(connectionId);
            clearSyncRetry(queryClient, connectionId);
            commit(next, true);
        },
        [checker, commit, connectionId, queryClient]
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
    const sync: ConnectionSync = useConnectionSync(onQueued);
    const syncNow: () => void = useCallback((): void => {
        sync.syncOne(connectionId);
    }, [connectionId, sync]);
    return { manualChecking, syncPending: sync.onePending, checkAgain, syncNow, applyConnection };
}

type ReturnState = { readonly connection: ConnectionView | null; readonly error: Error | null; readonly attempt: number };
const INITIAL_STATE: ReturnState = { connection: null, error: null, attempt: 0 };

export function useBankReturn(connectionId: string): BankReturnController {
    const checker: ConnectionChecker = useConnectionChecker();
    const [state, setState] = useState<ReturnState>(INITIAL_STATE);
    const latestRef: RefObject<ConnectionView | null> = useRef<ConnectionView | null>(null);
    const commit: (next: ConnectionView | null, bump?: boolean) => void = useCallback(
        (next: ConnectionView | null, bump: boolean = false): void => {
            latestRef.current = next;
            setState((prev: ReturnState): ReturnState => ({ connection: next, error: null, attempt: prev.attempt + (bump ? 1 : 0) }));
        },
        []
    );
    const setError: (error: Error | null) => void = useCallback((error: Error | null): void => {
        setState((prev: ReturnState): ReturnState => ({ ...prev, error }));
    }, []);
    const resetErrorAndBump: () => void = useCallback((): void => {
        setState((prev: ReturnState): ReturnState => ({ ...prev, error: null, attempt: prev.attempt + 1 }));
    }, []);
    const { initialChecking, fetchStatus } = useReturnFetcher(connectionId, checker, commit, setError);
    const phase: ConnectionPhase | null = state.connection === null ? null : classifyConnectionPhase(state.connection);
    const mode: 'check' | 'list' = phase === 'syncing' ? 'list' : 'check';
    const timedOut: boolean = useDeadlinePoll({
        scope: `${connectionId}:${String(state.attempt)}`,
        active: !initialChecking && state.error === null && (phase === 'awaiting' || phase === 'syncing'),
        onTick: (): Promise<void> => fetchStatus(mode, 'auto')
    });
    const actions: ReturnActions = useReturnActions({
        connectionId,
        checker,
        mode,
        fetchStatus,
        latestRef,
        commit,
        resetErrorAndBump
    });
    return { connection: state.connection, error: state.error, initialChecking, timedOut, ...actions };
}
