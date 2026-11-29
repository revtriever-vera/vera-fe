import type { UnknownValueReason } from '../types';

export type UnknownClassTitleKey =
    'warnings.unknownClass.missingRate' | 'warnings.unknownClass.missingQuote' | 'warnings.unknownClass.missingBoth';

export function unknownClassTitleKey(reasons: readonly UnknownValueReason[]): UnknownClassTitleKey {
    const quote: boolean = reasons.includes('missing_quote');
    const rate: boolean = reasons.includes('missing_rate');
    if (quote && rate) {
        return 'warnings.unknownClass.missingBoth';
    }
    return rate ? 'warnings.unknownClass.missingRate' : 'warnings.unknownClass.missingQuote';
}
