import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { http, HttpResponse } from 'msw';
import type { Overview } from '@/features/portfolio/types';
import { sessionIdentity } from '../../../../../test/fixtures/auth';
import { emptyOverview, overviewWithQuality, sampleHoldings, sampleOverview } from '../../../../../test/fixtures/portfolio';
import { installOverviewApi, type OverviewApi } from '../../../../../test/helpers/overview-api';
import { server } from '../../../../../test/msw/server';
import { renderRouterAt } from '../../../../../test/router';

const BLOCK: string = 'Sua carteira × meta';

function plain(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\u00a0/g, ' ');
}

async function openBlock(): Promise<HTMLElement> {
    renderRouterAt('/net-worth', { signedIn: true });
    const block: HTMLElement = await screen.findByRole('region', { name: BLOCK });
    await within(block).findByText('R$ 1.773.100,40');
    return block;
}

function bars(block: HTMLElement): HTMLElement[] {
    return within(within(block).getByRole('list', { name: 'Classes da carteira: atual e meta' })).getAllByRole('listitem');
}

function onTarget(): Overview {
    const overview: Overview = sampleOverview();
    return {
        ...overview,
        classes: overview.classes.map((item: Overview['classes'][number]): Overview['classes'][number] => ({
            ...item,
            deviationBps: 0,
            gapMinor: 0
        }))
    };
}

describe('carteira × meta: conteúdo', () => {
    it('mostra o total investido e a exposição ao dólar, sem faixa de tolerância', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();

        expect(within(block).getByText('Exposição ao dólar').parentElement).toHaveTextContent(/Exposição ao dólar\s*47,4%/);
        expect(within(block).queryByText('Fora da faixa')).not.toBeInTheDocument();
        expect(within(block).queryByText(/tolerância/)).not.toBeInTheDocument();
        expect(within(block).queryByText('na faixa')).not.toBeInTheDocument();
    });

    it('lista cada classe com hoje, meta e a distância em pp e em dinheiro, da mais distante para a mais perto', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();
        const items: HTMLElement[] = bars(block);

        expect(items).toHaveLength(8);
        expect(plain(items[0] as HTMLElement)).toContain('Cripto');
        expect(plain(items[0] as HTMLElement)).toContain('hoje 11,7% · meta 5%');
        expect(plain(items[0] as HTMLElement)).toContain('+6,7 pp da meta · R$ 118.930,98 acima');
        const usa: HTMLElement = items.find((item: HTMLElement): boolean => plain(item).includes('Ações EUA')) as HTMLElement;
        expect(plain(usa)).toContain('hoje 20,9% · meta 25%');
        expect(plain(usa)).toMatch(/−4,1 pp da meta · faltam R\$ [\d.]+,\d\d/);
    });

    it('cada classe leva à tela dela', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();

        expect(within(bars(block)[0] as HTMLElement).getByRole('link')).toHaveAttribute('href', '/portfolio/classes/class-cripto');
    });

    it('destaca a classe mais distante com o botão Aportar', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();

        expect(within(block).getByText('Maior desvio: Cripto, 6,7 pp acima da meta.')).toBeInTheDocument();
        expect(within(block).getByRole('link', { name: 'Aportar' })).toHaveAttribute('href', '/portfolio/contribution');
    });

    it('sem distância nenhuma, mostra só o botão Aportar', async () => {
        installOverviewApi({ overview: onTarget() });
        const block: HTMLElement = await openBlock();

        expect(within(block).queryByText(/Maior desvio/)).not.toBeInTheDocument();
        expect(within(block).getByRole('link', { name: 'Aportar' })).toHaveAttribute('href', '/portfolio/contribution');
        expect(within(block).getAllByText('Na meta')).toHaveLength(8);
    });

    it('mostra quanto do total vem de preço informado', async () => {
        installOverviewApi({ overview: overviewWithQuality({ manualPrices: 1, manualValueMinor: 108400 }) });
        const block: HTMLElement = await openBlock();

        expect(within(block).getByText('inclui R$ 1.084,00 com preço informado por você')).toBeInTheDocument();
    });

    it('as fontes dos dados ficam no ícone de ajuda e a CoinGecko segue citada', async () => {
        installOverviewApi();
        server.use(http.get('*/portfolio/holdings', (): Response => HttpResponse.json(sampleHoldings())));
        const block: HTMLElement = await openBlock();

        expect(await within(block).findByRole('link', { name: 'Dados fornecidos pela CoinGecko' })).toHaveAttribute(
            'href',
            'https://www.coingecko.com/'
        );
        expect(within(block).getByText(/De onde vêm os dados: .*Câmbio: PTAX do Banco Central\./)).toHaveClass('sr-only');
    });
});

