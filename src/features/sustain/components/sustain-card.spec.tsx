import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { Sustain } from '../types';
import { sessionIdentity } from '../../../../test/fixtures/auth';
import { canonicalSummary } from '../../../../test/fixtures/spending';
import {
    needsClosedMonthSustain,
    needsPortfolioDataSustain,
    needsSpendingDataSustain,
    readySustain,
    sustainIncome,
    unsupportedSustain
} from '../../../../test/fixtures/sustain';
import { PortfolioSustain } from '../../../../test/helpers/portfolio-sustain';
import { renderSignedIn } from '../../../../test/helpers/render-signed-in';
import { server } from '../../../../test/msw/server';
import { renderRouterAt } from '../../../../test/router';

const TITLE: string = 'Seu dinheiro te sustenta?';
let sustainResponses: number = 0;

beforeEach(() => {
    sustainResponses = 0;
    server.events.on('request:end', ({ request }: { readonly request: Request }): void => {
        if (new URL(request.url).pathname.endsWith('/sustain')) {
            sustainResponses += 1;
        }
    });
});

afterEach(() => {
    server.events.removeAllListeners();
});

async function sustainSettled(): Promise<void> {
    await waitFor(() => {
        expect(sustainResponses).toBeGreaterThan(0);
    });
}

function serveSustain(sustain: Sustain): void {
    server.use(http.get('*/sustain', (): Response => HttpResponse.json(sustain)));
}

async function openOverview(sustain: Sustain): Promise<void> {
    serveSustain(sustain);
    renderSignedIn(<PortfolioSustain />);
    await sustainSettled();
}

function openSpending(sustain: Sustain): void {
    server.use(http.get('*/spending/summary', (): Response => HttpResponse.json(canonicalSummary())));
    serveSustain(sustain);
    renderRouterAt('/spending', { signedIn: true });
}

function card(): HTMLElement {
    return screen.getByRole('region', { name: TITLE });
}

