import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { nearestIndex, PLOT_HEIGHT, PLOT_WIDTH, percentOf } from '@/shared/lib/chart-scale';
import { ChartFrame, type AxisTick } from '@/shared/ui/chart-frame';
import { ChartScrubber } from '@/shared/ui/chart-scrubber';
import {
    changedIndexes,
    coordinateOf,
    hasNet,
    isolatedIndexes,
    netRange,
    netSegments,
    type EvolutionRow,
    type NetRange,
    type NetSegment
} from '../lib/net-worth-evolution';
import type { HistoryFormat } from '../lib/use-history-format';
import { EvolutionLegend, NetLines } from './evolution-marks';
import { EvolutionReadout } from './evolution-readout';

export interface EvolutionChartProps {
    readonly rows: readonly EvolutionRow[];
    readonly format: HistoryFormat;
}

const MARK_CLASS: Readonly<Record<'change' | 'alone' | 'aloneEstimated' | 'selected', string>> = {
    change: 'size-3 rotate-45 rounded-[2px] border-2 border-chart-line bg-surface',
    alone: 'size-2 rounded-full bg-chart-line',
    aloneEstimated: 'size-2.5 rounded-full border-2 border-dashed border-chart-line bg-surface',
    selected: 'size-2.5 rounded-full bg-chart-line ring-2 ring-surface'
};

export function rangeTicks(range: NetRange, format: HistoryFormat): readonly AxisTick[] {
    const span: number = range.max - range.min;
    const values: readonly number[] = range.min < 0 ? [range.min, 0, range.max] : [0, range.max / 2, range.max];
    return values.map((value: number): AxisTick => ({ ratio: span === 0 ? 0 : (value - range.min) / span, label: format.compact(value) }));
}

function Mark({
    rows,
    index,
    range,
    kind
}: {
    readonly rows: readonly EvolutionRow[];
    readonly index: number;
    readonly range: NetRange;
    readonly kind: keyof typeof MARK_CLASS;
}): ReactElement {
    const [x, y]: readonly [number, number] = coordinateOf(rows, index, range);
    return (
        <span
            aria-hidden="true"
            className={`pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 ${MARK_CLASS[kind]}`}
            style={{ left: percentOf(x, PLOT_WIDTH), top: percentOf(y, PLOT_HEIGHT) }}
        />
    );
}

function Marks({
    rows,
    range,
    selected
}: {
    readonly rows: readonly EvolutionRow[];
    readonly range: NetRange;
    readonly selected: number;
}): ReactElement {
    return (
        <>
            {isolatedIndexes(rows).map((index: number): ReactElement => (
                <Mark
                    key={`alone-${String(index)}`}
                    rows={rows}
                    index={index}
                    range={range}
                    kind={rows[index]?.estimated === true ? 'aloneEstimated' : 'alone'}
                />
            ))}
            {changedIndexes(rows).map((index: number): ReactElement => (
                <Mark key={`change-${String(index)}`} rows={rows} index={index} range={range} kind="change" />
            ))}
            {hasNet(rows[selected]) ? <Mark rows={rows} index={selected} range={range} kind="selected" /> : null}
        </>
    );
}

function estimatedShown(rows: readonly EvolutionRow[]): boolean {
    return rows.some((row: EvolutionRow): boolean => hasNet(row) && row.estimated);
}

function chartTitle(t: UseTranslationResponse<'netWorth', undefined>['t'], rows: readonly EvolutionRow[], format: HistoryFormat): string {
    const first: EvolutionRow | undefined = rows.find(hasNet);
    const last: EvolutionRow | undefined = rows.at(-1);
    const end: string = format.money(last?.netMinor ?? 0);
    const title: string =
        first === undefined || first === last
            ? t('evolution.chartTitleToday', { end })
            : t('evolution.chartTitle', { start: format.money(first.netMinor ?? 0), from: format.rowLabel(first), end });
    return estimatedShown(rows) ? t('evolution.titleWithNote', { title, note: t('evolution.estimatedNote') }) : title;
}

export function EvolutionChart({ rows, format }: EvolutionChartProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const [selected, setSelected] = useState<number>(rows.length - 1);
    const range: NetRange = netRange(rows);
    const segments: readonly NetSegment[] = netSegments(rows, range);
    const row: EvolutionRow = (rows[selected] ?? rows.at(-1)) as EvolutionRow;
    return (
        <div className="flex flex-col gap-3">
            <ChartFrame
                title={chartTitle(t, rows, format)}
                ticks={rangeTicks(range, format)}
                startLabel={format.rowLabel(rows[0] as EvolutionRow)}
                endLabel={format.rowLabel(rows.at(-1) as EvolutionRow)}
                crosshair={coordinateOf(rows, selected, range)[0] / PLOT_WIDTH}
                overlay={<Marks rows={rows} range={range} selected={selected} />}
                scrubber={
                    <ChartScrubber
                        label={t('evolution.scrubber')}
                        count={rows.length}
                        index={selected}
                        valueText={format.valueText(row)}
                        toIndex={(ratio: number): number => nearestIndex(ratio, rows.length)}
                        onChange={setSelected}
                    />
                }
            >
                <NetLines segments={segments} />
            </ChartFrame>
            <EvolutionLegend changes={changedIndexes(rows).length > 0} estimated={estimatedShown(rows)} />
            <EvolutionReadout row={row} format={format} />
        </div>
    );
}
