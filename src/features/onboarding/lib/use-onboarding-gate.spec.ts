import { describe, expect, it } from 'vitest';
import { closedState, onboardingState } from '../../../../test/fixtures/onboarding';
import type { OnboardingState } from '../types';
import { decideGate, insideOnboarding, usesConversation } from './use-onboarding-gate';

describe('decideGate', () => {
    it('manda para o chat só da porta de entrada e com a conversa em andamento', () => {
        const state: OnboardingState = onboardingState();

        expect(decideGate({ pathname: '/', canEdit: true, state, conversation: 'active' })).toEqual({
            kind: 'redirect',
            to: '/onboarding'
        });
        expect(decideGate({ pathname: '/', canEdit: true, state, conversation: 'paused' })).toEqual({ kind: 'open' });
        expect(decideGate({ pathname: '/', canEdit: true, state, conversation: 'unknown' })).toEqual({ kind: 'open' });
        expect(decideGate({ pathname: '/', canEdit: true, state, conversation: 'loading' })).toEqual({ kind: 'loading' });
        expect(decideGate({ pathname: '/portfolio', canEdit: true, state, conversation: 'loading' })).toEqual({ kind: 'open' });
        expect(decideGate({ pathname: '/bank-return', canEdit: true, state, conversation: 'active' })).toEqual({ kind: 'open' });
    });

    it('não manda para o chat depois de concluído', () => {
        expect(decideGate({ pathname: '/', canEdit: true, state: closedState(), conversation: 'active' })).toEqual({ kind: 'open' });
    });

    it('tira do chat quem só lê', () => {
        expect(decideGate({ pathname: '/onboarding', canEdit: false, state: onboardingState(), conversation: 'active' })).toEqual({
            kind: 'redirect',
            to: '/'
        });
        expect(decideGate({ pathname: '/', canEdit: false, state: onboardingState(), conversation: 'active' })).toEqual({ kind: 'open' });
    });

    it('reconhece as rotas do onboarding e quando a conversa é lida', () => {
        expect(insideOnboarding('/onboarding/x')).toBe(true);
        expect(insideOnboarding('/onboardingx')).toBe(false);
        expect(usesConversation(onboardingState(), true)).toBe(true);
        expect(usesConversation(closedState(), true)).toBe(false);
        expect(usesConversation(undefined, true)).toBe(false);
        expect(usesConversation(onboardingState(), false)).toBe(false);
    });
});
