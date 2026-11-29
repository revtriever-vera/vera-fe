import { describe, expect, it } from 'vitest';
import { defaultReportYear, nearestReportYear, reportYearChoices, yearEnd } from './report-year';

describe('defaultReportYear', () => {
    it('abre no ano anterior de 1º de janeiro a 31 de maio', () => {
        expect(defaultReportYear(new Date(2026, 0, 1))).toBe(2025);
        expect(defaultReportYear(new Date(2026, 4, 31, 23, 59))).toBe(2025);
    });

    it('abre no ano corrente de 1º de junho em diante', () => {
        expect(defaultReportYear(new Date(2026, 5, 1))).toBe(2026);
        expect(defaultReportYear(new Date(2026, 10, 28))).toBe(2026);
    });
});

describe('reportYearChoices', () => {
    it('lista os anos que a API aceita, do mais novo ao mais antigo', () => {
        expect(reportYearChoices({ minYear: 2024, maxYear: 2026 }, 2025)).toEqual([2026, 2025, 2024]);
    });

    it('sem a faixa da API, oferece só o ano escolhido', () => {
        expect(reportYearChoices(null, 2025)).toEqual([2025]);
    });
});

describe('nearestReportYear', () => {
    it('leva o ano para dentro da faixa e mantém o que já está nela', () => {
        const range: { minYear: number; maxYear: number } = { minYear: 2024, maxYear: 2026 };
        expect(nearestReportYear(range, 2021)).toBe(2024);
        expect(nearestReportYear(range, 2027)).toBe(2026);
        expect(nearestReportYear(range, 2025)).toBe(2025);
    });
});

describe('yearEnd', () => {
    it('devolve 31/12 do ano em ISO', () => {
        expect(yearEnd(2024)).toBe('2024-12-31');
    });
});
