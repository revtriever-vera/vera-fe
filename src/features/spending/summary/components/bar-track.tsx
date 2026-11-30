import type { ReactElement } from 'react';
import { cn } from '@/shared/lib/cn';

export interface BarTrackProps {
    readonly fillClass: string;
    readonly valuePercent: number;
    readonly averagePercent: number | null;
}

function percent(value: number): string {
    return `${String(value)}%`;
}

export function BarTrack({ fillClass, valuePercent, averagePercent }: BarTrackProps): ReactElement {
    return (
        <span aria-hidden="true" className="relative block h-1.5 w-full rounded-full bg-surface-muted">
            <span className={cn('absolute inset-y-0 left-0 rounded-full', fillClass)} style={{ width: percent(valuePercent) }} />
            {averagePercent === null ? null : (
                <span
                    className="absolute -inset-y-1 w-0.5 rounded-full bg-content"
                    style={{ left: `calc(${percent(averagePercent)} - 1px)` }}
                />
            )}
        </span>
    );
}
