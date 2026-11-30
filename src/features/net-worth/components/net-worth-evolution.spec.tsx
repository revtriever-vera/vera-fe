import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { historyChange, historyPoint, netWorthHistory } from '../../../../test/fixtures/net-worth';
import { server } from '../../../../test/msw/server';
import { renderWithProviders } from '../../../../test/render';
import type { NetWorthHistory } from '../types';
import { NetWorthEvolution } from './net-worth-evolution';

function threeMonths(): NetWorthHistory {
    return netWorthHistory({
        points: [
            historyPoint({ month: '2026-09' }),
            historyPoint({ month: '2026-10', investmentsMinor: null, netMinor: null }),
            historyPoint({
                month: '2026-11',
                investmentsMinor: 4100000,
                assetsMinor: 40000000,
                netMinor: 44100000,
                added: [historyChange()]
            })
        ],
        current: {
            ...netWorthHistory().current,
            investmentsMinor: 4200000,
            investmentsEstimated: true,
            assetsMinor: 40000000,
            debtsMinor: 25000000,
            netMinor: 19200000,
            added: [historyChange({ itemId: 'm', kind: 'mortgage', side: 'debt', name: null, valueMinor: 25000000 })]
        }
    });
}

function serve(body: NetWorthHistory): void {
    server.use(http.get('*/net-worth/history', (): Response => HttpResponse.json(body)));
}

function plain(text: string | null): string {
    return (text ?? '').replace(/\u00a0/g, ' ');
}

function valueText(slider: HTMLElement): string {
    return plain(slider.getAttribute('aria-valuetext'));
}

async function table(): Promise<HTMLElement> {
    const toggle: HTMLElement = await screen.findByRole('button', { name: 'Ver em tabela' });
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
    await userEvent.setup().click(toggle);
    return screen.findByRole('table', { name: 'Patrimônio líquido mês a mês' });
}

