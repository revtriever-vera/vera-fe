import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { useNetWorth } from '../api/use-net-worth.query';
import type { NetWorthItem, NetWorthOverview } from '../types';

export interface NetWorthLineProps {
    readonly holder?: string;
}

function LineLink({ label, ariaLabel }: { readonly label: string; readonly ariaLabel: string }): ReactElement {
    return (
        <Link
            to="/net-worth"
            aria-label={ariaLabel}
            className="inline-flex min-h-6 items-center gap-0.5 font-semibold text-accent-strong underline-offset-4 hover:underline"
        >
            {label}
            <ChevronRight aria-hidden="true" className="size-4" />
        </Link>
    );
}

function hasActiveItems(overview: NetWorthOverview): boolean {
    return overview.items.some((item: NetWorthItem): boolean => item.endedOn === null);
}

export function NetWorthLine({ holder }: NetWorthLineProps): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    const netWorth: UseQueryResult<NetWorthOverview> = useNetWorth(holder);
    if (netWorth.data === undefined) {
        return null;
    }
    if (!hasActiveItems(netWorth.data)) {
        return (
            <p className="flex flex-wrap items-center gap-x-2 text-sm text-content-muted">
                {t('overviewLine.invite')}
                {canEdit ? (
                    <LineLink label={t('overviewLine.inform')} ariaLabel={t('overviewLine.informLabel')} />
                ) : (
                    <LineLink label={t('overviewLine.view')} ariaLabel={t('overviewLine.viewLabel')} />
                )}
            </p>
        );
    }
    return (
        <p className="flex flex-wrap items-center gap-x-2 text-sm text-content-muted">
            <span className="numeric font-semibold text-content">
                {t('overviewLine.net', { value: formatCurrency(netWorth.data.netMinor, netWorth.data.baseCurrency, locale) })}
            </span>
            <LineLink label={t('overviewLine.view')} ariaLabel={t('overviewLine.viewLabel')} />
        </p>
    );
}
