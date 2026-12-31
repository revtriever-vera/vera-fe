import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useConnectionChecker, type CheckOutcome, type ConnectionChecker } from '../api/use-check-connection.mutation';
import { classifyConnectionPhase, type ConnectionPhase } from './bank-return-state';
import { POLL_INTERVAL_MS, POLL_WINDOW_MS } from './sync-polling';

export interface DeadlinePollState {
    readonly timedOut: boolean;
    readonly startedAt: () => number;
}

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

function startDeadlineTimer(
    deadline: number,
    inFlight: RefObject<boolean>,
    onTickRef: RefObject<() => Promise<void> | void>,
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
            await onTickRef.current();
        } catch {
            return;
        } finally {
            inFlight.current = false;
        }
    };
    const timer: ReturnType<typeof setInterval> = setInterval((): void => {
        void tick();
    }, POLL_INTERVAL_MS);
    if (Date.now() >= deadline) {
        clearInterval(timer);
        const immediate: ReturnType<typeof setTimeout> = setTimeout(onTimeout, 0);
        return (): void => {
            clearTimeout(immediate);
        };
    }
    return (): void => {
        clearInterval(timer);
    };
}

export function useDeadlinePoll(options: {
    readonly scope: string | null;
    readonly active: boolean;
    readonly onTick: () => Promise<void> | void;
}): DeadlinePollState {
    const { scope, active, onTick } = options;
    const windowRef: RefObject<PollWindow | null> = useRef<PollWindow | null>(null);
    const onTickRef: RefObject<() => Promise<void> | void> = useRef<() => Promise<void> | void>(onTick);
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
            windowRef.current = { scope, startedAt: now, deadline: now + POLL_WINDOW_MS };
        }
        return startDeadlineTimer(windowRef.current.deadline, inFlight, onTickRef, (): void => {
            setTimedOutScope(scope);
        });
    }, [active, scope]);
    const startedAt: () => number = useCallback((): number => windowRef.current?.startedAt ?? Date.now(), []);
    return { timedOut: scope !== null && timedOutScope === scope, startedAt };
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

function useTrackedPoll(
    tracked: ConnectionView | null,
    attempt: number,
    checker: ConnectionChecker,
    onSnapshot: (c: ConnectionView) => void,
    onSyncStarted: (since?: number) => void
): boolean {
    const trackedId: string | null = tracked?.id ?? null;
    const phase: ConnectionPhase | null = tracked === null ? null : classifyConnectionPhase(tracked);
    const startedAtRef: RefObject<() => number> = useRef<() => number>((): number => Date.now());
    const pollTick: () => Promise<void> = useCallback(async (): Promise<void> => {
        if (trackedId === null) {
            return;
        }
        const outcome: CheckOutcome = await checker.run(trackedId, { mode: 'check', trigger: 'auto' });
        if (!outcome.skipped && outcome.connection !== null) {
            onSnapshot(outcome.connection);
            if (classifyConnectionPhase(outcome.connection) === 'syncing') {
                onSyncStarted(startedAtRef.current());
            }
        }
    }, [trackedId, checker, onSnapshot, onSyncStarted]);
    const poll: DeadlinePollState = useDeadlinePoll({
        scope: trackedId === null ? null : `${trackedId}:${String(attempt)}`,
        active: phase === 'awaiting',
        onTick: pollTick
    });
    useEffect((): void => {
        startedAtRef.current = poll.startedAt;
    }, [poll.startedAt]);
    return poll.timedOut;
}

export function useAuthorizationTracker(
    connections: readonly ConnectionView[],
    onSyncStarted: (since?: number) => void
): AuthorizationTracker {
    const checker: ConnectionChecker = useConnectionChecker();
    const [trackedId, setTrackedId] = useState<string | null>(null);
    const [snapshot, setSnapshot] = useState<ConnectionView | null>(null);
    const [attempt, setAttempt] = useState<number>(0);
    const tracked: ConnectionView | null =
        trackedId === null ? null : (connections.find((item: ConnectionView): boolean => item.id === trackedId) ?? snapshot);
    const bumpIfTracked: (id: string) => void = useCallback(
        (id: string): void => {
            if (id === trackedId) {
                setAttempt((current: number): number => current + 1);
            }
        },
        [trackedId]
    );
    const manual: ManualCheck = useManualCheck(checker, onSyncStarted, bumpIfTracked);
    const stalled: boolean = useTrackedPoll(tracked, attempt, checker, setSnapshot, onSyncStarted);
    const trackConnection: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            setTrackedId(connection.id);
            setSnapshot(connection);
            setAttempt((current: number): number => current + 1);
            if (classifyConnectionPhase(connection) === 'syncing') {
                onSyncStarted(Date.now());
            }
        },
        [onSyncStarted]
    );
    const dismissTracked: () => void = useCallback((): void => {
        setTrackedId(null);
        setSnapshot(null);
    }, []);
    return { tracked, stalled, checkingId: manual.checkingId, trackConnection, dismissTracked, checkNow: manual.checkNow };
}
