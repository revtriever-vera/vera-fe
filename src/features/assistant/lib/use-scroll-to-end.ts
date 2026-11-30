import { useEffect, useRef, type RefObject } from 'react';

const SETTLE_MS: number = 1500;

export function useScrollToEnd(list: RefObject<HTMLElement | null>, end: RefObject<HTMLElement | null>, trigger: unknown): void {
    const changedAt: RefObject<number> = useRef<number>(0);
    useEffect((): void => {
        changedAt.current = Date.now();
        end.current?.scrollIntoView({ block: 'end' });
    }, [end, trigger]);
    useEffect((): (() => void) => {
        const element: HTMLElement | null = list.current;
        if (element === null) {
            return (): void => undefined;
        }
        const observer: ResizeObserver = new ResizeObserver((): void => {
            if (Date.now() - changedAt.current < SETTLE_MS) {
                end.current?.scrollIntoView({ block: 'end' });
            }
        });
        observer.observe(element);
        return (): void => {
            observer.disconnect();
        };
    }, [list, end]);
}
