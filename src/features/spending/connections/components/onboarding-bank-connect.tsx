import { useCallback, useEffect, useId, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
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

type SentEntry = { readonly connectionId: string; readonly cardId: string };

const AUTO_SENT_KEY: readonly ['spending', 'onboarding-bank-sent'] = ['spending', 'onboarding-bank-sent'] as const;

function isAuthorizedConnection(connection: ConnectionView): boolean {
    if (connection.status !== CONNECTION_STATUS.active) {
        return false;
    }
    return connection.consentExpiresAt === null || Date.parse(connection.consentExpiresAt) > Date.now();
}

function latestAwaiting(connections: readonly ConnectionView[]): ConnectionView | null {
    for (let index: number = connections.length - 1; index >= 0; index -= 1) {
        const candidate: ConnectionView | undefined = connections[index];
        if (candidate !== undefined && classifyConnectionPhase(candidate) === 'awaiting') {
            return candidate;
        }
    }
    return null;
}

function readSentEntries(queryClient: QueryClient): readonly SentEntry[] {
    return queryClient.getQueryData<readonly SentEntry[]>(AUTO_SENT_KEY) ?? [];
}

function recordSentEntry(queryClient: QueryClient, connectionId: string, cardId: string): void {
    const current: readonly SentEntry[] = readSentEntries(queryClient);
    if (current.some((item: SentEntry): boolean => item.connectionId === connectionId && item.cardId === cardId)) {
        return;
    }
    queryClient.setQueryDefaults(AUTO_SENT_KEY, { gcTime: Infinity });
    queryClient.setQueryData<readonly SentEntry[]>(AUTO_SENT_KEY, [...current, { connectionId, cardId }]);
}

function useSentEntries(): readonly SentEntry[] {
    const query: UseQueryResult<readonly SentEntry[]> = useQuery<readonly SentEntry[]>({
        queryKey: AUTO_SENT_KEY,
        queryFn: (): Promise<readonly SentEntry[]> => Promise.resolve([]),
        enabled: false,
        gcTime: Infinity,
        staleTime: Infinity
    });
    return query.data ?? [];
}

function findAuthorizedToSend(
    connections: readonly ConnectionView[],
    tracked: ConnectionView | null,
    sentIds: ReadonlySet<string>
): ConnectionView | null {
    if (tracked !== null && isAuthorizedConnection(tracked) && !sentIds.has(tracked.id)) {
        return tracked;
    }
    return connections.find((item: ConnectionView): boolean => isAuthorizedConnection(item) && !sentIds.has(item.id)) ?? null;
}

function useAutoAdvance(
    queryClient: QueryClient,
    cardId: string,
    targetId: string | null,
    sentOnThisCard: boolean,
    disabled: boolean,
    onConnected: () => void
): void {
    const onConnectedRef: RefObject<() => void> = useRef<() => void>(onConnected);
    useEffect((): void => {
        onConnectedRef.current = onConnected;
    }, [onConnected]);
    useEffect((): void => {
        if (targetId === null || disabled || sentOnThisCard) {
            return;
        }
        const alreadySent: boolean = readSentEntries(queryClient).some((item: SentEntry): boolean => item.connectionId === targetId);
        if (alreadySent) {
            return;
        }
        recordSentEntry(queryClient, targetId, cardId);
        onConnectedRef.current();
    }, [cardId, disabled, queryClient, sentOnThisCard, targetId]);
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
    readonly showContinue: boolean;
    readonly advancing: boolean;
    readonly tracker: AuthorizationTracker;
    readonly onContinue: () => void;
    readonly onOpenConnect: () => void;
}

function ActionsBar({ disabled, showContinue, advancing, tracker, onContinue, onOpenConnect }: ActionsBarProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (showContinue) {
        return (
            <Button type="button" loading={disabled} disabled={disabled} onClick={onContinue}>
                {t('banks.continue')}
            </Button>
        );
    }
    const awaiting: ConnectionView | null =
        tracker.tracked !== null && classifyConnectionPhase(tracker.tracked) === 'awaiting' ? tracker.tracked : null;
    if (awaiting === null) {
        return (
            <Button type="button" loading={advancing} disabled={disabled} onClick={onOpenConnect}>
                {t('banks.connect')}
            </Button>
        );
    }
    const checking: boolean = tracker.checkingId === awaiting.id;
    return (
        <div className="flex flex-wrap items-center gap-2">
            <Button
                type="button"
                variant="primary"
                loading={checking}
                disabled={disabled}
                onClick={(): void => {
                    tracker.checkNow(awaiting.id);
                }}
            >
                {checking ? t('banks.checkingStatus') : t('banks.checkStatus')}
            </Button>
            <Button type="button" variant="secondary" disabled={disabled} onClick={onOpenConnect}>
                {t('banks.connect')}
            </Button>
        </div>
    );
}

interface OnboardingConnectController {
    readonly connections: readonly ConnectionView[];
    readonly tracker: AuthorizationTracker;
    readonly reauth: ReauthorizeFlow;
    readonly hasAuthorized: boolean;
    readonly showContinue: boolean;
    readonly trackFresh: (connection: ConnectionView) => void;
    readonly dismissBanner: () => void;
    readonly onFocusConnection: (connectionId: string) => void;
    readonly onStartConflict: (bankName: string) => void;
}

function useConnectionAdvance(
    connections: readonly ConnectionView[],
    tracked: ConnectionView | null,
    disabled: boolean,
    onConnected: () => void
): { readonly hasAuthorized: boolean; readonly showContinue: boolean } {
    const queryClient: QueryClient = useQueryClient();
    const cardId: string = useId();
    const sentEntries: readonly SentEntry[] = useSentEntries();
    const sentIds: Set<string> = new Set<string>(sentEntries.map((item: SentEntry): string => item.connectionId));
    const hasAuthorized: boolean =
        connections.some(isAuthorizedConnection) || (tracked !== null && isAuthorizedConnection(tracked));
    const sentOnThisCard: boolean =
        hasAuthorized && sentEntries.some((item: SentEntry): boolean => item.cardId === cardId);
    const targetToSend: ConnectionView | null = findAuthorizedToSend(connections, tracked, sentIds);
    useAutoAdvance(queryClient, cardId, targetToSend?.id ?? null, sentOnThisCard, disabled, onConnected);
    return { hasAuthorized, showContinue: sentOnThisCard };
}

function useOnboardingConnectController(disabled: boolean, onConnected: () => void): OnboardingConnectController {
    const state: ConnectionsState = useConnections();
    const connections: readonly ConnectionView[] = state.query.data?.connections ?? [];
    const [autoPendingOff, setAutoPendingOff] = useState<boolean>(false);
    const fallbackAwaiting: ConnectionView | null =
        autoPendingOff || connections.some(isAuthorizedConnection) ? null : latestAwaiting(connections);
    const tracker: AuthorizationTracker = useAuthorizationTracker(connections, state.restartPolling, fallbackAwaiting);
    const { hasAuthorized, showContinue } = useConnectionAdvance(connections, tracker.tracked, disabled, onConnected);
    const trackFresh: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            setAutoPendingOff(true);
            tracker.trackConnection(connection);
        },
        [tracker]
    );
    const dismissBanner: () => void = useCallback((): void => {
        setAutoPendingOff(true);
        tracker.dismissTracked();
    }, [tracker]);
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
    return { connections, tracker, reauth, hasAuthorized, showContinue, trackFresh, dismissBanner, onFocusConnection, onStartConflict };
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
                    onDismiss={ctrl.dismissBanner}
                />
            )}
            <ActionsBar
                disabled={disabled}
                showContinue={ctrl.showContinue}
                advancing={disabled && ctrl.hasAuthorized}
                tracker={ctrl.tracker}
                onContinue={onConnected}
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
