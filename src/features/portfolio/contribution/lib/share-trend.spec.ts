import { describe, expect, it } from 'vitest';
import { contributionClass } from '../../../../../test/fixtures/contribution';
import { evolutionOf, monthPoint, sixMonthEvolution, todayPoint } from '../../../../../test/fixtures/contribution-evolution';
import type { ContributionClass, ContributionEvolution, EvolutionPoint } from '../types';
import { shareTrends, type ShareTrend } from './share-trend';

const RF: ContributionClass = contributionClass({ classId: 'class-rf-ipca', targetBps: 1200 });
const EUA: ContributionClass = contributionClass({ classId: 'class-acoes-eua', targetBps: 2500 });
const BR: ContributionClass = contributionClass({ classId: 'class-acoes-br', targetBps: 1500 });
const FII: ContributionClass = contributionClass({ classId: 'class-fii', targetBps: 700 });

describe('shareTrends', () => {
    it('compara o ponto mais antigo dos últimos seis meses com o de hoje', () => {
        const trends: ReadonlyMap<string, ShareTrend> = shareTrends(sixMonthEvolution(), [RF, EUA, BR, FII]);

        expect(trends.get('class-rf-ipca')).toEqual({
            direction: 'fell',
            fromBps: 1000,
            toBps: 730,
            targetBps: 1200,
            months: 6,
            estimated: false,
            aboveTarget: false
        });
        expect(trends.get('class-acoes-eua')?.direction).toBe('stable');
        expect(trends.get('class-acoes-br')).toMatchObject({ direction: 'rose', fromBps: 900, toBps: 1240 });
        expect(trends.has('class-fii')).toBe(false);
    });

    it('marca acima da meta e o ponto antigo estimado', () => {
        const high: ContributionClass = contributionClass({ classId: 'class-acoes-br', targetBps: 1000 });

        const trend: ShareTrend | undefined = shareTrends(sixMonthEvolution(150), [high]).get('class-acoes-br');

        expect(trend).toMatchObject({ aboveTarget: true, estimated: true });
    });

    it('série curta usa o primeiro mês que existe', () => {
        const evolution: ContributionEvolution = evolutionOf([
            monthPoint('2026-09', { date: '2026-08-31', shares: { 'class-rf-ipca': 4000 } }),
            todayPoint({ date: '2026-11-28', shares: { 'class-rf-ipca': 3100 } })
        ]);

        expect(shareTrends(evolution, [RF]).get('class-rf-ipca')?.months).toBe(3);
    });

    it('pula o mês com patrimônio zero', () => {
        const evolution: ContributionEvolution = evolutionOf([
            monthPoint('2026-08', { date: '2026-07-31', shares: { 'class-rf-ipca': 0 }, totalMinor: 0 }),
            monthPoint('2026-10', { date: '2026-09-30', shares: { 'class-rf-ipca': 5000 } }),
            todayPoint({ date: '2026-11-28', shares: { 'class-rf-ipca': 3100 } })
        ]);

        expect(shareTrends(evolution, [RF]).get('class-rf-ipca')).toMatchObject({ fromBps: 5000, months: 2 });
    });

    it('sem frase com um ponto só, sem histórico, em reconstrução ou sem a evolução', () => {
        const today: EvolutionPoint = todayPoint({ date: '2026-11-28', shares: { 'class-rf-ipca': 3100 } });
        const twoPoints: EvolutionPoint[] = [monthPoint('2026-10', { date: '2026-09-30', shares: { 'class-rf-ipca': 4000 } }), today];

        expect(shareTrends(evolutionOf([today]), [RF]).size).toBe(0);
        expect(shareTrends(evolutionOf([], { status: 'empty' }), [RF]).size).toBe(0);
        expect(shareTrends(evolutionOf(twoPoints, { status: 'building' }), [RF]).size).toBe(0);
        expect(shareTrends(evolutionOf(twoPoints.slice(0, 1)), [RF]).size).toBe(0);
        expect(shareTrends(undefined, [RF]).size).toBe(0);
    });
});
