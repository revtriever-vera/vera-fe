import { useState, type ReactElement, type ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import type { CompositionGroup, CompositionSlice } from '@/shared/lib/composition/composition.types';
import { donutArcs, formatShare, shareOf, type DonutArc } from '@/shared/lib/composition/donut-arcs';
import { formatCurrency } from '@/shared/lib/format/currency';
import type { SupportedLocale } from '@/shared/lib/locale';
import { DonutTable, type DonutTableText } from './donut-table';
import { RichBalloon } from './tooltip';
import { useUiLocale } from './ui-text';

export interface DonutChartText extends DonutTableText {
    readonly centerLabel: string;
    readonly shareOfTotal: (share: string) => string;
}

export interface DonutChartProps {
    readonly groups: readonly CompositionGroup[];
    readonly currency: string;
    readonly text: DonutChartText;
}

const RADIUS: number = 48;
const STROKE: number = 15;
const STROKE_ACTIVE: number = 19;
const GAP: number = 2;
const CIRCUMFERENCE: number = 2 * Math.PI * RADIUS;

type Active = string | null;

interface Shared {
    readonly total: number;
    readonly currency: string;
    readonly text: DonutChartText;
    readonly locale: SupportedLocale;
    readonly active: Active;
    readonly setActive: (key: Active) => void;
}

function colorOf(token: string): string {
    return `var(${token})`;
}

function TipBody({ label, valueMinor, color, details, shared }: TipBodyProps): ReactElement {
    return (
        <div className="flex flex-col gap-1">
            <span className="flex items-center gap-1.5 text-content-muted">
                {color === null ? null : (
                    <span aria-hidden="true" className="h-0.5 w-3 rounded-full" style={{ backgroundColor: colorOf(color) }} />
                )}
                {label}
            </span>
            <span className="numeric text-sm font-semibold text-content">{formatCurrency(valueMinor, shared.currency, shared.locale)}</span>
            <span className="text-content-muted">
                {shared.text.shareOfTotal(formatShare(shareOf(valueMinor, shared.total), shared.locale))}
            </span>
            {details === undefined ? null : <div className="mt-1 flex flex-col gap-0.5 border-t border-border pt-1.5">{details}</div>}
        </div>
    );
}

interface TipBodyProps {
    readonly label: string;
    readonly valueMinor: number;
    readonly color: string | null;
    readonly details: ReactNode;
    readonly shared: Shared;
}

function sliceTip(slice: CompositionSlice, shared: Shared): ReactElement {
    return <TipBody label={slice.label} valueMinor={slice.valueMinor} color={slice.colorToken} details={slice.details} shared={shared} />;
}

function groupTotal(group: CompositionGroup): number {
    return group.slices.reduce((sum: number, slice: CompositionSlice): number => sum + slice.valueMinor, 0);
}

interface ArcProps {
    readonly slice: CompositionSlice;
    readonly arc: DonutArc;
    readonly shared: Shared;
}

function Arc({ slice, arc, shared }: ArcProps): ReactElement {
    const dimmed: boolean = shared.active !== null && shared.active !== slice.key;
    return (
        <RichBalloon content={sliceTip(slice, shared)}>
            <circle
                cx={60}
                cy={60}
                r={RADIUS}
                fill="none"
                stroke={colorOf(slice.colorToken)}
                strokeWidth={shared.active === slice.key ? STROKE_ACTIVE : STROKE}
                strokeDasharray={`${String(arc.length)} ${String(CIRCUMFERENCE - arc.length)}`}
                strokeDashoffset={-arc.start}
                className={cn('cursor-pointer transition-opacity motion-reduce:transition-none', dimmed && 'opacity-30')}
                onPointerEnter={(): void => {
                    shared.setActive(slice.key);
                }}
                onPointerLeave={(): void => {
                    shared.setActive(null);
                }}
            />
        </RichBalloon>
    );
}

function Ring({ slices, shared }: { readonly slices: readonly CompositionSlice[]; readonly shared: Shared }): ReactElement {
    const arcs: readonly DonutArc[] = donutArcs(
        slices.map((slice: CompositionSlice): number => slice.valueMinor),
        CIRCUMFERENCE,
        GAP
    );
    return (
        <div className="relative size-44 shrink-0">
            <svg viewBox="0 0 120 120" className="size-full -rotate-90" aria-hidden="true">
                {slices.map((slice: CompositionSlice, index: number): ReactElement | null => {
                    const arc: DonutArc | undefined = arcs[index];
                    return arc === undefined || arc.length === 0 ? null : <Arc key={slice.key} slice={slice} arc={arc} shared={shared} />;
                })}
            </svg>
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center px-7 text-center">
                <span className="text-2xs font-medium text-content-muted">{shared.text.centerLabel}</span>
                <span className="numeric text-sm font-extrabold tracking-tight text-content">
                    {formatCurrency(shared.total, shared.currency, shared.locale)}
                </span>
            </div>
        </div>
    );
}

interface LegendButtonProps {
    readonly id: string | null;
    readonly label: string;
    readonly share: number;
    readonly color: string | null;
    readonly tip: ReactElement;
    readonly strong?: boolean;
    readonly shared: Shared;
}

function LegendButton({ id, label, share, color, tip, strong = false, shared }: LegendButtonProps): ReactElement {
    const enter = (): void => {
        shared.setActive(id);
    };
    const leave = (): void => {
        shared.setActive(null);
    };
    return (
        <RichBalloon content={tip}>
            <button
                type="button"
                onPointerEnter={enter}
                onPointerLeave={leave}
                onFocus={enter}
                onBlur={leave}
                className={cn(
                    'flex min-h-7 w-full cursor-help items-center gap-2 rounded-control px-1.5 text-start text-xs hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent',
                    strong ? 'font-semibold text-content' : 'text-content-muted'
                )}
            >
                {color === null ? null : (
                    <span aria-hidden="true" className="size-2 shrink-0 rounded-full" style={{ backgroundColor: colorOf(color) }} />
                )}
                <span className="min-w-0 flex-1 truncate">{label}</span>
                <span className="numeric shrink-0">{formatShare(share, shared.locale)}</span>
            </button>
        </RichBalloon>
    );
}

function LegendGroup({ group, shared }: { readonly group: CompositionGroup; readonly shared: Shared }): ReactElement {
    const value: number = groupTotal(group);
    return (
        <li className="flex min-w-0 flex-col gap-0.5">
            <LegendButton
                id={null}
                strong
                label={group.label}
                share={shareOf(value, shared.total)}
                color={null}
                tip={<TipBody label={group.label} valueMinor={value} color={null} details={group.details} shared={shared} />}
                shared={shared}
            />
            <ul className="flex flex-col">
                {group.slices.map((slice: CompositionSlice): ReactElement => (
                    <li key={slice.key}>
                        <LegendButton
                            id={slice.key}
                            label={slice.label}
                            share={shareOf(slice.valueMinor, shared.total)}
                            color={slice.colorToken}
                            tip={sliceTip(slice, shared)}
                            shared={shared}
                        />
                    </li>
                ))}
            </ul>
        </li>
    );
}

export function DonutChart({ groups, currency, text }: DonutChartProps): ReactElement {
    const locale: SupportedLocale = useUiLocale();
    const [active, setActive] = useState<Active>(null);
    const slices: readonly CompositionSlice[] = groups.flatMap((group: CompositionGroup): readonly CompositionSlice[] => group.slices);
    const total: number = slices.reduce((sum: number, slice: CompositionSlice): number => sum + slice.valueMinor, 0);
    const shared: Shared = { total, currency, text, locale, active, setActive };
    return (
        <div className="flex min-w-0 flex-col gap-3">
            <div className="flex min-w-0 flex-col items-center gap-5 sm:flex-row sm:items-start">
                <Ring slices={slices} shared={shared} />
                <ul aria-label={text.legendLabel} className="grid w-full min-w-0 flex-1 grid-cols-1 gap-3 min-[560px]:grid-cols-2">
                    {groups.map((group: CompositionGroup): ReactElement => (
                        <LegendGroup key={group.key} group={group} shared={shared} />
                    ))}
                </ul>
            </div>
            <DonutTable groups={groups} total={total} currency={currency} text={text} />
        </div>
    );
}
