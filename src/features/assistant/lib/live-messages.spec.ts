import { describe, expect, it } from 'vitest';
import { assistantMessage, pendingTurn } from '../../../../test/fixtures/assistant';
import type { MessageView } from '../types';
import { liveDraftOf, withDraft } from './live-messages';

describe('liveDraftOf', () => {
    it('usa o rascunho enquanto pendente, o texto final quando pronto e nada quando falhou', () => {
        expect(liveDraftOf(undefined)).toBeNull();
        expect(liveDraftOf(pendingTurn())).toBeNull();
        expect(liveDraftOf(pendingTurn({ draft: { text: 'Você', tool: null } }))).toEqual({ text: 'Você', tool: null });
        expect(liveDraftOf(pendingTurn({ status: 'failed' }))).toBeNull();
        expect(liveDraftOf(pendingTurn({ status: 'done' }))).toEqual({ text: '', tool: null });
    });
});

describe('withDraft', () => {
    const messages: readonly MessageView[] = [
        assistantMessage({ id: 'p1', role: 'person', text: 'Oi' }),
        assistantMessage({ id: 't1', status: 'pending', text: '', toolsUsed: [] })
    ];

    it('troca só a mensagem pendente pelo rascunho', () => {
        const live: readonly MessageView[] = withDraft(messages, 't1', { text: '', tool: 'portfolio_overview' });
        expect(live[0]).toBe(messages[0]);
        expect(live[1]).toMatchObject({ id: 't1', text: '', toolsUsed: ['portfolio_overview'] });
        expect(withDraft(messages, 't1', { text: 'Você tem', tool: null })[1]).toMatchObject({ text: 'Você tem', toolsUsed: [] });
    });

    it('sem pendente ou sem rascunho devolve a mesma lista', () => {
        expect(withDraft(messages, null, { text: 'x', tool: null })).toBe(messages);
        expect(withDraft(messages, 't1', null)).toBe(messages);
    });
});
