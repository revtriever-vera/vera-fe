import { useId, type ReactElement } from 'react';
import type { StackSegment } from '../lib/evolution-paths';
import type { ClassSeries } from '../lib/evolution-series';
import { seriesColor } from '../lib/use-series-names';

export interface StackedBarsProps {
    readonly segments: readonly StackSegment[];
    readonly series: ReadonlyMap<string, ClassSeries>;
}

const SIMULATED_OPACITY: number = 0.45;
const HATCH_SIZE: number = 7;

export function HatchPattern({ id }: { readonly id: string }): ReactElement {
    return (
        <defs>
            <pattern id={id} patternUnits="userSpaceOnUse" width={HATCH_SIZE} height={HATCH_SIZE} patternTransform="rotate(45)">
                <line x1={0} y1={0} x2={0} y2={HATCH_SIZE} stroke="var(--color-surface)" strokeWidth={2.5} />
            </pattern>
        </defs>
    );
}

function Segment({
    segment,
    color,
    hatch
}: {
    readonly segment: StackSegment;
    readonly color: string;
    readonly hatch: string;
}): ReactElement {
    const box: { x: number; y: number; width: number; height: number } = {
        x: segment.x,
        y: segment.y,
        width: segment.width,
        height: segment.height
    };
    if (!segment.simulated) {
        return <rect {...box} fill={color} data-series={segment.seriesKey} />;
    }
    return (
        <g data-series={segment.seriesKey} data-simulated="true">
            <rect {...box} fill={color} fillOpacity={SIMULATED_OPACITY} />
            <rect {...box} fill={`url(#${hatch})`} />
        </g>
    );
}

export function StackedBars({ segments, series }: StackedBarsProps): ReactElement {
    const hatch: string = `hatch-${useId().replaceAll(':', '')}`;
    return (
        <>
            <HatchPattern id={hatch} />
            {segments.map((segment: StackSegment): ReactElement => (
                <Segment
                    key={segment.key}
                    segment={segment}
                    color={seriesColor(series.get(segment.seriesKey) ?? { colorKey: null })}
                    hatch={hatch}
                />
            ))}
        </>
    );
}
