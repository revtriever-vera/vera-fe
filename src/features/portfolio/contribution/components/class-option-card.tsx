import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { ClassTile } from '../../components/class-tile';
import { formatPpMagnitudeBps, formatShareBps, formatTargetBps } from '../../lib/format-bps';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { CLASS_BAR_COLORS } from '../../overview/lib/class-bar-color';
import { percentStyle } from '../../overview/lib/percent-style';
import { isAboveTarget, type ContributionRow } from '../lib/contribution-rows';

export interface ClassOptionCardProps {
    readonly row: ContributionRow;
    readonly scaleBps: number;
    readonly currency: string;
    readonly focused: boolean;
    readonly onChoose: (classId: string) => void;
}

const PERCENT: number = 100;

function DistanceBadge({ deviationBps }: { readonly deviationBps: number }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const pp: string = formatPpMagnitudeBps(deviationBps, locale);
    if (deviationBps < 0) {
        return <Badge tone="caution">{t('classes.below', { pp })}</Badge>;
    }
    return deviationBps > 0 ? (
        <Badge tone="neutral">{t('classes.above', { pp })}</Badge>
    ) : (
        <Badge tone="positive">{t('classes.onTarget')}</Badge>
    );
}

function ShareTrack({ row, scaleBps }: { readonly row: ContributionRow; readonly scaleBps: number }): ReactElement {
    return (
        <span aria-hidden="true" className="relative mt-1.5 block h-1 w-full max-w-48 rounded-full bg-border">
            <span
                className={cn(
                    'absolute inset-y-0 left-0 rounded-full',
                    CLASS_BAR_COLORS[row.colorKey],
                    isAboveTarget(row) ? 'opacity-50' : null
                )}
                style={{ width: percentStyle((row.shareBps / scaleBps) * PERCENT) }}
            />
            <span
                className="absolute -inset-y-1 w-0.5 rounded-full bg-content"
                style={{ left: `calc(${percentStyle((row.targetBps / scaleBps) * PERCENT)} - 1px)` }}
            />
        </span>
    );
}

function SuggestedAmount({ row, currency }: { readonly row: ContributionRow; readonly currency: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const amount: number | null = row.suggestedMinor;
    const shown: string = amount !== null && amount > 0 ? formatCurrency(amount, currency, locale) : '—';
    const spoken: string = amount === null ? t('classes.noAmount') : t('classes.suggested', { amount: shown });
    return (
        <>
            <b aria-hidden="true" className={cn('numeric text-base font-bold', isAboveTarget(row) ? 'text-content-muted' : 'text-content')}>
                {shown}
            </b>
            <span className="sr-only">{amount === 0 ? t('classes.nothing') : spoken}</span>
        </>
    );
}

function ClassSummary({ row, scaleBps }: { readonly row: ContributionRow; readonly scaleBps: number }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    return (
        <span className="flex min-w-0 flex-col gap-0.5">
            <b className={cn('truncate text-sm font-semibold', isAboveTarget(row) ? 'text-content-muted' : 'text-content')}>
                {label(row.systemKey, row.name)}
            </b>
            <span className="numeric text-xs text-content-muted">
                {t('classes.shares', { share: formatShareBps(row.shareBps, locale), target: formatTargetBps(row.targetBps, locale) })}
            </span>
            <ShareTrack row={row} scaleBps={scaleBps} />
        </span>
    );
}

export function ClassOptionCard({ row, scaleBps, currency, focused, onChoose }: ClassOptionCardProps): ReactElement {
    const above: boolean = isAboveTarget(row);
    return (
        <li>
            <button
                type="button"
                data-autofocus={focused ? true : undefined}
                onClick={(): void => {
                    onChoose(row.classId);
                }}
                className={cn(
                    'grid w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-card border p-3 text-start transition-colors hover:border-accent hover:bg-accent-soft focus-visible:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent',
                    above ? 'border-dashed border-border bg-surface-muted' : 'border-border bg-surface'
                )}
            >
                <span className={above ? 'opacity-55' : undefined}>
                    <ClassTile systemKey={row.systemKey} colorKey={row.colorKey} size="sm" />
                </span>
                <ClassSummary row={row} scaleBps={scaleBps} />
                <span className="flex flex-col items-end gap-1 text-end">
                    <SuggestedAmount row={row} currency={currency} />
                    <DistanceBadge deviationBps={row.deviationBps} />
                </span>
            </button>
        </li>
    );
}
