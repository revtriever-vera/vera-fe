import { describe, expect, it } from 'vitest';
import { QueryClient } from '@tanstack/react-query';
import { closedState, conversation } from '../../../../test/fixtures/onboarding';
import type { OnboardingConversation, OnboardingState } from '../types';
import { applyConversation } from './apply-conversation';
import { onboardingKeys } from './onboarding-keys';

const ITEM: OnboardingConversation['pending'][number] = { key: 'setup.target', label: 'Investimentos: definir a carteira-alvo' };

function doneState(): OnboardingState {
    return closedState({ script: { status: 'done', step: 'done', remainingSteps: 0, pending: [] } });
}

function clientWith(state: OnboardingState, previous?: OnboardingConversation): QueryClient {
    const client: QueryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
    client.setQueryData(onboardingKeys.state(), state);
    if (previous !== undefined) {
        client.setQueryData(onboardingKeys.conversation(), previous);
    }
    return client;
}

function stateInvalidated(client: QueryClient): boolean | undefined {
    return client.getQueryState(onboardingKeys.state())?.isInvalidated;
}

describe('applyConversation', () => {
    it('grava a conversa e não recarrega o estado quando só a leitura da API tirou pendências', async () => {
        const done: OnboardingConversation = conversation({ status: 'done', step: 'done', pending: [ITEM] });
        const client: QueryClient = clientWith(doneState(), done);

        await applyConversation(client, done);

        expect(client.getQueryData(onboardingKeys.conversation())).toEqual(done);
        expect(stateInvalidated(client)).toBe(false);
    });

    it('recarrega o estado quando a conversa muda de status', async () => {
        const client: QueryClient = clientWith(doneState());

        await applyConversation(client, conversation({ status: 'paused' }));

        expect(stateInvalidated(client)).toBe(true);
    });

    it('recarrega o estado quando as pendências da conversa mudam', async () => {
        const client: QueryClient = clientWith(doneState(), conversation({ status: 'done', step: 'done' }));

        await applyConversation(client, conversation({ status: 'done', step: 'done', pending: [ITEM] }));

        expect(stateInvalidated(client)).toBe(true);
    });

    it('recarrega o estado quando ainda não há roteiro no cache', async () => {
        const client: QueryClient = clientWith(closedState());

        await applyConversation(client, conversation({ status: 'active' }));

        expect(stateInvalidated(client)).toBe(true);
    });
});
