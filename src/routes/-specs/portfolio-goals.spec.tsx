import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import type { GoalsList } from '@/features/portfolio/goals/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { behindTravel, emptyGoals, goal, goalsList } from '../../../test/fixtures/goals';
import { member, membersList } from '../../../test/fixtures/members';
import { ANA } from '../../../test/fixtures/people';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import { openNavArea } from '../../../test/helpers/app-nav';

type Role = 'owner' | 'editor' | 'viewer';

function openAs(role: Role, path: string = '/portfolio/goals'): AnyRouter {
    server.use(
        http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role }))),
        ...signedInHandlers()
    );
    return renderRouterAt(path);
}

function alone(): void {
    server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
}

function serve(body: GoalsList): string[] {
    const holders: string[] = [];
    server.use(
        http.get('*/goals', ({ request }): Response => {
            holders.push(new URL(request.url).searchParams.get('holder') ?? '');
            return HttpResponse.json(body);
        })
    );
    return holders;
}

async function expand(user: UserEvent, name: string): Promise<HTMLElement> {
    const card: HTMLElement = (await screen.findByRole('heading', { name })).closest('li') as HTMLElement;
    await user.click(within(card).getByRole('button', { expanded: false }));
    return card;
}

describe('objetivos: conteúdo', () => {
    it('mostra o resumo numa linha e um cartão enxuto por objetivo', async () => {
        alone();
        serve(goalsList());
        openAs('owner');

        const list: HTMLElement = await screen.findByRole('list', { name: 'Seus objetivos' });
        const cards: HTMLElement[] = within(list)
            .getAllByRole('listitem')
            .filter((item: HTMLElement): boolean => item.classList.contains('surface-card'));
        expect(cards).toHaveLength(2);
        expect(document.body).toHaveTextContent('Guardar R$ 3.468,58 por mês');
        expect(document.body).toHaveTextContent('1 em dia');
        expect(document.body).toHaveTextContent('1 atrasado');
        expect(screen.queryByText(/concluído/)).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Sobre: Guardar por mês' })).toBeInTheDocument();
    });

    it('no cartão em dia, mostra quanto tem, o prazo, e os detalhes ao abrir', async () => {
        alone();
        serve(goalsList([goal()]));
        const user: UserEvent = userEvent.setup();
        openAs('owner');

        const card: HTMLElement = await expand(user, 'Reserva de emergência');
        expect(within(card).getByText('Em dia')).toBeInTheDocument();
        expect(within(card).getByText('R$ 22.320,00 de R$ 31.200,00')).toBeInTheDocument();
        expect(within(card).getByText('até junho de 2027')).toBeInTheDocument();
        expect(within(card).getByRole('button', { expanded: true })).toBeInTheDocument();
        expect(within(card).getByText('R$ 1.268,58 até junho de 2027')).toBeInTheDocument();
        expect(within(card).getByText('R$ 8.880,00')).toBeInTheDocument();
        expect(within(card).getByText('+R$ 380,00')).toBeInTheDocument();
        expect(within(card).getByText('Tesouro Selic 2029 60%')).toBeInTheDocument();
        expect(within(card).getByRole('link', { name: 'Editar Reserva de emergência' })).toBeInTheDocument();
    });

    it('no atrasado, diz quanto era no plano e mostra o valor fora da carteira', async () => {
        alone();
        serve(goalsList([behindTravel()]));
        const user: UserEvent = userEvent.setup();
        openAs('owner');

        const card: HTMLElement = await expand(user, 'Viagem');
        expect(within(card).getByText('Atrasado')).toBeInTheDocument();
        expect(within(card).getByText('No plano eram R$ 1.200,00 por mês.')).toBeInTheDocument();
        expect(within(card).getByText('−R$ 420,00')).toBeInTheDocument();
        expect(within(card).getByText('Fora da carteira')).toBeInTheDocument();
        expect(within(card).getByText('iShares S&P 500 25%')).toBeInTheDocument();
    });

    it('trata prazo vencido, concluído, sem prazo, ativo removido e ativo que não conta na reserva', async () => {
        alone();
        serve(
            goalsList([
                goal({ status: 'overdue', name: 'Atrasada', removedHoldings: 1 }),
                goal({ id: 'done', status: 'done', name: 'Pronta', remainingMinor: 0, balanceMinor: 3120000 }),
                goal({ id: 'nodate', status: 'no_date', name: 'Sem data', targetDate: null, monthlyMinor: 0, ignoredHoldings: 1 })
            ])
        );
        const user: UserEvent = userEvent.setup();
        openAs('owner');

        const overdue: HTMLElement = await expand(user, 'Atrasada');
        expect(within(overdue).getByText('Prazo vencido')).toBeInTheDocument();
        expect(within(overdue).getByText('R$ 8.880,00 · o prazo era junho de 2027')).toBeInTheDocument();
        expect(within(overdue).getByText('1 ativo foi removido da carteira')).toBeInTheDocument();
        const undated: HTMLElement = await expand(user, 'Sem data');
        expect(within(undated).getAllByText(/sem prazo/i).length).toBeGreaterThan(0);
        expect(within(undated).getByText('Sem prazo, sem valor por mês. Dê um prazo para a Vera calcular.')).toBeInTheDocument();
        expect(within(undated).getByText('1 ativo não conta: a reserva só usa renda fixa com liquidez diária')).toBeInTheDocument();
        const done: HTMLElement = await expand(user, 'Pronta');
        expect(within(done).getByText('Objetivo atingido.')).toBeInTheDocument();
        expect(document.body).toHaveTextContent('1 concluído');
        expect(document.body).toHaveTextContent('1 sem prazo');
    });

    it('com duas pessoas, mostra o titular nos detalhes e manda o filtro para a API', async () => {
        const holders: string[] = serve(goalsList([goal({ holderUserId: ANA.userId }), behindTravel()]));
        const user: UserEvent = userEvent.setup();
        openAs('owner');

        const card: HTMLElement = await expand(user, 'Reserva de emergência');
        expect(within(card).getByText('Ana Souza')).toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: 'Conta toda' }));
        await screen.findByRole('list', { name: 'Seus objetivos' });
        expect(holders).toContain('all');
    });
});

