import { describe, expect, it } from 'vitest';
import { conversation } from '../../../../test/fixtures/onboarding';
import { leavesChat } from './use-onboarding-chat';

describe('leavesChat', () => {
    it('sai para o painel ao pausar ou ao pedir o painel', () => {
        expect(leavesChat(conversation(), conversation({ status: 'paused' }), { type: 'TEXT', text: 'depois' })).toBe(true);
        expect(leavesChat(conversation({ status: 'done' }), conversation({ status: 'done' }), { type: 'GO_DASHBOARD' })).toBe(true);
    });

    it('fica no chat quando já estava em pausa ou a conversa segue', () => {
        expect(leavesChat(conversation({ status: 'paused' }), conversation({ status: 'paused' }), { type: 'TEXT', text: 'oi' })).toBe(
            false
        );
        expect(leavesChat(conversation(), conversation(), { type: 'EXPLAIN' })).toBe(false);
    });
});
