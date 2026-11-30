import { useState, type ReactElement, type ReactNode } from 'react';
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface FeedCoverProps {
    readonly tone: string;
    readonly icon?: LucideIcon;
    readonly children?: ReactNode;
}

export function FeedCover({ tone, icon: Icon, children }: FeedCoverProps): ReactElement {
    return (
        <div aria-hidden="true" className={cn('absolute inset-0 flex flex-col items-center justify-center gap-1.5', tone)}>
            {Icon === undefined ? null : <Icon className="size-9" strokeWidth={1.75} />}
            {children}
        </div>
    );
}

export interface FeedImageProps {
    readonly src: string | null;
    readonly className?: string;
    readonly fallback: ReactNode;
}

export function FeedImage({ src, className, fallback }: FeedImageProps): ReactElement {
    const [failed, setFailed] = useState<string | null>(null);
    if (src === null || failed === src) {
        return <>{fallback}</>;
    }
    return (
        // eslint-disable-next-line sonar/S6847 -- onError is the load-failure fallback of the image, not a user interaction
        <img
            src={src}
            alt=""
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className={className}
            onError={(): void => {
                setFailed(src);
            }}
        />
    );
}

export interface FeedMediaProps {
    readonly children: ReactNode;
}

export function FeedMedia({ children }: FeedMediaProps): ReactElement {
    return (
        <div className="relative aspect-video w-full shrink-0 overflow-hidden bg-surface-muted sm:w-52 sm:self-start sm:rounded-control">
            {children}
        </div>
    );
}
