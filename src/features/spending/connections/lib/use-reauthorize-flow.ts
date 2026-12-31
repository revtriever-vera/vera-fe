import { useState } from 'react';
import { useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ApiError } from '@/shared/lib/api/api-error';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { invalidateConnections } from '../api/invalidate-connections';
import { useReauthorizeConnection } from '../api/use-reauthorize-connection.mutation';
import { CONNECTION_STATUS, type ConnectionAuthorizationResponse } from '../types';
import { navigateToExternalUrl, safeHttpsUrl } from './external-navigation';

export interface ReauthorizeFlowCallbacks {
    readonly onStartedWithoutRedirect: (connection: ConnectionView) => void;
    readonly onConflict: (connection: ConnectionView) => void;
}

export interface ReauthorizeFlow {
    readonly pendingId: string | null;
    readonly reauthorize: (connection: ConnectionView) => void;
}

const CREATION_IN_PROGRESS: string = 'connections.creation_in_progress';
const ITEM_NOT_FOUND: string = 'connections.item_not_found';

function isAlreadyValid(response: ConnectionAuthorizationResponse): boolean {
    return response.connection.status === CONNECTION_STATUS.active && !response.connection.syncing;
}

function handleReauthorizeError(
    error: Error,
    connection: ConnectionView,
    deps: {
        readonly t: UseTranslationResponse<'spendingConnections', undefined>['t'];
        readonly ts: UseTranslationResponse<'spending', undefined>['t'];
        readonly toast: ToastApi;
        readonly queryClient: QueryClient;
        readonly onConflict: (connection: ConnectionView) => void;
    }
): void {
    const code: string | null = error instanceof ApiError ? error.problem.type : null;
    if (code === CREATION_IN_PROGRESS) {
        void invalidateConnections(deps.queryClient);
        const bank: string = connection.connectorName ?? deps.t('banks.unknownBank');
        deps.toast.show({ tone: 'neutral', title: deps.t('banks.toasts.inProgressRedirect', { bank }) });
        deps.onConflict(connection);
        return;
    }
    if (code === ITEM_NOT_FOUND) {
        void invalidateConnections(deps.queryClient);
        deps.toast.show({ tone: 'caution', title: deps.t('banks.toasts.itemGone') });
        return;
    }
    deps.toast.show({
        tone: 'critical',
        title: deps.t('banks.toasts.reauthorizeFailed'),
        detail: spendingErrorMessage(deps.ts, error)
    });
}

export function useReauthorizeFlow({ onStartedWithoutRedirect, onConflict }: ReauthorizeFlowCallbacks): ReauthorizeFlow {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const toast: ToastApi = useToast();
    const queryClient: QueryClient = useQueryClient();
    const mutation: UseMutationResult<ConnectionAuthorizationResponse, ApiError, string> = useReauthorizeConnection();
    const [pendingId, setPendingId] = useState<string | null>(null);

    const reauthorize = (connection: ConnectionView): void => {
        setPendingId(connection.id);
        mutation.mutate(connection.id, {
            onSuccess: (response: ConnectionAuthorizationResponse): void => {
                const safeUrl: string | null = safeHttpsUrl(response.authorizationUrl);
                if (safeUrl !== null) {
                    navigateToExternalUrl(safeUrl);
                    return;
                }
                if (isAlreadyValid(response)) {
                    toast.show({ tone: 'positive', title: t('banks.toasts.alreadyValid') });
                    return;
                }
                toast.show({ tone: 'positive', title: t('banks.toasts.reauthorizeStarted') });
                onStartedWithoutRedirect(response.connection);
            },
            onError: (error: Error): void => {
                handleReauthorizeError(error, connection, { t, ts, toast, queryClient, onConflict });
            },
            onSettled: (): void => {
                setPendingId(null);
            }
        });
    };

    return { pendingId, reauthorize };
}
