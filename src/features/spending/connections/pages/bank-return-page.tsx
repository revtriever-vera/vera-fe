import { useCallback, useEffect, useRef, useState, type ReactElement, type RefObject } from 'react';
import { Link } from '@tanstack/react-router';
import { CircleAlert, CircleCheck, CircleX, Clock, Loader2, type LucideIcon } from 'lucide-react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { ApiError } from '@/shared/lib/api/api-error';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { useCheckConnection } from '../api/use-check-connection.mutation';
import { useConnections, type ConnectionsState } from '../api/use-connections.query';
import { ConnectionStatusChip } from '../components/connection-status-chip';
import { classifyReturnHint, classifyReturnOutcome, type BankReturnOutcome, type ReturnHint } from '../lib/bank-return-state';
import { canReauthorizeStatus } from '../lib/connection-help';
import { useAwaitingCheckPoll } from '../lib/use-authorization-tracker';
import { useReauthorizeFlow, type ReauthorizeFlow } from '../lib/use-reauthorize-flow';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import type { ConnectionCheckResponse, SpendingConnectionsKey } from '../types';

export interface BankReturnPageProps {
    readonly search: BankReturnSearch;
}

const MISSING_CODES: ReadonlySet<string> = new Set<string>(['connections.connection_not_found', 'validation_failed']);
const PROVIDER_DISABLED: string = 'connections.provider_disabled';
const BANKS_TAB_PARAMS: { readonly tab: 'banks' } = { tab: 'banks' };

interface OutcomeCopy {
    readonly icon: LucideIcon;
    readonly iconClass: string;
    readonly title: SpendingConnectionsKey;
    readonly detail: SpendingConnectionsKey;
    readonly spin?: boolean;
}

const OUTCOME_COPY: Readonly<Record<BankReturnOutcome, OutcomeCopy>> = {
    success: { icon: CircleCheck, iconClass: 'text-positive', title: 'bankReturn.successTitle', detail: 'bankReturn.successDetail' },
    syncing: {
        icon: Loader2,
        iconClass: 'text-accent-strong',
        title: 'bankReturn.syncingTitle',
        detail: 'bankReturn.syncingDetail',
        spin: true
    },
    awaiting: { icon: Clock, iconClass: 'text-accent-strong', title: 'bankReturn.awaitingTitle', detail: 'bankReturn.awaitingDetail' },
    cancelled: { icon: CircleAlert, iconClass: 'text-caution', title: 'bankReturn.cancelledTitle', detail: 'bankReturn.cancelledDetail' },
    error: { icon: CircleX, iconClass: 'text-critical', title: 'bankReturn.errorTitle', detail: 'bankReturn.errorDetail' },
    expired: { icon: CircleAlert, iconClass: 'text-caution', title: 'bankReturn.expiredTitle', detail: 'bankReturn.expiredDetail' },
    attention: { icon: CircleAlert, iconClass: 'text-caution', title: 'bankReturn.attentionTitle', detail: 'bankReturn.attentionDetail' },
    revoked: { icon: CircleX, iconClass: 'text-critical', title: 'bankReturn.revokedTitle', detail: 'bankReturn.revokedDetail' }
};

