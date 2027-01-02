import type { ReactElement, ReactNode } from 'react';
import { ChevronRight } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface FactItem {
    readonly id: string;
    readonly label: ReactNode;
    readonly value: ReactNode;
    readonly highlight?: boolean;
    readonly onClick?: () => void;
}

export interface FactListProps {
    readonly items: readonly FactItem[];
    readonly className?: string;
}

function StaticFactRow({ item }: { readonly item: FactItem }): ReactElement {
    return (
        <div
            className={cn(
                'flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1',
                item.highlight === true && '-mx-2.5 rounded-control bg-accent-tint px-2.5 py-2'
            )}
        >
            <dt className="flex min-w-0 items-center gap-2 text-sm text-content">{item.label}</dt>
            <dd className="numeric ms-auto shrink-0 text-end text-sm font-extrabold text-content">{item.value}</dd>
        </div>
    );
}

function ListFactRow({ item }: { readonly item: FactItem }): ReactElement {
    const highlightClass: string | false = item.highlight === true && '-mx-2.5 rounded-control bg-accent-tint px-2.5';
    if (item.onClick === undefined) {
        return (
            <li className={cn('flex flex-wrap items-baseline justify-between gap-x-3 gap-y-0.5 py-1', highlightClass)}>
                <span className="flex min-w-0 items-center gap-2 text-sm text-content">{item.label}</span>
                <span className="numeric ms-auto shrink-0 text-end text-sm font-extrabold text-content">{item.value}</span>
            </li>
        );
    }
    return (
        <li className={cn(highlightClass)}>
            <button
                type="button"
                onClick={item.onClick}
                className="flex min-h-11 w-full flex-wrap items-center justify-between gap-x-3 gap-y-0.5 rounded-control px-2 py-2 text-start transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
                <span className="flex min-w-0 items-center gap-2 text-sm font-medium text-content">{item.label}</span>
                <span className="numeric ms-auto flex shrink-0 items-center gap-1 text-end text-sm font-extrabold text-content">
                    <span>{item.value}</span>
                    <ChevronRight className="size-4 text-content-muted" aria-hidden="true" />
                </span>
            </button>
        </li>
    );
}

export function FactList({ items, className }: FactListProps): ReactElement {
    const interactive: boolean = items.some((item: FactItem): boolean => item.onClick !== undefined);
    if (interactive) {
        return (
            <ul className={cn('grid gap-1', className)}>
                {items.map(
                    (item: FactItem): ReactElement => (
                        <ListFactRow key={item.id} item={item} />
                    )
                )}
            </ul>
        );
    }
    return (
        <dl className={cn('grid gap-1', className)}>
            {items.map(
                (item: FactItem): ReactElement => (
                    <StaticFactRow key={item.id} item={item} />
                )
            )}
        </dl>
    );
}
