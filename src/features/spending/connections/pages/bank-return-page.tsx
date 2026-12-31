import { useCallback, useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { Link } from '@tanstack/react-router';
import { CircleAlert, CircleCheck, CircleX, Clock, Loader2, RefreshCw, type LucideIcon } from 'lucide-react';
import { useQueryClient, type QueryClient, type UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { ApiError } from '@/shared/lib/api/api-error';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { invalidateSpending } from '../../api/invalidate-spending';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionsResponse, ConnectionView } from '../../types';
import { useCheckConnection } from '../api/use-check-connection.mutation';
import { fetchConnectionsList } from '../api/use-connections.query';
import { useSyncConnection } from '../api/use-sync-connection.mutation';
import { classifyConnectionPhase, classifyReturnHint, type ConnectionPhase, type ReturnHint } from '../lib/bank-return-state';
import { canReauthorizeStatus } from '../lib/connection-help';
import { useDeadlinePoll, type DeadlinePollState } from '../lib/use-authorization-tracker';
import { useReauthorizeFlow, type ReauthorizeFlow } from '../lib/use-reauthorize-flow';
import { ReauthorizeModal } from '../components/reauthorize-modal';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import type { ConnectionCheckResponse, SpendingConnectionsKey } from '../types';

export interface BankReturnPageProps {
    readonly search: BankReturnSearch;
}

const MISSING_CODES: ReadonlySet<string> = new Set<string>(['connections.connection_not_found', 'validation_failed']);
const PROVIDER_DISABLED: string = 'connections.provider_disabled';
const BANKS_TAB_PARAMS: { readonly tab: 'banks' } = { tab: 'banks' };

interface PhaseCopy {
    readonly icon: LucideIcon;
    readonly iconClass: string;
    readonly title: SpendingConnectionsKey;
    readonly detail: SpendingConnectionsKey;
    readonly spin?: boolean;
}

const PHASE_COPY: Readonly<Record<ConnectionPhase, PhaseCopy>> = {
    ready: { icon: CircleCheck, iconClass: 'text-positive', title: 'bankReturn.successTitle', detail: 'bankReturn.successDetail' },
    syncing: {
        icon: Loader2,
        iconClass: 'text-accent-strong',
        title: 'bankReturn.syncingTitle',
        detail: 'bankReturn.syncingDetail',
        spin: true
    },
    sync_failed: {
        icon: CircleAlert,
        iconClass: 'text-caution',
        title: 'bankReturn.syncFailedTitle',
        detail: 'bankReturn.syncFailedDetail'
    },
    awaiting: { icon: Clock, iconClass: 'text-accent-strong', title: 'bankReturn.awaitingTitle', detail: 'bankReturn.awaitingDetail' },
    expired: { icon: CircleAlert, iconClass: 'text-caution', title: 'bankReturn.expiredTitle', detail: 'bankReturn.expiredDetail' },
    attention: { icon: CircleAlert, iconClass: 'text-caution', title: 'bankReturn.attentionTitle', detail: 'bankReturn.attentionDetail' },
    revoked: { icon: CircleX, iconClass: 'text-critical', title: 'bankReturn.revokedTitle', detail: 'bankReturn.revokedDetail' }
};

function PageFrame({ announcement, children }: { readonly announcement: string; readonly children: ReactElement }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-page-x py-6">
            <h1 className="text-xl font-semibold tracking-tight text-content">{t('bankReturn.title')}</h1>
            <div role="status" aria-live="polite" className="sr-only">
                {announcement}
            </div>
            {children}
        </section>
    );
}

function BanksLinkButton({ primary }: { readonly primary: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Link to="/settings/$tab" params={BANKS_TAB_PARAMS} className={buttonVariants({ variant: primary ? 'primary' : 'secondary' })}>
            {t('bankReturn.goToBanks')}
        </Link>
    );
}

function SimpleReturnCard({
    titleKey,
    detailKey
}: {
    readonly titleKey: SpendingConnectionsKey;
    readonly detailKey: SpendingConnectionsKey;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Card className="flex flex-col items-start gap-4">
            <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-content">{t(titleKey)}</h2>
                <p className="m-0 text-sm text-content-muted">{t(detailKey)}</p>
            </div>
            <BanksLinkButton primary />
        </Card>
    );
}

