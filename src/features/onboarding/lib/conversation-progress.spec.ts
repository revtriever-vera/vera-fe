import { describe, expect, it } from 'vitest';
import { conversation } from '../../../../test/fixtures/onboarding';
import type { OnboardingConversation, SegmentState } from '../types';
import { conversationProgress, hasChosenModules } from './conversation-progress';

function states(overrides: Partial<OnboardingConversation>): readonly SegmentState[] {
    return conversationProgress(conversation(overrides)).map((item) => item.state);
}

describe('conversationProgress', () => {
    it('antes da escolha, só Módulos está em andamento', () => {
        expect(states({})).toEqual(['current', 'ahead', 'ahead', 'ahead']);
        expect(states({ step: 'explain', modules: { portfolio: true, spending: true } })).toEqual(['current', 'ahead', 'ahead', 'ahead']);
    });

    it('nos investimentos, risca o módulo desligado', () => {
        expect(states({ step: 'sources', modules: { portfolio: true, spending: false } })).toEqual(['done', 'current', 'off', 'ahead']);
    });

    it('nos gastos, os investimentos ficam concluídos', () => {
        expect(states({ step: 'goal', modules: { portfolio: true, spending: true } })).toEqual(['done', 'done', 'current', 'ahead']);
    });

    it('com os dois ligados e etapa desconhecida, os módulos ficam a seguir', () => {
        expect(states({ step: 'other', modules: { portfolio: true, spending: true } })).toEqual(['done', 'ahead', 'ahead', 'ahead']);
    });

    it('no passo das perguntas com IA, os módulos ficam prontos e o fim está em andamento', () => {
        expect(states({ step: 'aiConsent', modules: { portfolio: true, spending: false } })).toEqual(['done', 'done', 'off', 'current']);
        expect(states({ step: 'aiConsent', modules: { portfolio: true, spending: true } })).toEqual(['done', 'done', 'done', 'current']);
    });

    it('concluída, marca tudo o que estava ligado como pronto', () => {
        expect(states({ status: 'done', step: 'done', modules: { portfolio: false, spending: true } })).toEqual([
            'done',
            'off',
            'done',
            'done'
        ]);
    });

    it('concluída sem escolher, Módulos continua em aberto', () => {
        const pending: OnboardingConversation['pending'] = [{ key: 'setup.modules', label: 'Configuração: escolher o que acompanhar' }];

        expect(hasChosenModules(conversation({ status: 'done', step: 'done', pending }))).toBe(false);
        expect(states({ status: 'done', step: 'done', pending })).toEqual(['current', 'ahead', 'ahead', 'done']);
    });
});
