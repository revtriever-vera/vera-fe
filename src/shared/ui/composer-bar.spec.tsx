import { describe, expect, it, vi, type Mock } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { ComposerBar } from './composer-bar';

describe('ComposerBar', () => {
    it('mostra o aviso de apenas arquivo e aciona onAttach ao ativar', async () => {
        const user: UserEvent = userEvent.setup();
        const onAttach: Mock<() => void> = vi.fn();
        render(<ComposerBar prompt="Envie um extrato OFX ou CSV (só arquivo por enquanto)" onAttach={onAttach} />);

        const button: HTMLElement = screen.getByRole('button', { name: /Envie um extrato OFX ou CSV/ });
        await user.click(button);

        expect(onAttach).toHaveBeenCalledTimes(1);
    });

    it('bloqueia novo acionamento enquanto busy estiver ligado', () => {
        const onAttach: Mock<() => void> = vi.fn();
        render(<ComposerBar prompt="Lendo extrato…" onAttach={onAttach} busy />);

        const button: HTMLElement = screen.getByRole('button', { name: 'Lendo extrato…' });
        expect(button).toBeDisabled();
        expect(button).toHaveAttribute('aria-busy', 'true');
    });
});
