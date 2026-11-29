import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { DataSourcesNote } from './data-sources-note';

function sources(...values: string[]): ReadonlySet<string> {
    return new Set(values);
}

describe('DataSourcesNote', () => {
    it('lista as fontes das posições com valor e as linhas fixas', () => {
        render(<DataSourcesNote sources={sources('brapi', 'finnhub', 'tesouro_direto')} />);

        expect(screen.getByRole('heading', { name: 'De onde vêm os dados' })).toBeInTheDocument();
        expect(screen.getByText(/brapi/)).toBeInTheDocument();
        expect(screen.getByText(/Finnhub/)).toBeInTheDocument();
        expect(screen.getByText(/PTAX/)).toBeInTheDocument();
        expect(screen.getByText(/Tesouro Transparente/)).toBeInTheDocument();
        expect(screen.getByText(/séries do Banco Central/)).toBeInTheDocument();
        expect(screen.getByText(/estimativas/)).toBeInTheDocument();
    });

    it('mostra a atribuição da CoinGecko com link seguro quando alguma posição vem dela', () => {
        render(<DataSourcesNote sources={sources('coingecko')} />);

        const link: HTMLElement = screen.getByRole('link', { name: 'Dados fornecidos pela CoinGecko' });

        expect(link).toHaveAttribute('href', 'https://www.coingecko.com/');
        expect(link).toHaveAttribute('rel', 'noopener noreferrer');
        expect(link).toHaveAttribute('target', '_blank');
    });

    it('sem posição com valor da CoinGecko não cita a CoinGecko e cita o preço informado', () => {
        render(<DataSourcesNote sources={sources('manual')} />);

        expect(screen.queryByText(/CoinGecko/)).not.toBeInTheDocument();
        expect(screen.queryByText(/Finnhub/)).not.toBeInTheDocument();
        expect(screen.getByText(/Preço informado por você/)).toBeInTheDocument();
    });

    it('cita o Mercado Bitcoin quando alguma posição com valor vem dele', () => {
        render(<DataSourcesNote sources={sources('mercadobitcoin')} />);

        expect(screen.getByText('Criptomoedas: cotações via Mercado Bitcoin.')).toBeInTheDocument();
    });
});
