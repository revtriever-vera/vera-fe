import { afterEach, describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { track } from '@/shared/lib/analytics';
import type { ExplainTopic } from '@/shared/lib/explain/explain-topic.types';
import { i18n } from '@/shared/lib/i18n';
import { studyCatalog, studyMaterials } from '../../../../test/fixtures/study';
import { server } from '../../../../test/msw/server';
import { renderWithProviders } from '../../../../test/render';
import { StudyExplain } from './study-explain';

const FGC: ExplainTopic = { trigger: 'fgc_over_limit', classKey: null };

function serveCatalog(): string[] {
    const paths: string[] = [];
    server.events.on('request:start', ({ request }: { request: Request }): void => {
        paths.push(new URL(request.url).pathname);
    });
    server.use(http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))));
    return paths;
}

async function openPanel(user: UserEvent, name: RegExp = /^Entenda/): Promise<HTMLElement> {
    await user.click(await screen.findByRole('button', { name }));
    return screen.findByRole('dialog', { name: 'Material de estudo' });
}

afterEach(async () => {
    server.events.removeAllListeners();
    await i18n.changeLanguage('pt-BR');
});

describe('StudyExplain: painel', () => {
    it('abre o painel com a fonte, o título, o resumo e o link para a fonte em nova aba', async () => {
        serveCatalog();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={FGC} point="fgc_alert" />);

        const panel: HTMLElement = await openPanel(user, /^Entenda: O que o FGC cobre$/);

        expect(within(panel).getByText('B3')).toBeInTheDocument();
        expect(within(panel).getByRole('heading', { name: 'O que o FGC cobre' })).toBeInTheDocument();
        expect(within(panel).getByText('Explica o limite de R$ 250 mil por CPF e por conglomerado.')).toBeInTheDocument();
        const link: HTMLElement = within(panel).getByRole('link', { name: 'Ler no site da B3 (abre em nova aba)' });
        expect(link).toHaveAttribute('href', 'https://borainvestir.b3.com.br/fgc');
        expect(link).toHaveAttribute('target', '_blank');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(within(panel).queryByText('O conteúdo da fonte está em português.')).not.toBeInTheDocument();
        expect(track).toHaveBeenCalledWith('study_explain_opened', { point: 'fgc_alert', materialId: 'b3-fgc' });
    });

    it('registra a abertura da fonte com o material e o ponto', async () => {
        serveCatalog();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={{ trigger: 'cut_suggested', classKey: null }} point="cuts_status" />);
        const panel: HTMLElement = await openPanel(user);

        await user.click(within(panel).getByRole('link', { name: /Ler no site do Banco Central/ }));

        expect(track).toHaveBeenCalledWith('study_source_opened', { point: 'cuts_status', materialId: 'bcb-sufoco' });
    });

    it('PDF diz PDF no botão', async () => {
        serveCatalog();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={{ trigger: 'spending_above_average', classKey: null }} point="spending_above_average" />);
        const panel: HTMLElement = await openPanel(user);

        expect(within(panel).getByRole('link', { name: 'Ler o PDF do Banco Central (abre em nova aba)' })).toBeInTheDocument();
    });

    it('mostra até dois materiais, o da classe do título primeiro', async () => {
        serveCatalog();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={{ trigger: 'maturity_soon', classKey: 'rf_ipca' }} point="maturity_alert" />);
        const panel: HTMLElement = await openPanel(user, /^Entenda: Tesouro IPCA\+$/);

        expect(
            within(panel)
                .getAllByRole('heading')
                .map((heading: HTMLElement): string | null => heading.textContent)
        ).toEqual(['Tesouro IPCA+', 'Vender antes ou levar ao vencimento']);
    });

    it('fecha com Esc e devolve o foco ao Entenda', async () => {
        serveCatalog();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={FGC} point="fgc_alert" />);
        await openPanel(user);

        await user.keyboard('{Escape}');

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(screen.getByRole('button', { name: /^Entenda/ })).toHaveFocus();
    });

    it('fecha com o toque fora', async () => {
        serveCatalog();
        const user: UserEvent = userEvent.setup();
        renderWithProviders(<StudyExplain topic={FGC} point="fgc_alert" />);
        await openPanel(user);

        await user.click(document.body);

        await waitFor(() => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
    });
});
