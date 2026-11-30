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
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { EVOLUTION_STATUS, type Evolution, type EvolutionRange } from '../types';
import { ClassAreaChart } from './class-area-chart';
import { EvolutionBuilding, EvolutionEmpty } from './evolution-states';
import { EvolutionPeriodLine } from './evolution-period-line';
import { HistoryQualityNote } from './history-quality-note';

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

function Chart({ evolution, range }: { readonly evolution: Evolution; readonly range: EvolutionRange }): ReactElement {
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
            <EvolutionPeriodLine range={range} />
            <HistoryQualityNote quality={historyQuality(evolution.points)} />
        </div>
    );
}

function Ready({ evolution, range }: { readonly evolution: Evolution; readonly range: EvolutionRange }): ReactElement {
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    if (evolution.status === EVOLUTION_STATUS.building) {
        return <EvolutionBuilding firstContribution={evolution.firstContribution} format={format} />;
    }
    if (evolution.status === EVOLUTION_STATUS.empty || evolution.period === null || evolution.points.length === 0) {
        return <EvolutionEmpty />;
    }
    return <Chart key={evolution.period.fromDate} evolution={evolution} range={range} />;
}

export function EvolutionByClass({ range }: EvolutionByClassProps): ReactElement {
    const query: UseQueryResult<Evolution> = useEvolution(rangeFromMonth(range, new Date()));
    if (query.data === undefined) {
        return <Pending query={query} />;
    }
    return <Ready evolution={query.data} range={range} />;
}
