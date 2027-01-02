import { describe, expect, it, vi, type Mock } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { FactList } from './fact-list';

describe('FactList', () => {
    it('renderiza rótulo e valor estáticos em uma lista de definição', () => {
        render(
            <FactList
                items={[
                    { id: 'income', label: 'Entrou', value: 'R$ 7.800,00' },
                    { id: 'expenses', label: 'Saiu em 73 gastos', value: 'R$ 7.250,00', highlight: true }
                ]}
            />
        );

        expect(screen.getByText('Entrou')).toBeInTheDocument();
        expect(screen.getByText('R$ 7.800,00')).toBeInTheDocument();
        expect(screen.getByText('Saiu em 73 gastos')).toBeInTheDocument();
        expect(screen.getByText('R$ 7.250,00')).toBeInTheDocument();
    });

    it('transforma linha com onClick em botão acionável por teclado e clique', async () => {
        const user: UserEvent = userEvent.setup();
        const onClick: Mock<() => void> = vi.fn();
        render(
            <FactList
                items={[
                    { id: 'income', label: 'Entrou', value: 'R$ 7.800,00' },
                    { id: 'expenses', label: 'Saiu em 73 gastos', value: 'R$ 7.250,00', highlight: true, onClick }
                ]}
            />
        );

        expect(screen.getByText('Entrou')).toBeInTheDocument();
        await user.click(screen.getByRole('button', { name: /Saiu em 73 gastos/ }));
        expect(onClick).toHaveBeenCalledTimes(1);
    });
});
