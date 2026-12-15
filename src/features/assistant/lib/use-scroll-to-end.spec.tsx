import { act, renderHook, screen, type RenderResult } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi, type Mock } from 'vitest';
import { assistantMessage } from '../../../../test/fixtures/assistant';
import { triggerIntersection } from '../../../../test/intersection-observer';
import { renderWithProviders } from '../../../../test/render';
import { AssistantMessages } from '../components/assistant-messages';
import type { MessageView } from '../types';
import { useScrollToEnd } from './use-scroll-to-end';

interface ScrollTest {
    readonly answer: HTMLElement;
    readonly start: Mock;
    readonly end: HTMLElement;
    readonly scroll: Mock;
    readonly rerender: (messages: readonly MessageView[]) => void;
}

function intersect(end: HTMLElement, visible: boolean): void {
    act((): void => {
        triggerIntersection(end, visible);
    });
}

function endMarker(): HTMLElement {
    const end: Element | null = screen.getByRole('log').lastElementChild;
    if (!(end instanceof HTMLElement)) {
        throw new Error('Missing end marker');
    }
    return end;
}

function stubResize(): () => void {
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
    return (): void => {
        resize();
    };
}

function renderScroll(initialProps: readonly MessageView[], answerHeight: number = 0): ScrollTest {
    const end: HTMLElement = document.createElement('li');
    const scroll: Mock = vi.fn();
    end.scrollIntoView = scroll;
    const list: { current: HTMLElement } = { current: document.createElement('ul') };
    const answer: HTMLElement = document.createElement('li');
    Object.defineProperty(answer, 'offsetHeight', { value: answerHeight, configurable: true });
    const start: Mock = vi.fn();
    answer.scrollIntoView = start;
    list.current.append(answer, end);
    const marker: { current: HTMLElement } = { current: end };
    const { rerender } = renderHook(
        (messages: readonly MessageView[]): void => {
            useScrollToEnd(list, marker, messages);
        },
        { initialProps }
    );
    return { answer, start, end, scroll, rerender };
}

describe('useScrollToEnd', () => {
    const first: MessageView = assistantMessage({ id: 'a', text: 'a' });
    const partial: MessageView = { ...first, text: 'a +' };

    it('acompanha o texto enquanto o fim está à vista', () => {
        const { scroll, rerender } = renderScroll([first]);
        rerender([partial]);
        expect(scroll).toHaveBeenCalledTimes(2);
    });

    it('não puxa a conversa quando o fim está 100 px abaixo da tela e Ir para o fim aparece', () => {
        const pending: MessageView = assistantMessage({ status: 'pending', text: 'Parcial' });
        const retry: Mock = vi.fn();
        const { rerender }: RenderResult = renderWithProviders(<AssistantMessages messages={[pending]} onRetry={retry} />);
        const end: HTMLElement = endMarker();
        const scroll: Mock = vi.fn();
        end.scrollIntoView = scroll;
        act((): void => {
            triggerIntersection(end, (observer: IntersectionObserver): boolean => {
                const margins: string[] = observer.rootMargin.split(' ');
                return Number.parseFloat(margins[2] ?? margins[0] ?? '0') >= 100;
            });
        });
        expect(screen.getByRole('button', { name: 'Ir para o fim' })).toBeInTheDocument();
        rerender(<AssistantMessages messages={[{ ...pending, text: 'Parcial maior' }]} onRetry={retry} />);
        expect(scroll).not.toHaveBeenCalled();
    });

    it('não puxa quem subiu para ler, mas leva ao fim quando chega mensagem nova', ({ onTestFinished }) => {
        const resize: () => void = stubResize();
        onTestFinished((): void => {
            vi.unstubAllGlobals();
        });
        const { end, scroll, rerender } = renderScroll([first]);
        intersect(end, false);
        rerender([partial]);
        resize();
        expect(scroll).toHaveBeenCalledTimes(1);
        rerender([partial, assistantMessage({ id: 'b' })]);
        expect(scroll).toHaveBeenCalledTimes(2);
        intersect(end, true);
        resize();
        expect(scroll).toHaveBeenCalledTimes(3);
    });
});

it('leva ao fim quando a conversa recebe outra pergunta e continua com 20 mensagens', () => {
    const full: MessageView[] = Array.from({ length: 20 }, (_, index: number): MessageView => assistantMessage({ id: String(index) }));
    const { end, scroll, rerender } = renderScroll(full);
    intersect(end, false);
    rerender([
        ...full.slice(2),
        assistantMessage({ id: 'p1', role: 'person', text: 'Outra pergunta' }),
        assistantMessage({ id: 't1', status: 'pending', text: '' })
    ]);
    expect(scroll).toHaveBeenCalledTimes(2);
});

