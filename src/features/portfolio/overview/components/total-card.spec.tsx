import type { ReactElement, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { screen } from '@testing-library/react';
import { overviewWithQuality, sampleOverview } from '../../../../../test/fixtures/portfolio';
import { renderWithProviders } from '../../../../../test/render';
import type { Overview } from '../../types';
import { TotalCard } from './total-card';

vi.mock('@tanstack/react-router', async (importOriginal) => ({
    ...(await importOriginal<typeof import('@tanstack/react-router')>()),
    Link: ({ children }: { readonly children: ReactNode }): ReactElement => <a href="/portfolio/evolution">{children}</a>
}));

function legacyOverview(): Overview {
    const base: Overview = sampleOverview();
    const { manualPrices, manualValueMinor, ...quality } = base.quality;
    expect(manualPrices + manualValueMinor).toBe(0);
    return { ...base, quality } as unknown as Overview;
}

describe('TotalCard', () => {
    it('diz quanto do total vem de preço informado pela pessoa', () => {
        renderWithProviders(<TotalCard overview={overviewWithQuality({ manualPrices: 2, manualValueMinor: 1234567 })} callout={null} />);

        expect(screen.getByText('inclui R$ 12.345,67 com preço informado por você')).toBeInTheDocument();
    });

    it('não mostra a linha quando nada vem de preço informado', () => {
        renderWithProviders(<TotalCard overview={overviewWithQuality({ manualPrices: 0, manualValueMinor: 0 })} callout={null} />);

        expect(screen.queryByText(/preço informado por você/)).not.toBeInTheDocument();
    });

    it('com a API antiga, sem o campo, não mostra a linha e não quebra', () => {
        renderWithProviders(<TotalCard overview={legacyOverview()} callout={null} />);

        expect(screen.getByText('Patrimônio total')).toBeInTheDocument();
        expect(screen.queryByText(/preço informado por você/)).not.toBeInTheDocument();
    });
});
