import type { HoldingView } from '../../types';
import { isManualPrice } from './manual-price';

export type HoldingFlag = 'missing_quote' | 'stale' | 'estimated' | 'matured' | 'missing_rate' | 'manual' | 'manual_stale';

type FlagField = 'missingQuote' | 'stale' | 'estimated' | 'matured' | 'missingRate';

const FLAG_FIELDS: readonly (readonly [HoldingFlag, FlagField])[] = [
    ['missing_quote', 'missingQuote'],
    ['stale', 'stale'],
    ['estimated', 'estimated'],
    ['matured', 'matured'],
    ['missing_rate', 'missingRate']
];

function withManualPrice(flags: readonly HoldingFlag[]): readonly HoldingFlag[] {
    const stale: boolean = flags.includes('stale');
    return [...flags.filter((flag: HoldingFlag): boolean => flag !== 'stale'), stale ? 'manual_stale' : 'manual'];
}

export function holdingFlags(holding: HoldingView): readonly HoldingFlag[] {
    const flags: readonly HoldingFlag[] = FLAG_FIELDS.filter(([, field]: readonly [HoldingFlag, FlagField]): boolean => holding[field]).map(
        ([flag]: readonly [HoldingFlag, FlagField]): HoldingFlag => flag
    );
    return isManualPrice(holding) ? withManualPrice(flags) : flags;
}

export function hasUnreliableValue(holding: HoldingView): boolean {
    return holding.missingQuote || holding.missingRate;
}

export function needsIssuer(holding: HoldingView): boolean {
    return holding.kind === 'fixed_income' && holding.issuerId === null;
}
