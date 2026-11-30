import type { ReactElement, ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface RowShellProps {
    readonly icon: LucideIcon;
    readonly name: string;
    readonly meta: ReactNode;
    readonly value: ReactNode;
    readonly onOpen?: (() => void) | null;
    readonly actions?: ReactNode;
    readonly footer?: ReactNode;
    readonly muted?: boolean;
}

const BODY: string = 'flex min-w-0 flex-1 items-center gap-3 rounded-control px-2 py-2 text-start';

function Body({ icon: Icon, name, meta, value, muted = false }: Omit<RowShellProps, 'onOpen' | 'actions' | 'footer'>): ReactElement {
    return (
        <>
            <Icon aria-hidden="true" className="size-4 shrink-0 text-content-subtle" />
            <span className="flex min-w-0 flex-1 flex-col">
                <span className={cn('min-w-0 break-words text-sm font-medium text-content', muted && 'text-content-muted')}>{name}</span>
                {meta === null ? null : (
                    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-content-muted">{meta}</span>
                )}
            </span>
            <span className={cn('numeric shrink-0 text-sm font-semibold', muted && 'font-medium text-content-muted')}>{value}</span>
        </>
    );
}

export function RowShell({ onOpen = null, actions = null, footer = null, ...body }: RowShellProps): ReactElement {
    return (
        <li className="flex flex-col">
            <div className="flex items-center gap-1">
                {onOpen === null ? (
                    <div className={BODY}>
                        <Body {...body} />
                    </div>
                ) : (
                    <button
                        type="button"
                        onClick={onOpen}
                        className={cn(
                            BODY,
                            'hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-accent'
                        )}
                    >
                        <Body {...body} />
                    </button>
                )}
                {actions}
            </div>
            {footer === null ? null : <div className="pb-2 pl-9">{footer}</div>}
        </li>
    );
}
