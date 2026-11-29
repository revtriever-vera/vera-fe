import { describe, expect, it } from 'vitest';
import { bdrPayer, bdrReviewGroup, dividendGroup, jcpGroup } from '../../../../../test/fixtures/tax-report';
import type { IncomeGroup } from '../types';
import { incomeBlocks, type IncomeBlock } from './income-blocks';

describe('incomeBlocks', () => {
    it('um bloco por ficha com código', () => {
        const blocks: readonly IncomeBlock[] = incomeBlocks([dividendGroup(), jcpGroup()]);

        expect(blocks.map((block: IncomeBlock): string | null => block.code)).toEqual(['09', '10']);
        expect(blocks[0]?.rows[0]?.note).toBeNull();
    });

    it('junta os itens a conferir num bloco só, cada um com o seu motivo', () => {
        const etf: IncomeGroup = {
            sheet: 'review',
            code: null,
            reason: 'etf_income',
            label: 'Provento de ETF não tem ficha definida aqui. Confira com o informe.',
            payers: [bdrPayer({ assetId: 'etf', symbol: 'BOVA11' })]
        };
        const blocks: readonly IncomeBlock[] = incomeBlocks([dividendGroup(), bdrReviewGroup(), etf]);

        expect(blocks).toHaveLength(2);
        expect(blocks[1]?.sheet).toBe('review');
        expect(blocks[1]?.code).toBeNull();
        expect(blocks[1]?.rows.map((row: IncomeBlock['rows'][number]): string | null => row.note?.reason ?? null)).toEqual([
            'bdr_income',
            'etf_income'
        ]);
    });

    it('sem grupos, sem blocos', () => {
        expect(incomeBlocks([])).toEqual([]);
    });
});
