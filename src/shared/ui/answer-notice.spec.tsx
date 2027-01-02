import { describe, expect, it, vi, type Mock } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { AnswerNotice } from './answer-notice';

describe('AnswerNotice', () => {
    it('anuncia a mensagem em role status sem botão quando não há desfazer', () => {
        render(<AnswerNotice message="Extrato lido." />);

        expect(screen.getByRole('status')).toHaveTextContent('Extrato lido.');
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
    });

    it('aciona onUndo ao clicar em Desfazer e bloqueia durante o envio', async () => {
        const user: UserEvent = userEvent.setup();
        const onUndo: Mock<() => void> = vi.fn();
        const { rerender } = render(<AnswerNotice message="Extrato importado." undoLabel="Desfazer" onUndo={onUndo} />);

        await user.click(screen.getByRole('button', { name: 'Desfazer' }));
        expect(onUndo).toHaveBeenCalledTimes(1);

        rerender(<AnswerNotice message="Extrato importado." undoLabel="Desfazer" onUndo={onUndo} undoing />);
        expect(screen.getByRole('button', { name: 'Desfazer' })).toBeDisabled();
    });

    it('renderiza ação extra e elemento inicial', () => {
        render(
            <AnswerNotice
                message="Entrou em Nubank."
                leading={<span data-testid="lead">Logo</span>}
                action={<button type="button">Trocar conta</button>}
            />
        );

        expect(screen.getByTestId('lead')).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Trocar conta' })).toBeInTheDocument();
    });
});
