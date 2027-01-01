import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { ConnectionView } from '../../types';
import { useConnectionChecker, type CheckOutcome, type ConnectionChecker } from '../api/use-check-connection.mutation';
import { classifyConnectionPhase, type ConnectionPhase } from './bank-return-state';
import { isSyncWindowActive, POLL_WINDOW_MS, useSyncRequestedAt } from './sync-polling';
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

type FetchFn = (mode: 'check' | 'list', trigger: 'auto' | 'manual', suppressError?: boolean) => Promise<void>;

function useReturnFetcher(
    connectionId: string,
    checker: ConnectionChecker,
    commit: (next: ConnectionView | null) => void,
    setFetchError: (error: Error | null) => void
): { readonly initialChecking: boolean; readonly fetchStatus: FetchFn } {
    const [checkedId, setCheckedId] = useState<string | null>(null);
    const fetchStatus: FetchFn = useCallback(
        async (mode: 'check' | 'list', trigger: 'auto' | 'manual', suppressError: boolean = false): Promise<void> => {
            try {
                const outcome: CheckOutcome = await checker.run(connectionId, { mode, trigger });
                if (!outcome.skipped) {
                    commit(outcome.connection);
                }
            } catch (error: unknown) {
                if (!suppressError) {
                    setFetchError(error instanceof Error ? error : new Error('unknown'));
                }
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
    readonly commit: (next: ConnectionView | null, bump?: boolean) => void;
    readonly resetErrorAndBump: () => void;
};

function useReturnActions(deps: ReturnActionDeps): ReturnActions {
    const { connectionId, checker, mode, fetchStatus, commit, resetErrorAndBump } = deps;
    const [manualChecking, setManualChecking] = useState<boolean>(false);
    const seqRef: RefObject<number> = useRef<number>(0);
    const onQueued: () => void = useCallback((): void => {
        checker.cancel(connectionId);
        resetErrorAndBump();
    }, [checker, connectionId, resetErrorAndBump]);
    const applyConnection: (next: ConnectionView) => void = useCallback(
        (next: ConnectionView): void => {
            checker.cancel(connectionId);
            commit(next, true);
        },
        [checker, commit, connectionId]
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

function resolvePollPlan(
    phase: ConnectionPhase | null,
    syncRequestedAt: number | null
): { readonly mode: 'check' | 'list'; readonly active: boolean; readonly deadline?: number } {
    const inSyncWindow: boolean = phase !== null && isSyncWindowActive(syncRequestedAt);
    const activeByPhase: boolean = phase === 'awaiting' || phase === 'syncing';
    return {
        mode: phase === 'syncing' || (inSyncWindow && phase !== 'awaiting') ? 'list' : 'check',
        active: activeByPhase || inSyncWindow,
        deadline: inSyncWindow && !activeByPhase && syncRequestedAt !== null ? syncRequestedAt + POLL_WINDOW_MS : undefined
    };
}

export function useBankReturn(connectionId: string): BankReturnController {
    const syncRequestedAt: number | null = useSyncRequestedAt();
    const checker: ConnectionChecker = useConnectionChecker();
    const [state, setState] = useState<ReturnState>(INITIAL_STATE);
    const commit: (next: ConnectionView | null, bump?: boolean) => void = useCallback(
        (next: ConnectionView | null, bump: boolean = false): void => {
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
    const poll: { readonly mode: 'check' | 'list'; readonly active: boolean; readonly deadline?: number } = resolvePollPlan(
        phase,
        syncRequestedAt
    );
    const timedOut: boolean = useDeadlinePoll({
        scope: `${connectionId}:${String(state.attempt)}:${String(syncRequestedAt ?? 0)}`,
        active: !initialChecking && state.error === null && poll.active,
        deadline: poll.deadline,
        onTick: (): Promise<void> => fetchStatus(poll.mode, 'auto', phase !== 'awaiting' && phase !== 'syncing')
    });
    const actions: ReturnActions = useReturnActions({ connectionId, checker, mode: poll.mode, fetchStatus, commit, resetErrorAndBump });
    return { connection: state.connection, error: state.error, initialChecking, timedOut, ...actions };
}
