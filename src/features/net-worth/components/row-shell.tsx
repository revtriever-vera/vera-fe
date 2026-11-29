import type { ReactElement, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface RowShellProps {
    readonly icon: LucideIcon;
    readonly name: string;
    readonly meta: ReactNode;
    readonly value: ReactNode;
    readonly actions?: ReactNode;
    readonly footer?: ReactNode;
    readonly muted?: boolean;
}

export function RowShell({ icon: Icon, name, meta, value, actions, footer, muted = false }: RowShellProps): ReactElement {
    return (
        <li className="flex items-center gap-3 py-3">
            <span
                aria-hidden="true"
                className="grid size-9 shrink-0 place-items-center rounded-control bg-surface-muted text-content-muted"
            >
                <Icon className="size-4" />
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex items-baseline justify-between gap-3">
                    <span className={cn('min-w-0 break-words text-sm font-medium text-content', muted && 'text-content-muted')}>
                        {name}
                    </span>
                    <span className={cn('shrink-0 text-sm font-semibold text-content', muted && 'font-medium text-content-muted')}>
                        {value}
                    </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-content-muted">{meta}</div>
                {footer}
            </div>
            {actions}
        </li>
    );
}
