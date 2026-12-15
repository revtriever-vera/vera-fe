import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { AnswerText } from './answer-text';

const WIDE_TABLE: string = [
    'Assim está a carteira:',
    '',
    '| Classe | Hoje | Meta | Falta |',
    '|---|---:|---:|---:|',
    '| Ações | R$ 12.000,00 | 40% | R$ 2.000,00 |',
    '| **FIIs** | R$ 3.000,00 | 20% | R$ 1.000,00 |'
].join('\n');

function plain(element: Element): string {
    return (element.textContent ?? '').replaceAll('\u00a0', ' ');
}

describe('resposta do copiloto em markdown', () => {
    it('mostra a lista como lista, com negrito e moeda', () => {
        render(<AnswerText text={'Seus maiores gastos:\n- **Mercado**: R$ 1.200,00\n- Delivery: R$ 450,00'} />);
        expect(screen.getByText('Seus maiores gastos:')).toBeInTheDocument();
        const items: HTMLElement[] = within(screen.getByRole('list')).getAllByRole('listitem');
        expect(items.map(plain)).toEqual(['Mercado: R$ 1.200,00', 'Delivery: R$ 450,00']);
        expect(within(items[0] as HTMLElement).getByText('Mercado').tagName).toBe('STRONG');
    });

    it('mostra a lista numerada a partir do número pedido', () => {
        render(<AnswerText text={'1. Defina a meta\n2. Aporte'} />);
        expect(screen.getByRole('list').tagName).toBe('OL');
        expect(screen.getAllByRole('listitem')).toHaveLength(2);
    });

    it('mostra a tabela estreita como tabela, com os números alinhados à direita', () => {
        render(<AnswerText text={'| Classe | Valor |\n|---|---|\n| Ações | R$ 12.000,00 |'} />);
        const table: HTMLElement = screen.getByRole('table');
        expect(within(table).getByRole('columnheader', { name: 'Valor' })).toBeInTheDocument();
        expect(within(table).getByRole('cell', { name: 'R$\u00a012.000,00' })).toHaveClass('text-end');
    });

    it('a tabela larga vem também em linhas rótulo e valor, para o celular', () => {
        render(<AnswerText text={WIDE_TABLE} />);
        expect(screen.getByRole('table')).toBeInTheDocument();
        const rows: HTMLElement = screen.getAllByRole('list')[0] as HTMLElement;
        const fiis: HTMLElement = within(rows).getAllByRole('listitem')[1] as HTMLElement;
        expect(within(fiis).getByText('FIIs').tagName).toBe('STRONG');
        expect(within(fiis).getAllByRole('definition').map(plain)).toEqual(['R$ 3.000,00', '20%', 'R$ 1.000,00']);
        expect(within(fiis).getAllByRole('term').map(plain)).toEqual(['Hoje', 'Meta', 'Falta']);
    });

    it('mantém o texto simples em parágrafos', () => {
        render(<AnswerText text={'Primeiro.\n\nSegundo.'} />);
        expect(screen.getByText('Primeiro.').tagName).toBe('P');
        expect(screen.queryByRole('list')).not.toBeInTheDocument();
    });
});
