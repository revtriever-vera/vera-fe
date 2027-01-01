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
    readonly stopTracking: (connectionId: string) => void;
    readonly checkNow: (connectionId: string) => void;
}

type PollWindow = { readonly scope: string; readonly startedAt: number };
type ManualCheck = { readonly checkingId: string | null; readonly checkNow: (connectionId: string) => void };
type PollTick = (startedAt: number) => Promise<void> | void;

function startDeadlineTimer(
    startedAt: number,
    deadline: number,
    inFlight: RefObject<boolean>,
    onTickRef: RefObject<PollTick>,
    onTimeout: () => void
): () => void {
    const tick = async (): Promise<void> => {
        if (Date.now() >= deadline) {
            clearInterval(timer);
            onTimeout();
            return;
        }
        if (inFlight.current) {
            return;
        }
        inFlight.current = true;
        try {
            await onTickRef.current(startedAt);
        } catch {
            return;
        } finally {
            inFlight.current = false;
        }
    };
    if (Date.now() >= deadline) {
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
    const [timedOutKey, setTimedOutKey] = useState<string | null>(null);
    const timeoutKey: string | null = scope === null ? null : `${scope}:${String(deadline ?? 'own')}`;
    useEffect((): void => {
        onTickRef.current = onTick;
    }, [onTick]);
    useEffect((): (() => void) | undefined => {
        if (!active || scope === null || timeoutKey === null) {
            return undefined;
        }
        if (windowRef.current?.scope !== scope) {
            windowRef.current = { scope, startedAt: Date.now() };
        }
        const { startedAt } = windowRef.current;
        return startDeadlineTimer(startedAt, deadline ?? startedAt + POLL_WINDOW_MS, inFlight, onTickRef, (): void => {
            setTimedOutKey(timeoutKey);
        });
    }, [active, deadline, scope, timeoutKey]);
    return timeoutKey !== null && timedOutKey === timeoutKey;
}

function useManualCheck(
    checker: ConnectionChecker,
    onSnapshot: (connection: ConnectionView) => void,
    onSyncStarted: (since?: number) => void,
    onAttempt: (id: string) => void
): ManualCheck {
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
                    if (!outcome.skipped && outcome.connection !== null) {
                        onSnapshot(outcome.connection);
                        if (classifyConnectionPhase(outcome.connection) === 'syncing') {
                            onSyncStarted(Date.now());
                        }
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
        [checker, onSnapshot, onSyncStarted, onAttempt, t, ts, toast]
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
const BANNER_PHASES: ReadonlySet<ConnectionPhase> = new Set<ConnectionPhase>(['awaiting', 'syncing', 'sync_failed', 'ready']);

function hasBanner(connection: ConnectionView): boolean {
    return BANNER_PHASES.has(classifyConnectionPhase(connection));
}

function resolveTracked(
    entry: TrackedEntry,
    connections: readonly ConnectionView[],
    fallbackAwaiting: ConnectionView | null
): ConnectionView | null {
    if (entry.id === null) {
        return fallbackAwaiting;
    }
    const current: ConnectionView | null = connections.find((item: ConnectionView): boolean => item.id === entry.id) ?? entry.snapshot;
    if (fallbackAwaiting !== null && (current === null || !hasBanner(current))) {
        return fallbackAwaiting;
    }
    return current;
}

function bumpAttemptEntry(
    current: TrackedEntry,
    id: string,
    connections: readonly ConnectionView[],
    fallbackAwaiting: ConnectionView | null
): TrackedEntry {
    const active: ConnectionView | null = resolveTracked(current, connections, fallbackAwaiting);
    if (active?.id === id) {
        return { id, snapshot: active, attempt: current.attempt + 1 };
    }
    return current;
}

function applySnapshotEntry(
    current: TrackedEntry,
    connection: ConnectionView,
    connections: readonly ConnectionView[],
    fallbackAwaiting: ConnectionView | null
): TrackedEntry {
    if (resolveTracked(current, connections, fallbackAwaiting)?.id === connection.id) {
        return { id: connection.id, snapshot: connection, attempt: current.attempt };
    }
    return current;
}

function useTrackerCallbacks(
    setEntry: (updater: (current: TrackedEntry) => TrackedEntry) => void,
    checker: ConnectionChecker,
    onSyncStarted: (since?: number) => void,
    connections: readonly ConnectionView[],
    fallbackAwaiting: ConnectionView | null
): {
    readonly bumpIfTracked: (id: string) => void;
    readonly setSnapshot: (connection: ConnectionView) => void;
    readonly trackConnection: (connection: ConnectionView) => void;
    readonly dismissTracked: () => void;
} {
    const bumpIfTracked: (id: string) => void = useCallback(
        (id: string): void => {
            setEntry((current: TrackedEntry): TrackedEntry => bumpAttemptEntry(current, id, connections, fallbackAwaiting));
        },
        [connections, fallbackAwaiting, setEntry]
    );
    const setSnapshot: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            setEntry((current: TrackedEntry): TrackedEntry => applySnapshotEntry(current, connection, connections, fallbackAwaiting));
        },
        [connections, fallbackAwaiting, setEntry]
    );
    const trackConnection: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            setEntry((current: TrackedEntry): TrackedEntry => ({ id: connection.id, snapshot: connection, attempt: current.attempt + 1 }));
            if (classifyConnectionPhase(connection) === 'syncing') {
                onSyncStarted(Date.now());
            }
        },
        [onSyncStarted, setEntry]
    );
    const dismissTracked: () => void = useCallback((): void => {
        checker.cancel();
        setEntry((): TrackedEntry => EMPTY_TRACKED);
    }, [checker, setEntry]);
    return { bumpIfTracked, setSnapshot, trackConnection, dismissTracked };
}

export function useAuthorizationTracker(
    connections: readonly ConnectionView[],
    onSyncStarted: (since?: number) => void,
    fallbackAwaiting: ConnectionView | null = null
): AuthorizationTracker {
    const checker: ConnectionChecker = useConnectionChecker();
    const [entry, setEntry] = useState<TrackedEntry>(EMPTY_TRACKED);
    const tracked: ConnectionView | null = resolveTracked(entry, connections, fallbackAwaiting);
    const trackedId: string | null = tracked?.id ?? null;
    const { bumpIfTracked, setSnapshot, trackConnection, dismissTracked } = useTrackerCallbacks(
        setEntry,
        checker,
        onSyncStarted,
        connections,
        fallbackAwaiting
    );
    const stopTracking: (id: string) => void = useCallback(
        (id: string): void => {
            checker.cancel(id);
            setEntry((current: TrackedEntry): TrackedEntry => (current.id === id ? EMPTY_TRACKED : current));
        },
        [checker]
    );
    const manual: ManualCheck = useManualCheck(checker, setSnapshot, onSyncStarted, bumpIfTracked);
    const stalled: boolean = useDeadlinePoll({
        scope: trackedId === null ? null : `${trackedId}:${String(entry.attempt)}`,
        active: tracked !== null && classifyConnectionPhase(tracked) === 'awaiting',
        onTick: (startedAt: number): Promise<void> =>
            trackedId === null ? Promise.resolve() : pollTrackedConnection(trackedId, checker, setSnapshot, onSyncStarted, startedAt)
    });
    return { tracked, stalled, checkingId: manual.checkingId, trackConnection, dismissTracked, stopTracking, checkNow: manual.checkNow };
}