function CheckingCard(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Card className="flex items-start gap-3">
            <Loader2 className="mt-0.5 size-5 shrink-0 animate-spin text-accent-strong" aria-hidden="true" />
            <div className="flex flex-col gap-1">
                <h2 className="text-base font-semibold text-content">{t('bankReturn.checkingTitle')}</h2>
                <p className="m-0 text-sm text-content-muted">{t('bankReturn.checkingDetail')}</p>
            </div>
        </Card>
    );
}

function CheckErrorCard({
    error,
    checking,
    onRetry
}: {
    readonly error: Error;
    readonly checking: boolean;
    readonly onRetry: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const code: string | null = error instanceof ApiError ? error.problem.type : null;
    if (code !== null && MISSING_CODES.has(code)) {
        return <SimpleReturnCard titleKey="bankReturn.missingTitle" detailKey="bankReturn.missingDetail" />;
    }
    const disabled: boolean = code === PROVIDER_DISABLED;
    return (
        <Card className="flex flex-col items-start gap-4">
            <Alert
                tone={disabled ? 'caution' : 'critical'}
                title={disabled ? t('connect.providerDisabledTitle') : t('bankReturn.checkErrorTitle')}
                detail={disabled ? t('connect.providerDisabledDetail') : spendingErrorMessage(ts, error)}
            />
            <div className="flex flex-wrap gap-2">
                {disabled ? null : (
                    <Button type="button" loading={checking} onClick={onRetry}>
                        {t('page.retry')}
                    </Button>
                )}
                <BanksLinkButton primary={disabled} />
            </div>
        </Card>
    );
}

function LinkedAccountsList({ connection }: { readonly connection: ConnectionView }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (connection.accounts.length === 0) {
        return null;
    }
    return (
        <div className="flex flex-col gap-1.5 rounded-control border border-border bg-surface-muted p-3">
            <span className="text-xs font-medium text-content-muted">{t('bankReturn.accountsHeading')}</span>
            <ul className="m-0 flex flex-col gap-1 text-sm text-content">
                {connection.accounts.map((account): ReactElement => (
                    <li key={account.accountId}>
                        {account.numberLast4 === null
                            ? t('banks.accountLineNoNumber', { name: account.name })
                            : t('banks.accountLine', { name: account.name, last4: account.numberLast4 })}
                    </li>
                ))}
            </ul>
        </div>
    );
}

function ReturnHintBanner({ hint }: { readonly hint: ReturnHint }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (hint === null) {
        return null;
    }
    return (
        <Alert
            tone={hint === 'cancelled' ? 'caution' : 'critical'}
            title={t(hint === 'cancelled' ? 'bankReturn.cancelledTitle' : 'bankReturn.errorTitle')}
            detail={t(hint === 'cancelled' ? 'bankReturn.cancelledDetail' : 'bankReturn.errorDetail')}
        />
    );
}

interface PhaseActionsProps {
    readonly phase: ConnectionPhase;
    readonly timedOut: boolean;
    readonly connection: ConnectionView;
    readonly checking: boolean;
    readonly syncing: boolean;
    readonly reauthorizing: boolean;
    readonly onCheckAgain: () => void;
    readonly onSyncNow: () => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
}

function canOfferReauthorize(phase: ConnectionPhase, connection: ConnectionView): boolean {
    if (phase === 'expired') {
        return true;
    }
    return phase === 'attention' && canReauthorizeStatus(connection.status, connection.statusReason);
}

function ReauthorizeActionRow({
    connection,
    reauthorizing,
    onReauthorize
}: {
    readonly connection: ConnectionView;
    readonly reauthorizing: boolean;
    readonly onReauthorize: (connection: ConnectionView) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-wrap gap-2">
            <Button
                type="button"
                loading={reauthorizing}
                onClick={(): void => {
                    onReauthorize(connection);
                }}
            >
                {reauthorizing ? t('banks.reauthorizing') : t('bankReturn.authorizeAgain')}
            </Button>
            <BanksLinkButton primary={false} />
        </div>
    );
}

function AwaitingActions({
    connection,
    checking,
    reauthorizing,
    onCheckAgain,
    onReauthorize
}: Pick<PhaseActionsProps, 'connection' | 'checking' | 'reauthorizing' | 'onCheckAgain' | 'onReauthorize'>): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-wrap gap-2">
            <Button type="button" loading={checking} onClick={onCheckAgain}>
                {checking ? t('banks.checkingStatus') : t('bankReturn.checkAgain')}
            </Button>
            <Button
                type="button"
                variant="secondary"
                loading={reauthorizing}
                onClick={(): void => {
                    onReauthorize(connection);
                }}
            >
                {reauthorizing ? t('banks.reauthorizing') : t('bankReturn.authorizeAgain')}
            </Button>
            <BanksLinkButton primary={false} />
        </div>
    );
}

