import type { Evolution, EvolutionPoint, Simulation, SimulationExclusion, SimulationPoint } from '@/features/portfolio/evolution/types';

export const RF_ID: string = 'class-rf-pos';
export const STOCKS_ID: string = 'class-acoes-br';

interface PointSeed {
    readonly kind?: EvolutionPoint['kind'];
    readonly month: string | null;
    readonly date: string;
    readonly rf: number;
    readonly stocks: number;
    readonly contribution: readonly [number, number];
    readonly appreciation: number;
    readonly income?: number;
    readonly estimatedShareBps?: number;
    readonly missingCount?: number;
}

const BPS: number = 10000;

function point(seed: PointSeed): EvolutionPoint {
    const total: number = seed.rf + seed.stocks;
    const rfShare: number = Math.round((seed.rf / total) * BPS);
    return {
        kind: seed.kind ?? 'month',
        month: seed.month,
        date: seed.date,
        totalMinor: total,
        byClass: [
            { classId: RF_ID, valueMinor: seed.rf, shareBps: rfShare },
            { classId: STOCKS_ID, valueMinor: seed.stocks, shareBps: BPS - rfShare }
        ],
        contributionMinor: seed.contribution[0] + seed.contribution[1],
        contributionByClass: [
            { classId: RF_ID, contributionMinor: seed.contribution[0] },
            { classId: STOCKS_ID, contributionMinor: seed.contribution[1] }
        ],
        appreciationMinor: seed.appreciation,
        incomeMinor: seed.income ?? 0,
        quality: { estimatedShareBps: seed.estimatedShareBps ?? 0, missingCount: seed.missingCount ?? 0, notClosingCount: 0 }
    };
}

export function evolutionPoints(): EvolutionPoint[] {
    return [
        point({ month: '2026-07', date: '2026-06-30', rf: 4_000_000, stocks: 6_000_000, contribution: [0, 0], appreciation: 0 }),
        point({
            month: '2026-08',
            date: '2026-07-31',
            rf: 4_100_000,
            stocks: 6_400_000,
            contribution: [50_000, 250_000],
            appreciation: 200_000,
            income: 30_000,
            estimatedShareBps: 3500,
            missingCount: 1
        }),
        point({
            month: '2026-09',
            date: '2026-08-31',
            rf: 4_000_000,
            stocks: 7_000_000,
            contribution: [0, 200_000],
            appreciation: 300_000
        }),
        point({
            kind: 'today',
            month: null,
            date: '2026-11-28',
            rf: 3_600_000,
            stocks: 8_000_000,
            contribution: [0, 100_000],
            appreciation: 500_000
        })
    ];
}

export function readyEvolution(overrides: Partial<Evolution> = {}): Evolution {
    return {
        baseCurrency: 'BRL',
        status: 'ready',
        classes: [
            { classId: RF_ID, systemKey: 'rf_pos', name: null, displayName: 'Renda fixa pós', colorKey: 'c1', sortOrder: 0 },
            { classId: STOCKS_ID, systemKey: 'acoes_br', name: null, displayName: 'Ações Brasil', colorKey: 'c4', sortOrder: 1 }
        ],
        points: evolutionPoints(),
        period: {
            fromDate: '2026-06-30',
            toDate: '2026-11-28',
            startMinor: 10_000_000,
            endMinor: 11_600_000,
            contributionMinor: 600_000,
            appreciationMinor: 1_000_000,
            incomeMinor: 30_000,
            contributionByClass: [
                { classId: RF_ID, contributionMinor: 50_000 },
                { classId: STOCKS_ID, contributionMinor: 550_000 }
            ]
        },
        ranking: [
            {
                classId: STOCKS_ID,
                startMinor: 6_000_000,
                endMinor: 8_000_000,
                variationMinor: 2_000_000,
                contributionMinor: 550_000,
                appreciationMinor: 1_450_000,
                startShareBps: 6000,
                endShareBps: 6897
            },
            {
                classId: RF_ID,
                startMinor: 4_000_000,
                endMinor: 3_600_000,
                variationMinor: -400_000,
                contributionMinor: 50_000,
                appreciationMinor: -450_000,
                startShareBps: 4000,
                endShareBps: 3103
            }
        ],
        firstContribution: { month: '2019-11', totalMinor: 9_000_000 },
        simulation: null,
        ...overrides
    };
}

export function buildingEvolution(): Evolution {
    return { ...readyEvolution(), status: 'building', points: [], period: null, ranking: [] };
}

export function emptyEvolutionResponse(): Evolution {
    return { ...readyEvolution(), status: 'empty', classes: [], points: [], period: null, ranking: [], firstContribution: null };
}

export type ClassShares = Readonly<Record<string, number>>;

