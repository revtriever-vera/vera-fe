import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import { contributionClass, sampleSuggestion } from '../../../../../test/fixtures/contribution';
import { evolutionOf, monthPoint, sixMonthEvolution, todayPoint } from '../../../../../test/fixtures/contribution-evolution';
import { renderWithProviders } from '../../../../../test/render';
import type { ContributionEvolution, ContributionSuggestion } from '../types';
import { SuggestionResult } from './suggestion-result';

function card(name: string): HTMLElement {
    return screen.getByText(name, { selector: 'span' }).closest('li.surface-card') as HTMLElement;
}

function show(evolution: ContributionEvolution | undefined, suggestion: ContributionSuggestion = sampleSuggestion()): void {
    renderWithProviders(<SuggestionResult suggestion={suggestion} evolution={evolution} />);
}

describe('SuggestionResult: o porquê da evolução', () => {
    it('mostra a queda, a alta e a estabilidade de cada classe nos seis meses', () => {
        show(sixMonthEvolution());

        expect(card('Renda fixa IPCA+')).toHaveTextContent('O peso de Renda fixa IPCA+ caiu de 10% para 7% em seis meses. A meta é 12%.');
        expect(card('Ações Brasil')).toHaveTextContent('O peso de Ações Brasil subiu de 9% para 12% em seis meses. A meta é 15%.');
        expect(card('Ações EUA')).toHaveTextContent('O peso de Ações EUA ficou estável em 21% nos últimos seis meses.');
        expect(within(card('FIIs')).queryByText(/O peso de/)).not.toBeInTheDocument();
    });

    it('a classe acima da meta diz que está acima', () => {
        const suggestion: ContributionSuggestion = sampleSuggestion({
            classes: [contributionClass({ classId: 'class-acoes-br', targetBps: 1000, amountMinor: 0 })]
        });

        show(sixMonthEvolution(), suggestion);

        expect(card('Ações Brasil')).toHaveTextContent('O peso de Ações Brasil subiu de 9% para 12% em seis meses, acima da meta de 10%.');
    });

    it('série curta conta os meses que existem e marca o ponto antigo estimado', () => {
        const evolution: ContributionEvolution = evolutionOf([
            monthPoint('2026-09', { date: '2026-08-31', shares: { 'class-rf-ipca': 1500 }, estimatedShareBps: 4200 }),
            todayPoint({ date: '2026-11-28', shares: { 'class-rf-ipca': 730 } })
        ]);

        show(evolution);

        expect(card('Renda fixa IPCA+')).toHaveTextContent(
            'O peso de Renda fixa IPCA+ caiu de 15% (estimado) para 7% em três meses. A meta é 12%.'
        );
    });

    it('sem frase com um ponto só ou sem a evolução', () => {
        show(evolutionOf([todayPoint({ date: '2026-11-28', shares: { 'class-rf-ipca': 730 } })]));
        expect(screen.queryByText(/O peso de/)).not.toBeInTheDocument();
    });

    it('sem a evolução, os cartões ficam como antes', () => {
        show(undefined);
        expect(card('Renda fixa IPCA+')).toHaveTextContent('7,3% → 7,5% (meta 12%)');
        expect(screen.queryByText(/O peso de/)).not.toBeInTheDocument();
    });
});
