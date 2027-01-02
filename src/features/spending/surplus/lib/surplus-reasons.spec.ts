import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import { partialNeedsFile, surplusReasonMessages, surplusReasonText } from './surplus-reasons';

const ptBR: TFunction<'newVera'> = i18n.getFixedT('pt-BR', 'newVera');
const en: TFunction<'newVera'> = i18n.getFixedT('en', 'newVera');

describe('surplusReasons', () => {
    it('traduz cada motivo conhecido para texto simples nos dois idiomas', () => {
        const known: readonly string[] = [
            'incomplete_month',
            'missing_card_statement',
            'card_total_mismatch',
            'ambiguous_card_payment',
            'unverified_inflows'
        ];
        for (const reason of known) {
            expect(surplusReasonText(ptBR, reason)).not.toBe(ptBR('spending.partial.reasons.unknown'));
            expect(surplusReasonText(en, reason)).not.toBe(en('spending.partial.reasons.unknown'));
        }
        expect(surplusReasonText(ptBR, 'missing_card_statement')).toContain('fatura do cartão');
    });

    it('trata motivo desconhecido sem quebrar e sem duplicar avisos iguais', () => {
        const messages: readonly string[] = surplusReasonMessages(ptBR, ['future_reason_a', 'future_reason_b', 'missing_card_statement']);

        expect(messages).toEqual([ptBR('spending.partial.reasons.unknown'), ptBR('spending.partial.reasons.missing_card_statement')]);
    });

    it('identifica quando o motivo do mês parcial pede arquivo ou só conferência', () => {
        expect(partialNeedsFile(['incomplete_month'])).toBe(true);
        expect(partialNeedsFile(['missing_card_statement'])).toBe(true);
        expect(partialNeedsFile(['unverified_inflows'])).toBe(false);
        expect(partialNeedsFile(['unverified_inflows', 'missing_card_statement'])).toBe(true);
    });
});
