import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { render, screen } from '@testing-library/react';
import { i18n } from '@/shared/lib/i18n';
import userEvent, { type UserEvent } from '@testing-library/user-event';
import type { CategorySource } from '../types';
import { CategorySourceBadge } from './category-source-badge';

describe('CategorySourceBadge', () => {
    it.each<[CategorySource, string]>([
        ['user', 'você corrigiu'],
        ['rule', 'por sua regra'],
        ['dictionary', 'por dicionário'],
        ['provider', 'pelo banco']
    ])('mostra o texto curto de %s', (source: CategorySource, text: string) => {
        render(<CategorySourceBadge source={source} />);

        expect(screen.getByRole('button', { name: text })).toBeInTheDocument();
    });

    it('explica a origem do banco nos dois idiomas', async () => {
        const user: UserEvent = userEvent.setup();
        await i18n.changeLanguage('en');
        render(<CategorySourceBadge source="provider" />);

        await user.tab();

        expect(screen.getByRole('button', { name: 'from the bank' })).toBeInTheDocument();
        expect((await screen.findAllByRole('tooltip'))[0]).toHaveTextContent('This category came from the bank connection.');
        await i18n.changeLanguage('pt-BR');
    });

    it('mapeia a origem legada pluggy e bank_connection para conexão bancária nos dois idiomas', () => {
        const ptSpending: TFunction<'spending'> = i18n.getFixedT('pt-BR', 'spending');
        const enSpending: TFunction<'spending'> = i18n.getFixedT('en', 'spending');
        const ptAdmin: TFunction<'admin'> = i18n.getFixedT('pt-BR', 'admin');
        const enAdmin: TFunction<'admin'> = i18n.getFixedT('en', 'admin');

        expect(ptSpending('sources.pluggy')).toBe('Conexão bancária');
        expect(ptSpending('sources.bank_connection')).toBe('Conexão bancária');
        expect(enSpending('sources.pluggy')).toBe('Bank connection');
        expect(enSpending('sources.bank_connection')).toBe('Bank connection');
        expect(ptAdmin('valueLabels.pluggy')).toBe('Banco conectado');
        expect(ptAdmin('valueLabels.bank_connection')).toBe('Banco conectado');
        expect(enAdmin('valueLabels.pluggy')).toBe('Connected bank');
        expect(enAdmin('valueLabels.bank_connection')).toBe('Connected bank');
    });

    it('não mostra nada quando não há categoria', () => {
        const { container } = render(<CategorySourceBadge source="none" />);

        expect(container).toBeEmptyDOMElement();
    });

    it('explica a origem no balão ao focar', async () => {
        const user: UserEvent = userEvent.setup();
        render(<CategorySourceBadge source="dictionary" />);

        await user.tab();

        const tips: HTMLElement[] = await screen.findAllByRole('tooltip');
        expect(tips[0]).toHaveTextContent('Esta categoria veio do dicionário de estabelecimentos da Vera.');
    });
});
