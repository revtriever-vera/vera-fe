import { useEffect, useRef, useState, type RefObject } from 'react';

export interface UseSentinelOptions {
    readonly onVisible: () => void;
    readonly enabled: boolean;
    readonly rootMargin?: string;
}

export type SentinelRef = (node: Element | null) => void;

export function useSentinel({ onVisible, enabled, rootMargin = '320px 0px' }: UseSentinelOptions): SentinelRef {
    const [node, setNode] = useState<Element | null>(null);
    const handler: RefObject<() => void> = useRef<() => void>(onVisible);

    useEffect((): void => {
        handler.current = onVisible;
    }, [onVisible]);

    useEffect((): (() => void) | undefined => {
        if (!enabled || node === null || typeof IntersectionObserver === 'undefined') {
            return undefined;
        }
        const observer: IntersectionObserver = new IntersectionObserver(
            (entries: IntersectionObserverEntry[]): void => {
                if (entries.some((entry: IntersectionObserverEntry): boolean => entry.isIntersecting)) {
                    handler.current();
                }
            },
            { rootMargin }
        );
        observer.observe(node);
        return (): void => {
            observer.disconnect();
        };
    }, [enabled, node, rootMargin]);

    return setNode;
}
