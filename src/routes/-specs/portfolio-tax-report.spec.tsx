import { describe, expect, it, vi } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { TaxReportAsset, TaxReportResponse } from '@/features/portfolio/tax-report/types';
import { problem } from '../../../test/fixtures/auth';
import { member, membersList } from '../../../test/fixtures/members';
import { ANA } from '../../../test/fixtures/people';
import { fromStatement, incompleteAsset, manualAsset, taxAsset, taxHolder, taxReport } from '../../../test/fixtures/tax-report';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const PAGE: string = '/portfolio/tax-report?year=2025';

function serve(body: TaxReportResponse): URLSearchParams[] {
    const seen: URLSearchParams[] = [];
    server.use(
        http.get('*/tax-report', ({ request }): Response => {
            seen.push(new URL(request.url).searchParams);
            return HttpResponse.json(body);
        })
    );
    return seen;
}

function alone(): void {
    server.use(http.get('*/members', (): Response => HttpResponse.json(membersList({ members: [member()], invites: [] }))));
}

async function assetCard(name: string): Promise<HTMLElement> {
    return screen.findByRole('article', { name: new RegExp(`^${name}`) });
}

describe('imposto de renda: entrada e texto fixo', () => {
    it('a aba Imposto de Renda aparece na Carteira e o texto fixo fica no topo', async () => {
        alone();
        serve(taxReport());
        renderRouterAt(PAGE, { signedIn: true });

        const tabs: HTMLElement = await screen.findByRole('navigation', { name: 'Seções da carteira' });
        expect(within(tabs).getByRole('link', { name: 'Imposto de Renda' })).toHaveAttribute('aria-current', 'page');
        expect(
            screen.getByText(
                'A Vera organiza os seus dados para ajudar na declaração. Ela não calcula imposto nem substitui o informe de rendimentos ou um contador. Confira cada valor antes de enviar.'
            )
        ).toBeInTheDocument();
    });

    it('pede o ano escolhido e o titular, e trocar o ano pede de novo', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        const seen: URLSearchParams[] = serve(taxReport());
        renderRouterAt(PAGE, { signedIn: true });
        await assetCard('PETR4');

        expect(seen[0]?.get('year')).toBe('2025');
        expect(seen[0]?.get('holder')).toBeNull();

        await user.click(screen.getByRole('combobox', { name: 'Ano' }));
        await user.click(await screen.findByRole('option', { name: '2024' }));

        await screen.findByRole('combobox', { name: 'Ano' });
        expect(seen.some((params: URLSearchParams): boolean => params.get('year') === '2024')).toBe(true);
    });
});

describe('imposto de renda: seletor de ano', () => {
    it('oferece só os anos que a API aceita para a conta', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve(taxReport({ minYear: 2024, maxYear: 2026 }));
        renderRouterAt(PAGE, { signedIn: true });
        await assetCard('PETR4');

        await user.click(screen.getByRole('combobox', { name: 'Ano' }));

        const options: HTMLElement[] = await screen.findAllByRole('option');
        expect(options.map((option: HTMLElement): string => option.textContent ?? '')).toEqual(['2026', '2025', '2024']);
    });

    it('ano antes da primeira operação leva ao primeiro ano aceito, sem cair no vazio', async () => {
        alone();
        const seen: URLSearchParams[] = [];
        server.use(
            http.get('*/tax-report', ({ request }): Response => {
                const params: URLSearchParams = new URL(request.url).searchParams;
                seen.push(params);
                if (params.get('year') === '2024') {
                    return HttpResponse.json(taxReport({ year: 2024 }));
                }
                const refused: Record<string, unknown> = problem('tax_report.year_out_of_range', 400);
                return HttpResponse.json({ ...refused, meta: { year: 2021, minYear: 2024, maxYear: 2026 } }, { status: 400 });
            })
        );
        renderRouterAt('/portfolio/tax-report?year=2021', { signedIn: true });

        await assetCard('PETR4');
        expect(seen.map((params: URLSearchParams): string | null => params.get('year'))).toEqual(['2021', '2024']);
        expect(screen.getByRole('combobox', { name: 'Ano' })).toHaveTextContent('2024');
        expect(screen.queryByText('Mande o Excel da B3 para a Vera montar a sua lista')).not.toBeInTheDocument();
    });
});

