import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { RefreshCw } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { cn } from '@/shared/lib/cn';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { InstitutionAvatar } from '../../components/institution-avatar';
import type { ConnectionView } from '../../types';
import { canReauthorizeStatus, canSyncStatus, connectionHelpKey, helpAction, type HelpAction, type HelpKey } from '../lib/connection-help';
import { consentExpiresSoon, shortDate, syncStamp, type SyncStamp } from '../lib/format-sync-time';
import { CONNECTION_STATUS } from '../types';
import { ConnectionStatusChip } from './connection-status-chip';

export interface ConnectionRowActions {
    readonly syncPending: boolean;
    readonly reauthorizing: boolean;
    readonly reauthorizeDisabled: boolean;
    readonly checking: boolean;
    readonly onSync: (id: string) => void;
    readonly onRemove: (connection: ConnectionView) => void;
    readonly onReauthorize: (connection: ConnectionView) => void;
    readonly onCheck: (id: string) => void;
    readonly onConnectAgain: () => void;
}

export interface ConnectionRowProps {
    readonly connection: ConnectionView;
    readonly now: Date;
    readonly highlighted: boolean;
    readonly duplicateBank?: boolean;
    readonly actions: ConnectionRowActions;
}

function accessibleBankName(connection: ConnectionView, fallback: string, duplicateBank: boolean): string {
    const bank: string = connection.connectorName ?? fallback;
    if (!duplicateBank) {
        return bank;
    }
    const firstAccount: ConnectionView['accounts'][number] | undefined = connection.accounts[0];
    if (firstAccount?.numberLast4 !== undefined && firstAccount.numberLast4 !== null) {
        return `${bank} ${firstAccount.numberLast4}`;
    }
    return `${bank} ${firstAccount?.name ?? connection.itemIdHint}`;
}

function UpdatedAt({ connection, now }: { readonly connection: ConnectionView; readonly now: Date }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const locale: SupportedLocale = useLocale();
    if (connection.syncing) {
        return <span aria-busy="true">{t('banks.syncing')}</span>;
    }
    if (connection.lastSuccessAt === null) {
        return <span>{t('banks.neverUpdated')}</span>;
    }
    const stamp: SyncStamp = syncStamp(connection.lastSuccessAt, now, locale);
    return stamp.kind === 'today' ? (
        <span>{t('banks.updatedToday', { time: stamp.time })}</span>
    ) : (
        <span>{t('banks.updatedAt', { date: stamp.date })}</span>
    );
}

function AccountsLine({ connection }: { readonly connection: ConnectionView }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (connection.accounts.length === 0) {
        return null;
    }
    return (
        <ul className="flex flex-col text-xs text-content-muted">
            {connection.accounts.map((account): ReactElement => (
                <li key={account.accountId}>
                    {account.numberLast4 === null
                        ? t('banks.accountLineNoNumber', { name: account.name })
                        : t('banks.accountLine', { name: account.name, last4: account.numberLast4 })}
                </li>
            ))}
        </ul>
    );
}

function RowHeader({ connection, now }: { readonly connection: ConnectionView; readonly now: Date }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const locale: SupportedLocale = useLocale();
    const expiry: string | null = connection.consentExpiresAt;
    return (
        <div className="flex items-start gap-3">
            <InstitutionAvatar name={connection.connectorName} logoUrl={connection.institutionLogoUrl} />
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                    <b className="text-sm text-content">{connection.connectorName ?? t('banks.unknownBank')}</b>
                    <ConnectionStatusChip status={connection.status} />
                </div>
                <AccountsLine connection={connection} />
                <span className="text-xs text-content-muted">
                    <UpdatedAt connection={connection} now={now} />
                </span>
                {expiry !== null && consentExpiresSoon(expiry, now) ? (
                    <span className="text-xs text-caution">{t('banks.consentExpires', { date: shortDate(expiry, locale) })}</span>
                ) : null}
            </div>
        </div>
    );
}

interface StatusActionProps {
    readonly connection: ConnectionView;
    readonly bankLabel: string;
    readonly expiringSoon: boolean;
    readonly actions: ConnectionRowActions;
}

