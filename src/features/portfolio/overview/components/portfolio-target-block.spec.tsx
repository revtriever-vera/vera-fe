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
const BARS: string = 'Classes da carteira: atual e meta';

type OverviewClass = Overview['classes'][number];

function plain(element: HTMLElement): string {
    return (element.textContent ?? '').replace(/\u00a0/g, ' ');
}

async function openBlock(name: string | RegExp = BLOCK): Promise<HTMLElement> {
    renderRouterAt('/net-worth', { signedIn: true });
    const block: HTMLElement = await screen.findByRole('region', { name });
    await within(block).findByRole('list', { name: BARS });
    return block;
}

function bars(block: HTMLElement): HTMLElement[] {
    return within(within(block).getByRole('list', { name: BARS })).getAllByRole('button');
}

function info(block: HTMLElement): string {
    return plain(within(block).getByText(/Total investido:/));
}

function withClasses(change: (item: OverviewClass) => Partial<OverviewClass>): Overview {
    const overview: Overview = sampleOverview();
    return { ...overview, classes: overview.classes.map((item: OverviewClass): OverviewClass => ({ ...item, ...change(item) })) };
}

describe('carteira × meta: conteúdo', () => {
    it('cada classe é uma linha fina com nome e fatia de hoje, da mais distante para a mais perto', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();
        const rows: HTMLElement[] = bars(block);

        expect(rows).toHaveLength(8);
        expect(plain(rows[0] as HTMLElement)).toBe('Cripto11,7%');
    });

    it('o foco numa linha mostra valor, hoje, meta, desvio e quanto falta', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();
        const usa: HTMLElement = bars(block).find((row: HTMLElement): boolean => plain(row).startsWith('Ações EUA')) as HTMLElement;

        usa.focus();

        const tip: HTMLElement = await screen.findByRole('tooltip');
        expect(plain(tip)).toMatch(/Atual: 20,9% · R\$ [\d.]+,\d\d/);
        expect(plain(tip)).toContain('Meta: 25%');
        expect(plain(tip)).toContain('Desvio: −4,1 pp');
        expect(plain(tip)).toMatch(/Faltam R\$ [\d.]+,\d\d para a meta/);
    });

    it('o total investido e a exposição ao dólar ficam no ícone de ajuda', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();

        expect(info(block)).toMatch(/^Total investido: R\$ 1\.773\.100,40\. Exposição ao dólar: 47,4%\./);
        expect(within(block).queryByText('Exposição ao dólar')).not.toBeInTheDocument();
    });

    it('destaca a classe mais distante no topo, com Ajustar metas e Aportar na mesma linha', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();

        expect(within(block).getByText('Maior desvio: Cripto, 6,7 pp acima da meta.')).toBeInTheDocument();
        expect(within(block).getByRole('button', { name: 'Ajustar metas' })).toBeInTheDocument();
        expect(within(block).getByRole('button', { name: 'Aportar' })).toBeInTheDocument();
    });

    it('sem distância nenhuma, diz que a carteira está na meta e mantém os botões', async () => {
        installOverviewApi({ overview: withClasses((): Partial<OverviewClass> => ({ deviationBps: 0, gapMinor: 0 })) });
        const block: HTMLElement = await openBlock();

        expect(within(block).queryByText(/Maior desvio/)).not.toBeInTheDocument();
        expect(within(block).getByText('A carteira está na meta.')).toBeInTheDocument();
        expect(within(block).getByRole('button', { name: 'Aportar' })).toBeInTheDocument();
    });

    it('enquanto não sabe se a meta é da pessoa, trata como sugerida: sem Maior desvio e sem Aportar', async () => {
        installOverviewApi();
        server.use(http.get('*/allocation/settings', (): Promise<Response> => new Promise<Response>((): void => undefined)));
        const block: HTMLElement = await openBlock('Sua carteira × meta sugerida');

        expect(within(block).queryByText(/Maior desvio/)).not.toBeInTheDocument();
        expect(within(block).queryByRole('button', { name: 'Aportar' })).not.toBeInTheDocument();
        expect(within(block).getByRole('button', { name: 'Definir a meta da carteira' })).toBeInTheDocument();
    });

    it('com a leitura da meta falhando, também não mostra Maior desvio nem Aportar', async () => {
        installOverviewApi();
        server.use(
            http.get('*/allocation/settings', (): Response =>
                HttpResponse.json({ type: 'internal', title: 'x', status: 500, detail: 'falhou', requestId: null }, { status: 500 })
            )
        );
        const block: HTMLElement = await openBlock('Sua carteira × meta sugerida');

        expect(within(block).queryByText(/Maior desvio/)).not.toBeInTheDocument();
        expect(within(block).queryByRole('button', { name: 'Aportar' })).not.toBeInTheDocument();
    });

    it('sem meta definida, oferece definir a meta e ainda não oferece Aportar', async () => {
        installOverviewApi({ overview: withClasses((): Partial<OverviewClass> => ({ targetBps: 0 })) });
        const block: HTMLElement = await openBlock();

        expect(within(block).getByRole('button', { name: 'Definir a meta da carteira' })).toBeInTheDocument();
        expect(within(block).queryByRole('button', { name: 'Aportar' })).not.toBeInTheDocument();
    });

    it('a tabela para leitor de tela traz a meta e a distância de cada classe', async () => {
        installOverviewApi();
        const block: HTMLElement = await openBlock();
        const table: HTMLElement = within(block).getByRole('table', { name: 'Classes da carteira: hoje, meta e distância' });

        expect(within(table).getAllByRole('row')).toHaveLength(9);
        expect(plain(within(table).getByRole('row', { name: /^Cripto/ }))).toContain('+6,7 pp');
    });

    it('o preço informado e as fontes ficam no ícone de ajuda, e a CoinGecko segue citada', async () => {
        installOverviewApi({ overview: overviewWithQuality({ manualPrices: 1, manualValueMinor: 108400 }) });
        server.use(http.get('*/portfolio/holdings', (): Response => HttpResponse.json(sampleHoldings())));
        const block: HTMLElement = await openBlock();

        expect(await within(block).findByRole('link', { name: 'Dados fornecidos pela CoinGecko' })).toHaveAttribute(
            'href',
            'https://www.coingecko.com/'
        );
        expect(info(block)).toContain('inclui R$ 1.084,00 com preço informado por você');
        expect(info(block)).toMatch(/De onde vêm os dados: .*Câmbio: PTAX do Banco Central\./);
    });
});

