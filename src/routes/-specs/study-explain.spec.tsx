import { act } from 'react';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { allWithinOverview } from '../../../test/fixtures/portfolio';
import { fgcCoverage, maturities, maturityItem } from '../../../test/fixtures/fixed-income';
import { behindTravel, goal, goalsList } from '../../../test/fixtures/goals';
import { canonicalSummary } from '../../../test/fixtures/spending';
import { studyCatalog, studyMaterials } from '../../../test/fixtures/study';
import { installClassDetailApi } from '../../../test/helpers/class-detail-api';
import { installCutsApi } from '../../../test/helpers/cuts-api';
import { installOverviewApi } from '../../../test/helpers/overview-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

function serveCatalog(): void {
    server.use(http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))));
}

function explainButton(name: string): Promise<HTMLElement> {
    return screen.findByRole('button', { name: `Entenda: ${name}` });
}

describe('Entenda na carteira', () => {
    it('os alertas de FGC e de vencimento e o maior desvio têm Entenda com o material do assunto', async () => {
        serveCatalog();
        installOverviewApi();
        server.use(
            http.get('*/portfolio/maturities', () => HttpResponse.json(maturities([maturityItem({ basis: 'ipca_projection' })]))),
            http.get('*/portfolio/fgc', () => HttpResponse.json(fgcCoverage()))
        );
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const alerts: HTMLElement = await screen.findByRole('list', { name: 'Avisos da carteira' });
        expect(await within(alerts).findByRole('button', { name: 'Entenda: O que o FGC cobre' })).toBeInTheDocument();
        await user.click(within(alerts).getByRole('button', { name: 'Entenda: Tesouro IPCA+' }));
        const panel: HTMLElement = await screen.findByRole('dialog', { name: 'Material de estudo' });
        expect(within(panel).getByRole('heading', { name: 'Vender antes ou levar ao vencimento' })).toBeInTheDocument();
        expect(await explainButton('Rebalancear a carteira')).toBeInTheDocument();
    });

    it('sem alerta e sem desvio, nenhum Entenda na visão geral', async () => {
        serveCatalog();
        const calm: ReturnType<typeof allWithinOverview> = allWithinOverview();
        installOverviewApi({
            overview: {
                ...calm,
                classes: calm.classes.map((item: (typeof calm.classes)[number]): (typeof calm.classes)[number] => ({
                    ...item,
                    deviationBps: 0
                }))
            }
        });
        renderRouterAt('/net-worth', { signedIn: true });

        await screen.findByRole('heading', { name: 'Sua carteira × meta' });
        expect(screen.queryByRole('button', { name: /^Entenda/ })).not.toBeInTheDocument();
    });

    it('sem a rota de estudo, os alertas seguem iguais e sem Entenda', async () => {
        installOverviewApi();
        server.use(
            http.get('*/study/materials', () => new HttpResponse(null, { status: 404 })),
            http.get('*/portfolio/fgc', () => HttpResponse.json(fgcCoverage()))
        );
        renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('link', { name: 'Ver cobertura' })).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /^Entenda/ })).not.toBeInTheDocument();
    });

    it('a página de uma classe do sistema tem Entenda com o material da classe', async () => {
        serveCatalog();
        installClassDetailApi();
        renderRouterAt('/portfolio/classes/class-acoes-br', { signedIn: true });

        expect(await explainButton('Ações')).toBeInTheDocument();
    });

    it('só o objetivo atrasado tem Entenda', async () => {
        serveCatalog();
        server.use(http.get('*/goals', () => HttpResponse.json(goalsList([goal(), behindTravel()]))));
        renderRouterAt('/portfolio/goals', { signedIn: true });

        const buttons: HTMLElement[] = await screen.findAllByRole('button', { name: 'Entenda: Objetivos' });
        expect(buttons).toHaveLength(1);
        expect(buttons[0]?.closest('li')).toHaveTextContent('Atrasado');
    });
});

describe('Entenda nos gastos', () => {
    it('só a categoria com selo acima da média tem Entenda, no tooltip da linha', async () => {
        serveCatalog();
        server.use(http.get('*/spending/summary', () => HttpResponse.json(canonicalSummary())));
        renderRouterAt('/spending', { signedIn: true });
        await screen.findByText('Setembro de 2026');

        act(() => {
            screen.getByRole('button', { name: /^Delivery e restaurantes:/ }).focus();
        });
        const tip: HTMLElement = (await screen.findAllByRole('tooltip'))[0] as HTMLElement;
        expect(await within(tip).findByRole('button', { name: 'Entenda: Caderno de Educação Financeira' })).toBeInTheDocument();

        act(() => {
            screen.getByRole('button', { name: /^Mercado:/ }).focus();
        });
        const plain: HTMLElement = await screen.findByRole('tooltip', { name: /Mercado/ });
        expect(within(plain).queryByRole('button', { name: /^Entenda/ })).not.toBeInTheDocument();
    });

    it('o cartão de status de Onde cortar com corte sugerido tem Entenda', async () => {
        serveCatalog();
        installCutsApi();
        renderRouterAt('/spending/cuts?month=2026-09', { signedIn: true });

        expect(await explainButton('Sair do sufoco')).toBeInTheDocument();
    });
});
