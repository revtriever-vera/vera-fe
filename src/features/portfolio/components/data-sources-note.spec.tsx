import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { CoinGeckoAttribution, quoteLineKeys } from './data-sources-note';

function sources(...values: string[]): ReadonlySet<string> {
    return new Set(values);
}

describe('quoteLineKeys', () => {
    it('lista só as fontes das posições com valor', () => {
        expect(quoteLineKeys(sources('brapi', 'finnhub', 'tesouro_direto'))).toEqual([
            'dataSources.b3',
            'dataSources.us',
            'dataSources.treasury'
        ]);
    });

    it('cita a CoinGecko ou o Mercado Bitcoin conforme a origem da cripto', () => {
        expect(quoteLineKeys(sources('coingecko'))).toEqual(['dataSources.crypto']);
        expect(quoteLineKeys(sources('mercadobitcoin', 'manual'))).toEqual(['dataSources.mercadobitcoin', 'dataSources.manual']);
    });
});

describe('CoinGeckoAttribution', () => {
    it('mostra a atribuição da CoinGecko com link seguro', () => {
        render(<CoinGeckoAttribution />);

        const link: HTMLElement = screen.getByRole('link', { name: 'Dados fornecidos pela CoinGecko' });

        expect(link).toHaveAttribute('href', 'https://www.coingecko.com/');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(link).toHaveAttribute('target', '_blank');
    });
});
