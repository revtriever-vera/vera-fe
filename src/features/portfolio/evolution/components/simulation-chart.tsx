import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PLOT_HEIGHT, PLOT_WIDTH, percentOf, yInRange } from '@/shared/lib/chart-scale';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { ChartFrame, type AxisTick, type XTick } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { classSeries, type ClassSeries } from '../lib/evolution-series';
import { calendarMonthTicks, type MonthStart } from '../lib/month-ticks';
import { nearestStop, simulatedPath, simulationStops, valueRange, type SimulationStop, type ValueRange } from '../lib/simulation';
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { useSeriesNames } from '../lib/use-series-names';
import type { Evolution, Simulation } from '../types';
import { SimulationLegend, SimulationNotes, SimulationTable, useStopValueText } from './simulation-parts';
import { SimulationTip } from './simulation-tip';

export interface SimulationChartProps {
    readonly evolution: Evolution;
    readonly simulation: Simulation;
}

const DASH: string = '6 5';

function useMonthTick(): (start: MonthStart) => string {
    const locale: SupportedLocale = useLocale();
    const month: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
    const withYear: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' });
    return (start: MonthStart): string => (start.withYear ? withYear : month).format(new Date(`${start.date}T00:00:00Z`));
}

function useWindowTicks(simulation: Simulation): readonly XTick[] {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const monthTick: (start: MonthStart) => string = useMonthTick();
    return calendarMonthTicks(simulation, monthTick, t('point.today'));
}

function rangeTicks(range: ValueRange, format: EvolutionFormat): readonly AxisTick[] {
    return [0, 0.5, 1].map((ratio: number): AxisTick => ({ ratio, label: format.compact(range.min + (range.max - range.min) * ratio) }));
}

function RealMarkers({ stops, range }: { readonly stops: readonly SimulationStop[]; readonly range: ValueRange }): ReactElement {
    return (
        <>
            {stops.flatMap((stop: SimulationStop): readonly ReactElement[] => {
                if (stop.real === null) {
                    return [];
                }
                const top: number = yInRange(stop.real.totalMinor, range.min, range.max);
                return [
                    <span
                        key={`${stop.kind}-${stop.date}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-line ring-2 ring-surface"
                        style={{ left: percentOf(stop.ratio * PLOT_WIDTH, PLOT_WIDTH), top: percentOf(top, PLOT_HEIGHT) }}
                    />
                ];
            })}
        </>
    );
}

function SimulatedLine({ d }: { readonly d: string }): ReactElement {
    return (
        <path
            d={d}
            fill="none"
            stroke="var(--color-chart-simulated)"
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={DASH}
            vectorEffect="non-scaling-stroke"
        />
    );
}

interface PlotProps {
    readonly simulation: Simulation;
    readonly stops: readonly SimulationStop[];
    readonly series: ReadonlyMap<string, ClassSeries>;
    readonly names: ReadonlyMap<string, string>;
    readonly format: EvolutionFormat;
}

function Plot({ simulation, stops, series, names, format }: PlotProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const [chosen, setChosen] = useState<number | null>(null);
    const valueText: (stop: SimulationStop) => string = useStopValueText(simulation, format);
    const xTicks: readonly XTick[] = useWindowTicks(simulation);
    const selected: number = Math.min(chosen ?? stops.length - 1, stops.length - 1);
    const stop: SimulationStop = stops[selected] as SimulationStop;
    const range: ValueRange = valueRange(stops);
    return (
        <ChartFrame
            title={t('simulation.legend')}
            ticks={rangeTicks(range, format)}
            startLabel={format.monthYear(simulation.fromDate)}
            endLabel={t('point.today')}
            xTicks={xTicks}
            crosshair={stop.ratio}
            overlay={
                <>
                    <RealMarkers stops={stops} range={range} />
                    <SimulationTip stop={stop} simulation={simulation} series={series} names={names} format={format} />
                </>
            }
            scrubber={
                <ChartScrubber
                    label={t('simulation.scrubber')}
                    count={stops.length}
                    index={selected}
                    valueText={valueText(stop)}
                    toIndex={(ratio: number): number => nearestStop(ratio, stops)}
                    onChange={setChosen}
                />
            }
        >
            <SimulatedLine d={simulatedPath(stops, range)} />
        </ChartFrame>
    );
}

export function SimulationChart({ evolution, simulation }: SimulationChartProps): ReactElement {
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    const list: readonly ClassSeries[] = classSeries(evolution);
    const names: ReadonlyMap<string, string> = useSeriesNames(list);
    const series: ReadonlyMap<string, ClassSeries> = new Map<string, ClassSeries>(
        list.map((item: ClassSeries): [string, ClassSeries] => [item.key, item])
    );
    const stops: readonly SimulationStop[] = simulationStops(evolution, simulation);
    return (
        <div className="surface-card flex min-w-0 flex-col gap-4 p-5 sm:p-6">
            <SimulationLegend dash={DASH} />
            <div className="group/plot min-w-0">
                <Plot simulation={simulation} stops={stops} series={series} names={names} format={format} />
            </div>
            <SimulationNotes simulation={simulation} format={format} />
            <SimulationTable stops={stops} format={format} />
        </div>
    );
}