describe('cartão do sustento: pronto', () => {
    it('mostra a porcentagem arredondada para baixo, a renda e os fixos na Visão geral', async () => {
        await openOverview(readySustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Seus investimentos já sustentam 17% dos seus gastos.')).toBeInTheDocument();
        expect(within(region).getByText('R$ 1.240 por mês de R$ 6.900')).toBeInTheDocument();
        expect(within(region).getByText('Dos gastos fixos, já cobrem 31%.')).toBeInTheDocument();
        expect(
            within(region).getByText('Nos últimos 12 meses caíram R$ 5.280 em proventos, o equivalente a 4 meses de mercado.')
        ).toBeInTheDocument();
        expect(within(region).queryByText('Com dados de exemplo')).not.toBeInTheDocument();
    });

    it('aparece no Resumo do mês com o mesmo número', async () => {
        openSpending(readySustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Seus investimentos já sustentam 17% dos seus gastos.')).toBeInTheDocument();
    });

    it('sem gasto fixo não mostra a frase dos fixos', async () => {
        await openOverview(readySustain({ coverage: { totalBps: 12345, fixedBps: null } }));

        expect(await screen.findByText('Seus investimentos já sustentam 123% dos seus gastos.')).toBeInTheDocument();
        expect(screen.queryByText(/Dos gastos fixos/)).not.toBeInTheDocument();
    });

    it('marca os dados de exemplo', async () => {
        await openOverview(readySustain({ portfolio: { totalMinor: 37200000, asOf: '2026-11-27', missingQuotes: 0, hasSample: true } }));

        expect(await screen.findByText('Com dados de exemplo')).toBeInTheDocument();
    });
});

describe('cartão do sustento: proventos', () => {
    it('sem a média de mercado diz só o total, com os meses da história', async () => {
        await openOverview(readySustain({ income: sustainIncome({ months: 8, groceriesMonths: null, groceriesAverageMinor: null }) }));

        expect(await screen.findByText('Nos últimos 8 meses caíram R$ 5.280 em proventos.')).toBeInTheDocument();
    });

    it('com história curta não mostra média', async () => {
        await openOverview(
            readySustain({
                income: sustainIncome({
                    state: 'short_history',
                    months: 3,
                    totalMinor: 30050,
                    monthlyAverageMinor: null,
                    groceriesMonths: null
                })
            })
        );

        expect(await screen.findByText('Nos últimos 3 meses caíram R$ 300 em proventos. Ainda é cedo para uma média.')).toBeInTheDocument();
    });

    it('sem história leva ao envio da Movimentação', async () => {
        await openOverview(
            readySustain({ income: sustainIncome({ state: 'no_history', months: 0, fromMonth: null, toMonth: null, totalMinor: null }) })
        );

        const link: HTMLElement = await screen.findByRole('link', { name: 'Mande a Movimentação da B3 para ver seus proventos' });
        expect(link).toHaveAttribute('href', '/portfolio/assets?import=true');
    });
});

describe('cartão do sustento: falta dado', () => {
    it('sem extrato, na Visão geral, mostra a renda e leva ao envio do extrato, sem porcentagem', async () => {
        await openOverview(needsSpendingDataSustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(
            within(region).getByText(
                'Seus investimentos sustentam R$ 1.240 por mês. Falta um extrato para eu dizer quanto disso paga da sua vida.'
            )
        ).toBeInTheDocument();
        expect(within(region).getByRole('link', { name: 'Mandar extrato' })).toHaveAttribute('href', '/settings/banks?import=true');
        expect(within(region).queryByText(/%/)).not.toBeInTheDocument();
    });

    it('sem mês fechado diz a data em que o número aparece, sem botão de passo', async () => {
        openSpending(needsClosedMonthSustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText(/em 1º de dezembro eu mostro quanto disso paga da sua vida/)).toBeInTheDocument();
        expect(within(region).queryByRole('link')).not.toBeInTheDocument();
        expect(within(region).queryByText(/%/)).not.toBeInTheDocument();
    });

    it('sem carteira, no Resumo do mês, leva ao cadastro de investimentos', async () => {
        openSpending(needsPortfolioDataSustain());

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText('Falta a sua carteira para eu dizer quanto dos seus gastos ela já paga.')).toBeInTheDocument();
        expect(within(region).getByRole('link', { name: 'Adicionar investimentos' })).toHaveAttribute('href', '/portfolio/get-started');
        expect(within(region).queryByRole('button', { name: 'Ver a conta' })).not.toBeInTheDocument();
    });

    it('quem só lê vê o que falta sem o botão', async () => {
        serveSustain(needsSpendingDataSustain());
        renderSignedIn(<PortfolioSustain />);
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        const region: HTMLElement = await screen.findByRole('region', { name: TITLE });
        expect(within(region).getByText(/Falta um extrato/)).toBeInTheDocument();
        expect(within(region).queryByRole('link', { name: 'Mandar extrato' })).not.toBeInTheDocument();
    });
});

describe('cartão do sustento: onde não aparece', () => {
    it('sem carteira não aparece na Visão geral', async () => {
        await openOverview(needsPortfolioDataSustain());

        await waitFor(() => {
            expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
        });
    });

    it('sem extrato não aparece no Resumo do mês', async () => {
        openSpending(needsSpendingDataSustain());

        expect(await screen.findByText('Setembro de 2026')).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });

    it.each([
        ['moeda fora de reais', unsupportedSustain()],
        ['um módulo só', { ...unsupportedSustain(), state: 'needs_spending_module' } satisfies Sustain]
    ])('com %s não aparece', async (_name: string, sustain: Sustain) => {
        await openOverview(sustain);

        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });

    it('contra uma API sem a rota a tela segue como antes', async () => {
        server.use(
            http.get('*/sustain', (): Response =>
                HttpResponse.json({ type: 'not_found', title: 'NotFound', status: 404, detail: 'x', requestId: null }, { status: 404 })
            )
        );
        renderSignedIn(<PortfolioSustain />);

        await sustainSettled();
        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });

    it('em erro de rede a tela segue como antes', async () => {
        server.use(http.get('*/sustain', (): Response => HttpResponse.error()));
        renderSignedIn(<PortfolioSustain />);

        await sustainSettled();
        expect(screen.queryByRole('region', { name: TITLE })).not.toBeInTheDocument();
    });
});

async function openExplanation(sustain: Sustain): Promise<HTMLElement> {
    const user: UserEvent = userEvent.setup();
    await openOverview(sustain);
    await screen.findByRole('region', { name: TITLE });
    await user.click(within(card()).getByRole('button', { name: 'Ver a conta' }));
    return screen.findByRole('dialog', { name: 'A conta do sustento' });
}

describe('cartão do sustento: ver a conta', () => {
    it('explica a renda, os gastos e os proventos com os valores da resposta', async () => {
        const dialog: HTMLElement = await openExplanation(readySustain());

        expect(within(dialog).getByText('Patrimônio × 4% ao ano ÷ 12 meses')).toBeInTheDocument();
        expect(within(dialog).getByText('R$ 372.000,00')).toBeInTheDocument();
        expect(within(dialog).getByText('R$ 1.240,00')).toBeInTheDocument();
        expect(within(dialog).getByText(/A reserva de emergência e o dinheiro dos objetivos entram no patrimônio/)).toBeInTheDocument();
        expect(within(dialog).getByText('R$ 6.900,00')).toBeInTheDocument();
        expect(within(dialog).getByText('Média dos 3 últimos meses fechados, de agosto de 2026 a outubro de 2026.')).toBeInTheDocument();
        expect(within(dialog).getByText('R$ 5.280,00')).toBeInTheDocument();
        expect(within(dialog).getByText('De novembro de 2025 a outubro de 2026, 12 meses.')).toBeInTheDocument();
    });

    it('diz as ressalvas que valem para a conta', async () => {
        const dialog: HTMLElement = await openExplanation(
            readySustain({
                portfolio: { totalMinor: 37200000, asOf: '2026-11-27', missingQuotes: 2, hasSample: false },
                income: sustainIncome({ excludedCount: 1, sources: { operations: 4, ledger: 3 } })
            })
        );

        expect(within(dialog).getByText('2 ativos sem cotação ficaram fora do total.')).toBeInTheDocument();
        expect(within(dialog).getByText('Em 3 meses o valor é estimado pela posição na data com, antes do imposto.')).toBeInTheDocument();
        expect(within(dialog).getByText('1 provento em outra moeda ficou fora do total.')).toBeInTheDocument();
    });

    it('com história curta de proventos diz que ainda não há média', async () => {
        const dialog: HTMLElement = await openExplanation(
            readySustain({
                income: sustainIncome({
                    state: 'short_history',
                    months: 1,
                    fromMonth: '2026-10',
                    toMonth: '2026-10',
                    totalMinor: 12000,
                    monthlyAverageMinor: null,
                    fixedCoverageBps: null,
                    groceriesAverageMinor: null,
                    groceriesMonths: null
                })
            })
        );

        expect(within(dialog).getByText('Em outubro de 2026.')).toBeInTheDocument();
        expect(within(dialog).getByText(/Com menos de 6 meses de proventos não há média/)).toBeInTheDocument();
        expect(within(dialog).queryByText('Média por mês')).not.toBeInTheDocument();
        expect(within(card()).getByText('No último mês caíram R$ 120 em proventos. Ainda é cedo para uma média.')).toBeInTheDocument();
    });

    it('sem extrato explica só a renda e fecha', async () => {
        const user: UserEvent = userEvent.setup();
        const dialog: HTMLElement = await openExplanation(needsSpendingDataSustain());

        expect(within(dialog).getByText('Renda que seus investimentos sustentam')).toBeInTheDocument();
        expect(within(dialog).queryByText('Seus gastos')).not.toBeInTheDocument();
        expect(within(dialog).queryByText('Proventos')).not.toBeInTheDocument();
        await user.click(within(dialog).getAllByRole('button', { name: 'Fechar' }).at(-1) as HTMLElement);
        expect(screen.queryByRole('dialog', { name: 'A conta do sustento' })).not.toBeInTheDocument();
    });
});
