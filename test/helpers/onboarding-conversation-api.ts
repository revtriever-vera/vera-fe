import { http, HttpResponse, type RequestHandler } from 'msw';
import type { ConversationAction, ConversationMessage, OnboardingConversation, OnboardingState } from '@/features/onboarding/types';
import { problem } from '../fixtures/auth';
import { chip, closedState, conversation, message, MODULE_CHIPS, onboardingState } from '../fixtures/onboarding';
import { server } from '../msw/server';

export interface ConversationApi {
    readonly current: () => OnboardingConversation;
    readonly actions: ConversationAction[];
}

type Reply = Pick<OnboardingConversation, 'status' | 'step'> & Partial<OnboardingConversation>;

function closeLast(messages: readonly ConversationMessage[]): ConversationMessage[] {
    return messages.map((item: ConversationMessage): ConversationMessage =>
        item.payload === undefined ? item : { ...item, payload: { ...item.payload, open: false } }
    );
}

function chooseLabel(action: ConversationAction): string {
    if (action.portfolio === true && action.spending === true) {
        return 'Os dois';
    }
    return action.portfolio === true ? 'Meus investimentos' : 'Meus gastos';
}

function choose(action: ConversationAction): [Reply, ConversationMessage[]] {
    const modules: OnboardingConversation['modules'] = { portfolio: action.portfolio === true, spending: action.spending === true };
    return [
        {
            status: 'active',
            step: modules.portfolio ? 'sources' : 'spendPath',
            modules,
            remainingSteps: Number(modules.portfolio) + Number(modules.spending)
        },
        [
            message('person', chooseLabel(action)),
            message('vera', 'Fechado. Começo pelo que você escolheu.'),
            message('vera', 'De onde vêm seus investimentos?', { card: { type: 'sources' }, open: true })
        ]
    ];
}

function finish(current: OnboardingConversation): [Reply, ConversationMessage[]] {
    const pending: OnboardingConversation['pending'] = current.modules.portfolio
        ? [{ key: 'setup.sources', label: 'Configuração: Investimentos' }]
        : [{ key: 'setup.modules', label: 'Configuração: escolher o que acompanhar' }];
    return [
        { status: 'done', step: 'done', remainingSteps: 0, pending },
        [
            message('person', 'Concluir agora'),
            message('vera', 'Pronto, sua conta está montada. Aqui está o que ficou:', {
                card: { type: 'summary' },
                chips: [chip('dashboard', 'Ir para o painel', { type: 'GO_DASHBOARD' })],
                open: true
            })
        ]
    ];
}

function reply(current: OnboardingConversation, action: ConversationAction): [Reply, ConversationMessage[]] {
    switch (action.type) {
        case 'CHOOSE_MODULES':
            return choose(action);
        case 'SKIP':
            return [
                { status: 'paused', step: current.step },
                [
                    message('person', 'Continuar depois'),
                    message('vera', 'Tudo bem. Guardei a conversa.'),
                    message('system', 'A pessoa vai para o painel.')
                ]
            ];
        case 'RESUME':
            return [
                { status: 'active', step: current.step },
                [
                    message('system', 'A pessoa tocou em "Continuar configuração".'),
                    message('vera', 'Que bom te ver de volta.', { chips: [...MODULE_CHIPS], open: true })
                ]
            ];
        case 'FINISH_NOW':
            return finish(current);
        case 'GO_DASHBOARD':
            return [{ status: 'done', step: 'done' }, [message('person', 'Ir para o painel')]];
        default:
            return [
                { status: current.status, step: current.step },
                [message('person', action.text ?? ''), message('vera', 'Aqui eu sigo um roteiro curto.')]
            ];
    }
}

function stateFor(current: OnboardingConversation): OnboardingState {
    const script: OnboardingState['script'] = {
        status: current.status,
        step: current.step,
        remainingSteps: current.remainingSteps,
        pending: current.pending.map((item: OnboardingConversation['pending'][number]) => ({ ...item, automatic: false }))
    };
    if (current.status === 'done') {
        return closedState({ dismissedAt: null, completedAt: '2026-11-28T12:00:00.000Z', script });
    }
    return onboardingState({ script });
}

export function mockConversationApi(initial: OnboardingConversation = conversation()): ConversationApi {
    let current: OnboardingConversation = initial;
    const actions: ConversationAction[] = [];
    const handlers: RequestHandler[] = [
        http.get('*/onboarding', () => HttpResponse.json(stateFor(current))),
        http.get('*/onboarding/conversation', () => HttpResponse.json(current)),
        http.post('*/onboarding/conversation/actions', async ({ request }) => {
            const action: ConversationAction = (await request.json()) as ConversationAction;
            actions.push(action);
            const [next, added] = reply(current, action);
            current = { ...current, ...next, messages: [...closeLast(current.messages), ...added] };
            return HttpResponse.json(current);
        })
    ];
    server.use(...handlers);
    return { current: (): OnboardingConversation => current, actions };
}

export function failConversationActions(code: string, status: number): void {
    server.use(http.post('*/onboarding/conversation/actions', () => HttpResponse.json(problem(code, status), { status })));
}
