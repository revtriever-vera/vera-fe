import type { ReactElement } from 'react';
import { CircleAlert, CircleCheck, Clock, Loader2, RefreshCw, X } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { ConnectionView } from '../../types';
import { classifyConnectionPhase, type ConnectionPhase } from '../lib/bank-return-state';

export interface ConnectionProgressBannerProps {
    readonly connection: ConnectionView;
    readonly stalled?: boolean;
    readonly syncPending?: boolean;
    readonly onSync?: (id: string) => void;
    readonly onDismiss: () => void;
}

type BannerIconKind = 'loading' | 'ready' | 'stalled' | 'failed';

interface BannerCopy {
    readonly title: string;
    readonly detail: string;
    readonly icon: BannerIconKind;
    readonly canSync: boolean;
}

function bannerCopyOf(
    t: UseTranslationResponse<'spendingConnections', undefined>['t'],
    connection: ConnectionView,
    stalled: boolean
): BannerCopy | null {
    const bank: string = connection.connectorName ?? t('banks.unknownBank');
    const phase: ConnectionPhase = classifyConnectionPhase(connection);
    if (phase === 'awaiting') {
        const detailKey: 'banks.progress.awaitingStalledDetail' | 'banks.progress.awaitingDetail' = stalled
            ? 'banks.progress.awaitingStalledDetail'
            : 'banks.progress.awaitingDetail';
        return {
            title: t('banks.progress.awaitingTitle', { bank }),
            detail: t(detailKey),
            icon: stalled ? 'stalled' : 'loading',
            canSync: false
        };
    }
    if (phase === 'syncing') {
        const detailKey: 'banks.stalled' | 'banks.progress.syncingDetail' = stalled ? 'banks.stalled' : 'banks.progress.syncingDetail';
        return {
            title: t('banks.progress.syncingTitle', { bank }),
            detail: t(detailKey),
            icon: stalled ? 'stalled' : 'loading',
            canSync: false
        };
    }
    if (phase === 'sync_failed') {
        return {
            title: t('bankReturn.syncFailedTitle', { bank }),
            detail: t('banks.progress.syncFailedDetail'),
            icon: 'failed',
            canSync: true
        };
    }
    if (phase === 'ready') {
        return { title: t('banks.progress.readyTitle', { bank }), detail: t('banks.progress.readyDetail'), icon: 'ready', canSync: false };
    }
    return null;
}

function BannerIcon({ kind }: { readonly kind: BannerIconKind }): ReactElement {
    if (kind === 'loading') {
        return <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-accent-strong" aria-hidden="true" />;
    }
    if (kind === 'ready') {
        return <CircleCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />;
    }
    if (kind === 'failed') {
        return <CircleAlert className="mt-0.5 size-4 shrink-0 text-caution" aria-hidden="true" />;
    }
    return <Clock className="mt-0.5 size-4 shrink-0 text-accent-strong" aria-hidden="true" />;
}

function BannerContent({
    copy,
    connectionId,
    syncPending,
    onSync
}: {
    readonly copy: BannerCopy;
    readonly connectionId: string;
    readonly syncPending: boolean;
    readonly onSync: ((id: string) => void) | undefined;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <div className="flex items-start gap-2.5">
            <BannerIcon kind={copy.icon} />
            <div className="flex flex-col items-start gap-1">
                <span className="font-medium text-content">{copy.title}</span>
                <span className="text-content-muted">{copy.detail}</span>
                {copy.canSync && onSync !== undefined ? (
                    <Button
                        type="button"
                        variant="secondary"
                        size="sm"
                        loading={syncPending}
                        onClick={(): void => {
                            onSync(connectionId);
                        }}
                    >
                        <RefreshCw className="size-3.5" aria-hidden="true" />
                        {t('banks.syncOne')}
                    </Button>
                ) : null}
            </div>
        </div>
    );
}

export function ConnectionProgressBanner(props: ConnectionProgressBannerProps): ReactElement | null {
    const { connection, stalled = false, syncPending = false, onSync, onDismiss } = props;
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const copy: BannerCopy | null = bannerCopyOf(t, connection, stalled);
    if (copy === null) {
        return null;
    }
    return (
        <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-card border border-accent/30 bg-accent/10 p-3 text-sm text-content"
        >
            <BannerContent copy={copy} connectionId={connection.id} syncPending={syncPending} onSync={onSync} />
            <button
                type="button"
                aria-label={t('banks.progress.dismiss')}
                onClick={onDismiss}
                className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
            >
                <X className="size-4" aria-hidden="true" />
            </button>
        </div>
    );
}
