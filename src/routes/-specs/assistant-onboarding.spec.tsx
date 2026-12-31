import { describe, expect, it } from 'vitest';
import { screen, waitFor, within } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { AnyRouter } from '@tanstack/react-router';
import { http, HttpResponse } from 'msw';
import type { ConversationView, MessageView } from '@/features/assistant/types';
import type { OnboardingState } from '@/features/onboarding/types';
import { assistantMessage, conversationWith } from '../../../test/fixtures/assistant';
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

describe('o copiloto depois do onboarding', () => {
    it('abre na saudação e nas sugestões, com o histórico do roteiro recolhido logo abaixo', async () => {
        serve(doneState(PENDING), [conversationWith([...SCRIPT_HISTORY])]);
        const { panel } = await openPanel();

        const greeting: HTMLElement = await within(panel).findByRole('heading', { name: 'O que você quer saber?' });
        const toggle: HTMLElement = within(panel).getByRole('button', { name: 'Ver o histórico da configuração' });
        expect(toggle).toHaveAttribute('aria-expanded', 'false');
        expect(greeting.compareDocumentPosition(toggle) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
        expect(within(panel).queryByRole('log', { name: 'Conversa' })).not.toBeInTheDocument();
        expect(within(panel).queryByText('Pronto, sua conta está montada. Aqui está o que ficou:')).not.toBeInTheDocument();
    });

    it('mostra o histórico do roteiro com os botões desabilitados, sem as notas de sistema, e o campo de pergunta', async () => {
        const calls: Calls = serve(doneState(PENDING), [conversationWith([...SCRIPT_HISTORY])]);
        const { user, panel } = await openPanel();

        await user.click(await within(panel).findByRole('button', { name: 'Ver o histórico da configuração' }));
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
        expect(within(panel).getByRole('heading', { name: 'O que você quer saber?' })).toBeInTheDocument();
        await user.click(within(panel).getByRole('button', { name: 'Ver o histórico da configuração' }));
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
        await user.click(within(panel).getByRole('button', { name: 'Ver o histórico da configuração' }));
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
