import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useCheckConnection } from '../api/use-check-connection.mutation';
import type { ConnectionCheckResponse } from '../types';
import { classifyConnectionPhase, type ConnectionPhase } from './bank-return-state';
import { POLL_INTERVAL_MS, POLL_WINDOW_MS } from './sync-polling';

export interface DeadlinePollOptions {
    readonly scope: string | null;
    readonly active: boolean;
    readonly onTick: () => Promise<void> | void;
}

export interface DeadlinePollState {
    readonly timedOut: boolean;
    readonly startedAt: () => number;
}

interface PollWindow {
    readonly scope: string;
    readonly startedAt: number;
    readonly deadline: number;
}

export interface AuthorizationTracker {
    readonly tracked: ConnectionView | null;
    readonly stalled: boolean;
    readonly checkingId: string | null;
    readonly trackConnection: (connection: ConnectionView) => void;
    readonly dismissTracked: () => void;
    readonly checkNow: (connectionId: string) => void;
}

function ensurePollWindow(windowRef: RefObject<PollWindow | null>, scope: string): PollWindow {
    if (windowRef.current?.scope !== scope) {
        const now: number = Date.now();
        windowRef.current = { scope, startedAt: now, deadline: now + POLL_WINDOW_MS };
    }
    return windowRef.current;
}

function startDeadlineTimer(params: {
    readonly deadline: number;
    readonly inFlight: RefObject<boolean>;
    readonly onTickRef: RefObject<() => Promise<void> | void>;
    readonly onTimeout: () => void;
}): () => void {
    const { deadline, inFlight, onTickRef, onTimeout } = params;
    if (Date.now() >= deadline) {
        const immediate: ReturnType<typeof setTimeout> = setTimeout(onTimeout, 0);
        return (): void => {
            clearTimeout(immediate);
        };
    }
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
    return (): void => {
        clearInterval(timer);
    };
}

export function useDeadlinePoll({ scope, active, onTick }: DeadlinePollOptions): DeadlinePollState {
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
        const pollWindow: PollWindow = ensurePollWindow(windowRef, scope);
        return startDeadlineTimer({
            deadline: pollWindow.deadline,
            inFlight,
            onTickRef,
            onTimeout: (): void => {
                setTimedOutScope(scope);
            }
        });
    }, [active, scope]);

    const startedAt: () => number = useCallback((): number => windowRef.current?.startedAt ?? Date.now(), []);
    return { timedOut: scope !== null && timedOutScope === scope, startedAt };
}

function resolveTracked(
    connections: readonly ConnectionView[],
    trackedId: string | null,
    snapshot: ConnectionView | null
): ConnectionView | null {
    if (trackedId === null) {
        return null;
    }
    return connections.find((item: ConnectionView): boolean => item.id === trackedId) ?? snapshot;
}

function useManualCheck(
    check: UseMutationResult<ConnectionCheckResponse, ApiError, string>,
    onSyncStarted: (since?: number) => void,
    onManualAttempt: (connectionId: string) => void
): { readonly checkingId: string | null; readonly checkNow: (connectionId: string) => void } {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const [checkingId, setCheckingId] = useState<string | null>(null);

    const checkNow: (connectionId: string) => void = useCallback(
        (connectionId: string): void => {
            setCheckingId(connectionId);
            onManualAttempt(connectionId);
            check.mutate(connectionId, {
                onSuccess: (result: ConnectionCheckResponse): void => {
                    if (classifyConnectionPhase(result.connection) === 'syncing') {
                        onSyncStarted(Date.now());
                    }
                },
                onError: (error: Error): void => {
                    toast.show({
                        tone: 'critical',
                        title: t('banks.toasts.checkFailed'),
                        detail: spendingErrorMessage(ts, error)
                    });
                },
                onSettled: (): void => {
                    setCheckingId(null);
                }
            });
        },
        [check, onSyncStarted, onManualAttempt, t, ts, toast]
    );

    return { checkingId, checkNow };
}

function useTrackedPoll(params: {
    readonly tracked: ConnectionView | null;
    readonly attempt: number;
    readonly mutateAsync: (id: string) => Promise<ConnectionCheckResponse>;
    readonly onSnapshot: (connection: ConnectionView) => void;
    readonly onSyncStarted: (since?: number) => void;
}): boolean {
    const { tracked, attempt, mutateAsync, onSnapshot, onSyncStarted } = params;
    const trackedId: string | null = tracked?.id ?? null;
    const phase: ConnectionPhase | null = tracked === null ? null : classifyConnectionPhase(tracked);
    const scope: string | null = trackedId === null ? null : `${trackedId}:${String(attempt)}`;
    const startedAtRef: RefObject<() => number> = useRef<() => number>((): number => Date.now());

    const pollTick: () => Promise<void> = useCallback(async (): Promise<void> => {
        if (trackedId === null) {
            return;
        }
        const result: ConnectionCheckResponse = await mutateAsync(trackedId);
        onSnapshot(result.connection);
        if (classifyConnectionPhase(result.connection) === 'syncing') {
            onSyncStarted(startedAtRef.current());
        }
    }, [trackedId, mutateAsync, onSnapshot, onSyncStarted]);

    const poll: DeadlinePollState = useDeadlinePoll({ scope, active: phase === 'awaiting', onTick: pollTick });
    useEffect((): void => {
        startedAtRef.current = poll.startedAt;
    }, [poll.startedAt]);
    return poll.timedOut;
}

interface TrackedState {
    readonly tracked: ConnectionView | null;
    readonly attempt: number;
    readonly setSnapshot: (connection: ConnectionView) => void;
    readonly bumpAttempt: (connectionId: string) => void;
    readonly trackConnection: (connection: ConnectionView) => void;
    readonly dismissTracked: () => void;
}

function useTrackedState(connections: readonly ConnectionView[], onSyncStarted: (since?: number) => void): TrackedState {
    const [trackedId, setTrackedId] = useState<string | null>(null);
    const [snapshot, setSnapshot] = useState<ConnectionView | null>(null);
    const [attempt, setAttempt] = useState<number>(0);
    const tracked: ConnectionView | null = resolveTracked(connections, trackedId, snapshot);
    const bumpAttempt: (connectionId: string) => void = useCallback(
        (connectionId: string): void => {
            if (connectionId === trackedId) {
                setAttempt((current: number): number => current + 1);
            }
        },
        [trackedId]
    );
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
    return { tracked, attempt, setSnapshot, bumpAttempt, trackConnection, dismissTracked };
}

export function useAuthorizationTracker(
    connections: readonly ConnectionView[],
    onSyncStarted: (since?: number) => void
): AuthorizationTracker {
    const check: UseMutationResult<ConnectionCheckResponse, ApiError, string> = useCheckConnection();
    const state: TrackedState = useTrackedState(connections, onSyncStarted);
    const manual: { readonly checkingId: string | null; readonly checkNow: (connectionId: string) => void } = useManualCheck(
        check,
        onSyncStarted,
        state.bumpAttempt
    );
    const stalled: boolean = useTrackedPoll({
        tracked: state.tracked,
        attempt: state.attempt,
        mutateAsync: check.mutateAsync,
        onSnapshot: state.setSnapshot,
        onSyncStarted
    });
    return {
        tracked: state.tracked,
        stalled,
        checkingId: manual.checkingId,
        trackConnection: state.trackConnection,
        dismissTracked: state.dismissTracked,
        checkNow: manual.checkNow
    };
}