function ReauthorizeButton({
    connection,
    bankLabel,
    actions
}: {
    readonly connection: ConnectionView;
    readonly bankLabel: string;
    readonly actions: ConnectionRowActions;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const handleClick = (): void => {
        actions.onReauthorize(connection);
    };
    return (
        <Button
            variant="secondary"
            size="sm"
            loading={actions.reauthorizing}
            disabled={actions.reauthorizeDisabled && !actions.reauthorizing}
            onClick={handleClick}
        >
            {actions.reauthorizing ? t('banks.reauthorizing') : t('banks.reauthorize')} <span className="sr-only">{bankLabel}</span>
        </Button>
    );
}

function StatusActionButton({ connection, bankLabel, expiringSoon, actions }: StatusActionProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const helpKey: HelpKey | null = connectionHelpKey(connection.status, connection.statusReason);
    const action: HelpAction | null = helpKey === null ? null : helpAction(helpKey);
    const showReauthorize: boolean =
        canReauthorizeStatus(connection.status, connection.statusReason) ||
        (connection.status === CONNECTION_STATUS.active && expiringSoon);
    if (showReauthorize) {
        return <ReauthorizeButton connection={connection} bankLabel={bankLabel} actions={actions} />;
    }
    if (action?.kind === 'check') {
        const handleCheck = (): void => {
            actions.onCheck(connection.id);
        };
        return (
            <>
                <Button variant="secondary" size="sm" loading={actions.checking} onClick={handleCheck}>
                    {actions.checking ? t('banks.checkingStatus') : t('banks.checkStatus')} <span className="sr-only">{bankLabel}</span>
                </Button>
                <ReauthorizeButton connection={connection} bankLabel={bankLabel} actions={actions} />
            </>
        );
    }
    if (action?.kind === 'connect') {
        return (
            <Button variant="secondary" size="sm" onClick={actions.onConnectAgain}>
                {t('banks.connectAgain')} <span className="sr-only">{bankLabel}</span>
            </Button>
        );
    }
    return null;
}

interface RowActionsProps {
    readonly connection: ConnectionView;
    readonly now: Date;
    readonly bankLabel: string;
    readonly actions: ConnectionRowActions;
}

function RowActions({ connection, now, bankLabel, actions }: RowActionsProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { canEdit } = useRole();
    if (!canEdit) {
        return null;
    }
    const expiringSoon: boolean = connection.consentExpiresAt !== null && consentExpiresSoon(connection.consentExpiresAt, now);
    const handleSync = (): void => {
        actions.onSync(connection.id);
    };
    const handleRemove = (): void => {
        actions.onRemove(connection);
    };
    return (
        <div className="flex flex-wrap gap-2">
            <StatusActionButton connection={connection} bankLabel={bankLabel} expiringSoon={expiringSoon} actions={actions} />
            {canSyncStatus(connection.status) ? (
                <Button variant="secondary" size="sm" disabled={connection.syncing || actions.syncPending} onClick={handleSync}>
                    <RefreshCw className="size-3.5" aria-hidden="true" />
                    {t('banks.syncOne')} <span className="sr-only">{bankLabel}</span>
                </Button>
            ) : null}
            <Button variant="ghost" size="sm" onClick={handleRemove}>
                {t('banks.remove')} <span className="sr-only">{bankLabel}</span>
            </Button>
        </div>
    );
}

export function ConnectionRow({ connection, now, highlighted, duplicateBank = false, actions }: ConnectionRowProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const itemRef: RefObject<HTMLLIElement | null> = useRef<HTMLLIElement | null>(null);
    const helpKey: HelpKey | null = connectionHelpKey(connection.status, connection.statusReason);
    const bankLabel: string = accessibleBankName(connection, t('banks.unknownBank'), duplicateBank);

    useEffect((): void => {
        if (highlighted) {
            itemRef.current?.focus();
        }
    }, [highlighted]);

    return (
        <li
            ref={itemRef}
            tabIndex={highlighted ? -1 : undefined}
            className={cn(
                'flex flex-col gap-2 rounded-card border border-border p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent',
                highlighted && 'border-accent ring-2 ring-accent/20'
            )}
            aria-busy={connection.syncing}
        >
            <RowHeader connection={connection} now={now} />
            {connection.lastRun?.status === 'failed' ? <p className="text-sm text-caution">{t('banks.lastRunFailed')}</p> : null}
            {helpKey === null ? null : <p className="text-sm text-content-muted">{t(helpKey)}</p>}
            <RowActions connection={connection} now={now} bankLabel={bankLabel} actions={actions} />
        </li>
    );
}
