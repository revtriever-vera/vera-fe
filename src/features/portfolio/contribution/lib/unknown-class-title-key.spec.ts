import { describe, expect, it } from 'vitest';
import type { UnknownValueReason } from '../types';
import { unknownClassTitleKey } from './unknown-class-title-key';

describe('unknownClassTitleKey', () => {
    it.each<[readonly UnknownValueReason[], string]>([
        [['missing_rate'], 'warnings.unknownClass.missingRate'],
        [['missing_quote'], 'warnings.unknownClass.missingQuote'],
        [['missing_quote', 'missing_rate'], 'warnings.unknownClass.missingBoth'],
        [['missing_rate', 'missing_quote'], 'warnings.unknownClass.missingBoth']
    ])('%j vira %s', (reasons: readonly UnknownValueReason[], expected: string) => {
        expect(unknownClassTitleKey(reasons)).toBe(expected);
    });
});
