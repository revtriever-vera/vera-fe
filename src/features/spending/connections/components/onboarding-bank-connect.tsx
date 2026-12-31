import { useCallback, useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Button } from '@/shared/ui/button';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { useConnections, type ConnectionsState } from '../api/use-connections.query';
import { classifyConnectionPhase } from '../lib/bank-return-state';
import { findExistingConnectionForBank } from '../lib/institution-match';
import { useAuthorizationTracker, type AuthorizationTracker } from '../lib/use-authorization-tracker';
import { useReauthorizeFlow, type ReauthorizeFlow } from '../lib/use-reauthorize-flow';
import { CONNECTION_STATUS } from '../types';
import { ConnectBankModal } from './connect-bank-modal';
import { ConnectionProgressBanner } from './connection-progress-banner';

export interface OnboardingBankConnectProps {
    readonly disabled: boolean;
    readonly onConnected: () => void;
}

function isAuthorizedConnection(connection: ConnectionView): boolean {
    if (connection.status !== CONNECTION_STATUS.active) {
        return false;
    }
    return connection.consentExpiresAt === null || Date.parse(connection.consentExpiresAt) > Date.now();
}

function useAutoAdvance(authorized: boolean, disabled: boolean, onConnected: () => void): RefObject<boolean> {
    const sentRef: RefObject<boolean> = useRef<boolean>(false);
    const onConnectedRef: RefObject<() => void> = useRef<() => void>(onConnected);
    useEffect((): void => {
        onConnectedRef.current = onConnected;
    }, [onConnected]);
    useEffect((): void => {
        if (!authorized || disabled || sentRef.current) {
            return;
        }
        sentRef.current = true;
        onConnectedRef.current();
    }, [authorized, disabled]);
    return sentRef;
}

function useConflictTracker(
    refetch: () => Promise<{ data?: ConnectionsResponse }>,
    track: (connection: ConnectionView) => void
): (bankName: string) => void {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const toast: ToastApi = useToast();
    return useCallback(
        (bankName: string): void => {
            toast.show({ tone: 'neutral', title: t('banks.toasts.inProgressRedirect', { bank: bankName }) });
            void refetch().then((result: { data?: ConnectionsResponse }): void => {
                const match: ConnectionView | null = findExistingConnectionForBank(result.data?.connections ?? [], bankName);
                if (match !== null) {
                    track(match);
                }
            });
        },
        [refetch, t, toast, track]
    );
}

interface ActionsBarProps {
    readonly disabled: boolean;
    readonly advancing: boolean;
    readonly tracker: AuthorizationTracker;
    readonly onOpenConnect: () => void;
}

function ActionsBar({ disabled, advancing, tracker, onOpenConnect }: ActionsBarProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const awaiting: ConnectionView | null =
        tracker.tracked !== null && classifyConnectionPhase(tracker.tracked) === 'awaiting' ? tracker.tracked : null;
    const checking: boolean = awaiting !== null && tracker.checkingId === awaiting.id;
    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button type="button" loading={advancing} disabled={disabled} onClick={onOpenConnect}>
                {t('banks.connect')}
            </Button>
            {awaiting === null ? null : (
                <Button
                    type="button"
                    variant="secondary"
                    loading={checking}
                    disabled={disabled}
                    onClick={(): void => {
                        tracker.checkNow(awaiting.id);
                    }}
                >
                    {checking ? t('banks.checkingStatus') : t('banks.checkStatus')}
                </Button>
            )}
        </div>
    );
}

interface OnboardingConnectController {
    readonly connections: readonly ConnectionView[];
    readonly tracker: AuthorizationTracker;
    readonly reauth: ReauthorizeFlow;
    readonly authorized: boolean;
    readonly trackFresh: (connection: ConnectionView) => void;
    readonly onFocusConnection: (connectionId: string) => void;
    readonly onStartConflict: (bankName: string) => void;
}

function useOnboardingConnectController(disabled: boolean, onConnected: () => void): OnboardingConnectController {
    const state: ConnectionsState = useConnections();
    const connections: readonly ConnectionView[] = state.query.data?.connections ?? [];
    const tracker: AuthorizationTracker = useAuthorizationTracker(connections, state.restartPolling);
    const authorized: boolean =
        (tracker.tracked !== null && isAuthorizedConnection(tracker.tracked)) || connections.some(isAuthorizedConnection);
    const sentRef: RefObject<boolean> = useAutoAdvance(authorized, disabled, onConnected);
    const trackFresh: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            sentRef.current = false;
            tracker.trackConnection(connection);
        },
        [sentRef, tracker]
    );
    const reauth: ReauthorizeFlow = useReauthorizeFlow({
        onStartedWithoutRedirect: trackFresh,
        onAlreadyValid: trackFresh,
        onConflict: trackFresh
    });
    const onStartConflict: (bankName: string) => void = useConflictTracker(state.query.refetch, trackFresh);
    const onFocusConnection = (connectionId: string): void => {
        const found: ConnectionView | undefined = connections.find((item: ConnectionView): boolean => item.id === connectionId);
        if (found !== undefined) {
            trackFresh(found);
        }
    };
    return { connections, tracker, reauth, authorized, trackFresh, onFocusConnection, onStartConflict };
}

export function OnboardingBankConnect({ disabled, onConnected }: OnboardingBankConnectProps): ReactElement {
    const [connectOpen, setConnectOpen] = useState<boolean>(false);
    const ctrl: OnboardingConnectController = useOnboardingConnectController(disabled, onConnected);
    return (
        <div className="flex flex-col items-start gap-2.5">
            {ctrl.tracker.tracked === null ? null : (
                <ConnectionProgressBanner
                    connection={ctrl.tracker.tracked}
                    stalled={ctrl.tracker.stalled}
                    onDismiss={ctrl.tracker.dismissTracked}
                />
            )}
            <ActionsBar
                disabled={disabled}
                advancing={disabled && ctrl.authorized}
                tracker={ctrl.tracker}
                onOpenConnect={(): void => {
                    setConnectOpen(true);
                }}
            />
            {connectOpen ? (
                <ConnectBankModal
                    connections={ctrl.connections}
                    reauthorizingId={ctrl.reauth.pendingId}
                    onClose={(): void => {
                        setConnectOpen(false);
                    }}
                    onReauthorize={ctrl.reauth.reauthorize}
                    onFocusConnection={ctrl.onFocusConnection}
                    onStartedWithoutRedirect={ctrl.trackFresh}
                    onStartConflict={ctrl.onStartConflict}
                />
            ) : null}
        </div>
    );
}
