import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { nearestIndex, PLOT_HEIGHT, PLOT_WIDTH, percentOf, xAt, yAt } from '@/shared/lib/chart-scale';
import { lineRuns, valueCeiling } from '../lib/evolution-paths';
import { windowEstimated } from '../lib/evolution-view-model';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { EvolutionPoint } from '../types';
import { ChartFrame, type AxisTick } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { EvolutionCard } from './evolution-card';
import { EstimatedKey, NetWorthLines, netWorthTitle } from './net-worth-lines';
import { NetWorthTable } from './evolution-tables';
import { PointReadout } from './point-readout';

export interface NetWorthChartProps {
    readonly points: readonly EvolutionPoint[];
    readonly selected: number;
    readonly onSelect: (index: number) => void;
    readonly format: EvolutionFormat;
}

export function valueTicks(max: number, format: EvolutionFormat): readonly AxisTick[] {
    return [0, 0.5, 1].map((ratio: number): AxisTick => ({ ratio, label: format.compact(max * ratio) }));
}

function Marker({ x, y }: { readonly x: number; readonly y: number }): ReactElement {
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute size-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-chart-line ring-2 ring-surface"
            style={{ left: percentOf(x, PLOT_WIDTH), top: percentOf(y, PLOT_HEIGHT) }}
        />
    );
}

export function NetWorthChart({ points, selected, onSelect, format }: NetWorthChartProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const max: number = valueCeiling(points);
    const first: EvolutionPoint = points[0] as EvolutionPoint;
    const last: EvolutionPoint = points.at(-1) as EvolutionPoint;
    const point: EvolutionPoint = points[selected] ?? last;
    const x: number = xAt(selected, points.length);
    const title: string = netWorthTitle(t, first, last, format);
    return (
        <EvolutionCard title={t('netWorth.title')} info={t('netWorth.info')}>
            <ChartFrame
                title={title}
                ticks={valueTicks(max, format)}
                startLabel={format.monthYear(first.date)}
                endLabel={format.pointLabel(last)}
                crosshair={x / PLOT_WIDTH}
                overlay={<Marker x={x} y={yAt(point.totalMinor, max)} />}
                scrubber={
                    <ChartScrubber
                        label={t('netWorth.scrubber')}
                        count={points.length}
                        index={selected}
                        valueText={t('netWorth.valueText', { date: format.pointLabel(point), value: format.money(point.totalMinor) })}
                        toIndex={(ratio: number): number => nearestIndex(ratio, points.length)}
                        onChange={onSelect}
                    />
                }
            >
                <NetWorthLines runs={lineRuns(points, max)} />
            </ChartFrame>
            {windowEstimated(points) ? <EstimatedKey /> : null}
            <PointReadout point={point} format={format} />
            <NetWorthTable points={points} format={format} />
        </EvolutionCard>
    );
}
