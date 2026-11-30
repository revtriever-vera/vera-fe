import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { isPartial, STOP_KIND, type SimulationStop } from '../lib/simulation';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { Simulation } from '../types';
import { useStopLabel } from './simulation-tip';

export function useStopValueText(simulation: Simulation, format: EvolutionFormat): (stop: SimulationStop) => string {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const label: (stop: SimulationStop) => string = useStopLabel();
    return (stop: SimulationStop): string => {
        const date: string = label(stop);
        if (stop.kind === STOP_KIND.today && stop.real !== null && stop.simulated !== null && isPartial(simulation)) {
            return t('simulation.valueToday', {
                date,
                real: format.money(stop.real.totalMinor),
                basket: format.money(stop.simulated.totalMinor)
            });
        }
        if (stop.real !== null) {
            return t('simulation.valueReal', { date, value: format.money(stop.real.totalMinor) });
        }
        return t('simulation.valueWeek', { date, value: format.money(stop.simulated?.totalMinor ?? 0) });
    };
}

export function SimulationLegend({ dash }: { readonly dash: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <ul aria-label={t('simulation.legendLabel')} className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-content-muted">
            <li className="flex items-center gap-2">
                <svg aria-hidden="true" width="20" height="4" className="shrink-0">
                    <line x1="0" y1="2" x2="20" y2="2" stroke="var(--color-chart-simulated)" strokeWidth={2} strokeDasharray={dash} />
                </svg>
                {t('simulation.legend')}
            </li>
            <li className="flex items-center gap-2">
                <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full bg-chart-line" />
                {t('simulation.real')}
            </li>
        </ul>
    );
}

export function SimulationNotes({
    simulation,
    format
}: {
    readonly simulation: Simulation;
    readonly format: EvolutionFormat;
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const coverage: boolean = isPartial(simulation) && simulation.excluded.length > 0;
    return (
        <footer className="flex flex-col gap-1 text-xs text-content-muted">
            <p>{t('simulation.explanation')}</p>
            {coverage ? (
                <p>{t('simulation.coverage', { share: format.share(simulation.coverageBps), count: simulation.excluded.length })}</p>
            ) : null}
        </footer>
    );
}

export function SimulationTable({
    stops,
    format
}: {
    readonly stops: readonly SimulationStop[];
    readonly format: EvolutionFormat;
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const label: (stop: SimulationStop) => string = useStopLabel();
    return (
        <div className="sr-only">
            <table>
                <caption>{t('simulation.table')}</caption>
                <thead>
                    <tr>
                        <th scope="col">{t('table.date')}</th>
                        <th scope="col">{t('simulation.tableSimulated')}</th>
                        <th scope="col">{t('simulation.tableReal')}</th>
                    </tr>
                </thead>
                <tbody>
                    {stops.map((stop: SimulationStop): ReactElement => (
                        <tr key={`${stop.kind}-${stop.date}`}>
                            <th scope="row">{label(stop)}</th>
                            <td>{stop.simulated === null ? null : format.money(stop.simulated.totalMinor)}</td>
                            <td>{stop.real === null ? null : format.money(stop.real.totalMinor)}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    );
}
