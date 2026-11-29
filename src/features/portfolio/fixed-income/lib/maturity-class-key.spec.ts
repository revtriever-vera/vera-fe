import { describe, expect, it } from 'vitest';
import type { SystemClassKey } from '../../types';
import type { MaturityItem } from '../types';
import { maturityClassKey } from './maturity-class-key';

function item(basis: MaturityItem['basis']): MaturityItem {
    return {
        holdingKind: 'position',
        id: 'p1',
        name: 'Tesouro IPCA+ 2026',
        issuerName: null,
        kind: null,
        maturityDate: '2026-12-15',
        daysToMaturity: 20,
        soon: true,
        estimatedValueMinor: 100_000,
        currency: 'BRL',
        reallocateMinor: 100_000,
        estimated: false,
        basis,
        taxRegime: null,
        isSample: false
    };
}

describe('maturityClassKey', () => {
    it.each<[MaturityItem['basis'], SystemClassKey | null]>([
        ['ipca_projection', 'rf_ipca'],
        ['inflation_only', 'rf_ipca'],
        ['cdi_projection', 'rf_pos'],
        ['contract', 'rf_pre'],
        ['face_value', null]
    ])('a base %s leva à classe %s', (basis: MaturityItem['basis'], expected: SystemClassKey | null) => {
        expect(maturityClassKey(item(basis))).toBe(expected);
    });
});
