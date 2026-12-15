import { describe, expect, it, vi, type Mock } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { chip } from '../../../../../test/fixtures/onboarding';
import { renderWithProviders } from '../../../../../test/render';
import type { ConversationChip } from '../../types';
import { IncomeGoal, incomeOf } from './income-goal';

const CHIPS: readonly ConversationChip[] = [
    chip('goal.20', '20% da renda', { type: 'GOAL', goalBps: 2000, incomeMinor: null }),
    chip('goal.none', 'Sem meta por enquanto', { type: 'GOAL', goalBps: null, incomeMinor: null }, true)
];

function renderGoal(open: boolean = true): Mock {
    const onAction: Mock = vi.fn();
    renderWithProviders(<IncomeGoal chips={CHIPS} open={open} busy={false} onAction={onAction} />);
    return onAction;
}

describe('IncomeGoal', () => {
    it('a renda digitada vai junto da meta escolhida, em centavos', async () => {
        const user: UserEvent = userEvent.setup();
        const onAction: Mock = renderGoal();

        await user.type(screen.getByLabelText('Renda mensal (opcional)'), '8.000');
        await user.click(screen.getByRole('button', { name: '20% da renda' }));

        expect(onAction).toHaveBeenCalledWith({ type: 'GOAL', goalBps: 2000, incomeMinor: 800_000 });
    });

    it('sem renda, a meta segue sozinha', async () => {
        const user: UserEvent = userEvent.setup();
        const onAction: Mock = renderGoal();

        await user.click(screen.getByRole('button', { name: 'Sem meta por enquanto' }));

        expect(onAction).toHaveBeenCalledWith({ type: 'GOAL', goalBps: null, incomeMinor: null });
    });

    it('um valor alto demais pede conferência e segura os botões', async () => {
        const user: UserEvent = userEvent.setup();
        renderGoal();

        await user.type(screen.getByLabelText('Renda mensal (opcional)'), '99999999999');

        expect(screen.getByRole('alert')).toHaveTextContent('Confira o valor');
        expect(screen.getByRole('button', { name: '20% da renda' })).toBeDisabled();
    });

    it('depois de respondida, a mensagem não mostra mais o campo', () => {
        renderGoal(false);

        expect(screen.queryByLabelText('Renda mensal (opcional)')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: '20% da renda' })).toBeDisabled();
    });
});

describe('incomeOf', () => {
    it('só manda renda positiva e dentro do limite', () => {
        expect(incomeOf(null)).toBeNull();
        expect(incomeOf(0)).toBeNull();
        expect(incomeOf(1_000_000_000_001)).toBeNull();
        expect(incomeOf(500_000)).toBe(500_000);
    });
});
