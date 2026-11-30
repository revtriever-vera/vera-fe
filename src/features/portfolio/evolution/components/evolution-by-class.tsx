import { useState, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useEvolution } from '../api/use-evolution.query';
import { rangeFromMonth } from '../lib/evolution-range';
import { classSeries, type ClassSeries } from '../lib/evolution-series';
import { clampIndex, historyQuality } from '../lib/evolution-view-model';
import { readySimulation, simulationOf } from '../lib/simulation';
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { EVOLUTION_STATUS, SIMULATION_STATUS, type Evolution, type EvolutionRange, type Simulation } from '../types';
import { ClassAreaChart } from './class-area-chart';
import { EvolutionBuilding, EvolutionEmpty } from './evolution-states';
import { HistoryQualityNote } from './history-quality-note';
import { SimulationChart } from './simulation-chart';

export interface EvolutionByClassProps {
    readonly range: EvolutionRange;
}

function Pending({ query }: { readonly query: UseQueryResult<Evolution> }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    if (query.error === null) {
        return (
            <Loading label={t('loading')}>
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

function Chart({ evolution }: { readonly evolution: Evolution }): ReactElement {
    const [chosen, setChosen] = useState<number | null>(null);
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    const series: readonly ClassSeries[] = classSeries(evolution);
    return (
        <div className="flex min-w-0 flex-col gap-3">
            <ClassAreaChart
                points={evolution.points}
                series={series}
                selected={clampIndex(chosen, evolution.points.length)}
                onSelect={setChosen}
                format={format}
            />
            <HistoryQualityNote quality={historyQuality(evolution.points)} />
            <SimulationWaiting evolution={evolution} />
        </div>
    );
}

function SimulationWaiting({ evolution }: { readonly evolution: Evolution }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    if (simulationOf(evolution)?.status !== SIMULATION_STATUS.building) {
        return null;
    }
    return <output className="block text-xs text-content-muted">{t('simulation.building')}</output>;
}

function Ready({ evolution }: { readonly evolution: Evolution }): ReactElement {
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    const simulation: Simulation | null = readySimulation(evolution);
    if (simulation !== null) {
        return <SimulationChart evolution={evolution} simulation={simulation} />;
    }
    if (evolution.status === EVOLUTION_STATUS.building) {
        return <EvolutionBuilding firstContribution={evolution.firstContribution} format={format} />;
    }
    if (evolution.status === EVOLUTION_STATUS.empty || evolution.period === null || evolution.points.length === 0) {
        return <EvolutionEmpty />;
    }
    return <Chart key={evolution.period.fromDate} evolution={evolution} />;
}

export function EvolutionByClass({ range }: EvolutionByClassProps): ReactElement {
    const query: UseQueryResult<Evolution> = useEvolution(rangeFromMonth(range, new Date()));
    if (query.data === undefined) {
        return <Pending query={query} />;
    }
    return <Ready evolution={query.data} />;
}
