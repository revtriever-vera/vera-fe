import type { ReactElement } from 'react';

export interface ProgressRingProps {
    readonly fraction: number;
}

const RADIUS: number = 8;
const CIRCUMFERENCE: number = 2 * Math.PI * RADIUS;

export function ProgressRing({ fraction }: ProgressRingProps): ReactElement {
    const clamped: number = Math.min(1, Math.max(0, fraction));
    return (
        <svg aria-hidden="true" viewBox="0 0 20 20" className="size-5 shrink-0 -rotate-90">
            <circle cx="10" cy="10" r={RADIUS} fill="none" strokeWidth="3" className="stroke-surface-muted" />
            <circle
                cx="10"
                cy="10"
                r={RADIUS}
                fill="none"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={`${String(CIRCUMFERENCE * clamped)} ${String(CIRCUMFERENCE)}`}
                className="stroke-accent"
            />
        </svg>
    );
}
