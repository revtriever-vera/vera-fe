import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { TaxReportResponse } from '@/features/portfolio/tax-report/types';
import { member, membersList } from '../../../test/fixtures/members';
import { ANA } from '../../../test/fixtures/people';
import { dividendGroup, incomePayer, jcpGroup, taxAsset, taxHolder, taxIncome, taxReport } from '../../../test/fixtures/tax-report';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PAGE: string = '/portfolio/tax-report?year=2025';
const DIVIDENDS: string = 'Rendimentos Isentos · código 09 · Lucros e dividendos';
const JCP: string = 'Tributação Exclusiva · código 10 · Juros sobre capital próprio, como creditado na B3';
const FII: string = 'Rendimentos Isentos · código 99 · Rendimentos de FII';

function serve(body: (year: number) => TaxReportResponse): URLSearchParams[] {
    const seen: URLSearchParams[] = [];
    server.use(
        http.get('*/tax-report', ({ request }): Response => {
            const params: URLSearchParams = new URL(request.url).searchParams;
            seen.push(params);
            return HttpResponse.json(body(Number(params.get('year'))));
        })
    );
    return seen;
}

function alone(): void {
    server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
}

function withIncome(): TaxReportResponse {
    return taxReport({ holders: [taxHolder({ income: taxIncome() })] });
}

async function block(name: string): Promise<HTMLElement> {
    return screen.findByRole('article', { name });
}

