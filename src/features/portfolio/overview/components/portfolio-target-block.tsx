import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useHoldings } from '../../api/use-holdings.query';
import { useOverview } from '../../api/use-overview.query';
import { usePortfolioSettings } from '../../api/use-portfolio-settings.query';
import {
    CoinGeckoAttribution,
    COINGECKO_SOURCE,
    FIXED_SOURCE_KEYS,
    quoteLineKeys,
    type FixedSourceKey,
    type QuoteLineKey
} from '../../components/data-sources-note';
import { formatShareBps } from '../../lib/format-bps';
import type { HolderParam } from '../../lib/holder-filter';
import { useHolderParam } from '../../lib/use-holder-param';
import { valuedSources } from '../../lib/value-source';
import type { HoldingView, Overview } from '../../types';
import { OverviewAlerts } from './overview-alerts';
import { PortfolioTargetCard } from './portfolio-target-card';

type SourceKey = QuoteLineKey | FixedSourceKey;

function useTotals(overview: Overview): readonly string[] {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { t: ta }: UseTranslationResponse<'portfolioAssets', undefined> = useTranslation('portfolioAssets');
    const locale: SupportedLocale = useLocale();
    const money = (minor: number): string => formatCurrency(minor, overview.baseCurrency, locale);
    const totals: string = t('block.totals', {
        total: money(overview.totalMinor),
        exposure: formatShareBps(overview.dollarExposure.shareBps, locale)
    });
    const manual: number = overview.quality.manualValueMinor;
    return manual > 0 ? [totals, ta('manualPrice.includes', { amount: money(manual) })] : [totals];
}

function useBlockInfo(overview: Overview, holder: HolderParam, suggested: boolean): { readonly info: string; readonly coingecko: boolean } {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { t: tp }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const totals: readonly string[] = useTotals(overview);
    const holdings: readonly HoldingView[] = useHoldings(holder).data?.data ?? [];
    const sources: ReadonlySet<string> = valuedSources(holdings);
    const keys: readonly SourceKey[] = [...quoteLineKeys(sources), ...FIXED_SOURCE_KEYS];
    const lines: readonly string[] = keys.map((key: SourceKey): string => tp(key));
    const about: string = suggested ? t('block.infoSuggested') : t('block.info');
    return { info: [...totals, about, t('block.sources'), ...lines].join(' '), coingecko: sources.has(COINGECKO_SOURCE) };
}

function BlockContent({ overview, holder }: { readonly overview: Overview; readonly holder: HolderParam }): ReactElement {
    const suggested: boolean = usePortfolioSettings().data?.targetsDefined === false;
    const { info, coingecko } = useBlockInfo(overview, holder, suggested);
    return (
        <PortfolioTargetCard
            overview={overview}
            info={info}
            suggested={suggested}
            footer={coingecko ? <CoinGeckoAttribution className="self-start text-xs" /> : null}
        />
    );
}

function BlockBody(): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const holder: HolderParam = useHolderParam();
    const overview: UseQueryResult<Overview> = useOverview(holder);
    if (overview.data !== undefined) {
        return overview.data.empty ? null : <BlockContent overview={overview.data} holder={holder} />;
    }
    if (overview.error !== null) {
        return null;
    }
    return (
        <Loading label={t('loading')}>
            <Skeleton className="h-56 w-full" />
        </Loading>
    );
}

export function PortfolioTargetBlock(): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-3 empty:hidden lg:flex-1">
            <OverviewAlerts />
            <BlockBody />
        </div>
    );
}
