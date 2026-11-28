import { describe, expect, it } from 'vitest';
import type { ConversationMessage, ConversationModules, ScriptPending } from '../types';
import { historyConversationOf, historyMessageOf } from './history-message';

const BASE: { readonly id: string; readonly text: string; readonly createdAt: string } = {
    id: 'm-1',
    text: 'Oi',
    createdAt: '2026-11-28T12:00:00.000Z'
};

describe('historyMessageOf', () => {
    it('fecha o payload do roteiro, mesmo quando o servidor manda aberto', () => {
        const chip: Readonly<Record<string, unknown>> = {
            id: 'modules.both',
            label: 'Os dois',
            action: { type: 'CHOOSE_MODULES', portfolio: true, spending: true }
        };

        const message: ConversationMessage = historyMessageOf({
            ...BASE,
            role: 'vera',
            payload: { chips: [chip], card: { type: 'summary' }, open: true }
        });

        expect(message).toEqual({ ...BASE, role: 'vera', payload: { open: false, chips: [chip], card: { type: 'summary' } } });
    });

    it('descarta botões e cartão que não têm a forma esperada', () => {
        const message: ConversationMessage = historyMessageOf({ ...BASE, role: 'vera', payload: { chips: [{ id: 1 }], card: 'summary' } });

        expect(message.payload).toEqual({ open: false, chips: [] });
    });

    it('sem payload, fica sem payload; papel desconhecido vira a pessoa', () => {
        expect(historyMessageOf({ ...BASE, role: 'other', payload: null })).toEqual({ ...BASE, role: 'person' });
    });
});

describe('historyConversationOf', () => {
    it('usa o estado do roteiro e os módulos da conta', () => {
        const modules: ConversationModules = { portfolio: true, spending: false };
        const pending: ScriptPending[] = [{ key: 'setup.sources', label: 'Configuração: Investimentos', automatic: false }];

        expect(historyConversationOf({ status: 'paused', step: 'sources', remainingSteps: 2, pending }, modules)).toMatchObject({
            status: 'paused',
            step: 'sources',
            remainingSteps: 2,
            modules,
            pending
        });
        expect(historyConversationOf(null, modules)).toMatchObject({ status: 'done', pending: [] });
    });
});
