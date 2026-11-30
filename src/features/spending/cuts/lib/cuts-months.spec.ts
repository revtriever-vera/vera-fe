import { describe, expect, it } from 'vitest';
import { nextCutsMonth, previousCutsMonth, shiftMonth } from './cuts-months';

describe('shiftMonth', () => {
    it('anda para trás e para frente virando o ano', () => {
        expect(shiftMonth('2026-01', -1)).toBe('2025-12');
        expect(shiftMonth('2026-12', 1)).toBe('2027-01');
        expect(shiftMonth('2026-09', 1)).toBe('2026-10');
        expect(shiftMonth('abc', 1)).toBe('abc');
    });
});

describe('previousCutsMonth e nextCutsMonth', () => {
    it('não volta antes de 2000-01 nem passa do mês em andamento', () => {
        expect(previousCutsMonth({ month: '2000-01' })).toBeNull();
        expect(previousCutsMonth({ month: '2026-09' })).toBe('2026-08');
        expect(nextCutsMonth({ month: '2026-11', isPartial: true })).toBeNull();
        expect(nextCutsMonth({ month: '2026-10', isPartial: false })).toBe('2026-11');
    });
});
