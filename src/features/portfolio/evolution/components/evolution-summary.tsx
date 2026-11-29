import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { EvolutionPeriod } from '../types';
import { EstimatedBadge } from './estimated-badge';

export interface EvolutionSummaryProps {
    readonly period: EvolutionPeriod;
    readonly estimated: boolean;
    readonly format: EvolutionFormat;
}

export function EvolutionSummary({ period, estimated, format }: EvolutionSummaryProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-base text-pretty text-content">
            <span>
                {t('summary', {
                    start: format.money(period.startMinor),
                    end: format.money(period.endMinor),
                    contribution: format.money(period.contributionMinor),
                    appreciation: format.money(period.appreciationMinor)
                })}
            </span>
            {estimated ? <EstimatedBadge /> : null}
        </p>
    );
}
