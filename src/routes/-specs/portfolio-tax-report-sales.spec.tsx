import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import type { TaxReportResponse } from '@/features/portfolio/tax-report/types';
import { member, membersList } from '../../../test/fixtures/members';
import { saleMonth, saleMonths, taxHolder, taxReport } from '../../../test/fixtures/tax-report';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PAGE: string = '/portfolio/tax-report?year=2025';
const REVAR: string = 'Calcular no ReVar, da Receita Federal (abre em outra aba)';
const STOCKS_NOTE: string =
    'Você vendeu R$ 22.000,00 em ações em março. Acima de R$ 20 mil no mês, o ganho com ações deixa de ser isento. A Vera não calcula o imposto.';
const OTHERS_NOTE: string =
    'Venda de FII, ETF e BDR não tem a isenção de R$ 20 mil. Se houve ganho, há imposto. A Vera não calcula o imposto.';

function serve(body: TaxReportResponse): void {
    server.use(http.get('*/tax-report', (): Response => HttpResponse.json(body)));
    server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
}

async function section(): Promise<HTMLElement> {
    return screen.findByRole('region', { name: 'Meses para conferir' });
}

function monthItem(region: HTMLElement, name: string): HTMLElement {
    const heading: HTMLElement = within(region).getByRole('heading', { name });
    const item: HTMLElement | null = heading.closest('li');
    expect(item).not.toBeNull();
    return item ?? region;
}

describe('imposto de renda: meses para conferir', () => {
    it('lista cada mês com o que foi vendido e avisa só nos meses marcados', async () => {
        serve(taxReport({ holders: [taxHolder({ saleMonths: saleMonths() })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const region: HTMLElement = await section();
        const march: HTMLElement = monthItem(region, 'março');
        expect(within(march).getByText('R$ 22.000,00')).toBeInTheDocument();
        expect(within(march).getByText(STOCKS_NOTE)).toBeInTheDocument();

        const august: HTMLElement = monthItem(region, 'agosto');
        expect(within(august).getByText('R$ 2.250,00')).toBeInTheDocument();
        expect(within(august).queryByText(/A Vera não calcula/)).toBeNull();

        const september: HTMLElement = monthItem(region, 'setembro');
        expect(within(september).getByText('R$ 1.050,00')).toBeInTheDocument();
        expect(within(september).getByText(OTHERS_NOTE)).toBeInTheDocument();
    });

    it('mostra uma vez o link do ReVar, em outra aba', async () => {
        serve(taxReport({ holders: [taxHolder({ saleMonths: saleMonths() })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const region: HTMLElement = await section();
        const links: HTMLElement[] = within(region).getAllByRole('link', { name: REVAR });
        expect(links).toHaveLength(1);
        expect(links[0]).toHaveAttribute('href', 'https://www.gov.br/pt-br/servicos/apurar-imposto-sobre-renda-variavel');
        expect(links[0]).toHaveAttribute('target', '_blank');
    });

    it('venda sem valor pede para conferir no informe', async () => {
        serve(taxReport({ holders: [taxHolder({ saleMonths: [saleMonth({ stocksSoldMinor: 50000, unknownAmount: true })] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const region: HTMLElement = await section();
        expect(
            within(region).getByText('Uma venda deste mês está sem valor. Confira no informe ou na nota de corretagem.')
        ).toBeInTheDocument();
        expect(within(region).queryByText(STOCKS_NOTE)).toBeNull();
    });

    it('nenhum valor de ganho, prejuízo, imposto ou alíquota aparece', async () => {
        serve(taxReport({ holders: [taxHolder({ saleMonths: saleMonths() })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const region: HTMLElement = await section();
        expect(within(region).queryByText(/ganho de R\$|prejuízo|alíquota|%|DARF/i)).toBeNull();
    });
});

describe('imposto de renda: meses sem venda', () => {
    it('sem nenhuma venda no ano, diz isso e não mostra o ReVar', async () => {
        serve(taxReport({ holders: [taxHolder({ saleMonths: [] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const region: HTMLElement = await section();
        expect(within(region).getByText('Você não vendeu ações, FIIs, ETFs nem BDRs em 2025.')).toBeInTheDocument();
        expect(within(region).queryByRole('link', { name: REVAR })).toBeNull();
    });

    it('mês com venda e sem marca não mostra o ReVar', async () => {
        serve(taxReport({ holders: [taxHolder({ saleMonths: [saleMonth({ stocksSoldMinor: 225000, review: false })] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const region: HTMLElement = await section();
        expect(within(region).getByText('R$ 2.250,00')).toBeInTheDocument();
        expect(within(region).queryByRole('link', { name: REVAR })).toBeNull();
    });

    it('API sem meses: a seção não aparece e os bens continuam', async () => {
        serve(taxReport());
        renderRouterAt(PAGE, { signedIn: true });

        expect(await screen.findByRole('article', { name: /^PETR4/ })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Meses para conferir' })).toBeNull();
    });

    it('titular só com vendas mostra a seção em vez do vazio', async () => {
        serve(taxReport({ holders: [taxHolder({ assets: [], saleMonths: [saleMonth()] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        expect(await section()).toBeInTheDocument();
        expect(screen.queryByText('Mande o Excel da B3 para a Vera montar a sua lista')).toBeNull();
    });
});