function SyncActionRow({
    phase,
    timedOut,
    checking,
    syncing,
    onCheckAgain,
    onSyncNow
}: Pick<PhaseActionsProps, 'phase' | 'timedOut' | 'checking' | 'syncing' | 'onCheckAgain' | 'onSyncNow'>): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (phase === 'sync_failed') {
        return (
            <div className="flex flex-wrap gap-2">
                <Button type="button" loading={syncing} onClick={onSyncNow}>
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    {t('banks.syncOne')}
                </Button>
                <BanksLinkButton primary={false} />
            </div>
        );
    }
    if (phase === 'syncing' && timedOut) {
        return (
            <div className="flex flex-wrap gap-2">
                <Button type="button" variant="secondary" loading={checking} onClick={onCheckAgain}>
                    {checking ? t('banks.checkingStatus') : t('bankReturn.checkAgain')}
                </Button>
                <BanksLinkButton primary />
            </div>
        );
    }
    return null;
}

function ReadyActionRow(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex flex-wrap gap-2">
            <Link to="/spending" className={buttonVariants({ variant: 'primary' })}>
                {t('bankReturn.goToSpending')}
            </Link>
            <BanksLinkButton primary={false} />
        </div>
    );
}

function PhaseActions(props: PhaseActionsProps): ReactElement {
    const { phase, timedOut, connection, checking, syncing, reauthorizing, onCheckAgain, onSyncNow, onReauthorize } = props;
    if (phase === 'ready') {
        return <ReadyActionRow />;
    }
    if (phase === 'awaiting') {
        return (
            <AwaitingActions
                connection={connection}
                checking={checking}
                reauthorizing={reauthorizing}
                onCheckAgain={onCheckAgain}
                onReauthorize={onReauthorize}
            />
        );
    }
    if (phase === 'sync_failed' || (phase === 'syncing' && timedOut)) {
        return (
            <SyncActionRow
                phase={phase}
                timedOut={timedOut}
                checking={checking}
                syncing={syncing}
                onCheckAgain={onCheckAgain}
                onSyncNow={onSyncNow}
            />
        );
    }
    if (canOfferReauthorize(phase, connection)) {
        return <ReauthorizeActionRow connection={connection} reauthorizing={reauthorizing} onReauthorize={onReauthorize} />;
    }
    return <BanksLinkButton primary />;
}

interface ReturnController {
    readonly connection: ConnectionView | null;
    readonly phase: ConnectionPhase | null;
    readonly error: Error | null;
    readonly initialChecking: boolean;
    readonly manualChecking: boolean;
    readonly syncPending: boolean;
    readonly timedOut: boolean;
    readonly checkAgain: () => void;
    readonly syncNow: () => void;
    readonly applyConnection: (next: ConnectionView) => void;
}

function useStatusFetcher(
    connectionId: string,
    mutateCheck: (id: string) => Promise<ConnectionCheckResponse>,
    queryClient: QueryClient
): (mode: 'check' | 'list') => Promise<ConnectionView | null> {
    return useCallback(
        async (mode: 'check' | 'list'): Promise<ConnectionView | null> => {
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
        },
        [connectionId, mutateCheck, queryClient]
    );
}

