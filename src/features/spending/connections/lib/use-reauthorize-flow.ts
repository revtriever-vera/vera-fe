import { useEffect, useRef, useState, type RefObject } from 'react';
import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { invalidateConnections } from '../api/invalidate-connections';
import { useReauthorizeConnection, type ReauthorizeConnectionResult } from '../api/use-reauthorize-connection.mutation';
import type { ConnectionAuthorizationResponse } from '../types';
import { classifyConnectionPhase } from './bank-return-state';
import { navigateToExternalUrl, safeHttpsUrl } from './external-navigation';

export interface ReauthorizeCallOptions {
    readonly isDiscarded?: () => boolean;
    readonly onFinished?: () => void;
}

export interface ReauthorizeFlowCallbacks {
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onAlreadyValid?: (connection: ConnectionView) => void;
    readonly onConflict: (connection: ConnectionView) => void;
}

export interface ReauthorizeFlow {
    readonly pendingId: string | null;
    readonly reauthorize: (connection: ConnectionView, options?: ReauthorizeCallOptions) => void;
}

interface ReauthorizeDeps {
    readonly t: UseTranslationResponse<'spendingConnections', undefined>['t'];
    readonly ts: UseTranslationResponse<'spending', undefined>['t'];
    readonly toast: ToastApi;
    readonly queryClient: QueryClient;
    readonly callbacks: ReauthorizeFlowCallbacks;
    readonly onFinished?: () => void;
}

function handleError(error: Error, connection: ConnectionView, deps: ReauthorizeDeps): void {
    const code: string | null = error instanceof ApiError ? error.problem.type : null;
    if (code === 'connections.creation_in_progress') {
        void invalidateConnections(deps.queryClient);
        const bank: string = connection.connectorName ?? deps.t('banks.unknownBank');
        deps.toast.show({ tone: 'neutral', title: deps.t('banks.toasts.inProgressRedirect', { bank }) });
        deps.callbacks.onConflict(connection);
        deps.onFinished?.();
        return;
    }
    if (code === 'connections.item_not_found') {
        void invalidateConnections(deps.queryClient);
        deps.toast.show({ tone: 'caution', title: deps.t('banks.toasts.itemGone') });
        deps.onFinished?.();
        return;
    }
    deps.toast.show({ tone: 'critical', title: deps.t('banks.toasts.reauthorizeFailed'), detail: spendingErrorMessage(deps.ts, error) });
}

function handleSuccess(response: ConnectionAuthorizationResponse, deps: ReauthorizeDeps): void {
    const safeUrl: string | null = safeHttpsUrl(response.authorizationUrl);
    if (safeUrl !== null) {
        navigateToExternalUrl(safeUrl);
        return;
    }
    if (classifyConnectionPhase(response.connection) === 'ready') {
        deps.toast.show({ tone: 'positive', title: deps.t('banks.toasts.alreadyValid') });
        deps.callbacks.onAlreadyValid?.(response.connection);
        deps.onFinished?.();
        return;
    }
    deps.toast.show({ tone: 'positive', title: deps.t('banks.toasts.reauthorizeStarted') });
    deps.callbacks.onStartedWithoutRedirect(response.connection);
    deps.onFinished?.();
}

function useMountedFlag(): RefObject<boolean> {
    const mountedRef: RefObject<boolean> = useRef<boolean>(true);
    useEffect((): (() => void) => {
        mountedRef.current = true;
        return (): void => {
            mountedRef.current = false;
        };
    }, []);
    return mountedRef;
}

export function useReauthorizeFlow(callbacks: ReauthorizeFlowCallbacks): ReauthorizeFlow {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const queryClient: QueryClient = useQueryClient();
    const request: ReauthorizeConnectionResult = useReauthorizeConnection();
    const pendingRef: RefObject<string | null> = useRef<string | null>(null);
    const mountedRef: RefObject<boolean> = useMountedFlag();
    const [pendingId, setPendingId] = useState<string | null>(null);
    const reauthorize = (connection: ConnectionView, options?: ReauthorizeCallOptions): void => {
        if (pendingRef.current !== null) {
            return;
        }
        pendingRef.current = connection.id;
        setPendingId(connection.id);
        const deps: ReauthorizeDeps = { t, ts, toast, queryClient, callbacks, onFinished: options?.onFinished };
        const active = (): boolean => mountedRef.current && options?.isDiscarded?.() !== true;
        void request
            .mutateAsync(connection.id)
            .then((res: ConnectionAuthorizationResponse): void => {
                if (active()) {
                    handleSuccess(res, deps);
                }
            })
            .catch((error: unknown): void => {
                if (active()) {
                    handleError(error instanceof Error ? error : new Error('unknown'), connection, deps);
                }
            })
            .finally((): void => {
                pendingRef.current = null;
                if (mountedRef.current) {
                    setPendingId(null);
                }
            });
    };
    return { pendingId, reauthorize };
}
