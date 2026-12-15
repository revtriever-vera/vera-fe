import { renderHook } from '@testing-library/react';
import type { RefObject } from 'react';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { triggerIntersection } from '../../../../test/intersection-observer';
import { useScrollToEnd } from './use-scroll-to-end';

interface Refs {
    readonly list: RefObject<HTMLElement | null>;
    readonly end: RefObject<HTMLElement | null>;
    readonly scroll: Mock;
}

function refs(): Refs {
    const end: HTMLElement = document.createElement('li');
    const scroll: Mock = vi.fn();
    end.scrollIntoView = scroll;
    return { list: { current: document.createElement('ul') }, end: { current: end }, scroll };
}

describe('useScrollToEnd', () => {
    it('acompanha o texto enquanto o fim está à vista', () => {
        const { list, end, scroll } = refs();
        const { rerender } = renderHook(
            ({ messages }: { messages: readonly string[] }): void => {
                useScrollToEnd(list, end, messages);
            },
            {
                initialProps: { messages: ['a'] }
            }
        );
        rerender({ messages: ['a +'] });
        expect(scroll).toHaveBeenCalledTimes(2);
    });

    it('não puxa quem subiu para ler, mas leva ao fim quando chega mensagem nova', () => {
        const { list, end, scroll } = refs();
        const { rerender } = renderHook(
            ({ messages }: { messages: readonly string[] }): void => {
                useScrollToEnd(list, end, messages);
            },
            {
                initialProps: { messages: ['a'] }
            }
        );
        triggerIntersection(end.current as HTMLElement, false);
        rerender({ messages: ['a +'] });
        expect(scroll).toHaveBeenCalledTimes(1);
        rerender({ messages: ['a +', 'b'] });
        expect(scroll).toHaveBeenCalledTimes(2);
    });
});
