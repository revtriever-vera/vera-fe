import type { ReactElement } from 'react';
import { cn } from '@/shared/lib/cn';

export type BrandMarkTone = 'ink' | 'light';

export interface BrandMarkProps {
    readonly size: number;
    readonly tone?: BrandMarkTone;
    readonly className?: string;
}

const TONE_CLASSES: Readonly<Record<BrandMarkTone, { readonly body: string; readonly hub: string }>> = {
    ink: { body: 'text-content', hub: 'fill-surface' },
    light: { body: 'text-accent-contrast', hub: 'fill-accent' }
};

export function BrandMark({ size, tone = 'ink', className }: BrandMarkProps): ReactElement {
    const classes: { readonly body: string; readonly hub: string } = TONE_CLASSES[tone];
    return (
        <svg width={size} height={size} viewBox="0 0 220 220" aria-hidden="true" className={cn('flex-none', classes.body, className)}>
            <circle cx="110" cy="110" r="78" fill="none" stroke="currentColor" strokeWidth="10" />
            <g transform="rotate(35 110 110)">
                <path d="M110 46 L129 106 L110 174 L91 114 Z" fill="currentColor" />
                <path d="M110 46 L91 114 L110 110 Z" className="fill-accent" />
            </g>
            <circle cx="110" cy="110" r="9" className={classes.hub} />
        </svg>
    );
}