function PageFrame({ children }: { readonly children: ReactElement }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-page-x py-6">
            <h1 className="text-xl font-semibold tracking-tight text-content">{t('bankReturn.title')}</h1>
            <div aria-live="polite">{children}</div>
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

function CheckErrorCard({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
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
                    <Button type="button" onClick={onRetry}>
                        {t('bankReturn.checkAgain')}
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

interface OutcomeActionsProps {
    readonly outcome: BankReturnOutcome;
    readonly connection: ConnectionView;
    readonly checking: boolean;
    readonly reauthorizing: boolean;
    readonly onCheckAgain: () => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
}

function canOfferReauthorize(outcome: BankReturnOutcome, connection: ConnectionView): boolean {
    if (outcome === 'expired' || outcome === 'cancelled' || outcome === 'error') {
        return true;
    }
    return outcome === 'attention' && canReauthorizeStatus(connection.status, connection.statusReason);
}

function ReauthorizeOutcomeActions({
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

function OutcomeActions({ outcome, connection, checking, reauthorizing, onCheckAgain, onReauthorize }: OutcomeActionsProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (outcome === 'success') {
        return (
            <div className="flex flex-wrap gap-2">
                <Link to="/spending" className={buttonVariants({ variant: 'primary' })}>
                    {t('bankReturn.goToSpending')}
                </Link>
                <BanksLinkButton primary={false} />
            </div>
        );
    }
    if (outcome === 'awaiting') {
        return (
            <div className="flex flex-wrap gap-2">
                <Button type="button" loading={checking} onClick={onCheckAgain}>
                    {checking ? t('banks.checkingStatus') : t('bankReturn.checkAgain')}
                </Button>
                <BanksLinkButton primary={false} />
            </div>
        );
    }
    if (canOfferReauthorize(outcome, connection)) {
        return <ReauthorizeOutcomeActions connection={connection} reauthorizing={reauthorizing} onReauthorize={onReauthorize} />;
    }
    return <BanksLinkButton primary />;
}

interface CheckedReturnState {
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly checking: boolean;
    readonly checkNow: () => void;
    readonly applyConnection: (next: ConnectionView) => void;
}

function useInitialCheck(connectionId: string): CheckedReturnState {
    const check: UseMutationResult<ConnectionCheckResponse, ApiError, string> = useCheckConnection();
    const [checked, setChecked] = useState<ConnectionView | null>(null);
    const [checkError, setCheckError] = useState<Error | null>(null);
    const [checking, setChecking] = useState<boolean>(true);
    const initializedFor: RefObject<string | null> = useRef<string | null>(null);
    const mutateAsync: (id: string) => Promise<ConnectionCheckResponse> = check.mutateAsync;

    const runCheck: () => Promise<void> = useCallback(async (): Promise<void> => {
        setChecking(true);
        setCheckError(null);
        try {
            const response: ConnectionCheckResponse = await mutateAsync(connectionId);
            setChecked(response.connection);
        } catch (error: unknown) {
            setCheckError(error instanceof Error ? error : new Error('unknown'));
        } finally {
            setChecking(false);
        }
    }, [connectionId, mutateAsync]);

    useEffect((): void => {
        if (initializedFor.current !== connectionId) {
            initializedFor.current = connectionId;
            void runCheck();
        }
    }, [connectionId, runCheck]);

    const checkNow: () => void = useCallback((): void => {
        void runCheck();
    }, [runCheck]);

    return { connection: checked, error: checkError, checking, checkNow, applyConnection: setChecked };
}

interface OutcomeCardProps {
    readonly connection: ConnectionView;
    readonly outcome: BankReturnOutcome;
    readonly checking: boolean;
    readonly reauthorizing: boolean;
    readonly onCheckAgain: () => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
}

function OutcomeCard({ connection, outcome, checking, reauthorizing, onCheckAgain, onReauthorize }: OutcomeCardProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const copy: OutcomeCopy = OUTCOME_COPY[outcome];
    const Icon: LucideIcon = copy.icon;
    const bank: string = connection.connectorName ?? t('banks.unknownBank');
    return (
        <Card className="flex flex-col gap-4">
            <div className="flex items-start gap-3">
                <InstitutionAvatar name={connection.connectorName} logoUrl={connection.institutionLogoUrl} />
                <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex flex-wrap items-center gap-2">
                        <Icon className={cn('size-4 shrink-0', copy.iconClass, copy.spin && 'animate-spin')} aria-hidden="true" />
                        <h2 className="text-base font-semibold text-content">{t(copy.title, { bank })}</h2>
                        <ConnectionStatusChip status={connection.status} />
                    </div>
                    <p className="m-0 text-sm text-content-muted">{t(copy.detail, { bank })}</p>
                </div>
            </div>
            <LinkedAccountsList connection={connection} />
            <OutcomeActions
                outcome={outcome}
                connection={connection}
                checking={checking}
                reauthorizing={reauthorizing}
                onCheckAgain={onCheckAgain}
                onReauthorize={onReauthorize}
            />
        </Card>
    );
}

function currentConnectionOf(
    checked: ConnectionView | null,
    connections: readonly ConnectionView[] | undefined,
    connectionId: string
): ConnectionView | null {
    if (checked === null || !checked.syncing) {
        return checked;
    }
    return connections?.find((item: ConnectionView): boolean => item.id === connectionId) ?? checked;
}

function ReturnResultView({
    current,
    outcome,
    state,
    reauth
}: {
    readonly current: ConnectionView | null;
    readonly outcome: BankReturnOutcome | null;
    readonly state: CheckedReturnState;
    readonly reauth: ReauthorizeFlow;
}): ReactElement {
    if (current === null && state.checking) {
        return <CheckingCard />;
    }
    if (current === null && state.error !== null) {
        return <CheckErrorCard error={state.error} onRetry={state.checkNow} />;
    }
    if (current === null || outcome === null) {
        return <SimpleReturnCard titleKey="bankReturn.missingTitle" detailKey="bankReturn.missingDetail" />;
    }
    return (
        <OutcomeCard
            connection={current}
            outcome={outcome}
            checking={state.checking}
            reauthorizing={reauth.pendingId === current.id}
            onCheckAgain={state.checkNow}
            onReauthorize={reauth.reauthorize}
        />
    );
}

function CheckedBankReturn({ connectionId, hint }: { readonly connectionId: string; readonly hint: ReturnHint }): ReactElement {
    const state: CheckedReturnState = useInitialCheck(connectionId);
    const listState: ConnectionsState = useConnections();
    const current: ConnectionView | null = currentConnectionOf(state.connection, listState.query.data?.connections, connectionId);
    const outcome: BankReturnOutcome | null = current === null ? null : classifyReturnOutcome(current, hint);
    const reauth: ReauthorizeFlow = useReauthorizeFlow({
        onStartedWithoutRedirect: (next: ConnectionView): void => {
            state.applyConnection(next);
            listState.restartPolling();
        },
        onConflict: state.checkNow
    });

    useAwaitingCheckPoll(outcome === 'awaiting' && !state.checking, state.checkNow);

    return <ReturnResultView current={current} outcome={outcome} state={state} reauth={reauth} />;
}

function NoConnectionReturn({ hint }: { readonly hint: ReturnHint }): ReactElement {
    if (hint === 'cancelled') {
        return <SimpleReturnCard titleKey="bankReturn.cancelledTitle" detailKey="bankReturn.cancelledDetail" />;
    }
    if (hint === 'error') {
        return <SimpleReturnCard titleKey="bankReturn.errorTitle" detailKey="bankReturn.errorDetail" />;
    }
    return <SimpleReturnCard titleKey="bankReturn.missingTitle" detailKey="bankReturn.missingDetail" />;
}

export function BankReturnPage({ search }: BankReturnPageProps): ReactElement {
    const { canEdit } = useRole();
    const hint: ReturnHint = classifyReturnHint(search);

    if (!canEdit) {
        return (
            <PageFrame>
                <SimpleReturnCard titleKey="bankReturn.viewerTitle" detailKey="bankReturn.viewerDetail" />
            </PageFrame>
        );
    }
    if (search.connection === undefined) {
        return (
            <PageFrame>
                <NoConnectionReturn hint={hint} />
            </PageFrame>
        );
    }
    return (
        <PageFrame>
            <CheckedBankReturn connectionId={search.connection} hint={hint} />
        </PageFrame>
    );
}