describe('carteira × meta: aviso de qualidade', () => {
    it('lista um item por contador maior que zero com o link para Meus ativos', async () => {
        installOverviewApi({ overview: overviewWithQuality({ missingQuotes: 2, staleQuotes: 1 }) });
        const block: HTMLElement = await openBlock();

        const alert: HTMLElement = within(block).getByRole('alert');
        expect(alert).toHaveTextContent('2 ativos ainda sem cotação: o valor deles não entra no total.');
        expect(within(alert).getByRole('link', { name: 'Ver meus ativos' })).toHaveAttribute('href', '/portfolio/assets');
    });

    it('sem problema nos dados não mostra o aviso', async () => {
        installOverviewApi({ overview: overviewWithQuality({ estimatedFixedIncome: 0 }) });
        const block: HTMLElement = await openBlock();

        expect(within(block).queryByRole('alert')).not.toBeInTheDocument();
    });
});

describe('carteira × meta: estados', () => {
    it('carteira vazia esconde o bloco', async () => {
        installOverviewApi({ overview: emptyOverview() });
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByRole('link', { name: 'Adicionar investimentos' })).toHaveAttribute('href', '/portfolio/get-started');
        expect(screen.queryByRole('region', { name: BLOCK })).not.toBeInTheDocument();
    });

    it('erro 500 aparece uma vez, no Quanto você tem, e tenta de novo', async () => {
        const api: OverviewApi = installOverviewApi({ failures: 2 });
        renderRouterAt('/net-worth', { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar a visão geral.')).toBeInTheDocument();
        expect(screen.getByText(/req-123/)).toBeInTheDocument();
        await userEvent.setup().click(screen.getByRole('button', { name: 'Tentar de novo' }));

        expect(await screen.findByRole('region', { name: BLOCK })).toBeInTheDocument();
        expect(api.overviewCalls()).toBe(3);
    });

    it('em inglês traduz os textos', async () => {
        installOverviewApi();
        server.use(
            http.post('*/auth/refresh', () => HttpResponse.json({ outcome: 'authenticated', accessToken: 'access-token-1' })),
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ locale: 'en' })))
        );
        renderRouterAt('/net-worth');
        const block: HTMLElement = await screen.findByRole('region', { name: 'Your portfolio × target' });

        expect(await within(block).findByText('Largest deviation: Crypto, 6.7 pp above target.')).toBeInTheDocument();
        expect(within(block).getByRole('button', { name: 'Invest' })).toBeInTheDocument();
    });
});

describe('carteira × meta: moeda base', () => {
    it('trocar para US$ no topo salva a moeda e refaz a consulta', async () => {
        const api: OverviewApi = installOverviewApi();
        const block: HTMLElement = await openBlock();
        const user: UserEvent = userEvent.setup();

        await user.click(screen.getByRole('radio', { name: 'US$' }));

        expect(await within(block).findByText(/Total investido: US\$ 327\.140,30/)).toBeInTheDocument();
        expect(api.settingsPatches).toEqual([{ baseCurrency: 'USD' }]);
    });
});
