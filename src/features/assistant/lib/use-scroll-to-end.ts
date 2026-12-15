import { useEffect, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { TURN_STATUS, type MessageView } from '../types';
import { FOOTER_INSET_VARIABLE } from './use-footer-inset';

const SETTLE_MS: number = 1500;

interface EndVisibility {
    readonly inView: RefObject<boolean>;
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
        const observer: IntersectionObserver = new IntersectionObserver((entries: IntersectionObserverEntry[]): void => {
            inView.current = entries.at(-1)?.isIntersecting ?? inView.current;
            setVisible(inView.current);
        });
        observer.observe(element);
        return (): void => {
            observer.disconnect();
        };
    }, [end]);
    return { inView, visible };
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

function isNewAnswer(previous: MessageView | undefined | null, last: MessageView | undefined, initialLastId?: string | null): boolean {
    if (last?.status !== TURN_STATUS.done || last.role !== 'vera') {
        return false;
    }
    if (previous === null) {
        return initialLastId !== undefined && initialLastId !== last.id;
    }
    return previous?.id !== last.id || previous.status === TURN_STATUS.pending;
}

function showLongAnswer(end: HTMLElement): boolean {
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
    messages: readonly MessageView[],
    initialLastId?: string | null
): boolean {
    const last: MessageView | undefined = messages.findLast((message: MessageView): boolean => message.role !== 'system');
    const changedAt: RefObject<number> = useRef<number>(0);
    const previous: RefObject<MessageView | undefined | null> = useRef<MessageView | undefined | null>(null);
    const { inView, visible }: EndVisibility = useEndInView(end);
    useLayoutEffect((): void => {
        const before: MessageView | undefined | null = previous.current;
        previous.current = last;
        if (end.current === null || before === last || (before?.id === last?.id && !inView.current)) {
            return;
        }
        if (isNewAnswer(before, last, initialLastId) && showLongAnswer(end.current)) {
            changedAt.current = 0;
            return;
        }
        changedAt.current = Date.now();
        end.current.scrollIntoView({ block: 'end' });
    }, [end, last, initialLastId, inView]);
    useFollowOnResize(list, end, changedAt, inView);
    return visible;
}