export interface EvolutionPointInput {
    readonly date: string;
    readonly shares: ClassShares;
    readonly estimatedShareBps?: number;
    readonly totalMinor?: number;
}

const SHARE_TOTAL_MINOR: number = 100000000;

function sharesByClass(shares: ClassShares, totalMinor: number): EvolutionPoint['byClass'] {
    return Object.entries(shares).map(([classId, shareBps]: [string, number]): EvolutionPoint['byClass'][number] => ({
        classId,
        valueMinor: Math.round((totalMinor * shareBps) / 10000),
        shareBps
    }));
}

function sharePoint(kind: EvolutionPoint['kind'], month: string | null, input: EvolutionPointInput): EvolutionPoint {
    const totalMinor: number = input.totalMinor ?? SHARE_TOTAL_MINOR;
    return {
        kind,
        month,
        date: input.date,
        totalMinor,
        byClass: sharesByClass(input.shares, totalMinor),
        contributionMinor: 0,
        contributionByClass: [],
        appreciationMinor: 0,
        incomeMinor: 0,
        quality: { estimatedShareBps: input.estimatedShareBps ?? 0, missingCount: 0, notClosingCount: 0 }
    };
}

export function monthPoint(month: string, input: EvolutionPointInput): EvolutionPoint {
    return sharePoint('month', month, input);
}

export function todayPoint(input: EvolutionPointInput): EvolutionPoint {
    return sharePoint('today', null, input);
}

export function evolutionOf(points: EvolutionPoint[], overrides: Partial<Evolution> = {}): Evolution {
    return {
        baseCurrency: 'BRL',
        status: 'ready',
        classes: [],
        points,
        period: null,
        ranking: [],
        firstContribution: null,
        simulation: null,
        ...overrides
    };
}

export const TODAY_SHARES: ClassShares = { 'class-rf-ipca': 730, 'class-acoes-eua': 2090, 'class-acoes-br': 1240, 'class-fii': 660 };

export function sixMonthEvolution(estimatedShareBps: number = 0): Evolution {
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

export const SIMULATION_FRIDAYS: readonly string[] = [
    '2026-09-11',
    '2026-09-18',
    '2026-09-25',
    '2026-10-02',
    '2026-10-09',
    '2026-10-16',
    '2026-10-23',
    '2026-10-30',
    '2026-11-06',
    '2026-11-13',
    '2026-11-20',
    '2026-11-27'
];

const SIMULATION_TODAY: string = '2026-11-28';

function simulatedPoint(kind: SimulationPoint['kind'], date: string, totalMinor: number): SimulationPoint {
    const rf: number = Math.round(totalMinor * 0.4);
    return {
        kind,
        date,
        totalMinor,
        byClass: [
            { classId: RF_ID, valueMinor: rf, shareBps: 4000 },
            { classId: STOCKS_ID, valueMinor: totalMinor - rf, shareBps: 6000 }
        ],
        estimated: false
    };
}

export function excludedHolding(key: string, valueMinor: number): SimulationExclusion {
    return { key, holdingKind: 'position', valueMinor, reason: 'no_free_history' };
}

export function simulation(overrides: Partial<Simulation> = {}, todayMinor: number = 11_600_000): Simulation {
    const weeks: SimulationPoint[] = SIMULATION_FRIDAYS.map((date: string, index: number): SimulationPoint =>
        simulatedPoint('week', date, todayMinor - (12 - index) * 50_000)
    );
    return {
        status: 'ready',
        fromDate: SIMULATION_FRIDAYS[0] ?? '2026-09-11',
        toDate: SIMULATION_TODAY,
        coverageBps: 10000,
        points: [...weeks, simulatedPoint('today', SIMULATION_TODAY, todayMinor)],
        excluded: [],
        ...overrides
    };
}

export function shortRealPoints(): EvolutionPoint[] {
    return [
        point({ month: '2026-11', date: '2026-10-31', rf: 4_000_000, stocks: 7_000_000, contribution: [0, 0], appreciation: 0 }),
        point({
            kind: 'today',
            month: null,
            date: SIMULATION_TODAY,
            rf: 4_600_000,
            stocks: 7_000_000,
            contribution: [0, 0],
            appreciation: 600_000
        })
    ];
}

export function simulatedEvolution(overrides: Partial<Simulation> = {}, todayMinor?: number): Evolution {
    return readyEvolution({ points: shortRealPoints(), simulation: simulation(overrides, todayMinor) });
}

export function partialSimulationEvolution(excludedCount: number): Evolution {
    const excluded: SimulationExclusion[] = Array.from({ length: excludedCount }, (_: unknown, index: number): SimulationExclusion =>
        excludedHolding(`asset-${String(index)}`, Math.round(2_900_000 / excludedCount))
    );
    return simulatedEvolution({ coverageBps: 7500, excluded }, 8_700_000);
}
