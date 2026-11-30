import { useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useEvolution } from '../api/use-evolution.query';
import { ClassAreaChart } from '../components/class-area-chart';
import { ClassRanking } from '../components/class-ranking';
import { EvolutionBuilding, EvolutionEmpty } from '../components/evolution-states';
import { EvolutionSummary } from '../components/evolution-summary';
import { FlowsChart } from '../components/flows-chart';
import { HistoryQualityNote } from '../components/history-quality-note';
import { NetWorthChart } from '../components/net-worth-chart';
import { RangeSelect } from '../components/range-select';
import { rangeFromMonth } from '../lib/evolution-range';
import { classSeries, type ClassSeries } from '../lib/evolution-series';
import { clampIndex, edgesEstimated, historyQuality } from '../lib/evolution-view-model';
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { DEFAULT_RANGE, EVOLUTION_STATUS, type Evolution, type EvolutionPeriod, type EvolutionRange } from '../types';

export interface EvolutionPageProps {
    readonly range?: EvolutionRange;
}

function EvolutionHeader({ range }: { readonly range: EvolutionRange }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
                <h2 className="text-xl font-extrabold">{t('title')}</h2>
                <p className="text-sm text-content-muted">{t('subtitle')}</p>
            </div>
            <RangeSelect value={range} />
        </div>
    );
}

function EvolutionFailure({ query }: { readonly query: UseQueryResult<Evolution> }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    if (query.error === null) {
        return (
            <Loading label={t('loading')} className="flex flex-col gap-section">
                <Skeleton className="h-64 w-full" />
                <Skeleton className="h-64 w-full" />
            </Loading>
        );
    }
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={query.error} title={t('loadError')} />
            <Button variant="secondary" onClick={(): void => void query.refetch()}>
                {t('retry')}
            </Button>
        </div>
    );
}

interface ChartsProps {
    readonly evolution: Evolution;
    readonly period: EvolutionPeriod;
    readonly format: EvolutionFormat;
}

function EvolutionCharts({ evolution, period, format }: ChartsProps): ReactElement {
    const [chosen, setChosen] = useState<number | null>(null);
    const series: readonly ClassSeries[] = classSeries(evolution);
    const selected: number = clampIndex(chosen, evolution.points.length);
    const shared: { selected: number; onSelect: (index: number) => void; format: EvolutionFormat } = {
        selected,
        onSelect: setChosen,
        format
    };
    return (
        <div className="flex flex-col gap-section">
            <EvolutionSummary period={period} estimated={edgesEstimated(evolution.points)} format={format} />
            <NetWorthChart points={evolution.points} {...shared} />
            <ClassAreaChart points={evolution.points} series={series} {...shared} />
            {evolution.points.length > 1 ? <FlowsChart points={evolution.points} period={period} series={series} {...shared} /> : null}
            <ClassRanking ranking={evolution.ranking} series={series} estimated={edgesEstimated(evolution.points)} format={format} />
            <HistoryQualityNote quality={historyQuality(evolution.points)} />
        </div>
    );
}

function EvolutionBody({ evolution }: { readonly evolution: Evolution }): ReactElement {
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    if (evolution.status === EVOLUTION_STATUS.building) {
        return <EvolutionBuilding firstContribution={evolution.firstContribution} format={format} />;
    }
    if (evolution.status === EVOLUTION_STATUS.empty || evolution.period === null || evolution.points.length === 0) {
        return <EvolutionEmpty />;
    }
    return <EvolutionCharts key={evolution.period.fromDate} evolution={evolution} period={evolution.period} format={format} />;
}

export function EvolutionPage({ range = DEFAULT_RANGE }: EvolutionPageProps): ReactElement {
    const query: UseQueryResult<Evolution> = useEvolution(rangeFromMonth(range, new Date()));
    return (
        <section className="flex flex-col gap-section">
            <EvolutionHeader range={range} />
            {query.data === undefined ? <EvolutionFailure query={query} /> : <EvolutionBody evolution={query.data} />}
        </section>
    );
}
