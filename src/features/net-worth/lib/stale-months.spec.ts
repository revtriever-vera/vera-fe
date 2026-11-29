import { describe, expect, it } from 'vitest';
import { monthsSince } from './stale-months';

describe('monthsSince', () => {
    it('conta os meses inteiros entre as datas', () => {
        expect(monthsSince('2026-07-20', '2026-11-28')).toBe(4);
        expect(monthsSince('2025-11-28', '2026-11-28')).toBe(12);
    });

    it('não conta o mês que ainda não fechou no dia', () => {
        expect(monthsSince('2026-08-29', '2026-11-28')).toBe(2);
    });

    it('nunca diz menos de um mês', () => {
        expect(monthsSince('2026-11-20', '2026-11-28')).toBe(1);
        expect(monthsSince('data', '2026-11-28')).toBe(1);
    });
});
