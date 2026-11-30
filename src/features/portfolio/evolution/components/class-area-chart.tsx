import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { nearestIndex, PLOT_WIDTH, xAt } from '@/shared/lib/chart-scale';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { ChartFrame } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { areaCeiling, areaLayers, type AreaLayer } from '../lib/evolution-paths';
import { isEstimated, valuesByClass, type ClassSeries } from '../lib/evolution-series';
import { monthTicks } from '../lib/month-ticks';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import { seriesColor, useSeriesNames } from '../lib/use-series-names';
import { POINT_KIND, type ClassValue, type EvolutionPoint } from '../types';
import { EstimatedBadge } from './estimated-badge';
import { ClassValuesTable } from './evolution-tables';
import { valueTicks } from './net-worth-chart';

export interface ClassAreaChartProps {
    readonly points: readonly EvolutionPoint[];
    readonly series: readonly ClassSeries[];
    readonly selected: number;
    readonly onSelect: (index: number) => void;
    readonly format: EvolutionFormat;
}

const HALF: number = 0.5;

function Layers({ layers, series }: { readonly layers: readonly AreaLayer[]; readonly series: readonly ClassSeries[] }): ReactElement {
    return (
        <>
            {layers.map((layer: AreaLayer, index: number): ReactElement => {
                const color: string = seriesColor(series[index] ?? { colorKey: null });
                return (
                    <g key={layer.key}>
                        <path d={layer.d} fill={color} />
                        <path d={layer.top} fill="none" stroke="var(--color-surface)" strokeWidth={2} vectorEffect="non-scaling-stroke" />
                    </g>
                );
            })}
        </>
    );
}

function useMonthLabels(points: readonly EvolutionPoint[]): readonly string[] {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const locale: SupportedLocale = useLocale();
    const month: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' });
    const withYear: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'short', year: '2-digit', timeZone: 'UTC' });
    return points.map((point: EvolutionPoint, index: number): string => {
        if (point.kind === POINT_KIND.today) {
            return t('point.today');
        }
        const date: Date = new Date(`${point.date.slice(0, 10)}T00:00:00Z`);
        return index === 0 || date.getUTCMonth() === 0 ? withYear.format(date) : month.format(date);
    });
}

interface TipProps {
    readonly point: EvolutionPoint;
    readonly ratio: number;
    readonly series: readonly ClassSeries[];
    readonly names: ReadonlyMap<string, string>;
    readonly format: EvolutionFormat;
}

function MonthTip({ point, ratio, series, names, format }: TipProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const values: ReadonlyMap<string, ClassValue> = valuesByClass(point);
    const flip: boolean = ratio > HALF;
    return (
        <div
            aria-hidden="true"
            className="pointer-events-none absolute top-2 z-10 hidden w-56 group-hover/plot:flex group-focus-within/plot:flex flex-col gap-1 rounded-card border border-border bg-surface px-3 py-2.5 text-xs shadow-card"
            style={{ left: `calc(${String(ratio * 100)}% ${flip ? '- 14.75rem' : '+ 0.75rem'})` }}
        >
            <span className="flex flex-wrap items-center gap-1.5 font-semibold text-content">
                {format.pointLabel(point)}
                {isEstimated(point) ? <EstimatedBadge shareBps={point.quality.estimatedShareBps} /> : null}
            </span>
            {[...series]
                .reverse()
                .filter((item: ClassSeries): boolean => (values.get(item.key)?.valueMinor ?? 0) !== 0)
                .map((item: ClassSeries): ReactElement => (
                    <span key={item.key} className="flex items-center gap-2">
                        <span
                            aria-hidden="true"
                            className="h-0.5 w-3 shrink-0 rounded-full"
                            style={{ backgroundColor: seriesColor(item) }}
                        />
                        <span className="min-w-0 flex-1 truncate text-content-muted">{names.get(item.key)}</span>
                        <span className="numeric text-content">{format.money(values.get(item.key)?.valueMinor ?? 0)}</span>
                    </span>
                ))}
            <span className="mt-0.5 flex justify-between gap-2 border-t border-border pt-1.5 font-semibold text-content">
                <span>{t('byClass.total')}</span>
                <span className="numeric">{format.money(point.totalMinor)}</span>
            </span>
        </div>
    );
}

function Legend({ series, names }: { readonly series: readonly ClassSeries[]; readonly names: ReadonlyMap<string, string> }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <ul
            aria-label={t('byClass.legend')}
            className="flex flex-wrap gap-x-4 gap-y-1.5 lg:w-44 lg:shrink-0 lg:flex-col lg:flex-nowrap lg:pt-1"
        >
            {[...series].reverse().map((item: ClassSeries): ReactElement => (
                <li key={item.key} className="flex min-w-0 items-center gap-2 text-xs text-content-muted">
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: seriesColor(item) }} />
                    <span className="min-w-0 truncate">{names.get(item.key)}</span>
                </li>
            ))}
        </ul>
    );
}

function Plot({ points, series, selected, onSelect, format }: ClassAreaChartProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const names: ReadonlyMap<string, string> = useSeriesNames(series);
    const labels: readonly string[] = useMonthLabels(points);
    const first: EvolutionPoint = points[0] as EvolutionPoint;
    const last: EvolutionPoint = points.at(-1) as EvolutionPoint;
    const point: EvolutionPoint = points[selected] ?? last;
    const ratio: number = xAt(selected, points.length) / PLOT_WIDTH;
    return (
        <ChartFrame
            title={t('byClass.chartTitle', { from: format.pointLabel(first), to: format.pointLabel(last) })}
            ticks={valueTicks(areaCeiling(points, 'value'), format)}
            startLabel={format.monthYear(first.date)}
            endLabel={format.pointLabel(last)}
            xTicks={monthTicks(labels)}
            crosshair={ratio}
            overlay={<MonthTip point={point} ratio={ratio} series={series} names={names} format={format} />}
            scrubber={
                <ChartScrubber
                    label={t('byClass.scrubber')}
                    count={points.length}
                    index={selected}
                    valueText={t('byClass.valueText', { date: format.pointLabel(point), value: format.money(point.totalMinor) })}
                    toIndex={(value: number): number => nearestIndex(value, points.length)}
                    onChange={onSelect}
                />
            }
        >
            <Layers layers={areaLayers(points, series, 'value')} series={series} />
        </ChartFrame>
    );
}

export function ClassAreaChart(props: ClassAreaChartProps): ReactElement {
    const names: ReadonlyMap<string, string> = useSeriesNames(props.series);
    return (
        <div className="surface-card flex min-w-0 flex-col gap-4 p-5 sm:p-6 lg:flex-row">
            <div className="group/plot min-w-0 flex-1">
                <Plot {...props} />
            </div>
            <Legend series={props.series} names={names} />
            <ClassValuesTable points={props.points} series={props.series} names={names} format={props.format} />
        </div>
    );
}
