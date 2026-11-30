import { useRole } from '@/app/providers/use-role';
import type { ReactElement, ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { Plus, Wallet } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button, buttonVariants } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { InfoHint } from '@/shared/ui/info-hint';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { ChangesPreview } from '../../changes/components/changes-preview';
import { GoalsOverviewCard } from '../../goals/components/goals-overview-card';
import { useHoldings } from '../../api/use-holdings.query';
import { useOverview } from '../../api/use-overview.query';
import { BaseCurrencySwitch } from '../../components/base-currency-switch';
import { DataSourcesNote } from '../../components/data-sources-note';
import { HolderEmpty } from '../../components/holder-empty';
import { HolderFilter } from '../../components/holder-filter';
import type { HolderParam } from '../../lib/holder-filter';
import { useHolderParam } from '../../lib/use-holder-param';
import { valuedSources } from '../../lib/value-source';
import type { HoldingView, Overview } from '../../types';
import { ActualVsTargetCard } from '../components/actual-vs-target-card';
import { ClassCardList } from '../components/class-card-list';
import { ClassTable } from '../components/class-table';
import { OverviewAlerts } from '../components/overview-alerts';
import { QualityNotice } from '../components/quality-notice';
import { TotalCard } from '../components/total-card';
import { buildOverviewViewModel, type OverviewViewModel } from '../lib/overview-view-model';

const BPS_PER_POINT: number = 100;

function OverviewHeader(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    return (
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
                <h2 className="text-xl font-extrabold">{t('title')}</h2>
                <p className="text-sm text-content-muted">{t('subtitle')}</p>
            </div>
            <div className="flex min-w-0 max-w-full flex-wrap items-center gap-2">
                <HolderFilter />
                <BaseCurrencySwitch />
            </div>
        </div>
    );
}

function OverviewLoading(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    return (
        <Loading label={t('loading')} className="flex flex-col gap-section">
            <div className="grid gap-section lg:grid-cols-2">
                <Skeleton className="h-52 w-full" />
                <Skeleton className="h-52 w-full" />
            </div>
            <Skeleton className="h-80 w-full" />
        </Loading>
    );
}

function OverviewFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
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

function OverviewEmpty({ holder }: { readonly holder: HolderParam }): ReactElement {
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

function DistributionCard({ model, overview }: { readonly model: OverviewViewModel; readonly overview: Overview }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioOverview', undefined> = useTranslation('portfolioOverview');
    const locale: SupportedLocale = useLocale();
    const tolerance: string = new Intl.NumberFormat(locale, { maximumFractionDigits: 1 }).format(overview.toleranceBps / BPS_PER_POINT);
    return (
        <section className="flex flex-col gap-3">
            <div>
                <div className="flex items-center gap-1.5">
                    <h3 className="text-base font-semibold">{t('table.title')}</h3>
                    <InfoHint title={t('table.title')} text={t('table.info')} />
                </div>
                <p className="text-sm text-content-muted">{t('table.hint', { tolerance })}</p>
            </div>
            <div className="hidden sm:block">
                <ClassTable rows={model.rows} currency={overview.baseCurrency} />
            </div>
            <div className="sm:hidden">
                <ClassCardList rows={model.rows} />
            </div>
        </section>
    );
}

interface OverviewSlots {
    readonly topSlot: ReactNode;
    readonly summarySlot: ReactNode;
    readonly netWorthSlot: ReactNode;
}

function OverviewContent({ overview, topSlot, summarySlot, netWorthSlot }: OverviewSlots & { readonly overview: Overview }): ReactElement {
    const model: OverviewViewModel = buildOverviewViewModel(overview);
    return (
        <div className="flex flex-col gap-section">
            {topSlot}
            <div className="grid items-start gap-section lg:grid-cols-2">
                <TotalCard overview={overview} callout={model.callout} netWorthSlot={netWorthSlot} />
                <ActualVsTargetCard model={model} currency={overview.baseCurrency} />
            </div>
            {summarySlot}
            <ChangesPreview />
            <GoalsOverviewCard />
            <QualityNotice quality={overview.quality} />
            <DistributionCard model={model} overview={overview} />
        </div>
    );
}

function OverviewBody({ topSlot, summarySlot, netWorthSlot }: OverviewSlots): ReactElement {
    const holder: HolderParam = useHolderParam();
    const overview: UseQueryResult<Overview> = useOverview(holder);
    if (overview.data !== undefined) {
        return overview.data.empty ? (
            <OverviewEmpty holder={holder} />
        ) : (
            <OverviewContent overview={overview.data} topSlot={topSlot} summarySlot={summarySlot} netWorthSlot={netWorthSlot} />
        );
    }
    if (overview.error !== null) {
        return (
            <OverviewFailure
                error={overview.error}
                onRetry={(): void => {
                    void overview.refetch();
                }}
            />
        );
    }
    return <OverviewLoading />;
}

function OverviewSources(): ReactElement {
    const holdings: readonly HoldingView[] = useHoldings(useHolderParam()).data?.data ?? [];
    return <DataSourcesNote sources={valuedSources(holdings)} />;
}

export interface OverviewPageProps {
    readonly topSlot?: ReactNode;
    readonly summarySlot?: ReactNode;
    readonly netWorthSlot?: ReactNode;
}

export function OverviewPage({ topSlot = null, summarySlot = null, netWorthSlot = null }: OverviewPageProps): ReactElement {
    return (
        <section className="flex flex-col gap-section">
            <OverviewHeader />
            <OverviewAlerts />
            <OverviewBody topSlot={topSlot} summarySlot={summarySlot} netWorthSlot={netWorthSlot} />
            <OverviewSources />
        </section>
    );
}
