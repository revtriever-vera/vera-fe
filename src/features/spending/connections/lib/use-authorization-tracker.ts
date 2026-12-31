import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useConnectionChecker, type CheckOutcome, type ConnectionChecker } from '../api/use-check-connection.mutation';
import { classifyConnectionPhase, type ConnectionPhase } from './bank-return-state';
import { POLL_INTERVAL_MS, POLL_WINDOW_MS } from './sync-polling';

export interface AuthorizationTracker {
    readonly tracked: ConnectionView | null;
    readonly stalled: boolean;
    readonly checkingId: string | null;
    readonly trackConnection: (connection: ConnectionView) => void;
    readonly dismissTracked: () => void;
    readonly checkNow: (connectionId: string) => void;
}

type PollWindow = { readonly scope: string; readonly startedAt: number; readonly deadline: number };
type ManualCheck = { readonly checkingId: string | null; readonly checkNow: (connectionId: string) => void };
type PollTick = (startedAt: number) => Promise<void> | void;

function startDeadlineTimer(
    pollWindow: PollWindow,
    inFlight: RefObject<boolean>,
    onTickRef: RefObject<PollTick>,
    onTimeout: () => void
): () => void {
    const tick = async (): Promise<void> => {
        if (Date.now() >= pollWindow.deadline) {
            clearInterval(timer);
            onTimeout();
            return;
        }
        if (inFlight.current) {
            return;
        }
        inFlight.current = true;
        try {
            await onTickRef.current(pollWindow.startedAt);
        } catch {
            return;
        } finally {
            inFlight.current = false;
        }
    };
    if (Date.now() >= pollWindow.deadline) {
        const immediate: ReturnType<typeof setTimeout> = setTimeout(onTimeout, 0);
        return (): void => {
            clearTimeout(immediate);
        };
    }
    const timer: ReturnType<typeof setInterval> = setInterval((): void => {
        void tick();
    }, POLL_INTERVAL_MS);
    return (): void => {
        clearInterval(timer);
    };
}

export function useDeadlinePoll(options: {
    readonly scope: string | null;
    readonly active: boolean;
    readonly deadline?: number;
    readonly onTick: PollTick;
}): boolean {
    const { scope, active, deadline, onTick } = options;
    const windowRef: RefObject<PollWindow | null> = useRef<PollWindow | null>(null);
    const onTickRef: RefObject<PollTick> = useRef<PollTick>(onTick);
    const inFlight: RefObject<boolean> = useRef<boolean>(false);
    const [timedOutScope, setTimedOutScope] = useState<string | null>(null);
    useEffect((): void => {
        onTickRef.current = onTick;
    }, [onTick]);
    useEffect((): (() => void) | undefined => {
        if (!active || scope === null) {
            return undefined;
        }
        if (windowRef.current?.scope !== scope) {
            const now: number = Date.now();
            windowRef.current = { scope, startedAt: now, deadline: deadline ?? now + POLL_WINDOW_MS };
        }
        if (deadline !== undefined && deadline !== windowRef.current.deadline) {
            windowRef.current = { ...windowRef.current, deadline };
        }
        return startDeadlineTimer(windowRef.current, inFlight, onTickRef, (): void => {
            setTimedOutScope(scope);
        });
    }, [active, deadline, scope]);
    return scope !== null && timedOutScope === scope;
}

function useManualCheck(checker: ConnectionChecker, onSyncStarted: (since?: number) => void, onAttempt: (id: string) => void): ManualCheck {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const [checkingId, setCheckingId] = useState<string | null>(null);
    const checkNow: (id: string) => void = useCallback(
        (id: string): void => {
            setCheckingId(id);
            onAttempt(id);
            void checker
                .run(id, { mode: 'check', trigger: 'manual' })
                .then((outcome: CheckOutcome): void => {
                    if (!outcome.skipped && outcome.connection !== null && classifyConnectionPhase(outcome.connection) === 'syncing') {
                        onSyncStarted(Date.now());
                    }
                })
                .catch((error: unknown): void => {
                    const failure: Error = error instanceof Error ? error : new Error('unknown');
                    toast.show({ tone: 'critical', title: t('banks.toasts.checkFailed'), detail: spendingErrorMessage(ts, failure) });
                })
                .finally((): void => {
                    setCheckingId((current: string | null): string | null => (current === id ? null : current));
                });
        },
        [checker, onSyncStarted, onAttempt, t, ts, toast]
    );
    return { checkingId, checkNow };
}

async function pollTrackedConnection(
    trackedId: string,
    checker: ConnectionChecker,
    onSnapshot: (connection: ConnectionView) => void,
    onSyncStarted: (since?: number) => void,
    startedAt: number
): Promise<void> {
    const outcome: CheckOutcome = await checker.run(trackedId, { mode: 'check', trigger: 'auto' });
    if (!outcome.skipped && outcome.connection !== null) {
        onSnapshot(outcome.connection);
        if (classifyConnectionPhase(outcome.connection) === 'syncing') {
            onSyncStarted(startedAt);
        }
    }
}

type TrackedEntry = { readonly id: string | null; readonly snapshot: ConnectionView | null; readonly attempt: number };

const EMPTY_TRACKED: TrackedEntry = { id: null, snapshot: null, attempt: 0 };

export function useAuthorizationTracker(
    connections: readonly ConnectionView[],
    onSyncStarted: (since?: number) => void
): AuthorizationTracker {
    const checker: ConnectionChecker = useConnectionChecker();
    const [entry, setEntry] = useState<TrackedEntry>(EMPTY_TRACKED);
    const tracked: ConnectionView | null =
        entry.id === null ? null : (connections.find((item: ConnectionView): boolean => item.id === entry.id) ?? entry.snapshot);
    const phase: ConnectionPhase | null = tracked === null ? null : classifyConnectionPhase(tracked);
    const bumpIfTracked: (id: string) => void = useCallback((id: string): void => {
        setEntry((current: TrackedEntry): TrackedEntry => (current.id === id ? { ...current, attempt: current.attempt + 1 } : current));
    }, []);
    const manual: ManualCheck = useManualCheck(checker, onSyncStarted, bumpIfTracked);
    const setSnapshot: (connection: ConnectionView) => void = useCallback((connection: ConnectionView): void => {
        setEntry((current: TrackedEntry): TrackedEntry => ({ ...current, snapshot: connection }));
    }, []);
    const stalled: boolean = useDeadlinePoll({
        scope: tracked === null ? null : `${tracked.id}:${String(entry.attempt)}`,
        active: phase === 'awaiting',
        onTick: (startedAt: number): Promise<void> =>
            entry.id === null ? Promise.resolve() : pollTrackedConnection(entry.id, checker, setSnapshot, onSyncStarted, startedAt)
    });
    const trackConnection: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            setEntry((current: TrackedEntry): TrackedEntry => ({ id: connection.id, snapshot: connection, attempt: current.attempt + 1 }));
            if (classifyConnectionPhase(connection) === 'syncing') {
                onSyncStarted(Date.now());
            }
        },
        [onSyncStarted]
    );
    const dismissTracked: () => void = useCallback((): void => {
        setEntry(EMPTY_TRACKED);
    }, []);
    return { tracked, stalled, checkingId: manual.checkingId, trackConnection, dismissTracked, checkNow: manual.checkNow };
}
