import { describe, expect, it } from 'vitest';
import { canonicalSummary, emptySummary } from '../../../../../test/fixtures/spending';
import type { MonthlySummary } from '../../types';
import { landingMonth } from './landing-month';

describe('landingMonth', () => {
    it('vai para o mês mais recente com dados quando o mês padrão está vazio', () => {
        const summary: MonthlySummary = emptySummary('2026-11', { hasData: true, availableMonths: ['2026-09', '2026-12', '2026-10'] });

        expect(landingMonth(undefined, summary)).toBe('2026-12');
    });

    it('fica no mês padrão quando ele tem dados', () => {
        expect(landingMonth(undefined, canonicalSummary())).toBeNull();
    });

    it('respeita o mês escolhido na URL, mesmo vazio', () => {
        const summary: MonthlySummary = emptySummary('2026-11', { hasData: true, availableMonths: ['2026-12'] });

        expect(landingMonth('2026-11', summary)).toBeNull();
    });

    it('sem nenhum mês com dados não sai do lugar', () => {
        expect(landingMonth(undefined, emptySummary())).toBeNull();
    });

    it('enquanto o resumo carrega não decide nada', () => {
        expect(landingMonth(undefined, undefined)).toBeNull();
    });
});
