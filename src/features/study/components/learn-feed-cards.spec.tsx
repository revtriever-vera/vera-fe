import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { fireEvent, screen, within } from '@testing-library/react';
import { feedDocument, feedStudy, feedSuggestion, learnFeedPage } from '../../../../test/fixtures/study';
import { renderInRouter } from '../../../../test/helpers/render-in-router';
import { server } from '../../../../test/msw/server';
import type { LearnFeedItem } from '../types';
import { LearnFeed } from './learn-feed';

function serve(items: readonly LearnFeedItem[]): void {
    server.use(http.get('*/learn/feed', (): Response => HttpResponse.json(learnFeedPage(items))));
}

async function card(name: string): Promise<HTMLElement> {
    return screen.findByRole('article', { name });
}

describe('LearnFeed: card de documento', () => {
    it('mostra ticker, tipo, data, resumo, peso e o link do documento oficial em nova aba', async () => {
        serve([feedDocument()]);
        renderInRouter(<LearnFeed search={{}} />);

        const doc: HTMLElement = await card('Comunicação sobre aquisição de ativos');
        expect(within(doc).getByText('PETR4')).toBeInTheDocument();
        expect(within(doc).getByText('Fato relevante')).toBeInTheDocument();
        expect(within(doc).getByText('27/11/2026')).toBeInTheDocument();
        expect(within(doc).getByText('A companhia comprou duas refinarias e vai pagar em três parcelas.')).toBeInTheDocument();
        expect(within(doc).getByText('PETR4 é 8% da sua carteira.')).toBeInTheDocument();
        const link: HTMLElement = within(doc).getByRole('link', { name: 'Ver documento de PETR4 (abre em nova aba)' });
        expect(link).toHaveAttribute('href', 'https://www.rad.cvm.gov.br/doc/1');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
    });

    it('sem resumo mostra o título e diz que o resumo está indisponível', async () => {
        serve([feedDocument({ summaryAvailable: false, summary: 'Resumo indisponível', kind: null, weightLine: null })]);
        renderInRouter(<LearnFeed search={{}} />);

        const doc: HTMLElement = await card('Comunicação sobre aquisição de ativos');
        expect(within(doc).getByText('Resumo indisponível')).toBeInTheDocument();
        expect(within(doc).getByText('Documento')).toBeInTheDocument();
    });

    it('o logo é decorativo, carrega sem referrer e, quando falha, vira o monograma', async () => {
        serve([feedDocument()]);
        renderInRouter(<LearnFeed search={{}} />);
        await card('Comunicação sobre aquisição de ativos');

        const image: HTMLImageElement | null = document.querySelector('img');
        expect(image).toHaveAttribute('alt', '');
        expect(image).toHaveAttribute('loading', 'lazy');
        expect(image).toHaveAttribute('decoding', 'async');
        expect(image).toHaveAttribute('referrerpolicy', 'no-referrer');
        fireEvent.error(image as HTMLImageElement);
        expect(document.querySelector('img')).toBeNull();
        expect(screen.getByText('PETR')).toBeInTheDocument();
    });
});

describe('LearnFeed: card de material', () => {
    it('mostra a imagem da B3 com a fonte e o título leva à página do material', async () => {
        serve([feedStudy({ imageUrl: 'https://cdn.borainvestir.b3.com.br/fgc.jpg' })]);
        renderInRouter(<LearnFeed search={{}} />);

        const study: HTMLElement = await card('O que o FGC cobre');
        expect(within(study).getByText('B3')).toBeInTheDocument();
        expect(document.querySelector('img')).toHaveAttribute('src', 'https://cdn.borainvestir.b3.com.br/fgc.jpg');
        expect(within(study).getByRole('link', { name: 'O que o FGC cobre' })).toHaveAttribute('href', '/learn/b3-fgc');
        expect(within(study).queryByText('Para você')).not.toBeInTheDocument();
    });

    it('sem imagem ou com endereço que não é https usa a capa da Vera, sem img', async () => {
        serve([feedStudy(), feedStudy({ id: 'b3-x', title: 'Outro', imageUrl: 'http://cdn.borainvestir.b3.com.br/x.jpg' })]);
        renderInRouter(<LearnFeed search={{}} />);

        await card('Outro');
        expect(document.querySelector('img')).toBeNull();
    });

    it('a sugestão tem o selo Para você e o motivo', async () => {
        serve([feedSuggestion()]);
        renderInRouter(<LearnFeed search={{}} />);

        const study: HTMLElement = await card('Fundos imobiliários');
        expect(within(study).getByText('Para você')).toBeInTheDocument();
        expect(within(study).getByText('Seus FIIs são 42% do patrimônio.')).toBeInTheDocument();
    });
});
