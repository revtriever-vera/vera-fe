import { useEffect, useRef, type RefObject } from 'react';

export function useFocusOnMount<T extends HTMLElement>(selector?: string): RefObject<T | null> {
    const ref: RefObject<T | null> = useRef<T>(null);
    useEffect((): void => {
        const node: T | null = ref.current;
        const target: HTMLElement | null = selector === undefined ? node : (node?.querySelector<HTMLElement>(selector) ?? null);
        target?.focus();
    }, [selector]);
    return ref;
}