describe('objetivos: estados', () => {
    it('mostra o estado vazio com as duas ações para quem edita', async () => {
        serve(emptyGoals());
        const router: AnyRouter = openAs('editor');
        const user: UserEvent = userEvent.setup();

        expect(await screen.findByRole('heading', { name: 'Nenhum objetivo criado' })).toBeInTheDocument();
        expect(screen.getByText(/A Vera calcula quanto guardar por mês/)).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Criar outro objetivo' })).toBeInTheDocument();
        await user.click(screen.getByRole('link', { name: 'Criar reserva de emergência' }));
        expect(router.state.location.search).toMatchObject({ create: 'emergency_reserve' });
    });

    it('esconde as ações de criar do Leitor', async () => {
        serve(emptyGoals());
        openAs('viewer');

        expect(await screen.findByRole('heading', { name: 'Nenhum objetivo criado' })).toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Criar/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: 'Novo objetivo' })).not.toBeInTheDocument();
    });

    it('mostra o botão Novo objetivo para o Editor e não para o Leitor, com a lista cheia', async () => {
        serve(goalsList());
        openAs('editor');
        expect(await screen.findByRole('link', { name: 'Novo objetivo' })).toBeInTheDocument();
    });

    it('o Leitor vê os cartões, sem ação de criar', async () => {
        serve(goalsList());
        openAs('viewer');
        await screen.findByRole('list', { name: 'Seus objetivos' });
        expect(screen.queryByRole('link', { name: 'Novo objetivo' })).not.toBeInTheDocument();
    });

    it('com filtro de titular e nenhum objetivo, pede para trocar o filtro', async () => {
        serve(emptyGoals());
        openAs('owner', `/portfolio/goals?holder=${ANA.userId}`);
        expect(await screen.findByRole('heading', { name: 'Nenhum objetivo deste titular' })).toBeInTheDocument();
    });

    it('mostra o erro traduzido e deixa tentar de novo', async () => {
        server.use(
            http.get('*/goals', (): Response =>
                HttpResponse.json(
                    { type: 'identity.unauthorized', title: 'x', status: 500, detail: 'boom', requestId: 'r1' },
                    { status: 500 }
                )
            )
        );
        openAs('owner');
        expect(await screen.findByText('Não foi possível carregar os objetivos')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
});

describe('objetivos: navegação', () => {
    it('marca Objetivos no menu Patrimônio, depois de Aportar', async () => {
        alone();
        serve(goalsList());
        openAs('owner');

        const flyout: HTMLElement = await openNavArea(userEvent.setup(), 'Patrimônio');
        const labels: string[] = within(flyout)
            .getAllByRole('link')
            .map((link: HTMLElement): string => link.textContent ?? '');
        expect(within(flyout).getByRole('link', { name: 'Objetivos' })).toHaveAttribute('aria-current', 'page');
        expect(labels).toEqual(['Visão geral', 'Aportar', 'Objetivos', 'Meus ativos']);
    });

    it('degrada um parâmetro create inválido sem lançar', async () => {
        alone();
        serve(goalsList());
        const router: AnyRouter = openAs('owner', '/portfolio/goals?create=talvez');
        await screen.findByRole('list', { name: 'Seus objetivos' });
        expect(router.state.location.search).toEqual({});
    });
});
