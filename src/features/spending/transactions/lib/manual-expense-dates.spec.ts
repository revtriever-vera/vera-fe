import { describe, expect, it } from 'vitest';
import { localTodayIso, manualExpenseWindow, monthOfIso } from './manual-expense-dates';

describe('manual-expense-dates', () => {
    it('hoje vem do relógio local, no formato do campo de data', () => {
        expect(localTodayIso(new Date(2026, 11, 4, 23, 30))).toBe('2026-12-04');
    });

    it('a janela vai de 90 dias atrás até hoje, atravessando o ano', () => {
        expect(manualExpenseWindow('2026-01-15')).toEqual({ min: '2025-10-17', max: '2026-01-15' });
    });

    it('o mês de um dia é o prefixo AAAA-MM', () => {
        expect(monthOfIso('2026-12-14')).toBe('2026-12');
    });
});
