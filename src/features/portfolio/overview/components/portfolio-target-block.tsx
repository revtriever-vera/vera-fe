import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Link } from '@tanstack/react-router';
import { Plus, Wallet } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button, buttonVariants } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useHoldings } from '../../api/use-holdings.query';
import { useOverview } from '../../api/use-overview.query';
import {
    CoinGeckoAttribution,
    COINGECKO_SOURCE,
    FIXED_SOURCE_KEYS,
    quoteLineKeys,
    type FixedSourceKey,
    type QuoteLineKey
} from '../../components/data-sources-note';
import { HolderEmpty } from '../../components/holder-empty';
import type { HolderParam } from '../../lib/holder-filter';
import { useHolderParam } from '../../lib/use-holder-param';
import { valuedSources } from '../../lib/value-source';
import type { HoldingView, Overview } from '../../types';
import { OverviewAlerts } from './overview-alerts';
import { PortfolioTargetCard } from './portfolio-target-card';

type SourceKey = QuoteLineKey | FixedSourceKey;

function BlockEmpty({ holder }: { readonly holder: HolderParam }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { canEdit } = useRole();
    if (holder !== undefined) {
        return <HolderEmpty holder={holder} />;
    }
    if (!canEdit) {
        return (
            <EmptyState icon={<Wallet className="size-6" />} title={t('empty.viewerTitle')} description={t('empty.viewerDescription')} />
        );
    }
    return (
        <EmptyState
            icon={<Wallet className="size-6" />}
            title={t('empty.title')}
            description={t('empty.description')}
            action={
                <Link to="/portfolio/get-started" className={buttonVariants()}>
                    <Plus aria-hidden="true" className="size-4" />
                    {t('empty.action')}
                </Link>
            }
        />
    );
}

function BlockFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    );
}

function useBlockInfo(holder: HolderParam): { readonly info: string; readonly coingecko: boolean } {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const { t: tp }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const holdings: readonly HoldingView[] = useHoldings(holder).data?.data ?? [];
    const sources: ReadonlySet<string> = valuedSources(holdings);
    const keys: readonly SourceKey[] = [...quoteLineKeys(sources), ...FIXED_SOURCE_KEYS];
    const lines: readonly string[] = keys.map((key: SourceKey): string => tp(key));
    return { info: [t('block.info'), t('block.sources'), ...lines].join(' '), coingecko: sources.has(COINGECKO_SOURCE) };
}

function BlockContent({ overview, holder }: { readonly overview: Overview; readonly holder: HolderParam }): ReactElement {
    const { info, coingecko } = useBlockInfo(holder);
    return (
        <PortfolioTargetCard
            overview={overview}
            info={info}
            footer={coingecko ? <CoinGeckoAttribution className="self-start text-xs" /> : null}
        />
    );
}

function BlockBody(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const holder: HolderParam = useHolderParam();
    const overview: UseQueryResult<Overview> = useOverview(holder);
    if (overview.data !== undefined) {
        return overview.data.empty ? <BlockEmpty holder={holder} /> : <BlockContent overview={overview.data} holder={holder} />;
    }
    if (overview.error !== null) {
        return <BlockFailure error={overview.error} onRetry={(): void => void overview.refetch()} />;
    }
    return (
        <Loading label={t('loading')}>
            <Skeleton className="h-72 w-full" />
        </Loading>
    );
}

export function PortfolioTargetBlock(): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-3">
            <OverviewAlerts />
            <BlockBody />
        </div>
    );
}
