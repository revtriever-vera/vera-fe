import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { billingUsage } from '../../../test/fixtures/billing';
import { QuotaMeter } from './quota-meter';

describe('QuotaMeter', () => {
    it('shows the normal band with what is left', () => {
        render(<QuotaMeter usage={billingUsage()} />);

        expect(screen.getByText('Cota de outubro')).toBeInTheDocument();
        expect(screen.getByText('34% usada')).toBeInTheDocument();
        expect(screen.getByRole('meter', { name: 'Cota de uso do mês' })).toHaveValue(34);
        expect(screen.getByText('Renova em 1º de novembro')).toBeInTheDocument();
        expect(screen.getByText('Sobram 66%')).toBeInTheDocument();
    });

    it('shows credits used of the total when the plan credits are known', () => {
        render(<QuotaMeter usage={billingUsage()} credits={1000} />);

        expect(screen.getByText('340 de 1.000 créditos usados')).toBeInTheDocument();
        expect(screen.queryByText('34% usada')).not.toBeInTheDocument();
    });

    it('warns when it is close to the limit', () => {
        render(<QuotaMeter usage={billingUsage({ usedBps: 8500, state: 'warning' })} />);

        expect(screen.getByText('Perto do limite')).toBeInTheDocument();
    });

    it('says it is paused until the renewal at 100%', () => {
        render(<QuotaMeter usage={billingUsage({ usedBps: 10000, state: 'paused' })} />);

        expect(screen.getByRole('meter')).toHaveValue(100);
        expect(screen.getByText('Pausado até a renovação')).toBeInTheDocument();
    });

    it('splits the usage by feature in the full variant', () => {
        render(<QuotaMeter full usage={billingUsage({ byFeature: { ai: { usedBps: 2000 }, whatsapp: { usedBps: 1400 } } })} />);

        expect(screen.getByText(/Copiloto e resumos 20% · WhatsApp 14%/)).toBeInTheDocument();
        expect(screen.getByText(/cada mensagem no WhatsApp usam um pouco do limite/)).toBeInTheDocument();
    });

    it('leaves WhatsApp out of the split on Free', () => {
        render(
            <QuotaMeter
                full
                withWhatsapp={false}
                usage={billingUsage({ byFeature: { ai: { usedBps: 2000 }, whatsapp: { usedBps: 0 } } })}
            />
        );

        expect(screen.getByText(/Copiloto e resumos 20%/)).toBeInTheDocument();
        expect(screen.queryByText(/WhatsApp/)).not.toBeInTheDocument();
    });

    it('leaves the split out of the compact variant', () => {
        render(<QuotaMeter usage={billingUsage()} />);

        expect(screen.queryByText(/WhatsApp/)).not.toBeInTheDocument();
    });
});
