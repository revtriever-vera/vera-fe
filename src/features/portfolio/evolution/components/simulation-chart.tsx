import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PLOT_HEIGHT, PLOT_WIDTH, percentOf, yAt } from '@/shared/lib/chart-scale';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { ChartFrame, type XTick } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { seriesOrder, stackCeiling, stackSegments, type BarSlot } from '../lib/evolution-paths';
import type { ClassSeries } from '../lib/evolution-series';
import { calendarMonthTicks, type MonthStart } from '../lib/month-ticks';
import {
    displayWindow,
    insetStops,
    nearestStop,
    realTotals,
    simulationSeries,
    simulationSlots,
    simulationStops,
    slotRatio,
    type SimulationStop
} from '../lib/simulation';
import { useEvolutionFormat, type EvolutionFormat } from '../lib/use-evolution-format';
import { useSeriesNames } from '../lib/use-series-names';
import type { Evolution, Simulation } from '../types';
import { byKey, ClassLegend } from './class-bar-chart';
import { SimulationLegend, SimulationNotes, SimulationTable, useStopValueText } from './simulation-parts';
import { valueTicks } from './net-worth-chart';
import { SimulationTip } from './simulation-tip';
import { StackedBars } from './stacked-bars';

export interface SimulationChartProps {
    readonly evolution: Evolution;
    readonly simulation: Simulation;
}

function useMonthTick(): (start: MonthStart) => string {
    const locale: SupportedLocale = useLocale();
    const month: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
    const withYear: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' });
    return (start: MonthStart): string => (start.withYear ? withYear : month).format(new Date(`${start.date}T00:00:00Z`));
}

function useWindowTicks(simulation: Simulation): readonly XTick[] {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const monthTick: (start: MonthStart) => string = useMonthTick();
    return calendarMonthTicks(displayWindow(simulation), monthTick, t('point.today'));
}

function useSlotTicks(simulation: Simulation, slots: number): readonly XTick[] {
    return useWindowTicks(simulation).map((tick: XTick): XTick => ({ ...tick, ratio: slotRatio(tick.ratio, slots) }));
}

function RealMarkers({ stops, max }: { readonly stops: readonly SimulationStop[]; readonly max: number }): ReactElement {
    return (
        <>
            {stops.flatMap((stop: SimulationStop): readonly ReactElement[] => {
                if (stop.real === null) {
                    return [];
                }
                return [
                    <span
                        key={`${stop.kind}-${stop.date}`}
                        aria-hidden="true"
                        className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-line ring-2 ring-surface"
                        style={{
                            left: percentOf(stop.ratio * PLOT_WIDTH, PLOT_WIDTH),
                            top: percentOf(yAt(stop.real.totalMinor, max), PLOT_HEIGHT)
                        }}
                    />
                ];
            })}
        </>
    );
}

interface PlotProps {
    readonly simulation: Simulation;
    readonly stops: readonly SimulationStop[];
    readonly series: readonly ClassSeries[];
    readonly names: ReadonlyMap<string, string>;
    readonly format: EvolutionFormat;
}

function Plot({ simulation, stops, series, names, format }: PlotProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const [chosen, setChosen] = useState<number | null>(null);
    const valueText: (stop: SimulationStop) => string = useStopValueText(simulation, format);
    const slots: readonly BarSlot[] = simulationSlots(stops);
    const xTicks: readonly XTick[] = useSlotTicks(simulation, slots.length);
    const selected: number = Math.min(chosen ?? stops.length - 1, stops.length - 1);
    const stop: SimulationStop = stops[selected] as SimulationStop;
    const max: number = stackCeiling(slots, realTotals(stops));
    return (
        <ChartFrame
            title={t('simulation.legend')}
            ticks={valueTicks(max, format)}
            startLabel={format.monthYear(simulation.fromDate)}
            endLabel={t('point.today')}
            xTicks={xTicks}
            crosshair={stop.ratio}
            overlay={
                <>
                    <RealMarkers stops={stops} max={max} />
                    <SimulationTip stop={stop} simulation={simulation} series={byKey(series)} names={names} format={format} />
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
            <StackedBars segments={stackSegments(slots, seriesOrder(series), max)} series={byKey(series)} />
        </ChartFrame>
    );
}

export function SimulationChart({ evolution, simulation }: SimulationChartProps): ReactElement {
    const format: EvolutionFormat = useEvolutionFormat(evolution.baseCurrency);
    const series: readonly ClassSeries[] = simulationSeries(evolution, simulation);
    const names: ReadonlyMap<string, string> = useSeriesNames(series);
    const stops: readonly SimulationStop[] = insetStops(simulationStops(evolution, simulation));
    return (
        <div className="surface-card flex min-w-0 flex-col gap-4 p-5 sm:p-6">
            <SimulationLegend />
            <div className="flex min-w-0 flex-col gap-4 lg:flex-row">
                <div className="group/plot min-w-0 flex-1">
                    <Plot simulation={simulation} stops={stops} series={series} names={names} format={format} />
                </div>
                <ClassLegend series={series} names={names} />
            </div>
            <SimulationNotes simulation={simulation} format={format} />
            <SimulationTable stops={stops} format={format} />
        </div>
    );
}
