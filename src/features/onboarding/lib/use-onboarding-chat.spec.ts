import { describe, expect, it } from 'vitest';
import { conversation, message } from '../../../../test/fixtures/onboarding';
import { uncategorizedChips } from '../../../../test/fixtures/onboarding-spending';
import { leavesChat, opensUncategorizedReview, resendIntentOf } from './use-onboarding-chat';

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

describe('opensUncategorizedReview', () => {
    const chosen = (status: 'done' | 'active', spending: boolean): ReturnType<typeof conversation> =>
        conversation({
            status,
            modules: { portfolio: false, spending },
            messages: [message('vera', 'Li.', { chips: [...uncategorizedChips(2)] }), message('person', 'Revisar as 2 agora')]
        });

    it('abre a revisão ao ir para o painel com o roteiro concluído', () => {
        expect(opensUncategorizedReview(chosen('done', true), { type: 'GO_DASHBOARD' })).toBe(true);
    });

    it('não abre no meio do roteiro, sem Gastos ou em outra ação', () => {
        expect(opensUncategorizedReview(chosen('active', true), { type: 'GO_DASHBOARD' })).toBe(false);
        expect(opensUncategorizedReview(chosen('done', false), { type: 'GO_DASHBOARD' })).toBe(false);
        expect(opensUncategorizedReview(chosen('done', true), { type: 'SKIP' })).toBe(false);
    });
});
