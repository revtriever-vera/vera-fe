import { afterEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import { tokenStore } from '@/shared/lib/api/token-store';
import type { SessionIdentity } from '@/features/auth/types';
import { problem, sessionIdentity } from '../../../test/fixtures/auth';
import { signedInHandlers } from '../../../test/msw/handlers/auth.handlers';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';
import { openNavArea } from '../../../test/helpers/app-nav';

const MAIN_NAV: string = 'Navegação principal';
const SPENDING_OFF: SessionIdentity['modules'] = { portfolio: true, spending: false };
const PORTFOLIO_OFF: SessionIdentity['modules'] = { portfolio: false, spending: true };

type PatchBody = { portfolio?: boolean; spending?: boolean };

function renderAs(path: string, identity: Partial<SessionIdentity> | SessionIdentity): AnyRouter {
    server.use(...signedInHandlers());
    server.use(http.get('*/auth/me', (): Response => HttpResponse.json({ ...sessionIdentity(), ...identity })));
    return renderRouterAt(path);
}

function renderWithoutModules(path: string): AnyRouter {
    const { modules: _ignored, ...legacy }: SessionIdentity = sessionIdentity();
    server.use(...signedInHandlers());
    server.use(http.get('*/auth/me', (): Response => HttpResponse.json(legacy)));
    return renderRouterAt(path);
}

function capturePatch(): PatchBody[] {
    const bodies: PatchBody[] = [];
    server.use(
        http.patch('*/account/modules', async ({ request }): Promise<Response> => {
            const body: PatchBody = (await request.json()) as PatchBody;
            bodies.push(body);
            return HttpResponse.json({ portfolio: body.portfolio ?? true, spending: body.spending ?? true });
        })
    );
    return bodies;
}

async function sidebarNav(): Promise<HTMLElement> {
    const navs: HTMLElement[] = await screen.findAllByRole('navigation', { name: MAIN_NAV });
    const first: HTMLElement | undefined = navs[0];
    if (first === undefined) {
        throw new Error('menu não encontrado');
    }
    return first;
}

function groupHeadings(nav: HTMLElement): string[] {
    return within(nav)
        .queryAllByRole('heading')
        .map((heading: HTMLElement): string => heading.textContent ?? '');
}

function areaNames(nav: HTMLElement): string[] {
    return within(nav)
        .getAllByRole('link')
        .map((link: HTMLElement): string => link.textContent ?? '');
}

function moduleSwitch(name: string): HTMLElement {
    return screen.getByRole('switch', { name });
}

afterEach((): void => {
    tokenStore.set(null);
});

describe('menu com os módulos', () => {
    it('com Gastos desligado, a área Gastos some do menu lateral', async () => {
        const user: UserEvent = userEvent.setup();
        renderAs('/settings/modules', { modules: SPENDING_OFF });

        await screen.findByRole('switch', { name: 'Gastos' });
        const nav: HTMLElement = await sidebarNav();

        expect(areaNames(nav)).not.toContain('Gastos');
        const netWorth: HTMLElement = await openNavArea(user, 'Patrimônio');
        expect(within(netWorth).getByRole('link', { name: 'Objetivos' })).toBeInTheDocument();
    });

    it('com Gastos desligado, a área Gastos some também da gaveta do celular', async () => {
        const user: UserEvent = userEvent.setup();
        renderAs('/settings/modules', { modules: SPENDING_OFF });

        await user.click(await screen.findByRole('button', { name: 'Abrir menu' }));
        const drawer: HTMLElement = await screen.findByRole('dialog', { name: MAIN_NAV });
        const nav: HTMLElement = within(drawer).getByRole('navigation', { name: MAIN_NAV });

        expect(groupHeadings(nav)).toEqual(['Patrimônio']);
        expect(within(nav).queryByRole('link', { name: 'Resumo do mês' })).not.toBeInTheDocument();
    });

    it('com Investimentos desligado, Patrimônio fica só com o patrimônio e Gastos segue', async () => {
        const user: UserEvent = userEvent.setup();
        renderAs('/settings/modules', { modules: PORTFOLIO_OFF });

        await screen.findByRole('switch', { name: 'Investimentos' });

        expect(areaNames(await sidebarNav())).toContain('Gastos');
        expect(areaNames(await openNavArea(user, 'Patrimônio'))).toEqual(['Visão geral']);
    });
});

describe('aviso de módulo desligado', () => {
    it('/spending com Gastos desligado mostra o aviso e liga o módulo no botão', async () => {
        const user: UserEvent = userEvent.setup();
        const bodies: PatchBody[] = capturePatch();
        renderAs('/spending', { modules: SPENDING_OFF });

        expect(await screen.findByRole('heading', { name: 'Gastos está desligado' })).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Ligar Gastos' }));

        await waitFor(() => {
            expect(screen.queryByRole('heading', { name: 'Gastos está desligado' })).not.toBeInTheDocument();
        });
        expect(bodies).toEqual([{ spending: true }]);
        expect(await screen.findByText('Gastos ligado')).toBeInTheDocument();
        expect(areaNames(await sidebarNav())).toContain('Gastos');
    });

    it('/portfolio/assets com Investimentos desligado mostra o aviso com Ligar Investimentos', async () => {
        renderAs('/portfolio/assets', { modules: PORTFOLIO_OFF });

        expect(await screen.findByRole('heading', { name: 'Investimentos está desligado' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Ligar Investimentos' })).toBeInTheDocument();
    });

    it('Leitura vê o aviso sem o botão, com quem pode ligar', async () => {
        renderAs('/spending/transactions', { modules: SPENDING_OFF, role: 'viewer' });

        expect(await screen.findByRole('heading', { name: 'Gastos está desligado' })).toBeInTheDocument();
        expect(screen.getByText('Peça a um Dono ou Editor para ligar.')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Ligar Gastos' })).not.toBeInTheDocument();
    });
});

describe('Configurações › Módulos', () => {
    it('lista os dois módulos ligados e desliga Gastos', async () => {
        const user: UserEvent = userEvent.setup();
        const bodies: PatchBody[] = capturePatch();
        renderAs('/settings/modules', {});

        expect(await screen.findByRole('region', { name: 'Módulos' })).toBeInTheDocument();
        expect(moduleSwitch('Investimentos')).toBeChecked();
        expect(moduleSwitch('Gastos')).toBeChecked();
        expect(moduleSwitch('Investimentos')).toBeEnabled();

        await user.click(moduleSwitch('Gastos'));

        await waitFor(() => {
            expect(moduleSwitch('Gastos')).not.toBeChecked();
        });
        expect(bodies).toEqual([{ spending: false }]);
        expect(await screen.findByText('Gastos desligado')).toBeInTheDocument();
        expect(areaNames(await sidebarNav())).not.toContain('Gastos');
    });

    it('o último módulo ligado fica travado, com a explicação', async () => {
        renderAs('/settings/modules', { modules: SPENDING_OFF });

        const portfolio: HTMLElement = await screen.findByRole('switch', { name: 'Investimentos' });

        expect(portfolio).toBeChecked();
        expect(portfolio).toBeDisabled();
        expect(portfolio).toHaveAccessibleDescription('Um módulo precisa ficar ligado. Ligue o outro antes de desligar este.');
        expect(moduleSwitch('Gastos')).toBeEnabled();
        expect(moduleSwitch('Gastos')).not.toBeChecked();
    });

    it('Leitura vê os interruptores desabilitados com quem pode mudar', async () => {
        renderAs('/settings/modules', { role: 'viewer' });

        await screen.findByRole('region', { name: 'Módulos' });

        for (const name of ['Investimentos', 'Gastos']) {
            expect(moduleSwitch(name)).toBeDisabled();
            expect(moduleSwitch(name)).toHaveAccessibleDescription('Peça a um Dono ou Editor para mudar.');
        }
    });

    it('a recusa da API por deixar tudo desligado vira a mensagem traduzida e o interruptor continua ligado', async () => {
        const user: UserEvent = userEvent.setup();
        server.use(
            http.patch('*/account/modules', (): Response => HttpResponse.json(problem('account.modules_empty', 422), { status: 422 }))
        );
        renderAs('/settings/modules', {});

        await user.click(await screen.findByRole('switch', { name: 'Gastos' }));

        expect(await screen.findByText('Um módulo precisa ficar ligado. Ligue o outro antes de desligar este.')).toBeInTheDocument();
        expect(moduleSwitch('Gastos')).toBeChecked();
    });

    it('a falha de rede mostra o erro genérico', async () => {
        const user: UserEvent = userEvent.setup();
        server.use(http.patch('*/account/modules', (): Response => HttpResponse.error()));
        renderAs('/settings/modules', {});

        await user.click(await screen.findByRole('switch', { name: 'Investimentos' }));

        expect(await screen.findByText('Não deu para salvar. Confira a conexão e tente de novo.')).toBeInTheDocument();
        expect(moduleSwitch('Investimentos')).toBeChecked();
    });
});

describe('API sem o campo modules', () => {
    it('trata como os dois ligados: menu inteiro e /spending abre', async () => {
        renderWithoutModules('/spending');

        expect(await screen.findByRole('heading', { name: 'Gastos', level: 1 })).toBeInTheDocument();
        expect(areaNames(await sidebarNav())).toContain('Gastos');
    });

    it('esconde a aba Módulos e /settings/modules volta para a primeira aba', async () => {
        const router: AnyRouter = renderWithoutModules('/settings/modules');

        const nav: HTMLElement = await screen.findByRole('navigation', { name: 'Seções de configurações' });

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/settings/plan');
        });
        expect(within(nav).queryByRole('link', { name: 'Módulos' })).not.toBeInTheDocument();
    });
});
