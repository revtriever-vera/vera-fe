import { useState, type ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { CircleAlert, CircleCheck, CircleX, Clock, Loader2, RefreshCw, type LucideIcon } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { cn } from '@/shared/lib/cn';
import { Alert } from '@/shared/ui/alert';
import { Button, buttonVariants } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import type { ConnectionView } from '../../types';
import { ReauthorizeModal } from '../components/reauthorize-modal';
import {
    classifyReturnHint,
    resolveReturnView,
    resolveStaticReturnView,
    type ReturnActionKind,
    type ReturnHint,
    type ReturnIconKind,
    type ReturnViewSpec
} from '../lib/bank-return-state';
import { useBankReturn, type BankReturnController } from '../lib/use-bank-return';
import { useReauthorizeFlow, type ReauthorizeFlow } from '../lib/use-reauthorize-flow';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import type { SpendingConnectionsKey } from '../types';

export interface BankReturnPageProps {
    readonly search: BankReturnSearch;
    readonly returnToOnboarding?: boolean;
}

const BANKS_TAB_PARAMS: { readonly tab: 'banks' } = { tab: 'banks' };

const ICON_CONFIG: Readonly<Record<Exclude<ReturnIconKind, 'none'>, { readonly icon: LucideIcon; readonly className: string }>> = {
    check: { icon: CircleCheck, className: 'text-positive' },
    spin: { icon: Loader2, className: 'animate-spin text-accent-strong' },
    clock: { icon: Clock, className: 'text-accent-strong' },
    alert: { icon: CircleAlert, className: 'text-caution' },
    error: { icon: CircleX, className: 'text-critical' }
};

interface ActionHandlers {
    readonly checking: boolean;
    readonly syncing: boolean;
    readonly reauthorizing: boolean;
    readonly onCheckAgain: () => void;
    readonly onSyncNow: () => void;
    readonly onReauthorize: () => void;
}

type ButtonActionKind = Exclude<ReturnActionKind, 'spending' | 'banks' | 'onboarding'>;
type ButtonActionSpec = {
    readonly label: SpendingConnectionsKey;
    readonly busyLabel?: SpendingConnectionsKey;
    readonly icon?: LucideIcon;
    readonly busy: 'checking' | 'syncing' | 'reauthorizing';
    readonly run: 'onCheckAgain' | 'onSyncNow' | 'onReauthorize';
};

const BUTTON_ACTIONS: Readonly<Record<ButtonActionKind, ButtonActionSpec>> = {
    check: { label: 'bankReturn.checkAgain', busyLabel: 'banks.checkingStatus', busy: 'checking', run: 'onCheckAgain' },
    retry: { label: 'page.retry', busy: 'checking', run: 'onCheckAgain' },
    authorize: { label: 'bankReturn.authorizeAgain', busyLabel: 'banks.reauthorizing', busy: 'reauthorizing', run: 'onReauthorize' },
    sync: { label: 'banks.syncOne', icon: RefreshCw, busy: 'syncing', run: 'onSyncNow' }
};

function ReturnIcon({ kind }: { readonly kind: ReturnIconKind }): ReactElement | null {
    if (kind === 'none') {
        return null;
    }
    const { icon: Icon, className } = ICON_CONFIG[kind];
    return <Icon className={cn('size-4 shrink-0', className)} aria-hidden="true" />;
}

function LinkedAccountsList({ connection }: { readonly connection: ConnectionView | null }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (connection === null || connection.accounts.length === 0) {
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
    const cancelled: boolean = hint === 'cancelled';
    return (
        <Alert
            tone={cancelled ? 'caution' : 'critical'}
            title={t(cancelled ? 'bankReturn.cancelledTitle' : 'bankReturn.errorTitle')}
            detail={t(cancelled ? 'bankReturn.cancelledDetail' : 'bankReturn.errorDetail')}
        />
    );
}

interface ReturnActionButtonProps {
    readonly kind: ReturnActionKind;
    readonly primary: boolean;
    readonly handlers?: ActionHandlers;
}

function ReturnActionButton({ kind, primary, handlers }: ReturnActionButtonProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const variant: 'primary' | 'secondary' = primary ? 'primary' : 'secondary';
    if (kind === 'onboarding') {
        return (
            <Link to="/onboarding" className={buttonVariants({ variant })}>
                {t('bankReturn.backToConversation')}
            </Link>
        );
    }
    if (kind === 'spending') {
        return (
            <Link to="/spending" className={buttonVariants({ variant })}>
                {t('bankReturn.goToSpending')}
            </Link>
        );
    }
    if (kind === 'banks') {
        return (
            <Link to="/settings/$tab" params={BANKS_TAB_PARAMS} className={buttonVariants({ variant })}>
                {t('bankReturn.goToBanks')}
            </Link>
        );
    }
    const spec: ButtonActionSpec = BUTTON_ACTIONS[kind];
    const busy: boolean = handlers?.[spec.busy] === true;
    const Icon: LucideIcon | undefined = spec.icon;
    return (
        <Button type="button" variant={variant} loading={busy} onClick={handlers?.[spec.run]}>
            {Icon === undefined ? null : <Icon className="size-3.5" aria-hidden="true" />}
            {t(busy ? (spec.busyLabel ?? spec.label) : spec.label)}
        </Button>
    );
}

interface ReturnCardProps {
    readonly view: ReturnViewSpec;
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly hint: ReturnHint;
    readonly handlers?: ActionHandlers;
}

function ReturnStatusHeader({
    view,
    connection,
    title,
    detail
}: Pick<ReturnCardProps, 'view' | 'connection'> & { readonly title: string; readonly detail: string }): ReactElement {
    if (view.alertTone !== undefined) {
        return <Alert tone={view.alertTone} title={title} detail={detail} />;
    }
    return (
        <div className="flex items-start gap-3">
            {connection === null ? null : <InstitutionAvatar name={connection.connectorName} logoUrl={connection.institutionLogoUrl} />}
            <div role="status" aria-live="polite" className="flex min-w-0 flex-1 flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                    <ReturnIcon kind={view.icon} />
                    <h2 className="text-base font-semibold text-content">{title}</h2>
                </div>
                <p className="m-0 text-sm text-content-muted">{detail}</p>
            </div>
        </div>
    );
}

function ReturnActionsList({
    actions,
    handlers
}: {
    readonly actions: readonly ReturnActionKind[];
    readonly handlers?: ActionHandlers;
}): ReactElement | null {
    if (actions.length === 0) {
        return null;
    }
    return (
        <div className="flex flex-wrap gap-2">
            {actions.map((kind: ReturnActionKind, index: number): ReactElement => (
                <ReturnActionButton key={kind} kind={kind} primary={index === 0} handlers={handlers} />
            ))}
        </div>
    );
}

function ReturnCard({ view, connection, error, hint, handlers }: ReturnCardProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const bank: string = connection?.connectorName ?? t('banks.unknownBank');
    const title: string = t(view.title, { bank });
    const detail: string = view.useErrorDetail === true ? spendingErrorMessage(ts, error) : t(view.detail, { bank });
    const shownConnection: ConnectionView | null = view.alertTone === undefined && error === null ? connection : null;
    return (
        <Card className="flex flex-col gap-4">
            <ReturnStatusHeader view={view} connection={shownConnection} title={title} detail={detail} />
            {view.showHint === true ? <ReturnHintBanner hint={hint} /> : null}
            {view.showAccounts === true ? <LinkedAccountsList connection={connection} /> : null}
            <ReturnActionsList actions={view.actions} handlers={handlers} />
        </Card>
    );
}

function buildHandlers(ctrl: BankReturnController, pendingId: string | null, onOpen: (c: ConnectionView) => void): ActionHandlers {
    return {
        checking: ctrl.manualChecking,
        syncing: ctrl.syncPending,
        reauthorizing: ctrl.connection !== null && pendingId === ctrl.connection.id,
        onCheckAgain: ctrl.checkAgain,
        onSyncNow: ctrl.syncNow,
        onReauthorize: (): void => {
            if (ctrl.connection !== null) {
                onOpen(ctrl.connection);
            }
        }
    };
}

interface CheckedBankReturnProps {
    readonly connectionId: string;
    readonly hint: ReturnHint;
    readonly returnToOnboarding: boolean;
}

function CheckedBankReturn({ connectionId, hint, returnToOnboarding }: CheckedBankReturnProps): ReactElement {
    const ctrl: BankReturnController = useBankReturn(connectionId);
    const [hintDismissed, setHintDismissed] = useState<boolean>(false);
    const [reauthorizeTarget, setReauthorizeTarget] = useState<ConnectionView | null>(null);
    const onAccepted = (next: ConnectionView): void => {
        setHintDismissed(true);
        ctrl.applyConnection(next);
    };
    const reauth: ReauthorizeFlow = useReauthorizeFlow({
        onStartedWithoutRedirect: onAccepted,
        onAlreadyValid: onAccepted,
        onConflict: (): void => {
            setHintDismissed(true);
            ctrl.checkAgain();
        }
    });
    const handlers: ActionHandlers = buildHandlers(ctrl, reauth.pendingId, setReauthorizeTarget);
    return (
        <>
            <ReturnCard
                view={resolveReturnView({ ...ctrl, returnToOnboarding })}
                connection={ctrl.connection}
                error={ctrl.error}
                hint={hintDismissed ? null : hint}
                handlers={handlers}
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
    );
}

function BankReturnContent({ search, returnToOnboarding = false }: BankReturnPageProps): ReactElement {
    const { canEdit } = useRole();
    const hint: ReturnHint = classifyReturnHint(search);
    if (!canEdit) {
        return <ReturnCard view={resolveStaticReturnView('viewer')} connection={null} error={null} hint={null} />;
    }
    if (search.connection === undefined) {
        return <ReturnCard view={resolveStaticReturnView(hint, returnToOnboarding)} connection={null} error={null} hint={null} />;
    }
    return <CheckedBankReturn connectionId={search.connection} hint={hint} returnToOnboarding={returnToOnboarding} />;
}

export function BankReturnPage({ search, returnToOnboarding = false }: BankReturnPageProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <section className="mx-auto flex w-full max-w-xl flex-col gap-4 px-page-x py-6">
            <h1 className="text-xl font-semibold tracking-tight text-content">{t('bankReturn.title')}</h1>
            <BankReturnContent search={search} returnToOnboarding={returnToOnboarding} />
        </section>
    );
}
