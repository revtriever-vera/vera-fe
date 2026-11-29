import type { ReactElement } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { LineRun } from '../lib/evolution-paths';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { EvolutionPoint } from '../types';

const DASH: string = '6 5';

export function NetWorthLines({ runs }: { readonly runs: readonly LineRun[] }): ReactElement {
    return (
        <>
            {runs.map((run: LineRun): ReactElement => (
                <path
                    key={run.d}
                    d={run.d}
                    fill="none"
                    stroke="var(--color-chart-line)"
                    strokeWidth={2}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={run.estimated ? DASH : undefined}
                    vectorEffect="non-scaling-stroke"
                    data-estimated={run.estimated ? 'true' : undefined}
                />
            ))}
        </>
    );
}

export function EstimatedKey(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <p className="flex items-center gap-2 text-xs text-content-muted">
            <svg aria-hidden="true" width="20" height="4" className="shrink-0">
                <line x1="0" y1="2" x2="20" y2="2" stroke="var(--color-chart-line)" strokeWidth={2} strokeDasharray={DASH} />
            </svg>
            {t('netWorth.legendEstimated')}
        </p>
    );
}

export function netWorthTitle(
    t: TFunction<'portfolioEvolution'>,
    first: EvolutionPoint,
    last: EvolutionPoint,
    format: EvolutionFormat
): string {
    return t('netWorth.chartTitle', {
        start: format.money(first.totalMinor),
        from: format.pointLabel(first),
        end: format.money(last.totalMinor),
        to: format.pointLabel(last)
    });
}
