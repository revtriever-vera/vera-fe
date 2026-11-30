import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { ClassName } from '../../components/class-name';
import { formatPpBps, formatShareBps, formatTargetBps } from '../../lib/format-bps';
import type { HolderParam } from '../../lib/holder-filter';
import { useHolderParam } from '../../lib/use-holder-param';
import type { ClassRow } from '../lib/overview-view-model';
import { Gauge } from './gauge';

export interface ClassTargetBarsProps {
    readonly rows: readonly ClassRow[];
    readonly currency: string;
    readonly highlightId: string | null;
}

interface BarItemProps {
    readonly row: ClassRow;
    readonly currency: string;
    readonly highlighted: boolean;
}

function useDistance(row: ClassRow, currency: string): string {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    if (row.deviationBps === 0) {
        return t('block.onTarget');
    }
    const values: { readonly pp: string; readonly amount: string } = {
        pp: formatPpBps(row.deviationBps, locale),
        amount: formatCurrency(Math.abs(row.gapMinor), currency, locale)
    };
    return row.deviationBps > 0 ? t('block.distanceAbove', values) : t('block.distanceBelow', values);
}

function BarItem({ row, currency, highlighted }: BarItemProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    const holder: HolderParam = useHolderParam();
    const distance: string = useDistance(row, currency);
    return (
        <li>
            <Link
                to="/portfolio/classes/$classId"
                params={{ classId: row.classId }}
                search={{ holder }}
                className={cn('flex flex-col gap-1.5 rounded-control px-2 py-2 hover:bg-surface-muted', highlighted && 'bg-accent-soft')}
            >
                <span className="flex flex-wrap items-center justify-between gap-x-3 gap-y-0.5">
                    <span className="flex min-w-0 items-center gap-0.5">
                        <ClassName systemKey={row.systemKey} name={row.name} className="min-w-0 truncate text-sm font-semibold" />
                        <ChevronRight aria-hidden="true" className="size-3.5 shrink-0 text-content-subtle" />
                    </span>
                    <span className="numeric text-xs text-content-muted">
                        {t('block.barShares', {
                            actual: formatShareBps(row.shareBps, locale),
                            target: formatTargetBps(row.targetBps, locale)
                        })}
                    </span>
                </span>
                <Gauge shareBps={row.shareBps} targetBps={row.targetBps} colorKey={row.colorKey} />
                <span className="numeric text-xs font-medium text-content">{distance}</span>
            </Link>
        </li>
    );
}

export function sortByDistance(rows: readonly ClassRow[]): readonly ClassRow[] {
    return rows
        .filter((row: ClassRow): boolean => !row.dimmed)
        .sort((a: ClassRow, b: ClassRow): number => Math.abs(b.deviationBps) - Math.abs(a.deviationBps));
}

export function ClassTargetBars({ rows, currency, highlightId }: ClassTargetBarsProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    return (
        <ul aria-label={t('block.barsLabel')} className="-mx-2 flex flex-col gap-1">
            {rows.map((row: ClassRow): ReactElement => (
                <BarItem key={row.classId} row={row} currency={currency} highlighted={row.classId === highlightId} />
            ))}
        </ul>
    );
}
