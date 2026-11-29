import type { Sustain, SustainIncome, SustainProjection } from '@/features/sustain/types';

export function sustainIncome(overrides: Partial<SustainIncome> = {}): SustainIncome {
    return {
        state: 'ready',
        months: 12,
        fromMonth: '2025-11',
        toMonth: '2026-10',
        totalMinor: 528000,
        monthlyAverageMinor: 44000,
        fixedCoverageBps: 1100,
        groceriesAverageMinor: 132000,
        groceriesMonths: 4,
        excludedCount: 0,
        sources: { operations: 12, ledger: 0 },
        ...overrides
    };
}

export function sustainProjection(overrides: Partial<SustainProjection> = {}): SustainProjection {
    return {
        state: 'ready',
        year: 2055,
        months: 341,
        annualRateBps: 400,
        horizonYears: 50,
        startMonth: '2026-11',
        contribution: { monthlyMinor: 150000, source: 'operations', months: 12 },
        detected: { monthlyMinor: 150000, source: 'operations', months: 12, excludedCount: 0 },
        informedMonthlyMinor: null,
        ...overrides
    };
}

export function unavailableProjection(): SustainProjection {
    return sustainProjection({ state: 'unavailable', year: null, months: null, contribution: null, detected: null });
}

export function readySustain(overrides: Partial<Sustain> = {}): Sustain {
    return {
        state: 'ready',
        rateBps: 400,
        currency: 'BRL',
        portfolio: { totalMinor: 37200000, asOf: '2026-11-27', missingQuotes: 0, hasSample: false },
        sustainable: { monthlyMinor: 124000 },
        spending: {
            averageMinor: 690000,
            fixedAverageMinor: 400000,
            months: ['2026-08', '2026-09', '2026-10'],
            hasSample: false,
            availableOn: null
        },
        coverage: { totalBps: 1797, fixedBps: 3100 },
        target: { totalMinor: 207000000, remainingMinor: 169800000 },
        income: sustainIncome(),
        projection: unavailableProjection(),
        ...overrides
    };
}

export function needsSpendingDataSustain(): Sustain {
    return readySustain({
        state: 'needs_spending_data',
        spending: { averageMinor: null, fixedAverageMinor: null, months: [], hasSample: false, availableOn: null },
        coverage: null,
        target: null
    });
}

export function needsClosedMonthSustain(): Sustain {
    return readySustain({
        state: 'needs_closed_month',
        spending: { averageMinor: null, fixedAverageMinor: null, months: [], hasSample: false, availableOn: '2026-12-01' },
        coverage: null,
        target: null
    });
}

export function needsPortfolioDataSustain(): Sustain {
    return readySustain({
        state: 'needs_portfolio_data',
        portfolio: { totalMinor: 0, asOf: '2026-11-27', missingQuotes: 0, hasSample: false },
        sustainable: null,
        coverage: null,
        target: { totalMinor: 207000000, remainingMinor: 207000000 },
        income: sustainIncome({ state: 'no_history', months: 0, fromMonth: null, toMonth: null, totalMinor: null })
    });
}

export function unsupportedSustain(): Sustain {
    return {
        state: 'unsupported_currency',
        rateBps: 400,
        currency: 'BRL',
        portfolio: null,
        sustainable: null,
        spending: null,
        coverage: null,
        target: null,
        income: null,
        projection: unavailableProjection()
    };
}

export function onlyPortfolioSustain(): Sustain {
    return readySustain({
        state: 'needs_spending_module',
        spending: null,
        coverage: null,
        target: null,
        income: sustainIncome({ fixedCoverageBps: null, groceriesAverageMinor: null, groceriesMonths: null })
    });
}

export function onlySpendingSustain(overrides: Partial<Sustain> = {}): Sustain {
    return readySustain({
        state: 'needs_portfolio_module',
        portfolio: null,
        sustainable: null,
        coverage: null,
        target: { totalMinor: 207000000, remainingMinor: null },
        income: null,
        ...overrides
    });
}
