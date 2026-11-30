import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { localTodayIso } from '@/features/portfolio/assets/lib/fixed-income-defaults';
import type { CreateGoalBody, GoalView, UpdateGoalBody } from '@/features/portfolio/goals/types';
import type { HoldingsResponse, HoldingView } from '@/features/portfolio/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { behindTravel, emergencySuggestion, goal, goalHolding, goalsList } from '../../../test/fixtures/goals';
import { member, membersList } from '../../../test/fixtures/members';
import { holding } from '../../../test/fixtures/portfolio';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

type Role = 'owner' | 'editor' | 'viewer';

const SELIC_ID: string = '00000000-0000-4000-8000-0000000000c1';
const IVVB_ID: string = '00000000-0000-4000-8000-0000000000c2';
const NEXT_YEAR: string = String(Number(localTodayIso().slice(0, 4)) + 2);

function selic(overrides: Partial<HoldingView> = {}): HoldingView {
    return holding({
        kind: 'fixed_income',
        id: SELIC_ID,
        symbol: 'Tesouro Selic 2029',
        name: 'Tesouro Selic 2029',
        typeGroup: 'tesouro',
        dailyLiquidity: true,
        ...overrides
    });
}

function holdings(daily: boolean = true): HoldingsResponse {
    return {
        baseCurrency: 'BRL',
        asOf: '2026-11-20',
        data: [
            holding({ kind: 'position', id: IVVB_ID, symbol: 'IVVB11', name: 'iShares S&P 500', typeGroup: 'acoes_br' }),
            selic({ dailyLiquidity: daily })
        ]
    };
}

function open(role: Role, path: string, options: { readonly alone?: boolean; readonly daily?: boolean } = {}): AnyRouter {
    server.use(
        http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role }))),
        ...signedInHandlers(),
        http.get('*/portfolio/holdings', (): Response => HttpResponse.json(holdings(options.daily ?? true)))
    );
    if (options.alone ?? true) {
        server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
    }
    return renderRouterAt(path);
}

function serveGoals(items: readonly GoalView[]): void {
    server.use(http.get('*/goals', (): Response => HttpResponse.json(goalsList(items))));
}

function serveSuggestion(months: number[] = []): void {
    server.use(
        http.get('*/goals/emergency-suggestion', ({ request }): Response => {
            const asked: number = Number(new URL(request.url).searchParams.get('months') ?? 6);
            months.push(asked);
            return HttpResponse.json(emergencySuggestion({ months: asked, suggestedMinor: 520000 * asked }));
        })
    );
}

function captureCreate(): CreateGoalBody[] {
    const bodies: CreateGoalBody[] = [];
    server.use(
        http.post('*/goals', async ({ request }): Promise<Response> => {
            bodies.push((await request.json()) as CreateGoalBody);
            return HttpResponse.json(goal(), { status: 201 });
        })
    );
    return bodies;
}

function captureUpdate(): UpdateGoalBody[] {
    const bodies: UpdateGoalBody[] = [];
    server.use(
        http.patch('*/goals/:id', async ({ request }): Promise<Response> => {
            bodies.push((await request.json()) as UpdateGoalBody);
            return HttpResponse.json(goal());
        })
    );
    return bodies;
}

async function readyDialog(name: string): Promise<HTMLElement> {
    await screen.findByRole('textbox', { name: 'Nome' });
    return screen.getByRole('dialog', { name });
}

function problem(type: string, status: number): Response {
    return HttpResponse.json({ type, title: 'x', status, detail: 'd', requestId: 'r1' }, { status });
}

async function pickMonth(user: UserEvent, dialog: HTMLElement, month: string, year: string): Promise<void> {
    await user.click(within(dialog).getByRole('combobox', { name: /Mês/ }));
    await user.click(await screen.findByRole('option', { name: month }));
    await user.click(within(dialog).getByRole('combobox', { name: /Ano/ }));
    await user.click(await screen.findByRole('option', { name: year }));
}

async function submit(user: UserEvent, dialog: HTMLElement, label: string = 'Criar objetivo'): Promise<void> {
    await user.click(within(dialog).getByRole('button', { name: label }));
}

