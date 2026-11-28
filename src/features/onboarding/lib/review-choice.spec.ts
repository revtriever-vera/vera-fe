import { describe, expect, it } from 'vitest';
import { conversation, message } from '../../../../test/fixtures/onboarding';
import { uncategorizedChips } from '../../../../test/fixtures/onboarding-spending';
import { choseReviewNow } from './review-choice';

const OFFER = (): ReturnType<typeof message> => message('vera', 'Li 42 transações.', { chips: [...uncategorizedChips(3)] });

describe('choseReviewNow', () => {
    it('vale quando a resposta seguinte é o botão "Revisar agora"', () => {
        const messages: ReturnType<typeof message>[] = [OFFER(), message('system', 'nota'), message('person', 'Revisar as 3 agora')];
        expect(choseReviewNow(conversation({ messages }))).toBe(true);
    });

    it('não vale para "Revisar depois" nem sem a oferta', () => {
        expect(choseReviewNow(conversation({ messages: [OFFER(), message('person', 'Revisar depois')] }))).toBe(false);
        expect(choseReviewNow(conversation({ messages: [message('person', 'Revisar as 3 agora')] }))).toBe(false);
        expect(choseReviewNow(conversation())).toBe(false);
    });

    it('a última escolha vence', () => {
        const messages: ReturnType<typeof message>[] = [
            OFFER(),
            message('person', 'Revisar as 3 agora'),
            OFFER(),
            message('person', 'Revisar depois')
        ];
        expect(choseReviewNow(conversation({ messages }))).toBe(false);
    });
});
