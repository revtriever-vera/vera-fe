import { describe, expect, it } from 'vitest';
import { apartment, mortgage, netWorthItem } from '../../../../test/fixtures/net-worth';
import { assetSlices, type AssetSlice } from './asset-slices';

describe('assetSlices', () => {
    it('agrupa os bens ativos por tipo, na ordem fixa, sem dívidas', () => {
        const slices: readonly AssetSlice[] = assetSlices([
            netWorthItem(),
            apartment(),
            apartment({ id: 'b', valueMinor: 100, valueDate: '2026-11-25' }),
            mortgage(),
            netWorthItem({ id: 'c', kind: 'pension_pgbl', valueMinor: 10 }),
            netWorthItem({ id: 'd', kind: 'pension_vgbl', valueMinor: 5, valueDate: '2026-01-01' })
        ]);

        expect(slices).toEqual([
            { kind: 'real_estate', valueMinor: 40000100, count: 2, lastValueDate: '2026-11-25' },
            { kind: 'fgts', valueMinor: 2500000, count: 1, lastValueDate: '2026-11-20' },
            { kind: 'pension', valueMinor: 15, count: 2, lastValueDate: '2026-11-20' }
        ]);
    });

    it('deixa de fora o encerrado e o que vale zero', () => {
        expect(assetSlices([apartment({ endedOn: '2026-11-01' }), netWorthItem({ valueMinor: 0 })])).toEqual([]);
    });
});