describe('objetivos: criar a reserva', () => {
    it('usa 6 meses dos gastos, deixa sem prazo e a Vera separa da renda fixa de liquidez diária', async () => {
        serveGoals([]);
        serveSuggestion();
        const bodies: CreateGoalBody[] = captureCreate();
        const router: AnyRouter = open('owner', '/portfolio/goals?create=emergency_reserve');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        expect(within(dialog).getByRole('button', { name: /Reserva de emergência/, pressed: true })).toBeInTheDocument();
        await user.click(await within(dialog).findByRole('button', { name: /^Usar R\$\s31\.200,00 \(6 meses dos seus gastos\)$/ }));
        expect(within(dialog).getByLabelText('Quanto')).toHaveValue('31.200,00');
        expect(within(dialog).getByText(/só renda fixa com liquidez diária conta/)).toBeInTheDocument();
        expect(await within(dialog).findByText(/A Vera separa R\$\s31\.200,12 da sua renda fixa de liquidez diária/)).toBeInTheDocument();
        expect(within(dialog).queryByText('iShares S&P 500')).not.toBeInTheDocument();
        await submit(user, dialog);

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toEqual({
            kind: 'emergency_reserve',
            name: 'Reserva de emergência',
            targetMinor: 3120000,
            targetDate: null,
            manualMinor: 0,
            reserveMonths: 6,
            holdings: [{ kind: 'fixed_income', holdingId: SELIC_ID, shareBps: 4127 }]
        });
        expect(await screen.findByText('Objetivo criado.')).toBeInTheDocument();
        await waitFor((): void => {
            expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        });
        expect(router.state.location.search).toEqual({});
    });

    it('em Ajustar, só mostra a renda fixa de liquidez diária e volta para a escolha da Vera', async () => {
        serveGoals([]);
        serveSuggestion();
        const bodies: CreateGoalBody[] = captureCreate();
        open('owner', '/portfolio/goals?create=emergency_reserve');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        await user.type(within(dialog).getByLabelText('Quanto'), '10000');
        await user.click(await within(dialog).findByRole('button', { name: 'Ajustar' }));
        expect(within(dialog).queryByLabelText('IVVB11 · iShares S&P 500 (parte em %)')).not.toBeInTheDocument();
        await user.type(within(dialog).getByLabelText('Tesouro Selic 2029 (parte em %)'), '50');
        expect(within(dialog).getByRole('button', { name: 'Deixar a Vera escolher' })).toBeInTheDocument();
        await pickMonth(user, dialog, 'Março', NEXT_YEAR);
        await submit(user, dialog);

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toMatchObject({
            targetDate: `${NEXT_YEAR}-03-31`,
            holdings: [{ kind: 'fixed_income', holdingId: SELIC_ID, shareBps: 5000 }]
        });
    });

    it('sem renda fixa de liquidez diária, explica e pede o que está fora da carteira', async () => {
        serveGoals([]);
        serveSuggestion();
        open('owner', '/portfolio/goals?create=emergency_reserve', { daily: false });

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        expect(await within(dialog).findByText(/Você ainda não tem renda fixa com liquidez diária na carteira/)).toBeInTheDocument();
        expect(within(dialog).getByLabelText('Fora da carteira (opcional)')).toBeInTheDocument();
        expect(within(dialog).queryByRole('button', { name: 'Ajustar' })).not.toBeInTheDocument();
    });

    it('avisa que já existe uma reserva e leva para editar a que existe', async () => {
        serveGoals([goal()]);
        serveSuggestion();
        const router: AnyRouter = open('owner', '/portfolio/goals?create=emergency_reserve');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        expect(within(dialog).getByText(/Você já tem uma reserva de emergência\./)).toBeInTheDocument();
        await user.click(within(dialog).getByRole('link', { name: 'Editar a que existe' }));
        await waitFor((): void => {
            expect(router.state.location.search).toMatchObject({ edit: goal().id });
        });
    });

    it('traduz a recusa da API para ativo que não é de liquidez diária', async () => {
        serveGoals([]);
        serveSuggestion();
        server.use(http.post('*/goals', (): Response => problem('goals.reserve_holding_not_daily_liquidity', 422)));
        open('owner', '/portfolio/goals?create=emergency_reserve');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        await user.type(within(dialog).getByLabelText('Quanto'), '1000');
        await submit(user, dialog);
        expect(
            await within(dialog).findByText('A reserva só aceita renda fixa com liquidez diária. Tire os outros ativos e tente de novo.')
        ).toBeInTheDocument();
    });
});

