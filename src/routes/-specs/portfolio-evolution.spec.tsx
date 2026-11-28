import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { rangeFromMonth } from '@/features/portfolio/evolution/lib/evolution-range';
import type { Evolution } from '@/features/portfolio/evolution/types';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { buildingEvolution, readyEvolution } from '../../../test/fixtures/evolution';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const SUMMARY: string = 'De R$ 100.000,00 para R$ 116.000,00: R$ 6.000,00 de aportes e R$ 10.000,00 de valorização.';

function serve(...responses: readonly Evolution[]): (string | null)[] {
    const asked: (string | null)[] = [];
    server.use(
        http.get('*/portfolio/evolution', ({ request }): Response => {
            asked.push(new URL(request.url).searchParams.get('from'));
            return HttpResponse.json(responses[Math.min(asked.length, responses.length) - 1]);
        })
    );
    return asked;
}

async function openReady(): Promise<(string | null)[]> {
    const asked: (string | null)[] = serve(readyEvolution());
    renderRouterAt('/portfolio/evolution', { signedIn: true });
    expect(await screen.findByText(SUMMARY)).toBeInTheDocument();
    return asked;
}

describe('Evolução: o patrimônio no tempo', () => {
    it('a aba abre desde o início com o resumo, a linha, a área, os aportes, o ranking e o rodapé', async () => {
        const asked: (string | null)[] = await openReady();
        const tabs: HTMLElement = screen.getByRole('navigation', { name: 'Seções da carteira' });
        expect(within(tabs).getByRole('link', { name: 'Evolução' })).toHaveAttribute('aria-current', 'page');
        expect(asked[0]).toBeNull();
        expect(screen.getByRole('radio', { name: 'Desde o início' })).toHaveAttribute('aria-checked', 'true');
        expect(screen.getByRole('heading', { name: 'Patrimônio mês a mês' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Por classe' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Aportes e valorização' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Para onde foi o seu aporte' })).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Classes que mais e menos cresceram' })).toBeInTheDocument();
        expect(
            screen.getByText(
                '1 mês com preço estimado. Nesses meses, o valor usa uma estimativa, como o último preço que você pagou ou recebeu.'
            )
        ).toBeInTheDocument();
        expect(screen.getByText('Exterior e cripto ainda não entram no histórico.')).toBeInTheDocument();
    });

    it('o trecho estimado fica tracejado e o mês mostra o selo, a parte estimada e os ativos sem preço', async () => {
        await openReady();
        const line: HTMLElement = screen.getByRole('img', { name: /^Patrimônio de R/ });
        expect(line.querySelectorAll('path[data-estimated="true"]')).toHaveLength(1);
        expect(screen.getByText('Trecho com preço estimado')).toBeInTheDocument();
        const user: UserEvent = userEvent.setup();
        const slider: HTMLElement = screen.getByRole('slider', { name: 'Mês do patrimônio' });
        expect(slider.getAttribute('aria-valuetext')).toMatch(/^Hoje: R\$\s116\.000,00$/);
        slider.focus();
        await user.keyboard('{ArrowLeft}{ArrowLeft}');
        expect(slider.getAttribute('aria-valuetext')).toMatch(/^31\/07\/2026: R\$\s105\.000,00$/);
        expect(screen.getAllByText('Estimado: 35% do valor').length).toBeGreaterThan(0);
        expect(screen.getAllByText('1 ativo sem preço').length).toBeGreaterThan(0);
        expect(screen.getAllByText('dos quais R$ 300,00 em proventos').length).toBeGreaterThan(0);
    });

    it('o leitor de tela tem a tabela com os números de cada gráfico', async () => {
        await openReady();
        const table: HTMLElement = screen.getByRole('table', { name: 'Patrimônio em cada data' });
        expect(within(table).getAllByRole('row')).toHaveLength(5);
        expect(within(table).getByRole('rowheader', { name: 'Hoje' })).toBeInTheDocument();
        expect(screen.getByRole('table', { name: 'Valor de cada classe em cada data' })).toBeInTheDocument();
        expect(screen.getByRole('table', { name: 'Aporte e valorização em cada data' })).toBeInTheDocument();
        const flows: HTMLElement = screen.getByRole('slider', { name: 'Mês do aporte e da valorização' });
        expect(flows.getAttribute('aria-valuetext')).toMatch(/^Hoje: aporte de R\$\s1\.000,00 e valorização de R\$\s5\.000,00$/);
    });

    it('o ranking mostra a variação e a participação de antes e de agora', async () => {
        await openReady();
        expect(screen.getByRole('heading', { name: 'Mais cresceram' })).toBeInTheDocument();
        expect(screen.getByText('+R$ 20.000,00')).toBeInTheDocument();
        expect(screen.getByText('60% → 69%')).toBeInTheDocument();
        expect(screen.getByText('de 60% para 69% do patrimônio')).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Menos cresceram' })).toBeInTheDocument();
        expect(screen.getByText('−R$ 4.000,00')).toBeInTheDocument();
        expect(screen.getByText('40% → 31%')).toBeInTheDocument();
        expect(screen.getByText('R$ 5.500,00')).toBeInTheDocument();
    });

    it('a área alterna entre valor e participação', async () => {
        await openReady();
        const user: UserEvent = userEvent.setup();
        expect(screen.queryByText('100%')).not.toBeInTheDocument();
        await user.click(screen.getByRole('radio', { name: '%' }));
        expect(screen.getByText('100%')).toBeInTheDocument();
    });

    it('trocar o período pede a janela nova pelo from', async () => {
        const asked: (string | null)[] = await openReady();
        const user: UserEvent = userEvent.setup();
        await user.click(screen.getByRole('radio', { name: '6 meses' }));
        expect(await screen.findByRole('radio', { name: '6 meses', checked: true })).toBeInTheDocument();
        expect(asked.at(-1)).toBe(rangeFromMonth('6m', new Date()));
    });
});

