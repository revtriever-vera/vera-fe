import { useCallback, useEffect, useRef, useState, type RefObject } from 'react';
import { useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import type { ApiError } from '@/shared/lib/api/api-error';
import { invalidateSpending } from '../../api/invalidate-spending';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { useCheckConnection } from '../api/use-check-connection.mutation';
import { fetchConnectionsList } from '../api/use-connections.query';
import { useSyncConnection } from '../api/use-sync-connection.mutation';
import type { ConnectionCheckResponse } from '../types';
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

interface ReturnLoader {
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly initialChecking: boolean;
    readonly runFetch: (mode: 'check' | 'list') => Promise<void>;
    readonly updateConnection: (updater: ConnectionView | null | ((current: ConnectionView | null) => ConnectionView | null)) => void;
    readonly clearError: () => void;
}

async function fetchReturnConnection(
    connectionId: string,
    mode: 'check' | 'list',
    mutateCheck: (id: string) => Promise<ConnectionCheckResponse>,
    queryClient: QueryClient
): Promise<ConnectionView | null> {
    if (mode === 'check') {
        const response: ConnectionCheckResponse = await mutateCheck(connectionId);
        return response.connection;
    }
    const data: ConnectionsResponse = await fetchConnectionsList(queryClient);
    const found: ConnectionView | null = data.connections.find((item: ConnectionView): boolean => item.id === connectionId) ?? null;
    if (found !== null && classifyConnectionPhase(found) === 'ready') {
        void invalidateSpending(queryClient);
    }
    return found;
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

function useReturnLoader(connectionId: string): ReturnLoader {
    const queryClient: QueryClient = useQueryClient();
    const check: UseMutationResult<ConnectionCheckResponse, ApiError, string> = useCheckConnection();
    const [connection, setConnection] = useState<ConnectionView | null>(null);
    const [fetchError, setFetchError] = useState<Error | null>(null);
    const [initialChecking, setInitialChecking] = useState<boolean>(true);
    const initializedFor: RefObject<string | null> = useRef<string | null>(null);
    const mutateCheck: (id: string) => Promise<ConnectionCheckResponse> = check.mutateAsync;

    const runFetch: (mode: 'check' | 'list') => Promise<void> = useCallback(
        async (mode: 'check' | 'list'): Promise<void> => {
            try {
                const next: ConnectionView | null = await fetchReturnConnection(connectionId, mode, mutateCheck, queryClient);
                setConnection(next);
                setFetchError(null);
            } catch (error: unknown) {
                setFetchError(error instanceof Error ? error : new Error('unknown'));
            }
        },
        [connectionId, mutateCheck, queryClient]
    );

    useEffect((): void => {
        if (initializedFor.current !== connectionId) {
            initializedFor.current = connectionId;
            void runFetch('check').finally((): void => {
                setInitialChecking(false);
            });
        }
    }, [connectionId, runFetch]);

    const clearError: () => void = useCallback((): void => {
        setFetchError(null);
    }, []);
    return { connection, error: fetchError, initialChecking, runFetch, updateConnection: setConnection, clearError };
}

function useReturnActions(params: {
    readonly connectionId: string;
    readonly mode: 'check' | 'list';
    readonly loader: ReturnLoader;
    readonly bump: () => void;
}): Pick<BankReturnController, 'manualChecking' | 'syncPending' | 'checkAgain' | 'syncNow' | 'applyConnection'> {
    const { connectionId, mode, loader, bump } = params;
    const { runFetch, updateConnection, clearError } = loader;
    const [manualChecking, setManualChecking] = useState<boolean>(false);
    const checkAgain: () => void = useCallback((): void => {
        setManualChecking(true);
        clearError();
        bump();
        void runFetch(mode).finally((): void => {
            setManualChecking(false);
        });
    }, [bump, clearError, mode, runFetch]);
    const onQueued: () => void = useCallback((): void => {
        updateConnection((current: ConnectionView | null): ConnectionView | null =>
            current === null ? null : { ...current, syncing: true, lastRun: null }
        );
        clearError();
        bump();
    }, [bump, clearError, updateConnection]);
    const sync: { readonly pending: boolean; readonly syncNow: () => void } = useReturnSync(connectionId, onQueued);
    const applyConnection: (next: ConnectionView) => void = useCallback(
        (next: ConnectionView): void => {
            updateConnection(next);
            clearError();
            bump();
        },
        [bump, clearError, updateConnection]
    );
    return { manualChecking, syncPending: sync.pending, checkAgain, syncNow: sync.syncNow, applyConnection };
}

export function useBankReturn(connectionId: string): BankReturnController {
    const loader: ReturnLoader = useReturnLoader(connectionId);
    const [attempt, setAttempt] = useState<number>(0);
    const bump: () => void = useCallback((): void => {
        setAttempt((current: number): number => current + 1);
    }, []);
    const phase: ConnectionPhase | null = loader.connection === null ? null : classifyConnectionPhase(loader.connection);
    const mode: 'check' | 'list' = phase === 'syncing' ? 'list' : 'check';
    const pollActive: boolean = !loader.initialChecking && loader.error === null && (phase === 'awaiting' || phase === 'syncing');
    const poll: DeadlinePollState = useDeadlinePoll({
        scope: `${connectionId}:${String(attempt)}`,
        active: pollActive,
        onTick: (): Promise<void> => loader.runFetch(mode)
    });
    const actions: Pick<BankReturnController, 'manualChecking' | 'syncPending' | 'checkAgain' | 'syncNow' | 'applyConnection'> =
        useReturnActions({ connectionId, mode, loader, bump });
    return {
        connection: loader.connection,
        error: loader.error,
        initialChecking: loader.initialChecking,
        timedOut: poll.timedOut,
        ...actions
    };
}