function useReturnSyncAction(connectionId: string, onQueued: () => void): { readonly pending: boolean; readonly syncNow: () => void } {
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
                toast.show({
                    tone: 'critical',
                    title: t('banks.toasts.syncFailed'),
                    detail: spendingErrorMessage(ts, error, 'sync')
                });
            }
        });
    }, [connectionId, onQueued, sync, t, ts, toast]);
    return { pending: sync.isPending, syncNow };
}

interface ReturnFetchState {
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly initialChecking: boolean;
    readonly runFetch: (mode: 'check' | 'list') => Promise<void>;
    readonly clearError: () => void;
    readonly setConnection: (updater: ConnectionView | null | ((current: ConnectionView | null) => ConnectionView | null)) => void;
}

function useReturnFetchState(connectionId: string): ReturnFetchState {
    const queryClient: QueryClient = useQueryClient();
    const check: UseMutationResult<ConnectionCheckResponse, ApiError, string> = useCheckConnection();
    const [connection, setConnection] = useState<ConnectionView | null>(null);
    const [fetchError, setFetchError] = useState<Error | null>(null);
    const [initialChecking, setInitialChecking] = useState<boolean>(true);
    const initializedFor: RefObject<string | null> = useRef<string | null>(null);
    const fetchStatus: (mode: 'check' | 'list') => Promise<ConnectionView | null> = useStatusFetcher(
        connectionId,
        check.mutateAsync,
        queryClient
    );

    const runFetch: (mode: 'check' | 'list') => Promise<void> = useCallback(
        async (mode: 'check' | 'list'): Promise<void> => {
            try {
                const next: ConnectionView | null = await fetchStatus(mode);
                setConnection(next);
                setFetchError(null);
            } catch (error: unknown) {
                setFetchError(error instanceof Error ? error : new Error('unknown'));
            }
        },
        [fetchStatus]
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
    return { connection, error: fetchError, initialChecking, runFetch, clearError, setConnection };
}

interface ManualReturnActions {
    readonly manualChecking: boolean;
    readonly syncPending: boolean;
    readonly checkAgain: () => void;
    readonly syncNow: () => void;
    readonly applyConnection: (next: ConnectionView) => void;
}

function useManualReturnActions(params: {
    readonly connectionId: string;
    readonly phase: ConnectionPhase | null;
    readonly state: ReturnFetchState;
    readonly bumpAttempt: () => void;
}): ManualReturnActions {
    const { connectionId, phase, state, bumpAttempt } = params;
    const { runFetch, clearError, setConnection } = state;
    const [manualChecking, setManualChecking] = useState<boolean>(false);
    const checkAgain: () => void = useCallback((): void => {
        setManualChecking(true);
        clearError();
        bumpAttempt();
        void runFetch(phase === 'syncing' ? 'list' : 'check').finally((): void => {
            setManualChecking(false);
        });
    }, [bumpAttempt, clearError, phase, runFetch]);
    const onSyncQueued: () => void = useCallback((): void => {
        setConnection((current: ConnectionView | null): ConnectionView | null =>
            current === null ? null : { ...current, syncing: true, lastRun: null }
        );
        clearError();
        bumpAttempt();
    }, [bumpAttempt, clearError, setConnection]);
    const syncAction: { readonly pending: boolean; readonly syncNow: () => void } = useReturnSyncAction(connectionId, onSyncQueued);
    const applyConnection: (next: ConnectionView) => void = useCallback(
        (next: ConnectionView): void => {
            setConnection(next);
            clearError();
            bumpAttempt();
        },
        [bumpAttempt, clearError, setConnection]
    );
    return { manualChecking, syncPending: syncAction.pending, checkAgain, syncNow: syncAction.syncNow, applyConnection };
}

function useBankReturnController(connectionId: string): ReturnController {
    const state: ReturnFetchState = useReturnFetchState(connectionId);
    const { runFetch } = state;
    const [attempt, setAttempt] = useState<number>(0);
    const bumpAttempt: () => void = useCallback((): void => {
        setAttempt((current: number): number => current + 1);
    }, []);
    const phase: ConnectionPhase | null = state.connection === null ? null : classifyConnectionPhase(state.connection);
    const pollTick: () => Promise<void> = useCallback(async (): Promise<void> => {
        await runFetch(phase === 'syncing' ? 'list' : 'check');
    }, [phase, runFetch]);
    const pollActive: boolean = !state.initialChecking && state.error === null && (phase === 'awaiting' || phase === 'syncing');
    const poll: DeadlinePollState = useDeadlinePoll({ scope: `${connectionId}:${String(attempt)}`, active: pollActive, onTick: pollTick });
    const actions: ManualReturnActions = useManualReturnActions({ connectionId, phase, state, bumpAttempt });
    return {
        connection: state.connection,
        phase,
        error: state.error,
        initialChecking: state.initialChecking,
        timedOut: poll.timedOut,
        ...actions
    };
}

function detailKeyFor(phase: ConnectionPhase, timedOut: boolean): SpendingConnectionsKey {
    if (phase === 'awaiting' && timedOut) {
        return 'banks.progress.awaitingStalledDetail';
    }
    if (phase === 'syncing' && timedOut) {
        return 'banks.stalled';
    }
    return PHASE_COPY[phase].detail;
}

interface PhaseCardProps {
    readonly connection: ConnectionView;
    readonly phase: ConnectionPhase;
    readonly timedOut: boolean;
    readonly hint: ReturnHint;
    readonly checking: boolean;
    readonly syncing: boolean;
    readonly reauthorizing: boolean;
    readonly onCheckAgain: () => void;
    readonly onSyncNow: () => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
}

function PhaseCard(props: PhaseCardProps): ReactElement {
    const { connection, phase, timedOut, hint, checking, syncing, reauthorizing, onCheckAgain, onSyncNow, onReauthorize } = props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const copy: PhaseCopy = PHASE_COPY[phase];
    const Icon: LucideIcon = phase === 'syncing' && timedOut ? Clock : copy.icon;
    const spin: boolean = Boolean(copy.spin) && !timedOut;
    const bank: string = connection.connectorName ?? t('banks.unknownBank');
    return (
        <Card className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
                <InstitutionAvatar name={connection.connectorName} logoUrl={connection.institutionLogoUrl} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <Icon className={cn('size-4 shrink-0', copy.iconClass, spin && 'animate-spin')} aria-hidden="true" />
                        <h2 className="text-base font-semibold text-content">{t(copy.title, { bank })}</h2>
                    </div>
                    <p className="m-0 text-sm text-content-muted">{t(detailKeyFor(phase, timedOut), { bank })}</p>
                </div>
            </div>
            {phase === 'awaiting' ? <ReturnHintBanner hint={hint} /> : null}
            {phase === 'ready' ? <LinkedAccountsList connection={connection} /> : null}
            <PhaseActions
                phase={phase}
                timedOut={timedOut}
                connection={connection}
                checking={checking}
                syncing={syncing}
                reauthorizing={reauthorizing}
                onCheckAgain={onCheckAgain}
                onSyncNow={onSyncNow}
                onReauthorize={onReauthorize}
            />
        </Card>
    );
}

function announcementFor(t: UseTranslationResponse<'spendingConnections', undefined>['t'], ctrl: ReturnController): string {
    if (ctrl.initialChecking) {
        return t('bankReturn.checkingTitle');
    }
    if (ctrl.error !== null) {
        const code: string | null = ctrl.error instanceof ApiError ? ctrl.error.problem.type : null;
        if (code !== null && MISSING_CODES.has(code)) {
            return t('bankReturn.missingTitle');
        }
        return t(code === PROVIDER_DISABLED ? 'connect.providerDisabledTitle' : 'bankReturn.checkErrorTitle');
    }
    if (ctrl.connection === null || ctrl.phase === null) {
        return t('bankReturn.missingTitle');
    }
    const bank: string = ctrl.connection.connectorName ?? t('banks.unknownBank');
    if (ctrl.timedOut && (ctrl.phase === 'awaiting' || ctrl.phase === 'syncing')) {
        return t(detailKeyFor(ctrl.phase, true), { bank });
    }
    return t(PHASE_COPY[ctrl.phase].title, { bank });
}

function ReturnResultView({
    ctrl,
    hint,
    reauthorizingId,
    onRequestReauthorize
}: {
    readonly ctrl: ReturnController;
    readonly hint: ReturnHint;
    readonly reauthorizingId: string | null;
    readonly onRequestReauthorize: (connection: ConnectionView) => void;
}): ReactElement {
    if (ctrl.initialChecking) {
        return <CheckingCard />;
    }
    if (ctrl.error !== null) {
        return <CheckErrorCard error={ctrl.error} checking={ctrl.manualChecking} onRetry={ctrl.checkAgain} />;
    }
    if (ctrl.connection === null || ctrl.phase === null) {
        return <SimpleReturnCard titleKey="bankReturn.missingTitle" detailKey="bankReturn.missingDetail" />;
    }
    return (
        <PhaseCard
            connection={ctrl.connection}
            phase={ctrl.phase}
            timedOut={ctrl.timedOut}
            hint={hint}
            checking={ctrl.manualChecking}
            syncing={ctrl.syncPending}
            reauthorizing={reauthorizingId === ctrl.connection.id}
            onCheckAgain={ctrl.checkAgain}
            onSyncNow={ctrl.syncNow}
            onReauthorize={onRequestReauthorize}
        />
    );
}

function CheckedBankReturn({ connectionId, hint }: { readonly connectionId: string; readonly hint: ReturnHint }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const ctrl: ReturnController = useBankReturnController(connectionId);
    const [hintDismissed, setHintDismissed] = useState<boolean>(false);
    const [reauthorizeTarget, setReauthorizeTarget] = useState<ConnectionView | null>(null);
    const reauth: ReauthorizeFlow = useReauthorizeFlow({
        onStartedWithoutRedirect: (next: ConnectionView): void => {
            setHintDismissed(true);
            ctrl.applyConnection(next);
        },
        onConflict: ctrl.checkAgain
    });
    const activeHint: ReturnHint = hintDismissed ? null : hint;
    return (
        <PageFrame announcement={announcementFor(t, ctrl)}>
            <>
                <ReturnResultView
                    ctrl={ctrl}
                    hint={activeHint}
                    reauthorizingId={reauth.pendingId}
                    onRequestReauthorize={setReauthorizeTarget}
                />
                {reauthorizeTarget === null ? null : (
                    <ReauthorizeModal
                        connection={reauthorizeTarget}
                        pending={reauth.pendingId === reauthorizeTarget.id}
                        onConfirm={reauth.reauthorize}
                        onClose={(): void => {
                            setReauthorizeTarget(null);
                        }}
                    />
                )}
            </>
        </PageFrame>
    );
}

function NoConnectionReturn({ hint }: { readonly hint: ReturnHint }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (hint === 'cancelled') {
        return (
            <PageFrame announcement={t('bankReturn.cancelledTitle')}>
                <SimpleReturnCard titleKey="bankReturn.cancelledTitle" detailKey="bankReturn.cancelledDetail" />
            </PageFrame>
        );
    }
    if (hint === 'error') {
        return (
            <PageFrame announcement={t('bankReturn.errorTitle')}>
                <SimpleReturnCard titleKey="bankReturn.errorTitle" detailKey="bankReturn.errorDetail" />
            </PageFrame>
        );
    }
    return (
        <PageFrame announcement={t('bankReturn.missingTitle')}>
            <SimpleReturnCard titleKey="bankReturn.missingTitle" detailKey="bankReturn.missingDetail" />
        </PageFrame>
    );
}

export function BankReturnPage({ search }: BankReturnPageProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { canEdit } = useRole();
    const hint: ReturnHint = classifyReturnHint(search);

    if (!canEdit) {
        return (
            <PageFrame announcement={t('bankReturn.viewerTitle')}>
                <SimpleReturnCard titleKey="bankReturn.viewerTitle" detailKey="bankReturn.viewerDetail" />
            </PageFrame>
        );
    }
    if (search.connection === undefined) {
        return <NoConnectionReturn hint={hint} />;
    }
    return <CheckedBankReturn connectionId={search.connection} hint={hint} />;
}
