import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { seriesKey, type ClassSeries } from '../lib/evolution-series';
import { isPartial, STOP_KIND, type SimulationStop } from '../lib/simulation';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import { seriesColor } from '../lib/use-series-names';
import type { Simulation, SimulationPoint } from '../types';
import { EstimatedBadge } from './estimated-badge';

const HALF: number = 0.5;
const REAL_COLOR: string = 'var(--color-chart-line)';

export interface SimulationTipProps {
    readonly stop: SimulationStop;
    readonly simulation: Simulation;
    readonly series: ReadonlyMap<string, ClassSeries>;
    readonly names: ReadonlyMap<string, string>;
    readonly format: EvolutionFormat;
}

export function useStopLabel(): (stop: SimulationStop) => string {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    return (stop: SimulationStop): string => {
        if (stop.kind === STOP_KIND.today) {
            return t('point.today');
        }
        const date: string = formatIsoDate(stop.date, locale);
        return stop.kind === STOP_KIND.week ? t('simulation.week', { date }) : date;
    };
}

function Row({ label, value, color }: { readonly label: string; readonly value: string; readonly color?: string }): ReactElement {
    return (
        <span className="flex items-center gap-2">
            {color === undefined ? null : (
                <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: color }} />
            )}
            <span className="min-w-0 flex-1 truncate text-content-muted">{label}</span>
            <span className="numeric text-content">{value}</span>
        </span>
    );
}

type WeekProps = Omit<SimulationTipProps, 'stop' | 'simulation'> & { readonly point: SimulationPoint };

function WeekLines({ point, series, names, format }: WeekProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <>
            {point.byClass
                .filter((value: SimulationPoint['byClass'][number]): boolean => value.valueMinor !== 0)
                .map((value: SimulationPoint['byClass'][number]): ReactElement => {
                    const key: string = seriesKey(value.classId);
                    return (
                        <Row
                            key={key}
                            label={names.get(key) ?? t('unclassified')}
                            value={format.money(value.valueMinor)}
                            color={seriesColor(series.get(key) ?? { colorKey: null })}
                        />
                    );
                })}
            <span className="mt-0.5 flex justify-between gap-2 border-t border-border pt-1.5 font-semibold text-content">
                <span>{t('byClass.total')}</span>
                <span className="numeric">{format.money(point.totalMinor)}</span>
            </span>
        </>
    );
}

function TodayLines({ stop, simulation, format }: Pick<SimulationTipProps, 'stop' | 'simulation' | 'format'>): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const basket: boolean = stop.simulated !== null && (isPartial(simulation) || stop.real === null);
    return (
        <>
            {stop.real === null ? null : (
                <span className="font-semibold text-content">
                    {t('simulation.todayReal', { real: format.money(stop.real.totalMinor) })}
                </span>
            )}
            {basket && stop.simulated !== null ? (
                <span className="text-content-muted">
                    {t('simulation.todayBasket', { basket: format.money(stop.simulated.totalMinor) })}
                </span>
            ) : null}
        </>
    );
}

function Lines(props: SimulationTipProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const { stop, format } = props;
    if (stop.kind === STOP_KIND.today) {
        return <TodayLines stop={stop} simulation={props.simulation} format={format} />;
    }
    if (stop.simulated !== null) {
        return <WeekLines point={stop.simulated} series={props.series} names={props.names} format={format} />;
    }
    return <Row label={t('simulation.real')} value={format.money(stop.real?.totalMinor ?? 0)} color={REAL_COLOR} />;
}

export function SimulationTip(props: SimulationTipProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const label: (stop: SimulationStop) => string = useStopLabel();
    const { stop } = props;
    const flip: boolean = stop.ratio > HALF;
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 z-10 hidden w-60 flex-col gap-1 rounded-card border border-border bg-surface px-3 py-2.5 text-xs shadow-card group-focus-within/plot:flex group-hover/plot:flex"
            style={{ left: `calc(${String(stop.ratio * 100)}% ${flip ? '- 15.75rem' : '+ 0.75rem'})` }}
        >
            <span className="flex flex-wrap items-center gap-1.5 font-semibold text-content">
                {label(stop)}
                {stop.kind === STOP_KIND.week ? <Badge tone="neutral">{t('simulation.badge')}</Badge> : null}
                {stop.kind === STOP_KIND.week && stop.simulated?.estimated === true ? <EstimatedBadge /> : null}
            </span>
            <Lines {...props} />
        </div>
    );
}