describe('Evolução: estados', () => {
    it('enquanto monta, mostra o total de aportes e passa sozinha para o gráfico', async () => {
        serve(buildingEvolution(), readyEvolution());
        renderRouterAt('/portfolio/evolution', { signedIn: true });
        expect(await screen.findByText('Montando sua evolução a partir das suas operações…')).toBeInTheDocument();
        expect(screen.getByText('Desde novembro de 2019, você aportou R$ 90.000,00.')).toBeInTheDocument();
        expect(await screen.findByText(SUMMARY, undefined, { timeout: 8000 })).toBeInTheDocument();
    });

    it('sem nada, convida a importar a B3', async () => {
        renderRouterAt('/portfolio/evolution', { signedIn: true });
        expect(await screen.findByText('Sua evolução começa nas suas operações')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Importar operações' })).toBeInTheDocument();
    });

    it('a API sem a rota mostra o convite, sem erro', async () => {
        server.use(
            http.get('*/portfolio/evolution', (): Response =>
                HttpResponse.json({ type: 'not_found', title: 'NotFound', status: 404, detail: 'x', requestId: null }, { status: 404 })
            )
        );
        renderRouterAt('/portfolio/evolution', { signedIn: true });
        expect(await screen.findByText('Sua evolução começa nas suas operações')).toBeInTheDocument();
        expect(screen.queryByText('Não foi possível carregar a evolução.')).not.toBeInTheDocument();
    });

    it('a falha mostra o erro e deixa tentar de novo', async () => {
        server.use(
            http.get('*/portfolio/evolution', (): Response =>
                HttpResponse.json({ type: 'internal', title: 'Error', status: 500, detail: 'boom', requestId: 'r-1' }, { status: 500 })
            )
        );
        renderRouterAt('/portfolio/evolution', { signedIn: true });
        expect(await screen.findByText('Não foi possível carregar a evolução.', undefined, { timeout: 8000 })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Tentar de novo' })).toBeInTheDocument();
    });
});

describe('Evolução: papel Leitura', () => {
    function openAsViewer(): void {
        server.use(
            http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))),
            ...signedInHandlers()
        );
        renderRouterAt('/portfolio/evolution');
    }

    it('quem só lê vê a tela inteira', async () => {
        serve(readyEvolution());
        openAsViewer();
        expect(await screen.findByText(SUMMARY)).toBeInTheDocument();
        expect(screen.getByRole('heading', { name: 'Classes que mais e menos cresceram' })).toBeInTheDocument();
    });

    it('sem nada, quem só lê vê o convite sem o botão de importar', async () => {
        openAsViewer();
        expect(
            await screen.findByText('Quando alguém que edita a carteira importar as operações da B3, a evolução aparece aqui.')
        ).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Importar operações' })).not.toBeInTheDocument();
    });
});