describe('carteira × meta: aviso de qualidade', () => {
    it('lista um item por contador maior que zero com o link para Meus ativos', async () => {
        installOverviewApi({ overview: overviewWithQuality({ missingQuotes: 2, staleQuotes: 1 }) });
        const block: HTMLElement = await openBlock();

        const alert: HTMLElement = within(block).getByRole('alert');
        expect(alert).toHaveTextContent('2 ativos ainda sem cotação: o valor deles não entra no total.');
        expect(alert).toHaveTextContent('1 cotação desatualizada.');
        expect(within(alert).getByRole('link', { name: 'Ver meus ativos' })).toHaveAttribute('href', '/portfolio/assets');
    });

    it('sem problema nos dados não mostra o aviso', async () => {
        installOverviewApi({ overview: overviewWithQuality({ estimatedFixedIncome: 0 }) });
        const block: HTMLElement = await openBlock();

        expect(within(block).queryByRole('alert')).not.toBeInTheDocument();
    });
});

describe('carteira × meta: estados', () => {
    it('carteira vazia mostra o caminho para cadastrar', async () => {
        installOverviewApi({ overview: emptyOverview() });
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByRole('heading', { name: 'Nenhum ativo cadastrado' })).toBeInTheDocument();
        expect(screen.getByRole('link', { name: 'Cadastrar meu primeiro ativo' })).toHaveAttribute('href', '/portfolio/get-started');
        expect(screen.queryByRole('region', { name: BLOCK })).not.toBeInTheDocument();
    });

    it('erro 500 mostra o código da requisição e tenta de novo', async () => {
        const api: OverviewApi = installOverviewApi({ failures: 1 });
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar a visão geral.')).toBeInTheDocument();
        expect(screen.getByText(/req-123/)).toBeInTheDocument();
        await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }));

        expect(await screen.findByRole('region', { name: BLOCK })).toBeInTheDocument();
        expect(api.overviewCalls()).toBe(2);
    });

    it('em inglês traduz os textos e formata o dinheiro', async () => {
        installOverviewApi();
        server.use(
            http.post('*/auth/refresh', () => HttpResponse.json({ outcome: 'authenticated', accessToken: 'access-token-1' })),
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ locale: 'en' })))
        );
        renderRouterAt('/net-worth');
        const block: HTMLElement = await screen.findByRole('region', { name: 'Your portfolio × target' });

        expect(await within(block).findByText('R$1,773,100.40')).toBeInTheDocument();
        expect(within(block).getByText('Largest deviation: Crypto, 6.7 pp above target.')).toBeInTheDocument();
        expect(within(block).getByRole('link', { name: 'Invest' })).toBeInTheDocument();
    });
});

describe('carteira × meta: moeda base', () => {
    it('trocar para US$ no topo salva a moeda e refaz a consulta', async () => {
        const api: OverviewApi = installOverviewApi();
        await openBlock();
        const user: UserEvent = userEvent.setup();

        await user.click(screen.getByRole('radio', { name: 'US$' }));

        expect(await screen.findByText('US$ 327.140,30')).toBeInTheDocument();
        expect(api.settingsPatches).toEqual([{ baseCurrency: 'USD' }]);
    });
});
