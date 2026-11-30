import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import { InfoHint } from './info-hint';

describe('InfoHint', () => {
    it('nomeia o botão pelo título e descreve o card para o leitor de tela', () => {
        render(<InfoHint title="Patrimônio" text="Mostra tudo o que você tem." />);

        const button: HTMLElement = screen.getByRole('button', { name: 'Sobre: Patrimônio' });

        expect(button).toHaveAccessibleDescription('Mostra tudo o que você tem.');
    });

    it('abre a explicação ao focar pelo teclado', async () => {
        const user: UserEvent = userEvent.setup();
        render(<InfoHint title="Patrimônio" text="Mostra tudo o que você tem." />);

        await user.tab();

        expect(await screen.findByRole('tooltip')).toHaveTextContent('Mostra tudo o que você tem.');
    });

    it('abre a explicação ao passar o mouse e ao tocar', async () => {
        const user: UserEvent = userEvent.setup();
        render(<InfoHint title="Patrimônio" text="Mostra tudo o que você tem." />);

        await user.click(screen.getByRole('button', { name: 'Sobre: Patrimônio' }));

        expect(await screen.findByRole('tooltip')).toBeInTheDocument();
    });
});
