import type { ReactElement, ReactNode } from 'react';
import { PLOT_HEIGHT, PLOT_WIDTH } from '@/shared/lib/chart-scale';

export interface AxisTick {
    readonly label: string;
    readonly ratio: number;
}

export interface XTick {
    readonly key: string;
    readonly label: string;
    readonly ratio: number;
    readonly narrowHidden: boolean;
}

export interface ChartFrameProps {
    readonly title: string;
    readonly ticks: readonly AxisTick[];
    readonly startLabel: string;
    readonly endLabel: string;
    readonly crosshair: number | null;
    readonly children: ReactNode;
    readonly overlay?: ReactNode;
    readonly scrubber: ReactNode;
    readonly xTicks?: readonly XTick[];
}

function Gridlines({ ticks }: { readonly ticks: readonly AxisTick[] }): ReactElement {
    return (
        <>
            {ticks.map((tick: AxisTick): ReactElement => (
                <span
                    key={tick.ratio}
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 border-t border-chart-grid"
                    style={{ top: `${String((1 - tick.ratio) * 100)}%` }}
                />
            ))}
        </>
    );
}

function TickLabels({ ticks }: { readonly ticks: readonly AxisTick[] }): ReactElement {
    return (
        <div aria-hidden="true" className="relative h-44 w-16 shrink-0 sm:h-56">
            {ticks.map((tick: AxisTick): ReactElement => (
                <span
                    key={tick.ratio}
                    className="numeric absolute end-1 -translate-y-1/2 text-2xs whitespace-nowrap text-content-muted"
                    style={{ top: `${String((1 - tick.ratio) * 100)}%` }}
                >
                    {tick.label}
                </span>
            ))}
        </div>
    );
}

function Crosshair({ ratio }: { readonly ratio: number }): ReactElement {
    return (
        <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 border-s border-content-subtle"
            style={{ left: `${String(ratio * 100)}%` }}
        />
    );
}

function XLabels({ ticks }: { readonly ticks: readonly XTick[] }): ReactElement {
    return (
        <div aria-hidden="true" className="relative ms-18 h-4">
            {ticks.map((tick: XTick): ReactElement => (
                <span
                    key={tick.key}
                    className={`numeric absolute -translate-x-1/2 text-2xs whitespace-nowrap text-content-muted ${tick.narrowHidden ? 'max-sm:hidden' : ''}`}
                    style={{ left: `${String(tick.ratio * 100)}%` }}
                >
                    {tick.label}
                </span>
            ))}
        </div>
    );
}

function XAxis({ xTicks, startLabel, endLabel }: Pick<ChartFrameProps, 'xTicks' | 'startLabel' | 'endLabel'>): ReactElement {
    if (xTicks !== undefined) {
        return <XLabels ticks={xTicks} />;
    }
    return (
        <div aria-hidden="true" className="numeric flex justify-between ps-18 text-2xs text-content-muted">
            <span>{startLabel}</span>
            <span>{endLabel}</span>
        </div>
    );
}

export function ChartFrame({
    title,
    ticks,
    startLabel,
    endLabel,
    crosshair,
    children,
    overlay,
    scrubber,
    xTicks
}: ChartFrameProps): ReactElement {
    return (
        <div className="flex flex-col gap-1">
            <div className="flex gap-2">
                <TickLabels ticks={ticks} />
                <div className="relative h-44 min-w-0 flex-1 sm:h-56">
                    <Gridlines ticks={ticks} />
                    <svg
                        role="img"
                        aria-label={title}
                        viewBox={`0 0 ${String(PLOT_WIDTH)} ${String(PLOT_HEIGHT)}`}
                        preserveAspectRatio="none"
                        className="absolute inset-0 size-full overflow-visible"
                    >
                        <title>{title}</title>
                        {children}
                    </svg>
                    {crosshair === null ? null : <Crosshair ratio={crosshair} />}
                    {overlay}
                    {scrubber}
                </div>
            </div>
            <XAxis xTicks={xTicks} startLabel={startLabel} endLabel={endLabel} />
        </div>
    );
}
