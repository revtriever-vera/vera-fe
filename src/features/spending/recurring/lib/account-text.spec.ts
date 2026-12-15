import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { i18n } from '@/shared/lib/i18n';
import { calendarEntry, recurringSeries } from '../../../../../test/fixtures/recurring';
import { accountText } from './account-text';

describe('instituição de uma recorrência', () => {
    it.each([
        ['pt-BR', 'Banco', 'no cartão Principal'],
        ['en', 'Bank', 'on the Principal card']
    ])('preserva o nome da conta e substitui só o fornecedor em %s', (locale, bank, card) => {
        const t: TFunction<'spendingRecurring'> = i18n.getFixedT(locale, 'spendingRecurring');
        const account: { institutionName: string; accountName: string } = { institutionName: 'MeuPluggy', accountName: 'MeuPluggy' };
        expect.soft(accountText(recurringSeries(account), t, false, 'pluggy')).toBe(`${bank} · MeuPluggy`);
        expect.soft(accountText(calendarEntry({ ...account, accountKind: 'checking' }), t)).toBe(`${bank} · MeuPluggy`);
        expect.soft(accountText(calendarEntry({ institutionName: ' PLUGGY ', accountName: 'Principal' }), t, true)).toBe(card);
    });

    it('preserva instituições distintas e contas sem instituição', () => {
        const t: TFunction<'spendingRecurring'> = i18n.getFixedT('pt-BR', 'spendingRecurring');
        expect(accountText(recurringSeries({ institutionName: 'Banco Pluggy Sul', accountName: 'Principal' }), t)).toBe(
            'Banco Pluggy Sul · Principal'
        );
        expect(accountText(recurringSeries({ institutionName: null, accountName: 'Principal' }), t)).toBe('Principal');
    });
});
