import { describe, expect, it } from 'vitest';
import { onlyPortfolioSustain, onlySpendingSustain, readySustain } from '../../../../test/fixtures/sustain';
import { isModuleViewShown, missingModuleOf } from './sustain-module';

describe('sustain-module', () => {
    it('diz qual módulo falta', () => {
        expect(missingModuleOf('needs_spending_module')).toBe('spending');
        expect(missingModuleOf('needs_portfolio_module')).toBe('portfolio');
        expect(missingModuleOf('ready')).toBeNull();
    });

    it('mostra os estados de dois módulos sem conferir a base', () => {
        expect(isModuleViewShown(readySustain())).toBe(true);
    });

    it('só Investimentos precisa da renda', () => {
        expect(isModuleViewShown(onlyPortfolioSustain())).toBe(true);
        expect(isModuleViewShown({ ...onlyPortfolioSustain(), sustainable: null })).toBe(false);
    });

    it('só Gastos precisa do alvo ou da data do primeiro mês', () => {
        const closing: ReturnType<typeof onlySpendingSustain> = onlySpendingSustain({
            target: null,
            spending: { averageMinor: null, fixedAverageMinor: null, months: [], hasSample: false, availableOn: '2026-12-01' }
        });
        expect(isModuleViewShown(onlySpendingSustain())).toBe(true);
        expect(isModuleViewShown(closing)).toBe(true);
        expect(isModuleViewShown({ ...closing, spending: null })).toBe(false);
    });
});
