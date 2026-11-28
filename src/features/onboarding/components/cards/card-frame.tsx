import type { ReactElement, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

export interface CardFrameProps {
    readonly open: boolean;
    readonly children: ReactNode;
    readonly className?: string;
}

export function cardFrameClass(open: boolean, className?: string): string {
    return cn('flex flex-col gap-3 rounded-card border border-border bg-surface p-3 text-content', !open && 'opacity-60', className);
}

export function CardFrame({ open, children, className }: CardFrameProps): ReactElement {
    return <div className={cardFrameClass(open, className)}>{children}</div>;
}
