import { describe, expect, it } from 'vitest';
import { defaultReportYear, reportYearChoices, yearEnd } from './report-year';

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
    it('lista os seis anos mais recentes, do mais novo ao mais antigo', () => {
        expect(reportYearChoices(new Date(2026, 10, 28), 2025)).toEqual([2026, 2025, 2024, 2023, 2022, 2021]);
    });

    it('inclui o ano escolhido quando ele está fora da lista', () => {
        expect(reportYearChoices(new Date(2026, 10, 28), 2018)).toEqual([2026, 2025, 2024, 2023, 2022, 2021, 2018]);
    });
});

describe('yearEnd', () => {
    it('devolve 31/12 do ano em ISO', () => {
        expect(yearEnd(2024)).toBe('2024-12-31');
    });
});