describe('useScrollToEnd ao concluir a resposta', () => {
    const pending: MessageView = assistantMessage({ status: 'pending', text: 'Parcial' });
    const done: MessageView = assistantMessage({ text: 'Resposta completa' });

    it('mostra o começo da resposta longa que já chega pronta depois da pergunta', () => {
        const { answer, start, scroll, rerender }: ScrollTest = renderScroll([assistantMessage({ id: 'anterior' })]);
        Object.defineProperty(answer, 'offsetHeight', { value: 1600 });
        rerender([assistantMessage({ id: 'pergunta', role: 'person' }), assistantMessage({ id: 'nova', status: 'done' })]);
        expect(start).toHaveBeenCalledWith({ block: 'start' });
        expect(scroll).toHaveBeenCalledTimes(1);
    });

    it('no celular volta ao começo da resposta maior que a área de leitura', ({ onTestFinished }) => {
        const resize: () => void = stubResize();
        vi.stubGlobal('innerHeight', 844);
        vi.stubGlobal('innerWidth', 390);
        onTestFinished((): void => {
            vi.unstubAllGlobals();
        });
        const { answer, start, end, scroll, rerender } = renderScroll([pending]);
        end.style.setProperty('--assistant-footer-inset', '80px');
        Object.defineProperty(answer, 'offsetHeight', { value: 800 });
        rerender([done]);
        resize();
        expect(start).toHaveBeenCalledWith({ block: 'start' });
        expect(scroll).toHaveBeenCalledTimes(1);
    });

    it('considera a altura interna do painel ao terminar a resposta', () => {
        const { answer, start, end, rerender } = renderScroll([pending]);
        const panel: HTMLElement = document.createElement('div');
        panel.style.overflowY = 'auto';
        Object.defineProperty(panel, 'clientHeight', { value: 410 });
        Object.defineProperty(answer, 'offsetHeight', { value: 500 });
        if (end.parentElement !== null) {
            panel.append(end.parentElement);
        }
        rerender([done]);
        expect(start).toHaveBeenCalledWith({ block: 'start' });
    });

    it('não desloca quem já subiu para ler durante a escrita', () => {
        const { answer, start, end, scroll, rerender } = renderScroll([pending]);
        Object.defineProperty(answer, 'offsetHeight', { value: 1600 });
        intersect(end, false);
        rerender([done]);
        expect(start).not.toHaveBeenCalled();
        expect(scroll).toHaveBeenCalledTimes(1);
    });

    it('mantém no fim a resposta que cabe e não reposiciona uma resposta antiga ao reabrir', () => {
        const { answer, start, scroll, rerender } = renderScroll([pending]);
        Object.defineProperty(answer, 'offsetHeight', { value: 100 });
        rerender([done]);
        expect(start).not.toHaveBeenCalled();
        expect(scroll).toHaveBeenCalledTimes(2);
        const history: ScrollTest = renderScroll([done], 1600);
        expect(history.start).not.toHaveBeenCalled();
        expect(history.scroll).toHaveBeenCalledTimes(1);
    });

    it('mostra Ir para o fim com alvo de 44 px só enquanto o fim está fora da tela', async () => {
        const user: UserEvent = userEvent.setup();
        const retry: Mock = vi.fn();
        const { rerender } = renderWithProviders(<AssistantMessages messages={[pending]} onRetry={retry} />);
        const answer: HTMLElement = screen.getByRole('listitem');
        const end: HTMLElement = endMarker();
        const scroll: Mock = vi.fn();
        end.scrollIntoView = scroll;
        Object.defineProperty(answer, 'offsetHeight', { value: 1600 });
        rerender(<AssistantMessages messages={[done]} onRetry={retry} />);
        expect(scroll).not.toHaveBeenCalled();
        intersect(end, false);
        const jump: HTMLElement = screen.getByRole('button', { name: 'Ir para o fim' });
        expect(jump).toHaveClass('min-h-11', 'min-w-11');
        await user.click(jump);
        expect(scroll).toHaveBeenCalledWith({ block: 'end' });
        intersect(end, true);
        expect(screen.queryByRole('button', { name: 'Ir para o fim' })).not.toBeInTheDocument();
    });
});
