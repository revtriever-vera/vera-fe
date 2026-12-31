import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useCheckConnection } from '../api/use-check-connection.mutation';
import { CONNECTION_STATUS, type ConnectionCheckResponse } from '../types';
import { POLL_INTERVAL_MS, POLL_WINDOW_MS } from './sync-polling';

export interface AuthorizationTracker {
    readonly tracked: ConnectionView | null;
    readonly checkingId: string | null;
    readonly trackConnection: (connection: ConnectionView) => void;
    readonly dismissTracked: () => void;
    readonly checkNow: (connectionId: string) => void;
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

function useAwaitingPoll(
    tracked: ConnectionView | null,
    startedAt: number | null,
    checkMutate: (id: string) => Promise<ConnectionCheckResponse>,
    onSynced: () => void
): void {
    const inFlight: RefObject<boolean> = useRef<boolean>(false);
    const trackedId: string | null = tracked?.id ?? null;
    const isAwaiting: boolean = tracked?.status === CONNECTION_STATUS.awaitingAuthorization;

    useEffect((): (() => void) | undefined => {
        if (trackedId === null || !isAwaiting || startedAt === null) {
            return undefined;
        }
        const tick = async (): Promise<void> => {
            if (inFlight.current || Date.now() - startedAt >= POLL_WINDOW_MS) {
                return;
            }
            inFlight.current = true;
            try {
                const result: ConnectionCheckResponse = await checkMutate(trackedId);
                if (result.connection.syncing) {
                    onSynced();
                }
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
    }, [trackedId, isAwaiting, startedAt, checkMutate, onSynced]);
}

function useManualCheck(
    check: UseMutationResult<ConnectionCheckResponse, ApiError, string>,
    onSyncStarted: () => void
): { readonly checkingId: string | null; readonly checkNow: (connectionId: string) => void } {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const [checkingId, setCheckingId] = useState<string | null>(null);

    const checkNow = useCallback(
        (connectionId: string): void => {
            setCheckingId(connectionId);
            check.mutate(connectionId, {
                onSuccess: (result: ConnectionCheckResponse): void => {
                    if (result.connection.syncing) {
                        onSyncStarted();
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
        [check, onSyncStarted, t, ts, toast]
    );

    return { checkingId, checkNow };
}

export function useAuthorizationTracker(connections: readonly ConnectionView[], onSyncStarted: () => void): AuthorizationTracker {
    const check: UseMutationResult<ConnectionCheckResponse, ApiError, string> = useCheckConnection();
    const [trackedId, setTrackedId] = useState<string | null>(null);
    const [snapshot, setSnapshot] = useState<ConnectionView | null>(null);
    const [startedAt, setStartedAt] = useState<number | null>(null);
    const tracked: ConnectionView | null = resolveTracked(connections, trackedId, snapshot);
    const manual: { readonly checkingId: string | null; readonly checkNow: (connectionId: string) => void } = useManualCheck(
        check,
        onSyncStarted
    );

    useAwaitingPoll(tracked, startedAt, check.mutateAsync, onSyncStarted);

    const trackConnection = useCallback(
        (connection: ConnectionView): void => {
            setTrackedId(connection.id);
            setSnapshot(connection);
            setStartedAt(Date.now());
            onSyncStarted();
        },
        [onSyncStarted]
    );

    const dismissTracked = useCallback((): void => {
        setTrackedId(null);
        setSnapshot(null);
        setStartedAt(null);
    }, []);

    return { tracked, checkingId: manual.checkingId, trackConnection, dismissTracked, checkNow: manual.checkNow };
}
