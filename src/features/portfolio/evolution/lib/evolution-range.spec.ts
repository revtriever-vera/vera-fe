import { describe, expect, it } from 'vitest';
import { rangeFromMonth } from './evolution-range';

const TODAY: Date = new Date(2026, 10, 28);

describe('rangeFromMonth', () => {
    it('desde o início não manda from', () => {
        expect(rangeFromMonth('all', TODAY)).toBeUndefined();
    });

    it('a janela começa na foto do fechamento de N meses atrás', () => {
        expect(rangeFromMonth('6m', TODAY)).toBe('2026-06');
        expect(rangeFromMonth('1y', TODAY)).toBe('2025-12');
        expect(rangeFromMonth('3y', TODAY)).toBe('2023-12');
    });

    it('atravessa a virada do ano', () => {
        expect(rangeFromMonth('6m', new Date(2026, 1, 3))).toBe('2025-09');
    });
});
