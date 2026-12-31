import { useCallback, useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useQuery, useQueryClient, type QueryClient, type UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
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

interface OnboardingBankState {
    readonly sentIds: readonly string[];
    readonly selectedId: string | null;
    readonly dismissedIds: readonly string[];
}

const ONBOARDING_BANK_KEY: readonly ['spending', 'onboarding-bank-state'] = ['spending', 'onboarding-bank-state'] as const;
const EMPTY_BANK_STATE: OnboardingBankState = { sentIds: [], selectedId: null, dismissedIds: [] };

function isAuthorizedConnection(connection: ConnectionView): boolean {
    if (connection.status !== CONNECTION_STATUS.active) {
        return false;
    }
    return connection.consentExpiresAt === null || Date.parse(connection.consentExpiresAt) > Date.now();
}

function latestAwaiting(connections: readonly ConnectionView[], dismissedIds: readonly string[]): ConnectionView | null {
    const dismissed: ReadonlySet<string> = new Set<string>(dismissedIds);
    for (let index: number = connections.length - 1; index >= 0; index -= 1) {
        const candidate: ConnectionView | undefined = connections[index];
        if (candidate !== undefined && !dismissed.has(candidate.id) && classifyConnectionPhase(candidate) === 'awaiting') {
            return candidate;
        }
    }
    return null;
}

function resolveFallbackAwaiting(connections: readonly ConnectionView[], state: OnboardingBankState): ConnectionView | null {
    if (connections.some(isAuthorizedConnection)) {
        return null;
    }
    if (state.selectedId !== null) {
        const picked: ConnectionView | undefined = connections.find((item: ConnectionView): boolean => item.id === state.selectedId);
        if (picked !== undefined && classifyConnectionPhase(picked) === 'awaiting') {
            return picked;
        }
    }
    return latestAwaiting(connections, state.dismissedIds);
}

function readBankState(queryClient: QueryClient): OnboardingBankState {
    return queryClient.getQueryData<OnboardingBankState>(ONBOARDING_BANK_KEY) ?? EMPTY_BANK_STATE;
}

function writeBankState(queryClient: QueryClient, update: (current: OnboardingBankState) => OnboardingBankState): void {
    queryClient.setQueryDefaults(ONBOARDING_BANK_KEY, { gcTime: Infinity });
    queryClient.setQueryData<OnboardingBankState>(ONBOARDING_BANK_KEY, update(readBankState(queryClient)));
}

function selectPending(current: OnboardingBankState, id: string): OnboardingBankState {
    return {
        ...current,
        selectedId: id,
        dismissedIds: current.dismissedIds.filter((item: string): boolean => item !== id)
    };
}

function dismissPending(current: OnboardingBankState, id: string): OnboardingBankState {
    return {
        ...current,
        selectedId: current.selectedId === id ? null : current.selectedId,
        dismissedIds: current.dismissedIds.includes(id) ? current.dismissedIds : [...current.dismissedIds, id]
    };
}

function useOnboardingBankState(): OnboardingBankState {
    const query: UseQueryResult<OnboardingBankState> = useQuery<OnboardingBankState>({
        queryKey: ONBOARDING_BANK_KEY,
        queryFn: (): Promise<OnboardingBankState> => Promise.resolve(EMPTY_BANK_STATE),
        enabled: false,
        gcTime: Infinity,
        staleTime: Infinity
    });
    return query.data ?? EMPTY_BANK_STATE;
}

function authorizedConnectionOf(connections: readonly ConnectionView[], tracked: ConnectionView | null): ConnectionView | null {
    if (tracked !== null && isAuthorizedConnection(tracked)) {
        return tracked;
    }
    return connections.find(isAuthorizedConnection) ?? null;
}

function useConnectionAdvance(
    queryClient: QueryClient,
    sentIds: readonly string[],
    connections: readonly ConnectionView[],
    tracked: ConnectionView | null,
    disabled: boolean,
    onConnected: () => void
): boolean {
    const authorizedId: string | null = authorizedConnectionOf(connections, tracked)?.id ?? null;
    const onConnectedRef: RefObject<() => void> = useRef<() => void>(onConnected);
    useEffect((): void => {
        onConnectedRef.current = onConnected;
    }, [onConnected]);
    useEffect((): void => {
        if (authorizedId === null || disabled || readBankState(queryClient).sentIds.includes(authorizedId)) {
            return;
        }
        writeBankState(queryClient, (current: OnboardingBankState): OnboardingBankState => ({
            ...current,
            sentIds: current.sentIds.includes(authorizedId) ? current.sentIds : [...current.sentIds, authorizedId]
        }));
        onConnectedRef.current();
    }, [authorizedId, disabled, queryClient]);
    return authorizedId !== null && sentIds.includes(authorizedId);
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
    readonly tracker: AuthorizationTracker;
    readonly onContinue: () => void;
    readonly onOpenConnect: () => void;
}

function ActionsBar({ disabled, showContinue, tracker, onContinue, onOpenConnect }: ActionsBarProps): ReactElement {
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
            <Button type="button" disabled={disabled} onClick={onOpenConnect}>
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
    readonly showContinue: boolean;
    readonly trackFresh: (connection: ConnectionView) => void;
    readonly dismissBanner: () => void;
    readonly onFocusConnection: (connectionId: string) => void;
    readonly onStartConflict: (bankName: string) => void;
}

function useOnboardingConnectController(
    connections: readonly ConnectionView[],
    state: ConnectionsState,
    disabled: boolean,
    onConnected: () => void
): OnboardingConnectController {
    const queryClient: QueryClient = useQueryClient();
    const bankState: OnboardingBankState = useOnboardingBankState();
    const fallbackAwaiting: ConnectionView | null = resolveFallbackAwaiting(connections, bankState);
    const tracker: AuthorizationTracker = useAuthorizationTracker(connections, state.restartPolling, fallbackAwaiting);
    const showContinue: boolean = useConnectionAdvance(queryClient, bankState.sentIds, connections, tracker.tracked, disabled, onConnected);
    const trackFresh: (connection: ConnectionView) => void = useCallback(
        (connection: ConnectionView): void => {
            writeBankState(queryClient, (current: OnboardingBankState): OnboardingBankState => selectPending(current, connection.id));
            tracker.trackConnection(connection);
        },
        [queryClient, tracker]
    );
    const dismissBanner: () => void = useCallback((): void => {
        const id: string | null = tracker.tracked?.id ?? null;
        if (id !== null) {
            writeBankState(queryClient, (current: OnboardingBankState): OnboardingBankState => dismissPending(current, id));
        }
        tracker.dismissTracked();
    }, [queryClient, tracker]);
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
    return { connections, tracker, reauth, showContinue, trackFresh, dismissBanner, onFocusConnection, onStartConflict };
}

function ConnectionsCardLoading(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Loading label={t('page.loading')}>
            <Skeleton className="h-9 w-40" />
        </Loading>
    );
}

function ConnectionsCardFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-col items-start gap-2.5">
            <FailureAlert error={error} title={t('page.loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('page.retry')}
            </Button>
        </div>
    );
}

interface ReadyProps extends OnboardingBankConnectProps {
    readonly data: ConnectionsResponse;
    readonly state: ConnectionsState;
}

function OnboardingBankConnectReady({ data, state, disabled, onConnected }: ReadyProps): ReactElement {
    const [connectOpen, setConnectOpen] = useState<boolean>(false);
    const ctrl: OnboardingConnectController = useOnboardingConnectController(data.connections, state, disabled, onConnected);
    return (
        <div className="flex flex-col items-start gap-2.5">
            {ctrl.tracker.tracked === null ? null : (
                <ConnectionProgressBanner connection={ctrl.tracker.tracked} stalled={ctrl.tracker.stalled} onDismiss={ctrl.dismissBanner} />
            )}
            <ActionsBar
                disabled={disabled}
                showContinue={ctrl.showContinue}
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

export function OnboardingBankConnect({ disabled, onConnected }: OnboardingBankConnectProps): ReactElement {
    const state: ConnectionsState = useConnections();
    const { data, error, isPending, refetch } = state.query;
    if (isPending) {
        return <ConnectionsCardLoading />;
    }
    if (data === undefined) {
        return (
            <ConnectionsCardFailure
                error={error}
                onRetry={(): void => {
                    void refetch();
                }}
            />
        );
    }
    return <OnboardingBankConnectReady data={data} state={state} disabled={disabled} onConnected={onConnected} />;
}
