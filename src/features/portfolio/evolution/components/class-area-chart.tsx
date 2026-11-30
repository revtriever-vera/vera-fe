import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SegmentedControl, type SegmentedOption } from '@/shared/ui/segmented-control';
import { nearestIndex, PLOT_WIDTH, xAt } from '@/shared/lib/chart-scale';
import { areaCeiling, areaLayers, type AreaLayer } from '../lib/evolution-paths';
import { isEstimated, valuesByClass, type ClassSeries } from '../lib/evolution-series';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import { seriesColor, useSeriesNames } from '../lib/use-series-names';
import type { AreaMode, ClassValue, EvolutionPoint } from '../types';
import { ChartFrame, type AxisTick } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { EstimatedBadge } from './estimated-badge';
import { EvolutionCard } from './evolution-card';
import { ClassValuesTable } from './evolution-tables';
import { valueTicks } from './net-worth-chart';

export interface ClassAreaChartProps {
    readonly points: readonly EvolutionPoint[];
    readonly series: readonly ClassSeries[];
    readonly selected: number;
    readonly onSelect: (index: number) => void;
    readonly format: EvolutionFormat;
}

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

interface LegendProps {
    readonly point: EvolutionPoint;
    readonly series: readonly ClassSeries[];
    readonly names: ReadonlyMap<string, string>;
    readonly format: EvolutionFormat;
}

function Legend({ point, series, names, format }: LegendProps): ReactElement {
    const values: ReadonlyMap<string, ClassValue> = valuesByClass(point);
    return (
        <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
            {series.map((item: ClassSeries): ReactElement => {
                const value: ClassValue | undefined = values.get(item.key);
                return (
                    <li key={item.key} className="flex min-w-0 items-center gap-2 text-sm">
                        <span aria-hidden="true" className="size-2.5 shrink-0 rounded-sm" style={{ backgroundColor: seriesColor(item) }} />
                        <span className="min-w-0 flex-1 text-content-muted">{names.get(item.key)}</span>
                        <span className="numeric font-semibold text-content">{format.money(value?.valueMinor ?? 0)}</span>
                        <span className="numeric w-10 text-end text-xs text-content-muted">{format.share(value?.shareBps ?? 0)}</span>
                    </li>
                );
            })}
        </ul>
    );
}

function ModeSwitch({ mode, onChange }: { readonly mode: AreaMode; readonly onChange: (mode: AreaMode) => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const options: readonly SegmentedOption<AreaMode>[] = [
        { value: 'value', label: t('byClass.value') },
        { value: 'share', label: t('byClass.share') }
    ];
    return <SegmentedControl label={t('byClass.modeLabel')} options={options} value={mode} onChange={onChange} />;
}

function shareTicks(format: EvolutionFormat): readonly AxisTick[] {
    return [0, 0.5, 1].map((ratio: number): AxisTick => ({ ratio, label: format.share(ratio * 10000) }));
}

export function ClassAreaChart({ points, series, selected, onSelect, format }: ClassAreaChartProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const [mode, setMode] = useState<AreaMode>('value');
    const names: ReadonlyMap<string, string> = useSeriesNames(series);
    const first: EvolutionPoint = points[0] as EvolutionPoint;
    const last: EvolutionPoint = points.at(-1) as EvolutionPoint;
    const point: EvolutionPoint = points[selected] ?? last;
    return (
        <EvolutionCard title={t('byClass.title')} info={t('byClass.info')} aside={<ModeSwitch mode={mode} onChange={setMode} />}>
            <ChartFrame
                title={t('byClass.chartTitle', { from: format.pointLabel(first), to: format.pointLabel(last) })}
                ticks={mode === 'share' ? shareTicks(format) : valueTicks(areaCeiling(points, mode), format)}
                startLabel={format.monthYear(first.date)}
                endLabel={format.pointLabel(last)}
                crosshair={xAt(selected, points.length) / PLOT_WIDTH}
                scrubber={
                    <ChartScrubber
                        label={t('byClass.scrubber')}
                        count={points.length}
                        index={selected}
                        valueText={t('byClass.valueText', { date: format.pointLabel(point), value: format.money(point.totalMinor) })}
                        toIndex={(ratio: number): number => nearestIndex(ratio, points.length)}
                        onChange={onSelect}
                    />
                }
            >
                <Layers layers={areaLayers(points, series, mode)} series={series} />
            </ChartFrame>
            <div className="flex flex-wrap items-center gap-2">
                <p className="text-xs font-semibold text-content">{format.pointLabel(point)}</p>
                {isEstimated(point) ? <EstimatedBadge shareBps={point.quality.estimatedShareBps} /> : null}
            </div>
            <Legend point={point} series={series} names={names} format={format} />
            <ClassValuesTable points={points} series={series} names={names} format={format} />
        </EvolutionCard>
    );
}
