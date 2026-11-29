import { describe, expect, it } from 'vitest';
import { historyChange, historyPoint, netWorthHistory } from '../../../../test/fixtures/net-worth';
import type { NetWorthHistory } from '../types';
import {
    changedIndexes,
    evolutionRows,
    isolatedIndexes,
    netRange,
    netSegments,
    periodChange,
    signedValue,
    TODAY_ROW_KEY,
    type EvolutionRow
} from './net-worth-evolution';

const MORTGAGE: ReturnType<typeof historyChange> = historyChange({
    itemId: 'm',
    kind: 'mortgage',
    side: 'debt',
    name: null,
    valueMinor: 25000000
});

function series(): NetWorthHistory {
    return netWorthHistory({
        points: [
            historyPoint({ month: '2026-09' }),
            historyPoint({ month: '2026-10', investmentsMinor: null, netMinor: null }),
            historyPoint({
                month: '2026-11',
                investmentsMinor: 4100000,
                assetsMinor: 40000000,
                netMinor: 44100000,
                added: [historyChange()]
            })
        ],
        current: {
            asOf: '2026-11-28',
            investmentsMinor: 4200000,
            investmentsEstimated: true,
            assetsMinor: 40000000,
            debtsMinor: 25000000,
            netMinor: 19200000,
            missingRate: false,
            added: [MORTGAGE],
            ended: []
        }
    });
}

describe('evolutionRows', () => {
    it('junta os meses e o ponto de hoje, com o que você tinha e devia', () => {
        const rows: readonly EvolutionRow[] = evolutionRows(series());
        expect(rows.map((row: EvolutionRow): string => row.key)).toEqual(['2026-09', '2026-10', '2026-11', TODAY_ROW_KEY]);
        expect(rows[1]).toMatchObject({ haveMinor: null, netMinor: null, oweMinor: 0 });
        expect(rows[3]).toMatchObject({ month: null, haveMinor: 44200000, oweMinor: 25000000, netMinor: 19200000, estimated: true });
    });
});

describe('periodChange', () => {
    it('soma com sinal o que entrou depois do primeiro mês, incluindo hoje', () => {
        expect(signedValue(MORTGAGE)).toBe(-25000000);
        expect(periodChange(series())).toEqual({
            fromMonth: '2026-09',
            deltaMinor: 15200000,
            addedMinor: 15000000,
            hasAdded: true,
            estimated: true
        });
    });

    it('não conta o que entrou no próprio mês de partida e pula a lacuna inicial', () => {
        const history: NetWorthHistory = netWorthHistory({
            points: [
                historyPoint({ month: '2026-09', investmentsMinor: null, netMinor: null, added: [historyChange()] }),
                historyPoint({ month: '2026-10', netMinor: 3000000, added: [historyChange()] })
            ]
        });
        expect(periodChange(history)).toEqual({
            fromMonth: '2026-10',
            deltaMinor: 1000000,
            addedMinor: 0,
            hasAdded: false,
            estimated: false
        });
    });

    it('sem nenhum mês com dado, não há variação', () => {
        expect(periodChange(netWorthHistory({ points: [historyPoint({ investmentsMinor: null, netMinor: null })] }))).toBeNull();
        expect(periodChange(netWorthHistory())).toBeNull();
    });
});

describe('netRange', () => {
    it('vai do zero a um teto redondo quando tudo é positivo', () => {
        expect(netRange(evolutionRows(series()))).toEqual({ min: 0, max: 50000000 });
    });

    it('desce abaixo do zero quando o líquido fica negativo', () => {
        const rows: readonly EvolutionRow[] = evolutionRows(netWorthHistory({ points: [historyPoint({ netMinor: -1200000 })] }));
        expect(netRange(rows)).toEqual({ min: -1500000, max: 4000000 });
        const negative: readonly EvolutionRow[] = evolutionRows(
            netWorthHistory({
                points: [historyPoint({ netMinor: -100 })],
                current: { ...netWorthHistory().current, netMinor: -200 }
            })
        );
        expect(netRange(negative)).toEqual({ min: -200, max: 0 });
    });
});

describe('linha e marcadores', () => {
    it('quebra a linha na lacuna, tracejando o trecho estimado', () => {
        const rows: readonly EvolutionRow[] = evolutionRows(series());
        const segments: ReturnType<typeof netSegments> = netSegments(rows, netRange(rows));
        expect(segments).toHaveLength(1);
        expect(segments[0]?.estimated).toBe(true);
        expect(segments[0]?.d.startsWith('M666.')).toBe(true);
        expect(isolatedIndexes(rows)).toEqual([0]);
        expect(changedIndexes(rows)).toEqual([2, 3]);
    });

    it('não marca no eixo o mês sem dado dos investimentos', () => {
        const rows: readonly EvolutionRow[] = evolutionRows(
            netWorthHistory({ points: [historyPoint({ investmentsMinor: null, netMinor: null, added: [historyChange()] })] })
        );
        expect(changedIndexes(rows)).toEqual([]);
    });

    it('junta os trechos seguidos do mesmo tipo num caminho só', () => {
        const rows: readonly EvolutionRow[] = evolutionRows(
            netWorthHistory({ points: [historyPoint({ month: '2026-09' }), historyPoint({ month: '2026-10' })] })
        );
        const segments: ReturnType<typeof netSegments> = netSegments(rows, netRange(rows));
        expect(segments).toEqual([{ estimated: false, d: 'M0,0 L500,0 L1000,0' }]);
        expect(isolatedIndexes(rows)).toEqual([]);
    });
});
