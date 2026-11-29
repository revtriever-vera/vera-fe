import { describe, expect, it } from 'vitest';
import { formatFloorPercent, formatRate, formatWholeMoney, isSustainVisible } from './sustain-view';

describe('sustain-view', () => {
    it.each([
        ['ready', 'portfolio', true],
        ['ready', 'spending', true],
        ['needs_closed_month', 'spending', true],
        ['needs_portfolio_data', 'portfolio', false],
        ['needs_portfolio_data', 'spending', true],
        ['needs_spending_data', 'portfolio', true],
        ['needs_spending_data', 'spending', false],
        ['needs_spending_module', 'portfolio', true],
        ['needs_spending_module', 'spending', false],
        ['needs_portfolio_module', 'spending', true],
        ['needs_portfolio_module', 'portfolio', false],
        ['unsupported_currency', 'spending', false]
    ] as const)('%s em %s: %s', (state, screen, visible) => {
        expect(isSustainVisible(state, screen)).toBe(visible);
    });

    it('arredonda a porcentagem para baixo, inclusive acima de 100%', () => {
        expect(formatFloorPercent(1799, 'pt-BR')).toBe('17%');
        expect(formatFloorPercent(9999, 'pt-BR')).toBe('99%');
        expect(formatFloorPercent(13450, 'en')).toBe('134%');
    });

    it('formata a taxa e o dinheiro inteiro para baixo', () => {
        expect(formatRate(400, 'pt-BR')).toBe('4%');
        expect(formatRate(350, 'en')).toBe('3.5%');
        expect(formatWholeMoney(124099, 'BRL', 'pt-BR')).toBe('R$ 1.240');
    });
});
