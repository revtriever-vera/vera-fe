import type { HTMLAttributes, ReactElement } from 'react';
import { cn } from '@/shared/lib/cn';

export interface PageContainerProps extends HTMLAttributes<HTMLElement> {
    readonly as?: 'div' | 'main';
}

export function PageContainer({ as: Element = 'div', className, ...props }: Readonly<PageContainerProps>): ReactElement {
    return (
        <Element className={cn('mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-section px-page-x py-page-y', className)} {...props} />
    );
}
