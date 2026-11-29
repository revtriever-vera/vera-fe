import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import { renderWithProviders } from '../../../../../test/render';
import type { ContributionUnknownClass } from '../types';
import { ContributionWarnings } from './contribution-warnings';

function unknownClass(overrides: Partial<ContributionUnknownClass> = {}): ContributionUnknownClass {
    return {
        classId: 'class-cripto',
        systemKey: 'cripto',
        name: null,
        colorKey: 'c8',
        targetBps: 1000,
        holdings: 1,
        reasons: ['missing_rate'],
        ...overrides
    };
}

describe('ContributionWarnings: classe fora do aporte', () => {
    it('falta de câmbio diz o nome da classe e o motivo', () => {
        renderWithProviders(<ContributionWarnings warnings={[]} unknownClasses={[unknownClass({ holdings: 2 })]} />);

        expect(screen.getByRole('alert')).toHaveTextContent('Cripto ficou fora do aporte: falta o câmbio.');
        expect(screen.getByRole('alert')).toHaveTextContent('O aporte foi dividido entre as outras classes.');
        expect(screen.queryByRole('link')).not.toBeInTheDocument();
    });

    it('falta de cotação conta os ativos, no singular e no plural', () => {
        renderWithProviders(
            <ContributionWarnings
                warnings={[]}
                unknownClasses={[
                    unknownClass({ classId: 'class-acoes-br', systemKey: 'acoes_br', reasons: ['missing_quote'] }),
                    unknownClass({ classId: 'class-mine', systemKey: null, name: 'Minha classe', holdings: 3, reasons: ['missing_quote'] })
                ]}
            />
        );

        expect(screen.getByText('Ações Brasil ficou fora do aporte: falta a cotação de 1 ativo.')).toBeInTheDocument();
        expect(screen.getByText('Minha classe ficou fora do aporte: falta a cotação de 3 ativos.')).toBeInTheDocument();
    });

    it('os dois motivos juntos viram uma frase só', () => {
        renderWithProviders(
            <ContributionWarnings
                warnings={[]}
                unknownClasses={[unknownClass({ holdings: 2, reasons: ['missing_quote', 'missing_rate'] })]}
            />
        );

        expect(screen.getByText('Cripto ficou fora do aporte: falta a cotação ou o câmbio de 2 ativos.')).toBeInTheDocument();
    });

    it('sem classe fora e sem aviso de metas, não mostra nada', () => {
        renderWithProviders(<ContributionWarnings warnings={[]} unknownClasses={[]} />);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('a API de antes, sem o campo, não muda nada', () => {
        renderWithProviders(<ContributionWarnings warnings={[]} />);
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
});
