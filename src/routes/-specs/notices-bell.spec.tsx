import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { OnboardingState } from '@/features/onboarding/types';
import { problem, sessionIdentity } from '../../../test/fixtures/auth';
import { closedState, conversation, onboardingState } from '../../../test/fixtures/onboarding';
import { mockConversationApi, type ConversationApi } from '../../../test/helpers/onboarding-conversation-api';
import { NOTICES_TRIGGER, openNotices } from '../../../test/helpers/notices';
import { clearViewport, stubViewport } from '../../../test/helpers/rules-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

type Script = NonNullable<OnboardingState['script']>;
type Pending = Script['pending'];

const TARGET: Pending[number] = { key: 'setup.target', label: 'Investimentos: definir a carteira-alvo', automatic: true };
const GOAL: Pending[number] = { key: 'setup.goal', label: 'Gastos: definir a meta de economia', automatic: false };
const PENDING: Pending = [TARGET, GOAL];

const LEGACY_KEY: string = `vera.onboarding.pending-resolved.${sessionIdentity().companyId}`;

function doneState(pending: Pending): OnboardingState {
    return closedState({
        dismissedAt: null,
        completedAt: '2026-11-28T12:00:00.000Z',
        script: { status: 'done', step: 'done', remainingSteps: 0, pending }
    });
}

interface ServedState {
    conversationCalls: number;
    stateCalls: number;
    state: OnboardingState;
    readonly resolved: string[];
}

function serveState(state: OnboardingState): ServedState {
    const calls: ServedState = { conversationCalls: 0, stateCalls: 0, state, resolved: [] };
    server.use(
        http.get('*/onboarding', () => {
            calls.stateCalls += 1;
            return HttpResponse.json(calls.state);
        }),
        http.post('*/onboarding/pending/resolve', async ({ request }) => {
            const body: { key: string } = (await request.json()) as { key: string };
            calls.resolved.push(body.key);
            const script: Script | null = calls.state.script;
            calls.state = {
                ...calls.state,
                script: script && { ...script, pending: script.pending.filter((item) => item.key !== body.key) }
            };
            return HttpResponse.json(calls.state);
        }),
        http.get('*/onboarding/conversation', () => {
            calls.conversationCalls += 1;
            return HttpResponse.json(conversation({ status: 'done', step: 'done' }));
        })
    );
    return calls;
}

function trigger(): Promise<HTMLElement> {
    return screen.findByRole('button', { name: NOTICES_TRIGGER });
}

afterEach(() => {
    clearViewport();
});

describe.each([
    ['no celular (390 px)', false],
    ['no desktop', true]
])('o sino de avisos %s', (_label: string, wide: boolean) => {
    beforeEach(() => {
        stubViewport(wide);
    });

    it('depois de concluir com pendências, a faixa não aparece e o sino mostra o número e leva a cada tela', async () => {
        const calls: ServedState = serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: NOTICES_TRIGGER })).toHaveLength(1);
        expect(screen.queryByRole('region', { name: 'Pendências da configuração' })).not.toBeInTheDocument();
        const list: HTMLElement = await openNotices(user);
        expect(within(list).getByText('Investimentos: definir a carteira-alvo')).toBeInTheDocument();
        expect(within(list).getByRole('link', { name: 'Resolver: Gastos: definir a meta de economia' })).toHaveAttribute(
            'href',
            '/spending/cuts'
        );
        await user.click(within(list).getByRole('link', { name: 'Resolver: Investimentos: definir a carteira-alvo' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/portfolio/targets');
        });
        expect(screen.queryByRole('dialog', { name: 'Avisos' })).not.toBeInTheDocument();
        expect(calls.conversationCalls).toBe(0);
    });

    it('Já resolvi grava na API, tira a pendência da lista e baixa o número', async () => {
        const calls: ServedState = serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        await user.click(within(list).getByRole('button', { name: 'Já resolvi: Gastos: definir a meta de economia' }));

        await waitFor(() => {
            expect(within(list).queryByText('Gastos: definir a meta de economia')).not.toBeInTheDocument();
        });
        expect(calls.resolved).toEqual(['setup.goal']);
        expect(within(list).getByText('Investimentos: definir a carteira-alvo')).toBeInTheDocument();
        expect(within(list).getByRole('status')).toHaveTextContent('Marcada como resolvida: Gastos: definir a meta de economia');
        expect(list).toContainElement(document.activeElement as HTMLElement);
        expect(screen.getByRole('button', { name: 'Avisos: 1 aviso' })).toBeInTheDocument();
    });

    it('a pendência que a API confere sozinha não oferece Já resolvi', async () => {
        serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        const item: HTMLElement = within(list).getByText(TARGET.label).closest('li') as HTMLElement;
        expect(within(item).queryByRole('button', { name: /Já resolvi/ })).not.toBeInTheDocument();
        expect(within(item).getByText(/Sai da lista quando estiver feita/)).toBeInTheDocument();
    });

    it('com o roteiro em pausa, o primeiro item é Continuar configuração e ele reabre a conversa no mesmo ponto', async () => {
        const api: ConversationApi = mockConversationApi(
            conversation({ status: 'paused', remainingSteps: 2, pending: [{ key: 'setup.sources', label: 'Configuração: Investimentos' }] })
        );
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        const list: HTMLElement = await openNotices(user);
        const items: HTMLElement[] = within(list).getAllByRole('listitem');
        expect(
            within(items[0] as HTMLElement).getByRole('button', { name: /Continuar configuração · 2 etapas pela frente/ })
        ).toBeInTheDocument();
        expect(within(items[1] as HTMLElement).getByText('Configuração: Investimentos')).toBeInTheDocument();
        await user.click(within(list).getByRole('button', { name: /Continuar configuração/ }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/onboarding');
        });
        expect(await screen.findByText('Que bom te ver de volta.')).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'RESUME' }]);
    });

    it('sem pendências e com o roteiro concluído, o sino fica sem número e a lista diz que não há avisos', async () => {
        serveState(doneState([]));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        expect(await trigger()).toHaveAccessibleName('Avisos');
        const list: HTMLElement = await openNotices(user);
        expect(within(list).getByText('Nenhum aviso por enquanto.')).toBeInTheDocument();
        await user.keyboard('{Escape}');

        await waitFor(() => {
            expect(screen.queryByRole('dialog', { name: 'Avisos' })).not.toBeInTheDocument();
        });
        expect(screen.getByRole('button', { name: 'Avisos' })).toHaveFocus();
    });
});

