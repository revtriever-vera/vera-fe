import { describe, expect, it } from 'vitest';
import { holding } from '../../../../../test/fixtures/portfolio';
import type { HoldingView } from '../../types';
import { dailyHoldings, pickBodies, splitReserve, type ReserveSplit } from './reserve-source';

const SELIC: HoldingView = holding({
    kind: 'position',
    id: 'selic',
    name: 'Tesouro Selic 2029',
    valueMinor: 1_000_000,
    dailyLiquidity: true
});
const CDB: HoldingView = holding({ kind: 'fixed_income', id: 'cdb', name: 'CDB liquidez', valueMinor: 500_000, dailyLiquidity: true });
const STOCK: HoldingView = holding({ id: 'itub', valueMinor: 7_000_000, dailyLiquidity: false });

describe('reserva: escolha da Vera', () => {
    it('só considera renda fixa de liquidez diária com valor', () => {
        expect(dailyHoldings([SELIC, STOCK, { ...CDB, valueMinor: 0 }])).toEqual([SELIC]);
    });

    it('tira do primeiro ativo o que falta depois do que está fora da carteira e não mexe no segundo', () => {
        const split: ReserveSplit = splitReserve(800_000, 300_000, [SELIC, CDB], new Map<string, number>());
        expect(split.picks.map((pick) => [pick.key, pick.shareBps, pick.takenMinor])).toEqual([
            ['position:selic', 5000, 500_000],
            ['fixed_income:cdb', 0, 0]
        ]);
        expect(split.availableMinor).toBe(1_500_000);
        expect(pickBodies(split)).toEqual([{ kind: 'position', holdingId: 'selic', shareBps: 5000 }]);
    });

    it('respeita o que outros objetivos já usam e passa para o próximo ativo', () => {
        const used: ReadonlyMap<string, number> = new Map<string, number>([['position:selic', 8000]]);
        const split: ReserveSplit = splitReserve(400_000, null, [SELIC, CDB, STOCK], used);
        expect(split.picks.map((pick) => [pick.key, pick.shareBps, pick.takenMinor])).toEqual([
            ['position:selic', 2000, 200_000],
            ['fixed_income:cdb', 4000, 200_000]
        ]);
        expect(split.takenMinor).toBe(400_000);
    });

    it('sem valor, não escolhe nada', () => {
        expect(pickBodies(splitReserve(null, null, [SELIC], new Map<string, number>()))).toEqual([]);
    });
});
