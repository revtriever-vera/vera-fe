import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { assistantMessage } from '../../../../test/fixtures/assistant';
import { triggerIntersection } from '../../../../test/intersection-observer';
import type { MessageView } from '../types';
import { useScrollToEnd } from './use-scroll-to-end';

interface ScrollTest {
    readonly end: HTMLElement;
    readonly scroll: Mock;
    readonly rerender: (messages: readonly MessageView[]) => void;
}

function renderScroll(initialProps: readonly MessageView[]): ScrollTest {
    const end: HTMLElement = document.createElement('li');
    const scroll: Mock = vi.fn();
    end.scrollIntoView = scroll;
    const list: { current: HTMLElement } = { current: document.createElement('ul') };
    const marker: { current: HTMLElement } = { current: end };
    const { rerender } = renderHook(
        (messages: readonly MessageView[]): void => {
            useScrollToEnd(list, marker, messages);
        },
        { initialProps }
    );
    return { end, scroll, rerender };
}

describe('useScrollToEnd', () => {
    const first: MessageView = assistantMessage({ id: 'a', text: 'a' });
    const partial: MessageView = { ...first, text: 'a +' };

    it('acompanha o texto enquanto o fim está à vista', () => {
        const { scroll, rerender } = renderScroll([first]);
        rerender([partial]);
        expect(scroll).toHaveBeenCalledTimes(2);
    });

    it('não puxa quem subiu para ler, mas leva ao fim quando chega mensagem nova', ({ onTestFinished }) => {
        let resize: () => void = (): void => undefined;
        vi.stubGlobal(
            'ResizeObserver',
            class extends ResizeObserver {
                public constructor(callback: ResizeObserverCallback) {
                    super(callback);
                    resize = (): void => {
                        callback([], this);
                    };
                }
            }
        );
        onTestFinished((): void => {
            vi.unstubAllGlobals();
        });
        const { end, scroll, rerender } = renderScroll([first]);
        triggerIntersection(end, false);
        rerender([partial]);
        resize();
        expect(scroll).toHaveBeenCalledTimes(1);
        rerender([partial, assistantMessage({ id: 'b' })]);
        expect(scroll).toHaveBeenCalledTimes(2);
        triggerIntersection(end, true);
        resize();
        expect(scroll).toHaveBeenCalledTimes(3);
    });
});

it('leva ao fim quando a conversa recebe outra pergunta e continua com 20 mensagens', () => {
    const full: MessageView[] = Array.from({ length: 20 }, (_, index: number): MessageView => assistantMessage({ id: String(index) }));
    const { end, scroll, rerender } = renderScroll(full);
    triggerIntersection(end, false);
    rerender([
        ...full.slice(2),
        assistantMessage({ id: 'p1', role: 'person', text: 'Outra pergunta' }),
        assistantMessage({ id: 't1', status: 'pending', text: '' })
    ]);
    expect(scroll).toHaveBeenCalledTimes(2);
});
