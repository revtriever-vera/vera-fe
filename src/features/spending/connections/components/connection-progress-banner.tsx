import type { ReactElement } from 'react';
import { CircleCheck, Loader2, X } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { ConnectionView } from '../../types';
import { CONNECTION_STATUS } from '../types';

export interface ConnectionProgressBannerProps {
    readonly connection: ConnectionView;
    readonly onDismiss: () => void;
}

interface BannerCopy {
    readonly title: string;
    readonly detail: string;
    readonly loading: boolean;
}

function bannerCopyOf(t: UseTranslationResponse<'spendingConnections', undefined>['t'], connection: ConnectionView): BannerCopy | null {
    const bank: string = connection.connectorName ?? t('banks.unknownBank');
    if (connection.status === CONNECTION_STATUS.awaitingAuthorization) {
        return {
            title: t('banks.progress.awaitingTitle', { bank }),
            detail: t('banks.progress.awaitingDetail'),
            loading: true
        };
    }
    if (connection.status === CONNECTION_STATUS.active && connection.syncing) {
        return {
            title: t('banks.progress.syncingTitle', { bank }),
            detail: t('banks.progress.syncingDetail'),
            loading: true
        };
    }
    if (connection.status === CONNECTION_STATUS.active) {
        return {
            title: t('banks.progress.readyTitle', { bank }),
            detail: t('banks.progress.readyDetail'),
            loading: false
        };
    }
    return null;
}

export function ConnectionProgressBanner({ connection, onDismiss }: ConnectionProgressBannerProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const copy: BannerCopy | null = bannerCopyOf(t, connection);
    if (copy === null) {
        return null;
    }
    return (
        <div
            role="status"
            aria-live="polite"
            className="flex items-start justify-between gap-3 rounded-card border border-accent/30 bg-accent/10 p-3 text-sm text-content"
        >
            <div className="flex items-start gap-2.5">
                {copy.loading ? (
                    <Loader2 className="mt-0.5 size-4 shrink-0 animate-spin text-accent-strong" aria-hidden="true" />
                ) : (
                    <CircleCheck className="mt-0.5 size-4 shrink-0 text-positive" aria-hidden="true" />
                )}
                <div className="flex flex-col gap-0.5">
                    <span className="font-medium text-content">{copy.title}</span>
                    <span className="text-content-muted">{copy.detail}</span>
                </div>
            </div>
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