describe('evolução do patrimônio', () => {
    it('mostra a variação, o gráfico e a tabela com os mesmos valores', async () => {
        serve(threeMonths());
        renderWithProviders(<NetWorthEvolution />);

        const rows: HTMLElement[] = within(await table()).getAllByRole('row');
        expect(rows.map((row: HTMLElement): string => plain(row.textContent))).toEqual([
            'MêsVocê tinhaVocê deviaLíquido',
            'Hojeentrou: Financiamento do imóvelR$ 442.000,00estimadoR$ 250.000,00R$ 192.000,00estimado',
            '11/2026entrou: ApartamentoR$ 441.000,00R$ 0,00R$ 441.000,00',
            '10/2026sem dado dos investimentosR$ 0,00sem dado dos investimentos',
            '09/2026R$ 40.000,00R$ 0,00R$ 40.000,00'
        ]);
        expect(screen.getByText('Subiu R$ 152.000,00 desde 09/2026, dos quais R$ 150.000,00 são itens que entraram.')).toBeInTheDocument();
        expect(screen.getByRole('img', { name: /de R\$\s40\.000,00 em 09\/2026 a R\$\s192\.000,00 hoje/ })).toBeInTheDocument();
        expect(screen.getByText('Mês em que um item entrou ou saiu')).toBeInTheDocument();
        expect(screen.getByText('Tracejado: investimentos com preço estimado')).toBeInTheDocument();
    });

    it('o teclado percorre os meses e mostra o valor, a lacuna e o que entrou', async () => {
        const user: UserEvent = userEvent.setup();
        serve(threeMonths());
        renderWithProviders(<NetWorthEvolution />);

        const slider: HTMLElement = await screen.findByRole('slider', { name: 'Mês do gráfico' });
        expect(valueText(slider)).toBe('Hoje: R$ 192.000,00. entrou: Financiamento do imóvel');
        slider.focus();
        await user.keyboard('{ArrowLeft}');
        expect(valueText(slider)).toBe('11/2026: R$ 441.000,00. entrou: Apartamento');
        await user.keyboard('{ArrowLeft}');
        expect(valueText(slider)).toBe('10/2026: sem dado dos investimentos');
        await user.keyboard('{Home}');
        expect(valueText(slider)).toBe('09/2026: R$ 40.000,00');
    });

    it('sem variação de itens, diz só quanto mudou', async () => {
        serve(netWorthHistory({ points: [historyPoint({ month: '2026-10', netMinor: 5000000 })] }));
        renderWithProviders(<NetWorthEvolution />);

        expect(await screen.findByText('Caiu R$ 10.000,00 desde 10/2026.')).toBeInTheDocument();
        expect(screen.queryByText('Mês em que um item entrou ou saiu')).not.toBeInTheDocument();
    });

    it('quando só entrou dívida, diz quanto os itens tiram, sem número negativo', async () => {
        serve(
            netWorthHistory({
                points: [historyPoint({ month: '2026-10', netMinor: 5000000 })],
                current: {
                    ...netWorthHistory().current,
                    netMinor: 1000000,
                    debtsMinor: 3000000,
                    added: [historyChange({ itemId: 'm', kind: 'mortgage', side: 'debt', name: null, valueMinor: 3000000 })]
                }
            })
        );
        renderWithProviders(<NetWorthEvolution />);

        expect(await screen.findByText('Caiu R$ 40.000,00 desde 10/2026.')).toBeInTheDocument();
        expect(screen.getByText('Os itens que entraram tiram R$ 30.000,00.')).toBeInTheDocument();
        expect(screen.queryByText(/-R\$/)).not.toBeInTheDocument();
    });

    it('marca como estimado o valor de hoje quando não há meses', async () => {
        serve(netWorthHistory({ current: { ...netWorthHistory().current, investmentsEstimated: true } }));
        renderWithProviders(<NetWorthEvolution />);

        expect(await screen.findByText('Hoje: R$ 40.000,00')).toBeInTheDocument();
        expect(screen.getByText('estimado')).toBeInTheDocument();
    });

    it('só com o ponto de hoje, mostra o valor e a frase de espera, sem gráfico', async () => {
        renderWithProviders(<NetWorthEvolution />);

        expect(await screen.findByText('A evolução aparece a partir do mês que vem.')).toBeInTheDocument();
        expect(screen.getByText('Hoje: R$ 40.000,00')).toBeInTheDocument();
        expect(screen.queryByRole('img')).not.toBeInTheDocument();
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();
    });

    it('se a evolução falhar, avisa e tenta de novo', async () => {
        const user: UserEvent = userEvent.setup();
        server.use(
            http.get(
                '*/net-worth/history',
                (): Response =>
                    HttpResponse.json({ type: 'internal', title: 'x', status: 500, detail: 'boom', requestId: null }, { status: 500 }),
                { once: true }
            )
        );
        renderWithProviders(<NetWorthEvolution />);

        expect(await screen.findByText('Não deu para carregar a evolução.')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: 'Tentar de novo' }));
        expect(await screen.findByText('A evolução aparece a partir do mês que vem.')).toBeInTheDocument();
    });
});

describe('evolução do patrimônio: período e carteira', () => {
    it('o período corta os meses anteriores a ele', async () => {
        serve(threeMonths());
        renderWithProviders(<NetWorthEvolution fromMonth="2026-11" />);

        expect(await screen.findByText('Caiu R$ 249.000,00 desde 11/2026.')).toBeInTheDocument();
        const rows: HTMLElement[] = within(await table()).getAllByRole('row');
        expect(rows).toHaveLength(3);
    });

    it('alterna entre o patrimônio e a carteira por classe, com a linha do período no patrimônio', async () => {
        const user: UserEvent = userEvent.setup();
        serve(threeMonths());
        renderWithProviders(
            <NetWorthEvolution
                rangeControl={<span>período</span>}
                byClassSlot={<p>gráfico por classe</p>}
                periodSlot={<p>linha do período</p>}
            />
        );

        expect(await screen.findByRole('slider', { name: 'Mês do gráfico' })).toBeInTheDocument();
        expect(screen.getByText('linha do período')).toBeInTheDocument();
        expect(screen.getByText('período')).toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: 'Por classe' }));
        expect(screen.getByText('gráfico por classe')).toBeInTheDocument();
        expect(screen.queryByRole('slider', { name: 'Mês do gráfico' })).not.toBeInTheDocument();
        expect(screen.queryByText('linha do período')).not.toBeInTheDocument();
    });

    it('sem a carteira, não oferece a troca de visão', async () => {
        serve(threeMonths());
        renderWithProviders(<NetWorthEvolution />);

        await screen.findByRole('slider', { name: 'Mês do gráfico' });
        expect(screen.queryByRole('radio', { name: 'Por classe' })).not.toBeInTheDocument();
    });
});
