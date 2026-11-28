import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { OnboardingState } from '@/features/onboarding/types';
import { RESOLVED_PENDING_KEY } from '@/features/onboarding/lib/resolved-pending';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { closedState, conversation, onboardingState } from '../../../test/fixtures/onboarding';
import { mockConversationApi, type ConversationApi } from '../../../test/helpers/onboarding-conversation-api';
import { NOTICES_TRIGGER, openNotices } from '../../../test/helpers/notices';
import { clearViewport, stubViewport } from '../../../test/helpers/rules-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

type Script = NonNullable<OnboardingState['script']>;
type Pending = Script['pending'];

const PENDING: Pending = [
    { key: 'setup.target', label: 'Investimentos: definir a carteira-alvo' },
    { key: 'setup.goal', label: 'Configuração: Meta de economia' }
];

const COMPANY_ID: string = sessionIdentity().companyId;

function doneState(pending: Pending): OnboardingState {
    return closedState({
        dismissedAt: null,
        completedAt: '2026-11-28T12:00:00.000Z',
        script: { status: 'done', step: 'done', remainingSteps: 0, pending }
    });
}

function serveState(state: OnboardingState): { conversationCalls: number } {
    const calls: { conversationCalls: number } = { conversationCalls: 0 };
    server.use(
        http.get('*/onboarding', () => HttpResponse.json(state)),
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

beforeEach(() => {
    window.localStorage.removeItem(`${RESOLVED_PENDING_KEY}.${COMPANY_ID}`);
});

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
        const calls: { conversationCalls: number } = serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });

        expect(await screen.findByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        expect(screen.getAllByRole('button', { name: NOTICES_TRIGGER })).toHaveLength(1);
        expect(screen.queryByRole('region', { name: 'Pendências da configuração' })).not.toBeInTheDocument();
        const list: HTMLElement = await openNotices(user);
        expect(within(list).getByText('Investimentos: definir a carteira-alvo')).toBeInTheDocument();
        expect(within(list).getByRole('link', { name: 'Resolver: Configuração: Meta de economia' })).toHaveAttribute(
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

    it('Já resolvi tira a pendência da lista, baixa o número e não volta ao recarregar', async () => {
        serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        await user.click(within(list).getByRole('button', { name: 'Já resolvi: Configuração: Meta de economia' }));

        expect(within(list).queryByText('Configuração: Meta de economia')).not.toBeInTheDocument();
        expect(within(list).getByText('Investimentos: definir a carteira-alvo')).toBeInTheDocument();
        expect(within(list).getByRole('status')).toHaveTextContent('Escondida: Configuração: Meta de economia');
        expect(within(list).getByRole('button', { name: 'Desfazer' })).toHaveFocus();
        expect(screen.getByRole('button', { name: 'Avisos: 1 aviso' })).toBeInTheDocument();
        expect(window.localStorage.getItem(`${RESOLVED_PENDING_KEY}.${COMPANY_ID}`)).toBe('["setup.goal"]');
    });

    it('Desfazer traz a pendência de volta e sobe o número', async () => {
        serveState(doneState(PENDING));
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        await user.click(within(list).getByRole('button', { name: 'Já resolvi: Configuração: Meta de economia' }));
        await user.click(within(list).getByRole('button', { name: 'Desfazer' }));

        expect(within(list).getByText('Configuração: Meta de economia')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Avisos: 2 avisos' })).toBeInTheDocument();
        expect(window.localStorage.getItem(`${RESOLVED_PENDING_KEY}.${COMPANY_ID}`)).toBe('[]');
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
                script: { status: 'active', step: 'sources', remainingSteps: 3, pending: [{ key: 'setup.goal', label: 'Meta' }] }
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
            label: `Item ${String(index)}`
        }));
        serveState(doneState(many));
        renderRouterAt('/portfolio', { signedIn: true });

        const button: HTMLElement = await screen.findByRole('button', { name: 'Avisos: 10 avisos' });
        expect(within(button).getByText('9+')).toBeInTheDocument();
    });
});
