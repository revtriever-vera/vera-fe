import type { Evolution } from '../types';

export function emptyEvolution(): Evolution {
    return {
        baseCurrency: 'BRL',
        status: 'empty',
        classes: [],
        points: [],
        period: null,
        ranking: [],
        firstContribution: null,
        simulation: null
    };
}
