import type { ReactElement, ReactNode } from 'react';
import { RichBalloon } from '@/shared/ui/tooltip';
import { BarTrack, type BarTrackProps } from './bar-track';

export interface BarRowShellProps extends BarTrackProps {
    readonly label: string;
    readonly name: ReactNode;
    readonly chip?: ReactNode;
    readonly amount: string;
    readonly tooltip: ReactNode;
    readonly aside: ReactNode;
}

export const BAR_CHIP: string =
    'numeric shrink-0 rounded-full border border-border px-1.5 text-2xs leading-4 font-semibold text-content-muted';

export function BarRowShell({ label, name, chip, amount, tooltip, aside, ...track }: BarRowShellProps): ReactElement {
    return (
        <li className="flex items-center gap-2">
            <RichBalloon content={tooltip}>
                <button
                    type="button"
                    aria-label={label}
                    className="flex min-w-0 flex-1 cursor-help flex-col gap-1.5 rounded-control px-2 py-1.5 text-start hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent"
                >
                    <span aria-hidden="true" className="flex items-baseline justify-between gap-3 text-sm">
                        <span className="flex min-w-0 items-center gap-1.5">
                            <span className="min-w-0 truncate text-content">{name}</span>
                            {chip}
                        </span>
                        <span className="numeric shrink-0 font-semibold text-content">{amount}</span>
                    </span>
                    <BarTrack {...track} />
                </button>
            </RichBalloon>
            <span className="flex w-20 shrink-0 justify-end">{aside}</span>
        </li>
    );
}