describe('imposto de renda: o que você recebeu', () => {
    it('mostra um bloco por ficha, com pagador, CNPJ e valor', async () => {
        alone();
        serve(withIncome);
        renderRouterAt(PAGE, { signedIn: true });

        const section: HTMLElement = await screen.findByRole('region', { name: 'O que você recebeu em 2025' });
        const dividends: HTMLElement = within(section).getByRole('article', { name: DIVIDENDS });
        expect(within(dividends).getByText('Petrobras PN')).toBeInTheDocument();
        expect(within(dividends).getByText('33.000.167/0001-01')).toBeInTheDocument();
        expect(within(dividends).getByText('R$ 150,00')).toBeInTheDocument();
        expect(within(section).getByRole('article', { name: JCP })).toBeInTheDocument();
        expect(within(section).getByRole('article', { name: FII })).toBeInTheDocument();
        expect(within(section).getByRole('article', { name: 'Confira no informe' })).toBeInTheDocument();
    });

    it('copia o CNPJ e o valor no formato da declaração', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve(withIncome);
        renderRouterAt(PAGE, { signedIn: true });
        const dividends: HTMLElement = await block(DIVIDENDS);

        await user.click(within(dividends).getByRole('button', { name: 'Copiar CNPJ de PETR4, código 09' }));
        expect(await navigator.clipboard.readText()).toBe('33000167000101');

        await user.click(within(dividends).getByRole('button', { name: 'Copiar Valor de PETR4, código 09' }));
        expect(await navigator.clipboard.readText()).toBe('150,00');
        expect(await within(dividends).findByText('Copiado: Valor de PETR4, código 09')).toBeInTheDocument();
    });

    it('o bloco de JCP traz a nota, e o item a conferir mostra o motivo sem código', async () => {
        alone();
        serve(withIncome);
        renderRouterAt(PAGE, { signedIn: true });

        const jcp: HTMLElement = await block(JCP);
        expect(within(jcp).getByText('Valor como creditado na B3. Confira com o informe da empresa.')).toBeInTheDocument();
        expect(within(jcp).getByText('R$ 85,00')).toBeInTheDocument();

        const review: HTMLElement = screen.getByRole('article', { name: 'Confira no informe' });
        expect(within(review).getByText('Rendimento de BDR não é isento. Confira com o informe.')).toBeInTheDocument();
        expect(within(review).queryByText(/código/)).toBeNull();
        expect(within(review).getByText('Pegue no informe')).toBeInTheDocument();
        expect(within(review).getByRole('button', { name: 'Copiar Valor de AAPL34, a conferir' })).toBeInTheDocument();
    });

    it('pagador com retenção provável avisa para usar o informe', async () => {
        alone();
        serve(() =>
            taxReport({
                holders: [
                    taxHolder({ income: taxIncome([dividendGroup([incomePayer({ amountMinor: 6000000, withholdingLikely: true })])]) })
                ]
            })
        );
        renderRouterAt(PAGE, { signedIn: true });

        const dividends: HTMLElement = await block(DIVIDENDS);
        expect(
            within(dividends).getByText('Acima de R$ 50 mil no mês pode ter havido retenção de 10%. Use o informe da empresa.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('article', { name: JCP })).toBeNull();
    });
});

describe('imposto de renda: rendimentos que faltam', () => {
    it('sem proventos no ano, pede a Movimentação da B3, sem valor', async () => {
        alone();
        serve(() => taxReport({ holders: [taxHolder({ income: taxIncome([]) })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const section: HTMLElement = await screen.findByRole('region', { name: 'O que você recebeu em 2025' });
        expect(
            within(section).getByText('A Vera ainda não tem os seus proventos de 2025. Mande a Movimentação da B3.')
        ).toBeInTheDocument();
        expect(within(section).getByRole('button', { name: /Importar/ })).toBeInTheDocument();
        expect(within(section).queryByText(/R\$/)).toBeNull();
    });

    it('API sem rendimentos: a seção não aparece e os bens continuam', async () => {
        alone();
        serve(() => taxReport());
        renderRouterAt(PAGE, { signedIn: true });

        expect(await screen.findByRole('article', { name: /^PETR4/ })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: /O que você recebeu/ })).toBeNull();
    });

    it('titular só com proventos mostra a seção em vez do vazio', async () => {
        alone();
        serve(() => taxReport({ holders: [taxHolder({ assets: [], income: taxIncome([jcpGroup()]) })] }));
        renderRouterAt(PAGE, { signedIn: true });

        expect(await block(JCP)).toBeInTheDocument();
        expect(screen.queryByText('Mande o Excel da B3 para a Vera montar a sua lista')).toBeNull();
    });
});

describe('imposto de renda: rendimentos por ano e titular', () => {
    it('trocar o ano atualiza a seção junto com a de bens', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve((year: number) =>
            taxReport({
                year,
                holders: [
                    taxHolder({
                        assets: [taxAsset()],
                        income: taxIncome([dividendGroup([incomePayer({ amountMinor: year === 2024 ? 9900 : 15000 })])])
                    })
                ]
            })
        );
        renderRouterAt(PAGE, { signedIn: true });
        await block(DIVIDENDS);

        await user.click(screen.getByRole('combobox', { name: 'Ano' }));
        await user.click(await screen.findByRole('option', { name: '2024' }));

        const section: HTMLElement = await screen.findByRole('region', { name: 'O que você recebeu em 2024' });
        expect(within(section).getByText('R$ 99,00')).toBeInTheDocument();
        expect(screen.getByText('Situação em 31/12/2023')).toBeInTheDocument();
    });

    it('com mais de uma pessoa, os rendimentos ficam com o titular', async () => {
        serve(() =>
            taxReport({
                holders: [
                    taxHolder({ income: taxIncome([]) }),
                    taxHolder({ holderUserId: ANA.userId, assets: [], income: taxIncome([jcpGroup()]) })
                ]
            })
        );
        renderRouterAt(PAGE, { signedIn: true });

        const ana: HTMLElement = await screen.findByRole('region', { name: ANA.name });
        expect(within(ana).getByRole('article', { name: JCP })).toBeInTheDocument();
        const account: HTMLElement = screen.getByRole('region', { name: 'Conta toda' });
        expect(within(account).queryByRole('article', { name: JCP })).toBeNull();
    });
});
