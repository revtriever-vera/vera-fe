import { describe, expect, it } from 'vitest';
import { isAfterThisMonth, isPartialMonth, lastDayOfMonth, targetDateOf, yearChoices, yearMonthOf } from './goal-month';

describe('mês e ano do objetivo', () => {
    it('lê o mês e o ano de uma data e vazio sem data', () => {
        expect(yearMonthOf('2027-06-15')).toEqual({ month: '6', year: '2027' });
        expect(yearMonthOf(null)).toEqual({ month: '', year: '' });
    });

    it('usa o último dia do mês, e mantém a data que o objetivo já tinha no mesmo mês', () => {
        expect(lastDayOfMonth(2028, 2)).toBe('2028-02-29');
        expect(targetDateOf({ month: '12', year: '2026' }, null)).toBe('2026-12-31');
        expect(targetDateOf({ month: '6', year: '2027' }, '2027-06-15')).toBe('2027-06-15');
        expect(targetDateOf({ month: '', year: '' }, '2027-06-15')).toBeNull();
    });

    it('sabe quando falta o mês ou o ano e quando o mês já passou', () => {
        expect(isPartialMonth({ month: '3', year: '' })).toBe(true);
        expect(isPartialMonth({ month: '', year: '' })).toBe(false);
        expect(isAfterThisMonth({ month: '11', year: '2026' }, '2026-11-23')).toBe(false);
        expect(isAfterThisMonth({ month: '1', year: '2027' }, '2026-11-23')).toBe(true);
    });

    it('oferece os anos a partir deste', () => {
        expect(yearChoices('2026-11-23', 3)).toEqual(['2026', '2027', '2028']);
    });
});
