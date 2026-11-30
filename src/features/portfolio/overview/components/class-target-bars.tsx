import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { RichBalloon } from '@/shared/ui/tooltip';
import { formatShareBps } from '../../lib/format-bps';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { CLASS_BAR_COLORS } from '../lib/class-bar-color';
import type { ClassRow } from '../lib/overview-view-model';
import { percentStyle } from '../lib/percent-style';
import { ClassSegmentTooltip } from './class-segment-tooltip';

export interface ClassTargetBarsProps {
    readonly rows: readonly ClassRow[];
    readonly currency: string;
    readonly hasTargets: boolean;
}

const HEADROOM: number = 1.1;
const MIN_SCALE_BPS: number = 100;
const PERCENT: number = 100;

function scaleOf(rows: readonly ClassRow[]): number {
    const largest: number = rows.reduce((max: number, row: ClassRow): number => Math.max(max, row.shareBps, row.targetBps), MIN_SCALE_BPS);
    return largest * HEADROOM;
}

function PlainTip({ row, currency }: { readonly row: ClassRow; readonly currency: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    return (
        <div className="flex flex-col gap-0.5">
            <span className="font-semibold">{label(row.systemKey, row.name)}</span>
            <span>
                {t('tooltip.actual', {
                    share: formatShareBps(row.shareBps, locale),
                    value: formatCurrency(row.valueMinor, currency, locale)
                })}
            </span>
            <span className="text-content-muted">{t('block.noTarget')}</span>
        </div>
    );
}

interface BarRowProps {
    readonly row: ClassRow;
    readonly currency: string;
    readonly scale: number;
    readonly hasTargets: boolean;
}

function Track({ row, scale, hasTargets }: Omit<BarRowProps, 'currency'>): ReactElement {
    return (
        <span aria-hidden="true" className="relative block h-1.5 w-full rounded-full bg-surface-muted">
            <span
                className={cn('absolute inset-y-0 left-0 rounded-full', CLASS_BAR_COLORS[row.colorKey])}
                style={{ width: percentStyle((row.shareBps / scale) * PERCENT) }}
            />
            {hasTargets ? (
                <span
                    className="absolute -inset-y-1 w-0.5 rounded-full bg-content"
                    style={{ left: `calc(${percentStyle((row.targetBps / scale) * PERCENT)} - 1px)` }}
                />
            ) : null}
        </span>
    );
}

function BarRow({ row, currency, scale, hasTargets }: BarRowProps): ReactElement {
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    const tip: ReactElement = hasTargets ? (
        <ClassSegmentTooltip row={row} emphasis="actual" currency={currency} />
    ) : (
        <PlainTip row={row} currency={currency} />
    );
    return (
        <li>
            <RichBalloon content={tip}>
                <button
                    type="button"
                    className="flex w-full cursor-help flex-col gap-1.5 rounded-control px-2 py-1.5 text-start hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                >
                    <span className="flex items-baseline justify-between gap-3 text-xs">
                        <span className="min-w-0 truncate text-content">{label(row.systemKey, row.name)}</span>
                        <span className="numeric shrink-0 text-content-muted">{formatShareBps(row.shareBps, locale)}</span>
                    </span>
                    <Track row={row} scale={scale} hasTargets={hasTargets} />
                </button>
            </RichBalloon>
        </li>
    );
}

export function sortByDistance(rows: readonly ClassRow[]): readonly ClassRow[] {
    return rows
        .filter((row: ClassRow): boolean => !row.dimmed)
        .sort((a: ClassRow, b: ClassRow): number => Math.abs(b.deviationBps) - Math.abs(a.deviationBps));
}

export function ClassTargetBars({ rows, currency, hasTargets }: ClassTargetBarsProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const scale: number = scaleOf(rows);
    return (
        <ul aria-label={t('block.barsLabel')} className="-mx-2 flex flex-col">
            {rows.map((row: ClassRow): ReactElement => (
                <BarRow key={row.classId} row={row} currency={currency} scale={scale} hasTargets={hasTargets} />
            ))}
        </ul>
    );
}
