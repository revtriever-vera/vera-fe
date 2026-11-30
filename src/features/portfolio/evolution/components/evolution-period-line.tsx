import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useEvolution } from '../api/use-evolution.query';
import { rangeFromMonth } from '../lib/evolution-range';
import { edgesEstimated } from '../lib/evolution-view-model';
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { EVOLUTION_STATUS, type Evolution, type EvolutionRange } from '../types';
import { EstimatedBadge } from './estimated-badge';
import { EvolutionBuilding } from './evolution-states';

export interface EvolutionPeriodLineProps {
    readonly range: EvolutionRange;
}

function readyEvolution(evolution: Evolution | undefined): evolution is Evolution & { readonly period: NonNullable<Evolution['period']> } {
    return (
        evolution !== undefined &&
        evolution.status !== EVOLUTION_STATUS.building &&
        evolution.status !== EVOLUTION_STATUS.empty &&
        evolution.period !== null &&
        evolution.points.length > 0
    );
}

function PeriodSentence({
    evolution
}: {
    readonly evolution: Evolution & { readonly period: NonNullable<Evolution['period']> };
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    return (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-pretty text-content-muted">
            <span>
                {t('periodLine', {
                    contribution: format.money(evolution.period.contributionMinor),
                    appreciation: format.money(evolution.period.appreciationMinor)
                })}
            </span>
            {edgesEstimated(evolution.points) ? <EstimatedBadge /> : null}
        </p>
    );
}

export function EvolutionPeriodLine({ range }: EvolutionPeriodLineProps): ReactElement | null {
    const query: UseQueryResult<Evolution> = useEvolution(rangeFromMonth(range, new Date()));
    if (!readyEvolution(query.data)) {
        return null;
    }
    return <PeriodSentence evolution={query.data} />;
}

function BuildingCard({ evolution }: { readonly evolution: Evolution }): ReactElement {
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    return <EvolutionBuilding firstContribution={evolution.firstContribution} format={format} />;
}

export function EvolutionPeriodSlot({ range }: EvolutionPeriodLineProps): ReactElement | null {
    const query: UseQueryResult<Evolution> = useEvolution(rangeFromMonth(range, new Date()));
    if (query.data?.status === EVOLUTION_STATUS.building) {
        return <BuildingCard evolution={query.data} />;
    }
    if (!readyEvolution(query.data)) {
        return null;
    }
    return <PeriodSentence evolution={query.data} />;
}
