import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse, delay } from 'msw';
import { server } from '../../../test/msw/server';
import { closedState, conversation, onboardingState } from '../../../test/fixtures/onboarding';
import { NOTICES_TRIGGER, openNotices } from '../../../test/helpers/notices';
import { renderRouterAt } from '../../../test/router';
import { problem, sessionIdentity } from '../../../test/fixtures/auth';
import type { OnboardingConversation, OnboardingState } from '@/features/onboarding/types';

function serve(state: OnboardingState, current?: OnboardingConversation): { conversationCalls: number } {
    const calls: { conversationCalls: number } = { conversationCalls: 0 };
    server.use(
        http.get('*/onboarding', () => HttpResponse.json(state)),
        http.get('*/onboarding/conversation', () => {
            calls.conversationCalls += 1;
            return HttpResponse.json(current ?? conversation());
        })
    );
    return calls;
}

describe('portão do onboarding', () => {
    it('leva ao chat em tela cheia quando a conversa está em andamento e a rota é a porta de entrada', async () => {
        serve(onboardingState());
        const router: AnyRouter = renderRouterAt('/', { signedIn: true });

        expect(await screen.findByRole('log', { name: 'Conversa com a Vera' })).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/onboarding');
        expect(screen.queryByRole('navigation', { name: 'Navegação principal' })).not.toBeInTheDocument();
        expect(screen.getByRole('main', { name: 'Configuração inicial' })).toBeInTheDocument();
    });

    it('com a conversa em pausa, / abre o Patrimônio, com Continuar configuração no sino', async () => {
        serve(
            onboardingState({ script: { status: 'paused', step: 'sources', remainingSteps: 3, pending: [] } }),
            conversation({ status: 'paused', remainingSteps: 3 })
        );
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        expect(within(list).getByRole('button', { name: /Continuar configuração · 3 etapas pela frente/ })).toBeInTheDocument();
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
    });

    it('não desvia outras rotas com a conversa em andamento e o sino só abre o chat', async () => {
        serve(onboardingState({ script: { status: 'active', step: 'sources', remainingSteps: 2, pending: [] } }));
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/net-worth', { signedIn: true });

        const list: HTMLElement = await openNotices(user);
        await user.click(within(list).getByRole('button', { name: /Continuar configuração · 2 etapas pela frente/ }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/onboarding');
        });
    });

    it('com o onboarding concluído, / abre o Patrimônio, sem aviso no sino e sem abrir a conversa', async () => {
        const calls: { conversationCalls: number } = serve(closedState());
        const router: AnyRouter = renderRouterAt('/', { signedIn: true });

        await screen.findByRole('navigation', { name: 'Navegação principal' });
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
        expect(screen.getByRole('button', { name: NOTICES_TRIGGER })).toHaveAccessibleName('Avisos');
        expect(calls.conversationCalls).toBe(0);
    });

    it('quem já concluiu ainda abre /onboarding e vê o histórico', async () => {
        serve(closedState(), conversation({ status: 'done', step: 'done' }));
        const router: AnyRouter = renderRouterAt('/onboarding', { signedIn: true });

        expect(await screen.findByText('Configuração concluída. A conversa fica salva aqui.')).toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/onboarding');
    });

    it('manda para o início quem só lê a conta', async () => {
        serve(onboardingState());
        const router: AnyRouter = renderRouterAt('/onboarding', { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
    });

    it('mostra só o fundo enquanto a primeira resposta não chega', async () => {
        server.use(
            http.get('*/onboarding', async () => {
                await delay('infinite');
                return HttpResponse.json(closedState());
            })
        );
        const router: AnyRouter = renderRouterAt('/', { signedIn: true });

        await waitFor(() => {
            expect(router.state.status).toBe('idle');
        });
        await delay(50);
        expect(screen.queryByRole('navigation')).not.toBeInTheDocument();
        expect(router.state.location.pathname).toBe('/');
    });

    it('deixa entrar no app quando o estado ou a conversa falham com 5xx', async () => {
        server.use(
            http.get('*/onboarding', () => HttpResponse.json(onboardingState())),
            http.get('*/onboarding/conversation', () => HttpResponse.json(problem('core.internal', 500), { status: 500 }))
        );
        const router: AnyRouter = renderRouterAt('/', { signedIn: true });

        expect(await screen.findByRole('navigation', { name: 'Navegação principal' })).toBeInTheDocument();
        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/net-worth');
        });
    });
});