describe('objetivos: criar outro objetivo', () => {
    it('pelo Novo objetivo, nenhum tipo vem marcado e mostra o que falta preencher', async () => {
        serveGoals([]);
        const asked: number[] = [];
        serveSuggestion(asked);
        open('owner', '/portfolio/goals?create=new');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        expect(within(dialog).queryByRole('button', { pressed: true })).not.toBeInTheDocument();
        await submit(user, dialog);
        expect(await within(dialog).findByText('Dê um nome ao objetivo')).toBeInTheDocument();
        expect(within(dialog).getByText('Diga quanto')).toBeInTheDocument();
        expect(within(dialog).getByText('Diga até quando')).toBeInTheDocument();
        expect(asked).toEqual([]);
    });

    it('escolhe Carro, o mês e o ano, e o valor fora da carteira dentro do opcional', async () => {
        serveGoals([]);
        const bodies: CreateGoalBody[] = captureCreate();
        open('owner', '/portfolio/goals?create=new');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        await user.click(within(dialog).getByRole('button', { name: 'Carro' }));
        expect(within(dialog).getByRole('textbox', { name: 'Nome' })).toHaveValue('Carro');
        await user.type(within(dialog).getByLabelText('Quanto'), '50000');
        await pickMonth(user, dialog, 'Março', NEXT_YEAR);
        const toggle: HTMLElement = within(dialog).getByRole('button', { name: /Escolher de onde vem o dinheiro/ });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        await user.click(toggle);
        await user.type(within(dialog).getByLabelText('Fora da carteira'), '1000');
        await submit(user, dialog);

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toEqual({
            kind: 'car',
            name: 'Carro',
            targetMinor: 5000000,
            targetDate: `${NEXT_YEAR}-03-31`,
            manualMinor: 100000,
            holdings: []
        });
    });

    it('recusa a parte que passa do que está livre e mostra quanto sobra', async () => {
        serveGoals([goal({ holdings: [goalHolding({ holdingId: SELIC_ID, shareBps: 7000 })] })]);
        open('owner', '/portfolio/goals?create=other');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        await user.click(within(dialog).getByRole('button', { name: /Escolher de onde vem o dinheiro/ }));
        const field: HTMLElement = await within(dialog).findByLabelText('Tesouro Selic 2029 (parte em %)');
        expect(within(dialog).getByText('Livre: 30% deste ativo')).toBeInTheDocument();
        await user.type(field, '40');
        await submit(user, dialog);
        expect(await within(dialog).findByText('A parte passa do que está livre neste ativo')).toBeInTheDocument();
    });

    it('traduz o erro da API sem fechar o modal', async () => {
        serveGoals([]);
        server.use(http.post('*/goals', (): Response => problem('goals.limit_reached', 422)));
        open('owner', '/portfolio/goals?create=other');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        await user.type(within(dialog).getByRole('textbox', { name: 'Nome' }), 'Casa');
        await user.type(within(dialog).getByLabelText('Quanto'), '1000');
        await pickMonth(user, dialog, 'Março', NEXT_YEAR);
        await submit(user, dialog);
        expect(
            await within(dialog).findByText('A conta chegou ao limite de 20 objetivos. Remova um para criar outro.')
        ).toBeInTheDocument();
        expect(screen.getByRole('dialog')).toBeInTheDocument();
    });

    it('com duas pessoas, pergunta o titular e envia Conta toda por padrão', async () => {
        serveGoals([]);
        const bodies: CreateGoalBody[] = captureCreate();
        open('owner', '/portfolio/goals?create=other', { alone: false });
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Novo objetivo');
        expect(await within(dialog).findByText('Titular')).toBeInTheDocument();
        await user.type(within(dialog).getByRole('textbox', { name: 'Nome' }), 'Barco');
        await user.type(within(dialog).getByLabelText('Quanto'), '50000');
        await pickMonth(user, dialog, 'Janeiro', NEXT_YEAR);
        await submit(user, dialog);

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toMatchObject({ kind: 'other', name: 'Barco', holderUserId: null });
    });
});

