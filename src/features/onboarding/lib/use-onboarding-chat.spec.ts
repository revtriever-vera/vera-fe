import { describe, expect, it } from 'vitest';
import { conversation } from '../../../../test/fixtures/onboarding';
import { leavesChat, resendIntentOf } from './use-onboarding-chat';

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

describe('resendIntentOf', () => {
    it('Permitir este envio e Ligar e ler viram o reenvio do arquivo, não uma ação', () => {
        expect(resendIntentOf({ type: 'CONSENT', allow: true })).toEqual({ modelConsent: true });
        expect(resendIntentOf({ type: 'ENABLE_MODULE', module: 'portfolio', fromFile: true })).toEqual({ enableModule: 'portfolio' });
    });

    it('o resto segue como ação da conversa', () => {
        expect(resendIntentOf({ type: 'CONSENT', allow: false })).toBeNull();
        expect(resendIntentOf({ type: 'ENABLE_MODULE', module: 'spending' })).toBeNull();
        expect(resendIntentOf({ type: 'CONFIRM_IMPORT' })).toBeNull();
    });
});
