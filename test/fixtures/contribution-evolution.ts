import type { ContributionEvolution, EvolutionPoint } from '@/features/portfolio/contribution/types';

export type ClassShares = Readonly<Record<string, number>>;

export interface EvolutionPointInput {
    readonly date: string;
    readonly shares: ClassShares;
    readonly estimatedShareBps?: number;
    readonly totalMinor?: number;
}

const TOTAL_MINOR: number = 100000000;

function byClass(shares: ClassShares, totalMinor: number): EvolutionPoint['byClass'] {
    return Object.entries(shares).map(([classId, shareBps]: [string, number]): EvolutionPoint['byClass'][number] => ({
        classId,
        valueMinor: Math.round((totalMinor * shareBps) / 10000),
        shareBps
    }));
}

function point(kind: EvolutionPoint['kind'], month: string | null, input: EvolutionPointInput): EvolutionPoint {
    const totalMinor: number = input.totalMinor ?? TOTAL_MINOR;
    return {
        kind,
        month,
        date: input.date,
        totalMinor,
        byClass: byClass(input.shares, totalMinor),
        contributionMinor: 0,
        contributionByClass: [],
        appreciationMinor: 0,
        incomeMinor: 0,
        quality: { estimatedShareBps: input.estimatedShareBps ?? 0, missingCount: 0, notClosingCount: 0 }
    };
}

export function monthPoint(month: string, input: EvolutionPointInput): EvolutionPoint {
    return point('month', month, input);
}

export function todayPoint(input: EvolutionPointInput): EvolutionPoint {
    return point('today', null, input);
}

export function evolutionOf(points: EvolutionPoint[], overrides: Partial<ContributionEvolution> = {}): ContributionEvolution {
    return {
        baseCurrency: 'BRL',
        status: 'ready',
        classes: [],
        points,
        period: null,
        ranking: [],
        firstContribution: null,
        ...overrides
    };
}

export function emptyEvolution(): ContributionEvolution {
    return evolutionOf([], { status: 'empty' });
}

export const TODAY_SHARES: ClassShares = { 'class-rf-ipca': 730, 'class-acoes-eua': 2090, 'class-acoes-br': 1240, 'class-fii': 660 };

export function sixMonthEvolution(estimatedShareBps: number = 0): ContributionEvolution {
    return evolutionOf([
        monthPoint('2026-05', { date: '2026-04-30', shares: { 'class-rf-ipca': 2000, 'class-acoes-eua': 500, 'class-acoes-br': 500 } }),
        monthPoint('2026-06', {
            date: '2026-05-31',
            shares: { 'class-rf-ipca': 1000, 'class-acoes-eua': 2000, 'class-acoes-br': 900 },
            estimatedShareBps
        }),
        monthPoint('2026-09', { date: '2026-08-31', shares: { 'class-rf-ipca': 800, 'class-acoes-eua': 2050, 'class-acoes-br': 1100 } }),
        todayPoint({ date: '2026-11-28', shares: TODAY_SHARES })
    ]);
}
