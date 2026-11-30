import { act, render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { i18n } from '@/shared/lib/i18n';
import { observedElements, triggerIntersection } from '../../../test/intersection-observer';
import { InfiniteListFooter, type InfiniteListFooterProps, type LoadMoreTrigger } from './infinite-list-footer';

const BASE: InfiniteListFooterProps = {
    itemCount: 10,
    hasMore: true,
    isLoadingMore: false,
    isError: false,
    onLoadMore: (): void => undefined
};

describe('InfiniteListFooter', () => {
    it('mostra o botão Carregar mais e o aciona pelo teclado', async () => {
        const user: UserEvent = userEvent.setup();
        const onLoadMore: (trigger: LoadMoreTrigger) => void = vi.fn();
        render(<InfiniteListFooter {...BASE} onLoadMore={onLoadMore} />);

        await user.tab();
        expect(screen.getByRole('button', { name: 'Carregar mais' })).toHaveFocus();
        await user.keyboard('{Enter}');

        expect(onLoadMore).toHaveBeenCalledTimes(1);
        expect(onLoadMore).toHaveBeenCalledWith('button');
    });

    it('carrega mais quando a sentinela entra na tela', () => {
        const onLoadMore: (trigger: LoadMoreTrigger) => void = vi.fn();
        render(<InfiniteListFooter {...BASE} onLoadMore={onLoadMore} />);

        act((): void => {
            triggerIntersection(screen.getByRole('button', { name: 'Carregar mais' }).parentElement as Element, true);
        });

        expect(onLoadMore).toHaveBeenCalledTimes(1);
        expect(onLoadMore).toHaveBeenCalledWith('sentinel');
    });

    it('marca o carregamento com aria-busy e não observa a sentinela', () => {
        const { container } = render(<InfiniteListFooter {...BASE} isLoadingMore />);

        expect(screen.getByRole('button', { name: 'Carregando…' })).toBeDisabled();
        expect(container.firstElementChild).toHaveAttribute('aria-busy', 'true');
        expect(observedElements()).toHaveLength(0);
    });

    it('mostra o erro com Tentar de novo e deixa a lista como está', async () => {
        const user: UserEvent = userEvent.setup();
        const onLoadMore: (trigger: LoadMoreTrigger) => void = vi.fn();
        render(<InfiniteListFooter {...BASE} isError onLoadMore={onLoadMore} />);

        expect(screen.getByRole('alert')).toHaveTextContent('Não deu para carregar mais itens.');
        expect(observedElements()).toHaveLength(0);
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

        expect(onLoadMore).toHaveBeenCalledTimes(1);
    });

    it('avisa o fim da lista sem botão', () => {
        render(<InfiniteListFooter {...BASE} hasMore={false} />);

        expect(screen.getByText('Você chegou ao fim')).toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('anuncia quantos itens novos chegaram, e não o primeiro carregamento', () => {
        const { rerender, container } = render(<InfiniteListFooter {...BASE} itemCount={0} />);
        const region: Element | null = container.querySelector('[aria-live="polite"]');

        rerender(<InfiniteListFooter {...BASE} itemCount={10} />);
        expect(region).toBeEmptyDOMElement();

        rerender(<InfiniteListFooter {...BASE} itemCount={11} />);
        expect(region).toHaveTextContent('1 item novo carregado');

        rerender(<InfiniteListFooter {...BASE} itemCount={21} />);
        expect(region).toHaveTextContent('10 itens novos carregados');

        rerender(<InfiniteListFooter {...BASE} itemCount={5} />);
        expect(region).toBeEmptyDOMElement();
    });

    it('anuncia em inglês', async () => {
        await i18n.changeLanguage('en');
        const { rerender, container } = render(<InfiniteListFooter {...BASE} />);

        rerender(<InfiniteListFooter {...BASE} itemCount={20} />);

        expect(container.querySelector('[aria-live="polite"]')).toHaveTextContent('10 new items loaded');
        expect(screen.getByRole('button', { name: 'Load more' })).toBeInTheDocument();
    });
});
