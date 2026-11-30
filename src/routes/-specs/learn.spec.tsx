import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { http, HttpResponse } from 'msw';
import { screen, waitFor, within } from '@testing-library/react';
import type { MemberRoleName } from '@/shared/lib/analytics/events';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { feedSuggestion, learnFeedPage, studyCatalog, studyMaterials } from '../../../test/fixtures/study';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import { openNavArea } from '../../../test/helpers/app-nav';

function serveStudy(): void {
    server.use(
        http.get('*/study/materials', () => HttpResponse.json(studyMaterials(studyCatalog()))),
        http.get('*/learn/feed', () => HttpResponse.json(learnFeedPage([feedSuggestion()])))
    );
}

function signInAs(role: MemberRoleName, modules: { portfolio: boolean; spending: boolean }): void {
    server.use(
        http.get('*/auth/me', () => HttpResponse.json(sessionIdentity({ role, modules }))),
        ...signedInHandlers()
    );
}

async function menu(): Promise<HTMLElement> {
    const navs: HTMLElement[] = await screen.findAllByRole('navigation', { name: 'Navegação principal' });
    const first: HTMLElement | undefined = navs[0];
    if (first === undefined) {
        throw new Error('menu ausente');
    }
    return first;
}

describe('rota /learn', () => {
    it('abre Aprender com o feed e a sugestão no topo, e o item do menu fica marcado', async () => {
        serveStudy();
        renderRouterAt('/learn', { signedIn: true });

        expect(await screen.findByRole('heading', { level: 1, name: 'Aprender' })).toBeInTheDocument();
        const feed: HTMLElement = await screen.findByRole('feed', { name: 'Novidades e estudo' });
        expect(await within(feed).findByText('Seus FIIs são 42% do patrimônio.')).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Para a sua situação' })).not.toBeInTheDocument();
        const link: HTMLElement = await within(await menu()).findByRole('link', { name: 'Aprender' });
        expect(link).toHaveAttribute('href', '/learn');
        expect(link).toHaveClass('bg-accent-soft');
    });

    it('/learn/b3-fgc abre com o material do FGC no topo', async () => {
        serveStudy();
        renderRouterAt('/learn/b3-fgc', { signedIn: true });

        const focus: HTMLElement = await screen.findByRole('region', { name: 'Material indicado' });
        expect(within(focus).getByRole('heading', { name: 'O que o FGC cobre' })).toBeInTheDocument();
    });

    it('/learn/nao-existe abre a tela normal, sem erro', async () => {
        serveStudy();
        renderRouterAt('/learn/nao-existe', { signedIn: true });

        expect(await screen.findByRole('feed', { name: 'Novidades e estudo' })).toBeInTheDocument();
        expect(screen.queryByRole('region', { name: 'Material indicado' })).not.toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});

describe('item Aprender no menu', () => {
    it.each<[MemberRoleName, { portfolio: boolean; spending: boolean }]>([
        ['owner', { portfolio: true, spending: true }],
        ['editor', { portfolio: true, spending: true }],
        ['viewer', { portfolio: true, spending: true }],
        ['owner', { portfolio: true, spending: false }],
        ['owner', { portfolio: false, spending: true }]
    ])('aparece para %s com os módulos %o, depois de Gastos', async (role: MemberRoleName, modules) => {
        serveStudy();
        signInAs(role, modules);
        renderRouterAt('/learn');

        const nav: HTMLElement = await menu();
        await within(nav).findByRole('link', { name: 'Aprender' });
        const links: readonly string[] = within(nav)
            .getAllByRole('link')
            .map((link: HTMLElement) => link.textContent ?? '');
        expect(links.at(-1)).toBe('Aprender');
        expect(links.includes('Gastos')).toBe(modules.spending);
        const netWorth: HTMLElement = await openNavArea(userEvent.setup(), 'Patrimônio');
        expect(within(netWorth).queryByRole('link', { name: 'Objetivos' }) !== null).toBe(modules.portfolio);
    });

    it('some quando a API não tem a biblioteca, e o resto do menu segue igual', async () => {
        server.use(http.get('*/study/materials', () => new HttpResponse(null, { status: 404 })));
        renderRouterAt('/spending', { signedIn: true });

        const nav: HTMLElement = await menu();
        expect(await within(nav).findByRole('link', { name: 'Gastos' })).toBeInTheDocument();
        await waitFor(() => {
            expect(within(nav).queryByRole('link', { name: 'Aprender' })).not.toBeInTheDocument();
        });
    });
});
