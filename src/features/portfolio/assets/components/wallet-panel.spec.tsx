import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { http, HttpResponse } from 'msw';
import { holding } from '../../../../../test/fixtures/portfolio';
import { server } from '../../../../../test/msw/server';
import { renderWithProviders } from '../../../../../test/render';
import type { HoldingView } from '../../types';
import { WalletPanel } from './wallet-panel';

vi.mock('@/app/providers/use-role', () => ({
    useRole: (): { role: string; canEdit: boolean; isOwner: boolean } => ({ role: 'editor', canEdit: true, isOwner: false })
}));

function serve(rows: HoldingView[]): void {
    server.use(
        http.get('*/portfolio/holdings', (): Response => HttpResponse.json({ baseCurrency: 'BRL', asOf: '2026-11-28', data: rows }))
    );
}

const AAPL: Partial<HoldingView> = { id: 'p-aapl', assetId: 'a-aapl', symbol: 'AAPL', market: 'US', nativeCurrency: 'USD' };

describe('WalletPanel com preço informado', () => {
    it('mostra o botão no ativo sem cotação e a linha do total com o preço informado', async () => {
        serve([
            holding({ ...AAPL, valueSource: 'manual', valueMinor: 100000, priceDate: '2026-11-28' }),
            holding({ id: 'p-btc', assetId: 'a-btc', symbol: 'BTC', market: 'CRYPTO', missingQuote: true, valueMinor: 0 })
        ]);
        renderWithProviders(<WalletPanel />);

        expect(await screen.findByText('inclui R$ 1.000,00 com preço informado por você')).toBeInTheDocument();
        expect(screen.getByText('preço informado em 28/11')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Informar preço de BTC' })).toBeInTheDocument();
        expect(screen.queryByText('Sem cotação')).not.toBeInTheDocument();
    });

    it('sem preço informado não mostra a linha do total', async () => {
        serve([holding()]);
        renderWithProviders(<WalletPanel />);

        expect(await screen.findByText('ITUB4')).toBeInTheDocument();
        expect(screen.queryByText(/preço informado por você/)).not.toBeInTheDocument();
    });
});