describe('objetivos: editar', () => {
    it('abre pelo botão do cartão, com a parte de cada ativo, e envia só o que mudou', async () => {
        serveGoals([goal({ holdings: [goalHolding({ holdingId: SELIC_ID, shareBps: 6000 })] })]);
        serveSuggestion();
        const bodies: UpdateGoalBody[] = captureUpdate();
        const router: AnyRouter = open('editor', '/portfolio/goals');
        const user: UserEvent = userEvent.setup();

        await user.click(await screen.findByRole('link', { name: 'Editar Reserva de emergência' }));
        expect(router.state.location.search).toMatchObject({ edit: expect.any(String) as string });
        const dialog: HTMLElement = await readyDialog('Editar Reserva de emergência');
        expect(within(dialog).queryByRole('button', { name: 'Viagem' })).not.toBeInTheDocument();
        expect(within(dialog).getByLabelText('Quanto')).toHaveValue('31.200,00');
        expect(await within(dialog).findByLabelText('Tesouro Selic 2029 (parte em %)')).toHaveValue('60');
        await user.type(within(dialog).getByLabelText('Fora da carteira (opcional)'), '2500');
        await submit(user, dialog, 'Salvar');

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toEqual({ manualMinor: 250000 });
        expect(await screen.findByText('Objetivo salvo.')).toBeInTheDocument();
    });

    it('mostra a média que mudou e atualiza o valor da reserva', async () => {
        const reserve: GoalView = goal({
            reserve: { months: 12, baseMinor: 260000, averageMinor: 590000, suggestedMinor: 7080000, deltaBps: 2692, shouldUpdate: true }
        });
        serveGoals([reserve]);
        serveSuggestion();
        const bodies: UpdateGoalBody[] = captureUpdate();
        open('owner', `/portfolio/goals?edit=${reserve.id}`);
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Editar Reserva de emergência');
        expect(within(dialog).getByText('Sua média de gastos mudou para R$ 5.900,00. Reserva sugerida: R$ 70.800,00.')).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Atualizar o valor' }));
        expect(within(dialog).getByLabelText('Quanto')).toHaveValue('70.800,00');
        await submit(user, dialog, 'Salvar');

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toEqual({ targetMinor: 7080000 });
    });

    it('troca a parte de um ativo de outro objetivo, com o opcional já aberto', async () => {
        serveGoals([
            behindTravel({
                holdings: [goalHolding({ kind: 'position', holdingId: IVVB_ID, shareBps: 2500, name: 'iShares S&P 500', symbol: 'IVVB11' })]
            })
        ]);
        const bodies: UpdateGoalBody[] = captureUpdate();
        open('owner', '/portfolio/goals?edit=00000000-0000-4000-8000-0000000000b2');
        const user: UserEvent = userEvent.setup();

        const dialog: HTMLElement = await readyDialog('Editar Viagem');
        const field: HTMLElement = await within(dialog).findByLabelText('IVVB11 · iShares S&P 500 (parte em %)');
        expect(field).toHaveValue('25');
        await user.clear(field);
        await user.type(field, '50');
        await submit(user, dialog, 'Salvar');

        await waitFor((): void => {
            expect(bodies).toHaveLength(1);
        });
        expect(bodies[0]).toEqual({ holdings: [{ kind: 'position', holdingId: IVVB_ID, shareBps: 5000 }] });
    });

    it('avisa quando o objetivo do link não existe mais', async () => {
        serveGoals([goal()]);
        open('owner', '/portfolio/goals?edit=00000000-0000-4000-8000-0000000000ff');

        const dialog: HTMLElement = await screen.findByRole('dialog');
        expect(await within(dialog).findByText('Não foi possível abrir o objetivo')).toBeInTheDocument();
    });
});

describe('objetivos: papéis', () => {
    it('o Leitor não vê o botão de editar nem abre o modal pelo link', async () => {
        serveGoals([goal()]);
        open('viewer', '/portfolio/goals?create=other');

        await screen.findByRole('list', { name: 'Seus objetivos' });
        expect(screen.queryByRole('link', { name: /Editar/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
});
