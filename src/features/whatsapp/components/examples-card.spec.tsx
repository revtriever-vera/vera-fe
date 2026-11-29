import { afterEach, describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { i18n } from '@/shared/lib/i18n';
import { VERA_NUMBER } from '../../../../test/fixtures/whatsapp';
import { renderWithProviders } from '../../../../test/render';
import { ExamplesCard } from './examples-card';

afterEach(async () => {
    await i18n.changeLanguage('pt-BR');
});

function texts(): string[] {
    return screen.getAllByRole('listitem').map((item: HTMLElement): string => item.textContent ?? '');
}

describe('ExamplesCard', () => {
    it('com o áudio ligado convida a falar e mostra o gasto e a reunião em pt-BR', () => {
        renderWithProviders(<ExamplesCard veraNumber={VERA_NUMBER} audioEnabled calendarConnected />);

        expect(screen.getByText('Pode mandar áudio: a Vera ouve e responde como se você tivesse escrito.')).toBeInTheDocument();
        expect(texts()).toEqual([
            'Gastei 80 reais no mercado',
            'Marca reunião com o contador sexta às 15h',
            'Quanto gastei com delivery?',
            'Como está minha carteira?'
        ]);
    });

    it('com o áudio ligado mostra o mesmo convite em en', async () => {
        await i18n.changeLanguage('en');
        renderWithProviders(<ExamplesCard veraNumber={VERA_NUMBER} audioEnabled calendarConnected />);

        expect(screen.getByText('You can send voice notes: Vera listens and answers as if you had typed.')).toBeInTheDocument();
        expect(texts()).toEqual([
            'I spent 80 at the supermarket',
            'Book a meeting with the accountant on Friday at 3pm',
            'How much did I spend on delivery?',
            'How is my portfolio doing?'
        ]);
    });

    it('sem a agenda troca a reunião pelo lembrete', () => {
        renderWithProviders(<ExamplesCard veraNumber={VERA_NUMBER} audioEnabled calendarConnected={false} />);

        expect(screen.getByText('Me lembra de aportar todo dia 5')).toBeInTheDocument();
        expect(screen.queryByText('Marca reunião com o contador sexta às 15h')).not.toBeInTheDocument();
    });

    it('com o áudio desligado fica como antes, sem o convite', () => {
        renderWithProviders(<ExamplesCard veraNumber={VERA_NUMBER} audioEnabled={false} calendarConnected={false} />);

        expect(screen.queryByText(/Pode mandar áudio/)).not.toBeInTheDocument();
        expect(texts()).toEqual([
            'Quanto gastei com delivery?',
            'Como está minha carteira?',
            'Marca reunião com o contador sexta às 15h',
            'Quais minhas reuniões?',
            'Me lembra de aportar todo dia 5'
        ]);
    });
});