describe('o sino de avisos: casos de borda', () => {
    it('quem só lê a conta vê o sino sem as pendências', async () => {
        serveState(doneState(PENDING));
        renderRouterAt('/portfolio', { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));
        const user: UserEvent = userEvent.setup();

        await screen.findByRole('navigation', { name: 'Navegação principal' });
        const list: HTMLElement = await openNotices(user);
        expect(within(list).getByText('Nenhum aviso por enquanto.')).toBeInTheDocument();
    });

    it('conta que nunca abriu o roteiro não tem avisos', async () => {
        serveState(closedState());
        renderRouterAt('/portfolio', { signedIn: true });

        expect(await trigger()).toHaveAccessibleName('Avisos');
    });

    it('com o roteiro em andamento em outra aba, só oferece continuar, sem as pendências', async () => {
        serveState(
            onboardingState({
                script: {
                    status: 'active',
                    step: 'sources',
                    remainingSteps: 3,
                    pending: [{ key: 'setup.goal', label: 'Meta', automatic: false }]
                }
            })
        );
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        expect(within(list).getAllByRole('listitem')).toHaveLength(1);
        expect(within(list).getByRole('button', { name: /Continuar configuração · 3 etapas pela frente/ })).toBeInTheDocument();
    });

    it('mais de nove avisos mostram 9+ no ponto', async () => {
        const many: Pending = Array.from({ length: 10 }, (_: unknown, index: number) => ({
            key: `setup.k${String(index)}`,
            label: `Item ${String(index)}`,
            automatic: false
        }));
        serveState(doneState(many));
        renderRouterAt('/portfolio', { signedIn: true });

        const button: HTMLElement = await screen.findByRole('button', { name: 'Avisos: 10 avisos' });
        expect(within(button).getByText('9+')).toBeInTheDocument();
    });

    it('pendência sem o campo automatic (API antiga) é tratada como manual', async () => {
        serveState(doneState([{ key: 'portfolio.c6', label: 'Investimentos: cadastrar o C6' } as Pending[number]]));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        expect(within(list).getByRole('button', { name: 'Já resolvi: Investimentos: cadastrar o C6' })).toBeInTheDocument();
    });

    it('se a API falha ao marcar, a pendência fica e o aviso pede para tentar de novo', async () => {
        serveState(doneState(PENDING));
        server.use(http.post('*/onboarding/pending/resolve', () => HttpResponse.json(problem('internal', 500), { status: 500 })));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        await user.click(within(list).getByRole('button', { name: 'Já resolvi: Gastos: definir a meta de economia' }));

        expect(await within(list).findByRole('alert')).toHaveTextContent('Não deu para marcar como resolvida. Tente de novo.');
        expect(within(list).getByText('Gastos: definir a meta de economia')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
    });

    it('abrir o sino recarrega a lista: o que foi resolvido em outra tela some', async () => {
        const calls: ServedState = serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        calls.state = doneState([GOAL]);
        const list: HTMLElement = await openNotices(user);

        await waitFor(() => {
            expect(within(list).queryByText(TARGET.label)).not.toBeInTheDocument();
        });
        expect(list).toContainElement(document.activeElement as HTMLElement);
        expect(screen.getByRole('button', { name: 'Avisos: 1 aviso' })).toBeInTheDocument();
    });

    it('mudar de tela recarrega a lista e o número do sino', async () => {
        const calls: ServedState = serveState(doneState(PENDING));
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        calls.state = doneState([GOAL]);
        await router.navigate({ to: '/settings' });

        expect(await screen.findByRole('button', { name: 'Avisos: 1 aviso' })).toBeInTheDocument();
    });

    it('apaga o Já resolvi que o paliativo guardava no navegador', async () => {
        window.localStorage.setItem(LEGACY_KEY, '["setup.goal"]');
        serveState(doneState(PENDING));
        renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        expect(window.localStorage.getItem(LEGACY_KEY)).toBeNull();
    });
});
