import type { ReactElement } from 'react';
import type { TFunction } from 'i18next';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { nearestSlot, PLOT_HEIGHT, PLOT_WIDTH, slotCenter } from '@/shared/lib/chart-scale';
import { flowBars, flowScale, zeroLine, type FlowBar, type FlowScale } from '../lib/evolution-paths';
import { windowEstimated } from '../lib/evolution-view-model';
import type { EvolutionFormat } from '../lib/use-evolution-format';
import type { EvolutionPoint, EvolutionPeriod } from '../types';
import { ChartFrame, type AxisTick } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import { ContributionByClass, type ContributionByClassProps } from './contribution-by-class';
import { EstimatedBadge } from './estimated-badge';
import { EvolutionCard } from './evolution-card';
import { FlowsTable } from './evolution-tables';
import { PointReadout } from './point-readout';

export interface FlowsChartProps extends Pick<ContributionByClassProps, 'series'> {
    readonly points: readonly EvolutionPoint[];
    readonly period: EvolutionPeriod;
    readonly selected: number;
    readonly onSelect: (index: number) => void;
    readonly format: EvolutionFormat;
}

const FLOW_KINDS: readonly FlowBar['kind'][] = ['contribution', 'appreciation'];

const BAR_COLORS: Readonly<Record<FlowBar['kind'], string>> = {
    contribution: 'var(--color-chart-contribution)',
    appreciation: 'var(--color-chart-appreciation)'
};

function Bars({ bars }: { readonly bars: readonly FlowBar[] }): ReactElement {
    return (
        <>
            {bars.map((bar: FlowBar): ReactElement => (
                <rect
                    key={bar.key}
                    x={bar.x}
                    y={bar.y}
                    width={bar.width}
                    height={bar.height}
                    fill={BAR_COLORS[bar.kind]}
                    data-kind={bar.kind}
                />
            ))}
        </>
    );
}

function flowTicks(scale: FlowScale, format: EvolutionFormat): readonly AxisTick[] {
    const total: number = scale.up + scale.down;
    const zero: number = 1 - zeroLine(scale) / PLOT_HEIGHT;
    const ticks: AxisTick[] = [
        { ratio: 1, label: format.compact(scale.up) },
        { ratio: zero, label: format.compact(0) }
    ];
    return scale.down > 0 && total > 0 ? [...ticks, { ratio: 0, label: format.compact(-scale.down) }] : ticks;
}

function FlowsLegend(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    return (
        <ul className="flex flex-wrap gap-4 text-xs text-content-muted">
            {FLOW_KINDS.map((kind: FlowBar['kind']): ReactElement => (
                <li key={kind} className="flex items-center gap-1.5">
                    <span aria-hidden="true" className="size-2.5 rounded-sm" style={{ backgroundColor: BAR_COLORS[kind] }} />
                    {t(`flows.${kind}`)}
                </li>
            ))}
        </ul>
    );
}

function flowValueText(t: TFunction<'portfolioEvolution'>, point: EvolutionPoint, format: EvolutionFormat): string {
    return t('flows.valueText', {
        date: format.pointLabel(point),
        contribution: format.money(point.contributionMinor),
        appreciation: format.money(point.appreciationMinor)
    });
}

export function FlowsChart({ points, period, series, selected, onSelect, format }: FlowsChartProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioEvolution', undefined> = useTranslation('portfolioEvolution');
    const months: readonly EvolutionPoint[] = points.slice(1);
    const slot: number = Math.min(months.length - 1, Math.max(0, selected - 1));
    const point: EvolutionPoint = months[slot] as EvolutionPoint;
    const first: EvolutionPoint = months[0] as EvolutionPoint;
    const last: EvolutionPoint = months.at(-1) as EvolutionPoint;
    return (
        <EvolutionCard title={t('flows.title')} info={t('flows.info')} aside={windowEstimated(points) ? <EstimatedBadge /> : null}>
            <FlowsLegend />
            <ChartFrame
                title={t('flows.chartTitle', { from: format.pointLabel(first), to: format.pointLabel(last) })}
                ticks={flowTicks(flowScale(months), format)}
                startLabel={format.monthYear(first.date)}
                endLabel={format.pointLabel(last)}
                crosshair={slotCenter(slot, months.length) / PLOT_WIDTH}
                scrubber={
                    <ChartScrubber
                        label={t('flows.scrubber')}
                        count={months.length}
                        index={slot}
                        valueText={flowValueText(t, point, format)}
                        toIndex={(ratio: number): number => nearestSlot(ratio, months.length)}
                        onChange={(next: number): void => {
                            onSelect(next + 1);
                        }}
                    />
                }
            >
                <Bars bars={flowBars(months)} />
            </ChartFrame>
            <PointReadout point={point} format={format} />
            <FlowsTable points={months} format={format} />
            <ContributionByClass rows={period.contributionByClass} series={series} format={format} />
        </EvolutionCard>
    );
}