describe('imposto de renda: bens e direitos', () => {
    it('bem conferido mostra os campos da ficha e o selo', async () => {
        alone();
        serve(taxReport());
        renderRouterAt(PAGE, { signedIn: true });

        const card: HTMLElement = await assetCard('PETR4');
        expect(within(card).getByText('Conferido pelo seu histórico')).toBeInTheDocument();
        expect(within(card).getByText('3 operações, de 10/03/2024 a 05/08/2025')).toBeInTheDocument();
        expect(within(card).getByText('03')).toBeInTheDocument();
        expect(within(card).getByText('01')).toBeInTheDocument();
        expect(within(card).getByText('33.000.167/0001-01')).toBeInTheDocument();
        expect(within(card).getByText('Situação em 31/12/2024')).toBeInTheDocument();
        expect(within(card).getByText('Situação em 31/12/2025')).toBeInTheDocument();
        expect(within(card).getByText('R$ 3.000,00')).toBeInTheDocument();
        expect(within(card).getByText('R$ 5.250,00')).toBeInTheDocument();
        expect(within(card).queryByText('A conferir no informe')).toBeNull();
    });

    it('copia cada campo no formato da declaração e avisa que copiou', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        serve(taxReport());
        renderRouterAt(PAGE, { signedIn: true });
        const card: HTMLElement = await assetCard('PETR4');

        await user.click(within(card).getByRole('button', { name: 'Copiar CNPJ de PETR4' }));
        expect(await navigator.clipboard.readText()).toBe('33000167000101');
        expect(await within(card).findByText('Copiado: CNPJ de PETR4')).toBeInTheDocument();

        await user.click(within(card).getByRole('button', { name: 'Copiar Situação em 31/12/2025 de PETR4' }));
        expect(await navigator.clipboard.readText()).toBe('5250,00');

        await user.click(within(card).getByRole('button', { name: 'Copiar Discriminação de PETR4' }));
        expect(await navigator.clipboard.readText()).toBe(
            '150 ações de Petrobras PN (PETR4), CNPJ 33.000.167/0001-01, custo médio de R$ 35,00 por unidade.'
        );
    });

    it('quando a área de transferência recusa, avisa como copiar à mão', async () => {
        const user: UserEvent = userEvent.setup();
        vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValueOnce(new Error('denied'));
        alone();
        serve(taxReport());
        renderRouterAt(PAGE, { signedIn: true });
        const card: HTMLElement = await assetCard('PETR4');

        await user.click(within(card).getByRole('button', { name: 'Copiar CNPJ de PETR4' }));

        expect(await screen.findByRole('alert')).toHaveTextContent('Não deu para copiar. Copie à mão este valor:33000167000101');
        expect(within(card).queryByText('Copiado: CNPJ de PETR4')).toBeNull();
    });

    it('histórico incompleto mostra a marca, o motivo e a posição de hoje, sem selo', async () => {
        alone();
        serve(taxReport({ holders: [taxHolder({ assets: [incompleteAsset()] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const card: HTMLElement = await assetCard('WEGE3');
        expect(within(card).getByText('Histórico incompleto: confira no informe')).toBeInTheDocument();
        expect(within(card).getByText('As operações importadas não chegam à posição de hoje.')).toBeInTheDocument();
        expect(within(card).getByText('Hoje: 150 un. · R$ 5.000,00')).toBeInTheDocument();
        expect(within(card).getAllByText('A conferir no informe')).toHaveLength(3);
        expect(within(card).queryByText('Conferido pelo seu histórico')).toBeNull();
    });

    it('posição só de hoje não mostra valor de 31/12', async () => {
        alone();
        serve(taxReport({ holders: [taxHolder({ assets: [manualAsset()] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const card: HTMLElement = await assetCard('ITSA4');
        expect(within(card).getByText('A Vera só conhece a posição de hoje')).toBeInTheDocument();
        expect(within(card).getByText('Hoje: 300 un. · R$ 2.700,00')).toBeInTheDocument();
        expect(within(card).queryByText(/Situação em/)).toBeNull();
        expect(within(card).queryByText('Conferido pelo seu histórico')).toBeNull();
    });

    it('campo que a Vera não tem vira Pegue no informe, sem botão de copiar', async () => {
        alone();
        serve(taxReport({ holders: [taxHolder({ assets: [taxAsset({ issuerCnpj: null, group: null, code: null })] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const card: HTMLElement = await assetCard('PETR4');
        expect(within(card).getAllByText('Pegue no informe')).toHaveLength(3);
        expect(within(card).queryByRole('button', { name: 'Copiar CNPJ de PETR4' })).toBeNull();
        expect(within(card).queryByRole('button', { name: 'Copiar Grupo de PETR4' })).toBeNull();
    });

    it('custo desconhecido em 31/12 vira Pegue no informe', async () => {
        alone();
        const asset: TaxReportAsset = taxAsset({
            status: 'incomplete_history',
            reason: 'unknown_cost',
            current: { date: '2025-12-31', quantity: '150', costMinor: null }
        });
        serve(taxReport({ holders: [taxHolder({ assets: [asset] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const card: HTMLElement = await assetCard('PETR4');
        expect(within(card).getByText('Uma compra está sem preço, então o custo não fecha.')).toBeInTheDocument();
        expect(within(card).queryByRole('button', { name: 'Copiar Situação em 31/12/2025 de PETR4' })).toBeNull();
    });

    it('bonificação sem valor vira Custo a conferir, sem o selo de conferido', async () => {
        alone();
        const asset: TaxReportAsset = taxAsset({
            status: 'incomplete_history',
            reason: 'bonus_cost',
            current: { date: '2025-12-31', quantity: '170', costMinor: null }
        });
        serve(taxReport({ holders: [taxHolder({ assets: [asset] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const card: HTMLElement = await assetCard('PETR4');
        expect(within(card).getByText('Custo a conferir: bonificação')).toBeInTheDocument();
        expect(
            within(card).getByText(
                'A Movimentação não traz o valor das ações recebidas em bonificação. O custo vem do informe de rendimentos ou do comunicado da empresa.'
            )
        ).toBeInTheDocument();
        expect(within(card).queryByText('Conferido pelo seu histórico')).toBeNull();
        expect(within(card).queryByText('Histórico incompleto: confira no informe')).toBeNull();
        expect(within(card).queryByRole('button', { name: 'Copiar Situação em 31/12/2025 de PETR4' })).toBeNull();
    });
});

describe('imposto de renda: ano corrente, informe e titulares', () => {
    it('no ano corrente a segunda coluna é Hoje e o aviso diz que o ano não fechou', async () => {
        alone();
        serve(
            taxReport({
                year: 2026,
                partial: true,
                codesFrom: { exercise: 2026, checkedOn: '2026-11-28', declarationExercise: 2027 },
                holders: [taxHolder({ assets: [taxAsset({ current: { date: '2026-11-28', quantity: '150', costMinor: 525000 } })] })]
            })
        );
        renderRouterAt('/portfolio/tax-report?year=2026', { signedIn: true });

        const card: HTMLElement = await assetCard('PETR4');
        expect(within(card).getByText('Hoje')).toBeInTheDocument();
        expect(screen.getByText('2026 ainda não fechou. Os valores de hoje mudam até 31/12.')).toBeInTheDocument();
        expect(screen.getByText('Grupo e código conferidos no programa do IRPF 2026. Confira no programa de 2027.')).toBeInTheDocument();
    });

    it('a lista Pegue no informe mostra o nome e a instituição', async () => {
        alone();
        serve(
            taxReport({
                holders: [
                    taxHolder({
                        fromStatements: [fromStatement(), fromStatement({ label: 'Bitcoin', institution: null, reason: 'crypto' })]
                    })
                ]
            })
        );
        renderRouterAt(PAGE, { signedIn: true });

        const list: HTMLElement = await screen.findByRole('region', { name: 'Pegue no informe' });
        expect(within(list).getByText('CDB Banco Exemplo 2027')).toBeInTheDocument();
        expect(within(list).getByText('Banco Exemplo')).toBeInTheDocument();
        expect(within(list).getByText('Cripto')).toBeInTheDocument();
    });

    it('com mais de uma pessoa, separa os bens por titular', async () => {
        serve(taxReport({ holders: [taxHolder(), taxHolder({ holderUserId: ANA.userId, assets: [manualAsset()] })] }));
        renderRouterAt(PAGE, { signedIn: true });

        const account: HTMLElement = await screen.findByRole('region', { name: 'Conta toda' });
        const ana: HTMLElement = screen.getByRole('region', { name: ANA.name });
        expect(within(account).getByRole('article', { name: /^PETR4/ })).toBeInTheDocument();
        expect(within(ana).getByRole('article', { name: /^ITSA4/ })).toBeInTheDocument();
        expect(screen.getByRole('radiogroup', { name: 'Filtrar por titular' })).toBeInTheDocument();
    });
});

describe('imposto de renda: estados', () => {
    it('sem nenhum bem, pede o Excel da B3 com o atalho de envio', async () => {
        alone();
        serve(taxReport({ holders: [] }));
        renderRouterAt(PAGE, { signedIn: true });

        expect(await screen.findByText('Mande o Excel da B3 para a Vera montar a sua lista')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /Importar/ })).toBeInTheDocument();
    });

    it('ano sem operação cai no mesmo vazio', async () => {
        alone();
        server.use(
            http.get('*/tax-report', (): Response => HttpResponse.json(problem('tax_report.year_out_of_range', 400), { status: 400 }))
        );
        renderRouterAt(PAGE, { signedIn: true });

        expect(await screen.findByText('Mande o Excel da B3 para a Vera montar a sua lista')).toBeInTheDocument();
    });

    it('sem a rota na API, mostra Ainda não disponível e não quebra', async () => {
        alone();
        server.use(http.get('*/tax-report', (): Response => HttpResponse.json(problem('not_found', 404), { status: 404 })));
        renderRouterAt(PAGE, { signedIn: true });

        expect(await screen.findByText('Ainda não disponível')).toBeInTheDocument();
        expect(screen.getAllByRole('link', { name: 'Imposto de Renda' }).length).toBeGreaterThan(0);
    });

    it('erro da API mostra a falha e tenta de novo', async () => {
        const user: UserEvent = userEvent.setup();
        alone();
        server.use(http.get('*/tax-report', (): Response => HttpResponse.json(problem('internal', 500), { status: 500 }), { once: true }));
        renderRouterAt(PAGE, { signedIn: true });

        expect(await screen.findByText('Não foi possível carregar o Imposto de Renda.')).toBeInTheDocument();
        serve(taxReport());
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));

        expect(await assetCard('PETR4')).toBeInTheDocument();
    });
});
