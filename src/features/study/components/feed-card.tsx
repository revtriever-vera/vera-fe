import type { ReactElement, ReactNode, Ref } from 'react';

export interface FeedCardProps {
    readonly titleId: string;
    readonly position: number;
    readonly media: ReactNode;
    readonly children: ReactNode;
    readonly focusRef?: Ref<HTMLElement>;
}

export function FeedCard({ titleId, position, media, children, focusRef }: FeedCardProps): ReactElement {
    return (
        <article
            ref={focusRef}
            aria-labelledby={titleId}
            aria-posinset={position}
            aria-setsize={-1}
            tabIndex={-1}
            className="surface-card flex min-w-0 flex-col overflow-hidden sm:flex-row sm:gap-4 sm:p-4"
        >
            {media}
            <div className="flex min-w-0 flex-1 flex-col gap-1.5 p-4 sm:p-0">{children}</div>
        </article>
    );
}

export function FeedMeta({ children }: { readonly children: ReactNode }): ReactElement {
    return <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-xs text-content-muted">{children}</div>;
}
