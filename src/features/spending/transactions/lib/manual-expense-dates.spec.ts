import { describe, expect, it } from 'vitest';
import { companyTodayIso, manualExpenseWindow, monthOfIso } from './manual-expense-dates';

describe('manual-expense-dates', () => {
    it('usa a data civil no fuso da conta e mantém o padrão de São Paulo para a API anterior', () => {
        const instant: Date = new Date('2026-12-01T01:00:00Z');
        expect(companyTodayIso(undefined, instant)).toBe('2026-11-30');
        expect(companyTodayIso('Asia/Tokyo', instant)).toBe('2026-12-01');
        expect(manualExpenseWindow(companyTodayIso('America/Sao_Paulo', instant))).toEqual({ min: '2026-09-01', max: '2026-11-30' });
    });

    it('a janela vai de 90 dias atrás até hoje, atravessando o ano', () => {
        expect(manualExpenseWindow('2026-01-15')).toEqual({ min: '2025-10-17', max: '2026-01-15' });
    });

    it('o mês de um dia é o prefixo AAAA-MM', () => {
        expect(monthOfIso('2026-12-14')).toBe('2026-12');
    });
});
