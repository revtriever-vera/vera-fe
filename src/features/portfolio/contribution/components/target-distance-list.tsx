import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { ClassName } from '../../components/class-name';
import { formatPpBps, formatShareBps, formatTargetBps } from '../../lib/format-bps';
import type { HolderParam } from '../../lib/holder-filter';
import { useHolderParam } from '../../lib/use-holder-param';
import { Gauge } from '../../overview/components/gauge';
import type { TargetDistance, TargetDistanceRow } from '../lib/target-distance';

export interface TargetDistanceListProps {
    readonly rows: readonly TargetDistanceRow[];
    readonly currency: string;
}

function useDistanceText(distance: TargetDistance, currency: string): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    if (distance.deviationBps === 0) {
        return t('myTargets.onTarget');
    }
    const values: { readonly amount: string; readonly pp: string } = {
        amount: formatCurrency(Math.abs(distance.gapMinor), currency, locale),
        pp: formatPpBps(distance.deviationBps, locale)
    };
    return distance.deviationBps > 0 ? t('myTargets.above', values) : t('myTargets.below', values);
}

interface TargetDistanceItemProps {
    readonly row: TargetDistanceRow;
    readonly currency: string;
}

function DistanceBar({ row, distance, currency }: TargetDistanceItemProps & { readonly distance: TargetDistance }): ReactElement {
    const text: string = useDistanceText(distance, currency);
    return (
        <>
            <Gauge shareBps={distance.shareBps} targetBps={row.targetBps} colorKey={row.colorKey} />
            <span className="numeric text-sm font-medium text-content">{text}</span>
        </>
    );
}

function useSharesText(row: TargetDistanceRow): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const target: string = formatTargetBps(row.targetBps, locale);
    return row.distance === null
        ? t('myTargets.targetOnly', { target })
        : t('myTargets.shares', { actual: formatShareBps(row.distance.shareBps, locale), target });
}

function TargetDistanceItem({ row, currency }: TargetDistanceItemProps): ReactElement {
    const holder: HolderParam = useHolderParam();
    const shares: string = useSharesText(row);
    return (
        <li>
            <Link
                to="/portfolio/classes/$classId"
                params={{ classId: row.classId }}
                search={{ holder }}
                className="flex flex-col gap-1.5 rounded-control px-2 py-2.5 hover:bg-surface-muted"
            >
                <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                    <span className="flex min-w-0 items-center gap-0.5">
                        <ClassName systemKey={row.systemKey} name={row.name} className="min-w-0 truncate text-sm font-semibold" />
                        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-content-subtle" />
                    </span>
                    <span className="numeric text-xs text-content-muted">{shares}</span>
                </span>
                {row.distance === null ? null : <DistanceBar row={row} distance={row.distance} currency={currency} />}
            </Link>
        </li>
    );
}

export function TargetDistanceList({ rows, currency }: TargetDistanceListProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    if (rows.length === 0) {
        return <p className="text-sm text-content-muted">{t('myTargets.noTargets')}</p>;
    }
    return (
        <ul aria-label={t('myTargets.listLabel')} className="-mx-2 flex flex-col gap-1">
            {rows.map((row: TargetDistanceRow): ReactElement => (
                <TargetDistanceItem key={row.classId} row={row} currency={currency} />
            ))}
        </ul>
    );
}
