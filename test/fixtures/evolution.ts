import type { Evolution, EvolutionPoint } from '@/features/portfolio/evolution/types';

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
        ...overrides
    };
}

export function buildingEvolution(): Evolution {
    return { ...readyEvolution(), status: 'building', points: [], period: null, ranking: [] };
}

export function emptyEvolutionResponse(): Evolution {
    return { ...readyEvolution(), status: 'empty', classes: [], points: [], period: null, ranking: [], firstContribution: null };
}
