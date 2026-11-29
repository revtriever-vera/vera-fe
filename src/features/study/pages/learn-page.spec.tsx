import { afterEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import { studyCatalog, studyMaterial, studyMaterials, studySuggestion, studySuggestions } from '../../../../test/fixtures/study';
import { server } from '../../../../test/msw/server';
import { renderWithProviders } from '../../../../test/render';
import type { StudySuggestion } from '../types';
import { LearnPage } from './learn-page';

vi.mock('@/shared/lib/analytics', () => ({ track: vi.fn() }));

function problem(status: number): Response {
    return HttpResponse.json({ type: 'x', title: 'x', status, detail: 'x', requestId: null }, { status });
}

function serve(suggestions: readonly StudySuggestion[] = []): void {
    server.use(
        http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))),
        http.get('*/study/suggestions', () => HttpResponse.json(studySuggestions(suggestions)))
    );
}

async function library(): Promise<HTMLElement> {
    return screen.findByRole('region', { name: 'Biblioteca' });
}

afterEach(async () => {
    server.events.removeAllListeners();
    window.localStorage.clear();
    vi.mocked(track).mockClear();
    await i18n.changeLanguage('pt-BR');
});

describe('LearnPage: para a sua situação', () => {
    it('mostra o material com o motivo vindo da API', async () => {
        serve([studySuggestion()]);
        renderWithProviders(<LearnPage />);

        const region: HTMLElement = await screen.findByRole('region', { name: 'Para a sua situação' });
        expect(within(region).getByText('Seus FIIs são 42% do patrimônio.')).toBeInTheDocument();
        expect(within(region).getByRole('heading', { name: 'Fundos imobiliários' })).toBeInTheDocument();
        expect(within(region).getByRole('link', { name: 'Ler no site da CVM (abre em nova aba)' })).toHaveAttribute(
            'href',
            'https://www.gov.br/investidor/fii'
        );
    });

    it('sem sugestão a parte não aparece e a tela abre na biblioteca', async () => {
        serve();
        renderWithProviders(<LearnPage />);

        expect(await library()).toBeInTheDocument();
        await waitFor(() => {
            expect(screen.queryByRole('status')).not.toBeInTheDocument();
        });
        expect(screen.queryByRole('heading', { name: 'Para a sua situação' })).not.toBeInTheDocument();
    });

    it('com as sugestões falhando a biblioteca aparece e dá para tentar de novo', async () => {
        server.use(
            http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))),
            http.get('*/study/suggestions', () => problem(500))
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<LearnPage />);

        expect(await within(await library()).findByRole('heading', { name: 'O que o FGC cobre' })).toBeInTheDocument();
        expect(await screen.findByText('Não foi possível ler a sua situação agora. A biblioteca continua abaixo.')).toBeInTheDocument();
        serve([studySuggestion()]);
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await screen.findByText('Seus FIIs são 42% do patrimônio.')).toBeInTheDocument();
    });
});

describe('LearnPage: material indicado', () => {
    it('abre o material do link no topo e não o repete nas sugestões', async () => {
        serve([
            studySuggestion(),
            studySuggestion({ trigger: 'fgc_over_limit', classKey: null, reason: 'FGC.', material: studyMaterial() })
        ]);
        renderWithProviders(<LearnPage materialId="b3-fgc" />);

        const focus: HTMLElement = await screen.findByRole('region', { name: 'Material indicado' });
        expect(within(focus).getByRole('heading', { name: 'O que o FGC cobre' })).toBeInTheDocument();
        const region: HTMLElement = await screen.findByRole('region', { name: 'Para a sua situação' });
        expect(within(region).queryByText('FGC.')).not.toBeInTheDocument();
        expect(within(region).getByText('Seus FIIs são 42% do patrimônio.')).toBeInTheDocument();
    });

    it('um id que não existe abre a tela normal', async () => {
        serve();
        renderWithProviders(<LearnPage materialId="nao-existe" />);

        expect(await library()).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Material indicado' })).not.toBeInTheDocument();
    });
});
