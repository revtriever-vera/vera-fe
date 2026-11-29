import { afterEach, describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { cleanup, screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { track } from '@/shared/lib/analytics';
import { i18n } from '@/shared/lib/i18n';
import { studyCatalog, studyMaterial, studyMaterials } from '../../../../test/fixtures/study';
import { server } from '../../../../test/msw/server';
import { renderWithProviders } from '../../../../test/render';
import type { StudyMaterial } from '../types';
import { LearnPage } from './learn-page';

vi.mock('@/shared/lib/analytics', () => ({ track: vi.fn() }));

function serveMaterials(items: readonly StudyMaterial[] = studyCatalog()): void {
    server.use(http.get('*/study/materials', () => HttpResponse.json(studyMaterials(items))));
}

function recordPaths(): string[] {
    const paths: string[] = [];
    server.events.on('request:start', ({ request }: { request: Request }): void => {
        paths.push(new URL(request.url).pathname);
    });
    return paths;
}

async function library(): Promise<HTMLElement> {
    return screen.findByRole('region', { name: 'Biblioteca' });
}

function themeHeadings(region: HTMLElement): readonly string[] {
    return within(region)
        .getAllByRole('heading', { level: 3 })
        .map((heading: HTMLElement) => heading.textContent ?? '');
}

async function chooseTheme(user: UserEvent, name: string): Promise<void> {
    await user.click(screen.getByRole('combobox', { name: 'Tema' }));
    await user.click(await screen.findByRole('option', { name }));
}

afterEach(async () => {
    server.events.removeAllListeners();
    window.localStorage.clear();
    vi.mocked(track).mockClear();
    await i18n.changeLanguage('pt-BR');
});

describe('LearnPage: biblioteca', () => {
    it('agrupa por tema e o filtro só tem os temas com material', async () => {
        serveMaterials([studyMaterial(), studyMaterial({ id: 'bcb-caderno', theme: 'orcamento', title: 'Caderno' })]);
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<LearnPage />);

        expect(themeHeadings(await library())).toEqual(['FGC', 'Orçamento']);
        await user.click(screen.getByRole('combobox', { name: 'Tema' }));
        const options: readonly string[] = (await screen.findAllByRole('option')).map((option: HTMLElement) => option.textContent ?? '');
        expect(options).toEqual(['Todos os temas', 'FGC', 'Orçamento']);
    });

    it('o filtro mostra só o tema escolhido e lembra dele na próxima visita', async () => {
        serveMaterials();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<LearnPage />);

        await library();
        await chooseTheme(user, 'Orçamento');
        expect(themeHeadings(await library())).toEqual(['Orçamento']);
        cleanup();
        renderWithProviders(<LearnPage />);
        expect(themeHeadings(await library())).toEqual(['Orçamento']);
    });

    it('um tema lembrado que sumiu da conta volta para todos os temas', async () => {
        window.localStorage.setItem('vera.study.theme', 'dividas');
        serveMaterials([studyMaterial(), studyMaterial({ id: 'x', theme: 'orcamento' })]);
        renderWithProviders(<LearnPage />);

        expect(themeHeadings(await library())).toEqual(['FGC', 'Orçamento']);
    });

    it('os links abrem em nova aba, o PDF diz PDF e a abertura é registrada', async () => {
        serveMaterials();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<LearnPage />);

        const region: HTMLElement = await library();
        const pdf: HTMLElement = within(region).getByRole('link', { name: 'Ler o PDF do Banco Central (abre em nova aba)' });
        expect(pdf).toHaveAttribute('target', '_blank');
        expect(pdf).toHaveAttribute('rel', 'noopener noreferrer');
        await user.click(pdf);
        expect(track).toHaveBeenCalledWith('study_source_opened', { point: 'learn_library', materialId: 'bcb-caderno' });
    });

    it('na conta em inglês cada material diz que a fonte está em português', async () => {
        await i18n.changeLanguage('en');
        serveMaterials([studyMaterial(), studyMaterial({ id: 'x', theme: 'orcamento' })]);
        renderWithProviders(<LearnPage />);

        const region: HTMLElement = await screen.findByRole('region', { name: 'Library' });
        expect(within(region).getAllByText('The source content is in Portuguese.')).toHaveLength(2);
    });

    it('em português não mostra o aviso de idioma e tem a linha da fonte embaixo', async () => {
        serveMaterials();
        renderWithProviders(<LearnPage />);

        await library();
        expect(screen.queryByText('O conteúdo da fonte está em português.')).not.toBeInTheDocument();
        expect(screen.getByText(/Isto não é uma recomendação de compra ou venda\.$/)).toBeInTheDocument();
    });

    it('só chama as rotas de estudo, nenhuma de IA', async () => {
        const paths: string[] = recordPaths();
        serveMaterials();
        renderWithProviders(<LearnPage />);

        await library();
        await waitFor(() => {
            expect(paths).toContain('/study/suggestions');
        });
        expect(new Set(paths)).toEqual(new Set(['/study/materials', '/study/suggestions']));
    });
});

describe('LearnPage: biblioteca indisponível', () => {
    it('com a biblioteca falhando mostra o erro e tenta de novo', async () => {
        server.use(
            http.get('*/study/materials', () =>
                HttpResponse.json({ type: 'x', title: 'x', status: 500, detail: 'x', requestId: null }, { status: 500 })
            )
        );
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<LearnPage />);

        expect(await screen.findByText('Não foi possível carregar a biblioteca.')).toBeInTheDocument();
        serveMaterials();
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await library()).toBeInTheDocument();
    });

    it('sem material para os módulos ligados diz isso', async () => {
        serveMaterials([]);
        renderWithProviders(<LearnPage />);

        expect(await screen.findByText('Nenhum material para os módulos ligados nesta conta.')).toBeInTheDocument();
    });
});
