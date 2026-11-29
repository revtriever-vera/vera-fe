import type { ReactElement, ReactNode } from 'react';

export type HeadingLevel = 3 | 4 | 5;

export interface SectionHeadingProps {
    readonly level: HeadingLevel;
    readonly id?: string;
    readonly className?: string;
    readonly children: ReactNode;
}

export function SectionHeading({ level, id, className, children }: SectionHeadingProps): ReactElement {
    if (level === 3) {
        return (
            <h3 id={id} className={className}>
                {children}
            </h3>
        );
    }
    if (level === 4) {
        return (
            <h4 id={id} className={className}>
                {children}
            </h4>
        );
    }
    return (
        <h5 id={id} className={className}>
            {children}
        </h5>
    );
}

export function deeper(level: HeadingLevel): HeadingLevel {
    return level === 3 ? 4 : 5;
}
