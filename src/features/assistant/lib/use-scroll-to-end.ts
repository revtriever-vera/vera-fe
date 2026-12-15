import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { TURN_STATUS, type MessageView } from '../types';
import { FOOTER_INSET_VARIABLE } from './use-footer-inset';

const SETTLE_MS: number = 1500;
const NEAR_END_PX: number = 160;

interface EndVisibility {
    readonly nearEnd: RefObject<boolean>;
    readonly visible: boolean;
}

function useEndInView(end: RefObject<HTMLElement | null>): EndVisibility {
    const [visible, setVisible] = useState<boolean>(true);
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
        const visibility: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]): void => {
            setVisible(entries.at(-1)?.isIntersecting ?? true);
        });
        visibility.observe(element);
        observer.observe(element);
        return (): void => {
            visibility.disconnect();
            observer.disconnect();
        };
    }, [end]);
    return { nearEnd: inView, visible };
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

function readingHeight(end: HTMLElement): number {
    const footer: number = Number.parseFloat(getComputedStyle(end).getPropertyValue(FOOTER_INSET_VARIABLE)) || 0;
    const viewport: number = window.visualViewport?.height ?? window.innerHeight;
    for (let parent: HTMLElement | null = end.parentElement; parent !== null; parent = parent.parentElement) {
        if (getComputedStyle(parent).overflowY === 'auto') {
            return Math.min(parent.clientHeight, viewport) - footer;
        }
    }
    const header: number = Number.parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
    return viewport - header - footer;
}

function showLongAnswer(end: HTMLElement, previous: MessageView | undefined, last: MessageView | undefined): boolean {
    if (previous?.status !== TURN_STATUS.pending || last?.status !== TURN_STATUS.done || previous.id !== last.id || last.role !== 'vera') {
        return false;
    }
    const answer: Element | null = end.previousElementSibling;
    if (!(answer instanceof HTMLElement) || answer.offsetHeight <= readingHeight(end)) {
        return false;
    }
    answer.scrollIntoView({ block: 'start' });
    return true;
}

export function useScrollToEnd(
    list: RefObject<HTMLElement | null>,
    end: RefObject<HTMLElement | null>,
    messages: readonly MessageView[]
): boolean {
    const changedAt: RefObject<number> = useRef<number>(0);
    const previous: RefObject<MessageView | undefined> = useRef<MessageView | undefined>(undefined);
    const { nearEnd, visible }: EndVisibility = useEndInView(end);
    useLayoutEffect((): void => {
        const last: MessageView | undefined = messages.findLast((message: MessageView): boolean => message.role !== 'system');
        const before: MessageView | undefined = previous.current;
        previous.current = last;
        if (end.current === null || (before?.id === last?.id && !nearEnd.current)) {
            return;
        }
        if (showLongAnswer(end.current, before, last)) {
            changedAt.current = 0;
            return;
        }
        changedAt.current = Date.now();
        end.current.scrollIntoView({ block: 'end' });
    }, [end, messages, nearEnd]);
    useFollowOnResize(list, end, changedAt, nearEnd);
    return visible;
}
