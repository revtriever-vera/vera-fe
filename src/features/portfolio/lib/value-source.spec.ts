import { describe, expect, it } from 'vitest';
import { holding } from '../../../../test/fixtures/portfolio';
import { isEstimatedSource, valuedSources, valueSourceKey } from './value-source';

describe('valueSourceKey', () => {
    it('mapeia a fonte para a chave de tradução', () => {
        expect(valueSourceKey('brapi')).toBe('sources.brapi');
        expect(valueSourceKey('cvm')).toBe('sources.cvm');
        expect(valueSourceKey('curve_ipca')).toBe('sources.curve_ipca');
        expect(valueSourceKey('manual')).toBe('sources.manual');
        expect(valueSourceKey('mercadobitcoin')).toBe('sources.mercadobitcoin');
    });

    it('fonte desconhecida cai num rótulo neutro', () => {
        expect(valueSourceKey('nova-fonte')).toBe('sources.unknown');
    });
});

describe('valuedSources', () => {
    it('lista só as fontes das posições com valor', () => {
        const sources: ReadonlySet<string> = valuedSources([
            holding({ valueSource: 'brapi' }),
            holding({ valueSource: 'coingecko', missingQuote: true }),
            holding({ valueSource: 'manual' })
        ]);

        expect([...sources].sort()).toEqual(['brapi', 'manual']);
    });
});

describe('isEstimatedSource', () => {
    it('marca só as curvas como estimativa', () => {
        expect(isEstimatedSource('curve_cdi')).toBe(true);
        expect(isEstimatedSource('curve_pre')).toBe(true);
        expect(isEstimatedSource('brapi')).toBe(false);
        expect(isEstimatedSource('tesouro_direto')).toBe(false);
        expect(isEstimatedSource('cvm')).toBe(false);
    });
});
