import { useId, type ReactElement, type ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { CompositionGroup, CompositionSlice, InvestmentsComposition } from '@/shared/lib/composition/composition.types';
import { formatCurrency } from '@/shared/lib/format/currency';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { DonutChart, type DonutChartText } from '@/shared/ui/donut-chart';
import { InfoHint } from '@/shared/ui/info-hint';
import { Money } from '@/shared/ui/money';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { ASSET_SLICE_COLORS, assetSlices, type AssetSlice } from '../lib/asset-slices';
import type { NetWorthOverview } from '../types';

export interface NetWorthCompositionProps {
    readonly overview: NetWorthOverview;
    readonly investments: InvestmentsComposition | null;
}

type NetWorthT = UseTranslationResponse<'netWorth', undefined>['t'];

const FALLBACK_COLOR: string = '--color-chart-unclassified';

function useChartText(): DonutChartText {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return {
        centerLabel: t('summary.centerLabel'),
        shareOfTotal: (share: string): string => t('summary.shareOfTotal', { share }),
        legendLabel: t('summary.legendLabel'),
        tableCaption: t('summary.tableCaption'),
        nameHeader: t('summary.nameHeader'),
        valueHeader: t('summary.valueHeader'),
        shareHeader: t('summary.shareHeader')
    };
}

function assetLabel(t: NetWorthT, slice: AssetSlice): string {
    return slice.kind === 'pension' ? t('summary.pension') : t(`kinds.${slice.kind}`);
}

function toSlice(t: NetWorthT, locale: SupportedLocale, slice: AssetSlice): CompositionSlice {
    return {
        key: `asset-${slice.kind}`,
        label: assetLabel(t, slice),
        valueMinor: slice.valueMinor,
        colorToken: ASSET_SLICE_COLORS[slice.kind],
        details: (
            <>
                <span>{t('summary.itemCount', { count: slice.count })}</span>
                <span>{t('summary.lastUpdated', { date: formatIsoDate(slice.lastValueDate, locale) })}</span>
            </>
        )
    };
}

function investmentsGroup(t: NetWorthT, overview: NetWorthOverview, part: InvestmentsComposition | null): CompositionGroup | null {
    if (part === null || part.loading || !overview.investments.included) {
        return null;
    }
    if (part.group !== null && part.currency === overview.baseCurrency) {
        return part.group;
    }
    if (overview.investments.valueMinor <= 0) {
        return null;
    }
    const label: string = t('summary.investments');
    return {
        key: 'investments',
        label,
        slices: [{ key: 'investments-total', label, valueMinor: overview.investments.valueMinor, colorToken: FALLBACK_COLOR }]
    };
}

function useGroups(overview: NetWorthOverview, part: InvestmentsComposition | null): readonly CompositionGroup[] {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    const assets: readonly CompositionSlice[] = assetSlices(overview.items).map((slice: AssetSlice): CompositionSlice =>
        toSlice(t, locale, slice)
    );
    const invested: CompositionGroup | null = investmentsGroup(t, overview, part);
    const groups: CompositionGroup[] = invested === null || invested.slices.length === 0 ? [] : [invested];
    return assets.length === 0 ? groups : [...groups, { key: 'assets', label: t('summary.assets'), slices: assets }];
}

function DebtsLine({ overview }: { readonly overview: NetWorthOverview }): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    if (overview.debtsMinor <= 0) {
        return null;
    }
    const money = (minor: number): string => formatCurrency(minor, overview.baseCurrency, locale);
    return (
        <p className="numeric text-xs text-content-muted">
            {t('summary.debtsLine', { debts: money(overview.debtsMinor), net: money(overview.netMinor) })}
        </p>
    );
}

function Chart({ overview, investments }: NetWorthCompositionProps): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const text: DonutChartText = useChartText();
    const groups: readonly CompositionGroup[] = useGroups(overview, investments);
    if (investments?.loading === true) {
        return (
            <Loading label={t('loading')}>
                <Skeleton className="h-44 w-full" />
            </Loading>
        );
    }
    if (groups.length === 0) {
        return <Money amountMinor={0} currency={overview.baseCurrency} className="text-3xl font-extrabold tracking-tight" />;
    }
    return <DonutChart groups={groups} currency={overview.baseCurrency} text={text} />;
}

function hasSomething(overview: NetWorthOverview): boolean {
    return overview.assetsMinor > 0 || (overview.investments.included && overview.investments.valueMinor > 0);
}

function Body({ overview, investments }: NetWorthCompositionProps): ReactNode {
    const empty: ReactNode = investments?.emptyState ?? null;
    if (!hasSomething(overview) && investments?.loading !== true && empty !== null) {
        return (
            <>
                {empty}
                <DebtsLine overview={overview} />
            </>
        );
    }
    return (
        <>
            <Chart overview={overview} investments={investments} />
            <DebtsLine overview={overview} />
            {investments?.footer ?? null}
        </>
    );
}

export function NetWorthComposition({ overview, investments }: NetWorthCompositionProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const labelId: string = useId();
    return (
        <section aria-labelledby={labelId} className="surface-card flex min-w-0 flex-1 flex-col gap-4 p-5">
            <div className="flex items-center gap-1.5">
                <h2 id={labelId} className="text-base font-semibold text-content">
                    {t('summary.title')}
                </h2>
                <InfoHint title={t('summary.title')} text={t('summary.info')} />
            </div>
            <Body overview={overview} investments={investments} />
            {overview.missingRate ? <p className="text-xs text-caution">{t('summary.missingRate')}</p> : null}
        </section>
    );
}
