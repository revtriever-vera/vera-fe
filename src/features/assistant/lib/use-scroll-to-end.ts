import { useEffect, useRef, type RefObject } from 'react';
import type { MessageView } from '../types';

const SETTLE_MS: number = 1500;
const NEAR_END_PX: number = 160;

function useEndInView(end: RefObject<HTMLElement | null>): RefObject<boolean> {
    const inView: RefObject<boolean> = useRef<boolean>(true);
    useEffect((): (() => void) => {
        const element: HTMLElement | null = end.current;
        if (element === null) {
            return (): void => undefined;
        }
        const observer: IntersectionObserver = new IntersectionObserver(
            (entries: IntersectionObserverEntry[]): void => {
                inView.current = entries.at(-1)?.isIntersecting ?? inView.current;
            },
            { rootMargin: `0px 0px ${String(NEAR_END_PX)}px 0px` }
        );
        observer.observe(element);
        return (): void => {
            observer.disconnect();
        };
    }, [end]);
    return inView;
}

function useFollowOnResize(
    list: RefObject<HTMLElement | null>,
    end: RefObject<HTMLElement | null>,
    changedAt: RefObject<number>,
    inView: RefObject<boolean>
): void {
    useEffect((): (() => void) => {
        const element: HTMLElement | null = list.current;
        if (element === null) {
            return (): void => undefined;
        }
        const observer: ResizeObserver = new ResizeObserver((): void => {
            if (inView.current && Date.now() - changedAt.current < SETTLE_MS) {
                end.current?.scrollIntoView({ block: 'end' });
            }
        });
        observer.observe(element);
        return (): void => {
            observer.disconnect();
        };
    }, [list, end, changedAt, inView]);
}

export function useScrollToEnd(
    list: RefObject<HTMLElement | null>,
    end: RefObject<HTMLElement | null>,
    messages: readonly MessageView[]
): void {
    const changedAt: RefObject<number> = useRef<number>(0);
    const lastId: RefObject<string | undefined> = useRef<string | undefined>(undefined);
    const inView: RefObject<boolean> = useEndInView(end);
    useEffect((): void => {
        const id: string | undefined = messages.at(-1)?.id;
        const added: boolean = id !== lastId.current;
        lastId.current = id;
        if (!added && !inView.current) {
            return;
        }
        changedAt.current = Date.now();
        end.current?.scrollIntoView({ block: 'end' });
    }, [end, messages, inView]);
    useFollowOnResize(list, end, changedAt, inView);
}
