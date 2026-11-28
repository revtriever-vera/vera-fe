import { beforeEach, describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { ConversationView, MessageView } from '@/features/assistant/types';
import type { OnboardingState } from '@/features/onboarding/types';
import { PENDING_DISMISS_KEY } from '@/features/onboarding/lib/use-pending-setup';
import { assistantMessage, conversationWith } from '../../../test/fixtures/assistant';
import { sessionIdentity } from '../../../test/fixtures/auth';
import { chip, closedState, conversation, MODULE_CHIPS, welcomeMessage } from '../../../test/fixtures/onboarding';
import { mockConversationApi, type ConversationApi } from '../../../test/helpers/onboarding-conversation-api';
import { server } from '../../../test/msw/server';
import { renderRouterAt } from '../../../test/router';

const DONE_AT: string = '2026-11-28T12:00:00.000Z';

const SCRIPT_HISTORY: readonly MessageView[] = [
    assistantMessage({
        id: 'script-1',
        text: 'Oi, Maria! Eu sou a Vera.\n\nPara começar: o que você quer acompanhar aqui?',
        payload: { chips: [...MODULE_CHIPS], open: false }
    }),
    assistantMessage({ id: 'script-2', role: 'person', text: 'Concluir agora', payload: { open: false } }),
    assistantMessage({ id: 'script-3', role: 'system', text: 'A pessoa concluiu a configuração.', payload: {} }),
    assistantMessage({
        id: 'script-4',
        text: 'Pronto, sua conta está montada. Aqui está o que ficou:',
        payload: { card: { type: 'summary' }, chips: [chip('dashboard', 'Ir para o painel', { type: 'GO_DASHBOARD' })], open: true }
    })
];

const FREE_QUESTION: MessageView = assistantMessage({ id: 'free-1', role: 'person', text: 'Quanto eu gastei em novembro?' });
const FREE_ANSWER: MessageView = assistantMessage({ id: 'free-2', text: 'Você gastou R$ 3.200,00 em novembro.' });

type Pending = NonNullable<OnboardingState['script']>['pending'];

const PENDING: Pending = [];

function doneState(pending: Pending): OnboardingState {
    return closedState({
        dismissedAt: null,
        completedAt: DONE_AT,
        script: { status: 'done', step: 'done', remainingSteps: 0, pending }
    });
}

interface Calls {
    conversation: number;
    deleted: string[];
}

function serve(state: OnboardingState, views: readonly ConversationView[]): Calls {
    const calls: Calls = { conversation: 0, deleted: [] };
    let index: number = 0;
    server.use(
        http.get('*/onboarding', () => HttpResponse.json(state)),
        http.get('*/onboarding/conversation', () => {
            calls.conversation += 1;
            return HttpResponse.json(conversation({ status: 'done', step: 'done' }));
        }),
        http.get('*/assistant/conversations/current', () => HttpResponse.json(views[Math.min(index, views.length - 1)])),
        http.delete('*/assistant/conversations/:id', ({ params }) => {
            calls.deleted.push(String(params.id));
            index += 1;
            return new HttpResponse(null, { status: 204 });
        })
    );
    return calls;
}

async function openPanel(path: string = '/portfolio'): Promise<{ user: UserEvent; router: AnyRouter; panel: HTMLElement }> {
    const user: UserEvent = userEvent.setup();
    const router: AnyRouter = renderRouterAt(path, { signedIn: true });
    await user.click(await screen.findByRole('button', { name: 'Perguntar à Vera' }));
    const panel: HTMLElement = await screen.findByRole('region', { name: 'Perguntar à Vera' });
    return { user, router, panel };
}

beforeEach(() => {
    window.localStorage.removeItem(PENDING_DISMISS_KEY);
});

describe('o copiloto depois do onboarding', () => {
    it('mostra o histórico do roteiro com os botões desabilitados, sem as notas de sistema, e o campo de pergunta', async () => {
        const calls: Calls = serve(doneState(PENDING), [conversationWith([...SCRIPT_HISTORY])]);
        const { panel } = await openPanel();

        const log: HTMLElement = await within(panel).findByRole('log', { name: 'Conversa' });
        expect(within(log).getByText('Para começar: o que você quer acompanhar aqui?')).toBeInTheDocument();
        expect(within(log).getByText('Pronto, sua conta está montada. Aqui está o que ficou:')).toBeInTheDocument();
        expect(within(log).getByText('Concluir agora')).toBeInTheDocument();
        expect(within(log).queryByText('A pessoa concluiu a configuração.')).not.toBeInTheDocument();
        expect(within(log).getByRole('button', { name: 'Os dois' })).toBeDisabled();
        expect(within(log).getByRole('button', { name: 'Ir para o painel' })).toBeDisabled();
        expect(within(log).getByText('Nenhuma')).toBeInTheDocument();
        expect(within(panel).getByRole('textbox', { name: 'Sua pergunta' })).toBeEnabled();
        expect(within(panel).getByRole('heading', { name: 'O que você quer saber?' })).toBeInTheDocument();
        expect(within(panel).queryByRole('button', { name: 'Continuar configuração' })).not.toBeInTheDocument();
        expect(within(panel).getByRole('button', { name: 'Apagar conversa' })).toBeDisabled();
        expect(calls.conversation).toBe(0);
    });

    it('as perguntas novas aparecem abaixo do histórico do roteiro', async () => {
        serve(doneState(PENDING), [conversationWith([...SCRIPT_HISTORY, FREE_QUESTION, FREE_ANSWER])]);
        const { panel } = await openPanel();

        const log: HTMLElement = await within(panel).findByRole('log', { name: 'Conversa' });
        const texts: string[] = within(log)
            .getAllByRole('listitem')
            .map((item: HTMLElement): string => item.textContent ?? '');
        const scriptIndex: number = texts.findIndex((text: string): boolean => text.includes('sua conta está montada'));
        const freeIndex: number = texts.findIndex((text: string): boolean => text.includes('Quanto eu gastei em novembro?'));
        expect(scriptIndex).toBeGreaterThanOrEqual(0);
        expect(freeIndex).toBeGreaterThan(scriptIndex);
        expect(within(panel).queryByRole('heading', { name: 'O que você quer saber?' })).not.toBeInTheDocument();
    });

    it('apagar avisa que a configuração da conta fica e mantém o histórico do roteiro', async () => {
        const calls: Calls = serve(doneState(PENDING), [
            conversationWith([...SCRIPT_HISTORY, FREE_QUESTION, FREE_ANSWER]),
            conversationWith([...SCRIPT_HISTORY])
        ]);
        const { user, panel } = await openPanel();
        await within(panel).findByText('Você gastou R$ 3.200,00 em novembro.');

        await user.click(within(panel).getByRole('button', { name: 'Apagar conversa' }));
        const dialog: HTMLElement = await screen.findByRole('dialog');
        expect(
            within(dialog).getByText(
                'As perguntas e as respostas somem e não dá para recuperar. O histórico da configuração fica aqui, e a configuração da conta não é apagada.'
            )
        ).toBeInTheDocument();
        await user.click(within(dialog).getByRole('button', { name: 'Apagar conversa' }));

        await waitFor(() => {
            expect(within(panel).queryByText('Você gastou R$ 3.200,00 em novembro.')).not.toBeInTheDocument();
        });
        expect(calls.deleted).toEqual(['conversation-1']);
        expect(within(panel).getByText('Pronto, sua conta está montada. Aqui está o que ficou:')).toBeInTheDocument();
    });

    it('numa conversa sem roteiro, apagar também avisa que a configuração da conta não é apagada', async () => {
        serve(doneState(PENDING), [conversationWith([FREE_QUESTION, FREE_ANSWER])]);
        const { user, panel } = await openPanel();
        await within(panel).findByText('Você gastou R$ 3.200,00 em novembro.');

        await user.click(within(panel).getByRole('button', { name: 'Apagar conversa' }));

        const dialog: HTMLElement = await screen.findByRole('dialog');
        expect(
            within(dialog).getByText('As perguntas e as respostas somem e não dá para recuperar. A configuração da conta não é apagada.')
        ).toBeInTheDocument();
    });
});

describe('o copiloto com o onboarding em pausa', () => {
    it('mostra Continuar configuração, que retoma o roteiro e leva à tela dele no ponto em que parou', async () => {
        const api: ConversationApi = mockConversationApi(
            conversation({
                status: 'paused',
                remainingSteps: 2,
                messages: [welcomeMessage()]
            })
        );
        server.use(
            http.get('*/assistant/conversations/current', () =>
                HttpResponse.json(
                    conversationWith([
                        assistantMessage({
                            id: 'script-1',
                            text: 'Para começar: o que você quer acompanhar aqui?',
                            payload: { chips: [...MODULE_CHIPS], open: true }
                        })
                    ])
                )
            )
        );
        const { user, router, panel } = await openPanel();

        expect(await within(panel).findByText('Você saiu no meio. Faltam 2 etapas.')).toBeInTheDocument();
        expect(within(panel).getByRole('button', { name: 'Meus investimentos' })).toBeDisabled();
        await user.click(within(panel).getByRole('button', { name: 'Continuar configuração' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/onboarding');
        });
        expect(await screen.findByText('Que bom te ver de volta.')).toBeInTheDocument();
        expect(screen.getByText(/Oi, Maria! Eu sou a Vera\./)).toBeInTheDocument();
        expect(api.actions).toEqual([{ type: 'RESUME' }]);
    });
});

describe('pendências do onboarding no painel do app', () => {
    const pending: Pending = [
        { key: 'setup.sources', label: 'Configuração: Investimentos' },
        { key: 'setup.goal', label: 'Configuração: Meta de economia' }
    ];

    it('depois de concluir, lista cada pendência com o caminho para resolver, sem abrir a conversa', async () => {
        const calls: Calls = serve(doneState(pending), [conversationWith([])]);
        renderRouterAt('/portfolio', { signedIn: true });

        const card: HTMLElement = await screen.findByRole('region', { name: 'Pendências da configuração' });
        expect(within(card).getByRole('heading', { name: '2 pendências da configuração' })).toBeInTheDocument();
        expect(within(card).getByRole('link', { name: 'Resolver: Configuração: Investimentos' })).toHaveAttribute(
            'href',
            '/portfolio/assets'
        );
        expect(within(card).getByRole('link', { name: 'Resolver: Configuração: Meta de economia' })).toHaveAttribute(
            'href',
            '/spending/cuts'
        );
        expect(screen.queryByRole('region', { name: 'Continuar configuração' })).not.toBeInTheDocument();
        expect(calls.conversation).toBe(0);
    });

    it('o link leva à tela que resolve a pendência', async () => {
        serve(doneState(pending), [conversationWith([])]);
        const user: UserEvent = userEvent.setup();
        const router: AnyRouter = renderRouterAt('/portfolio', { signedIn: true });

        const card: HTMLElement = await screen.findByRole('region', { name: 'Pendências da configuração' });
        await user.click(within(card).getByRole('link', { name: 'Resolver: Configuração: Investimentos' }));

        await waitFor(() => {
            expect(router.state.location.pathname).toBe('/portfolio/assets');
        });
    });

    it('Dispensar esconde o cartão e ele não volta ao recarregar', async () => {
        serve(doneState(pending), [conversationWith([])]);
        const user: UserEvent = userEvent.setup();
        renderRouterAt('/portfolio', { signedIn: true });

        const card: HTMLElement = await screen.findByRole('region', { name: 'Pendências da configuração' });
        await user.click(within(card).getByRole('button', { name: 'Dispensar' }));

        expect(screen.queryByRole('region', { name: 'Pendências da configuração' })).not.toBeInTheDocument();
        expect(window.localStorage.getItem(PENDING_DISMISS_KEY)).toBe('setup.sources|setup.goal');
    });

    it('não aparece quando o roteiro terminou sem pendências', async () => {
        serve(doneState(PENDING), [conversationWith([])]);
        renderRouterAt('/portfolio', { signedIn: true });

        await screen.findByRole('navigation', { name: 'Navegação principal' });
        expect(screen.queryByRole('region', { name: 'Pendências da configuração' })).not.toBeInTheDocument();
    });

    it('não aparece para quem só lê a conta', async () => {
        serve(doneState(pending), [conversationWith([])]);
        renderRouterAt('/portfolio', { signedIn: true });
        server.use(http.get('*/auth/me', (): Response => HttpResponse.json(sessionIdentity({ role: 'viewer' }))));

        await screen.findByRole('navigation', { name: 'Navegação principal' });
        expect(screen.queryByRole('region', { name: 'Pendências da configuração' })).not.toBeInTheDocument();
    });
});
