import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import { cadenceKey, seriesLabel } from './series-cadence';

const t: TFunction<'netWorth'> = i18n.getFixedT('pt-BR', 'netWorth');

describe('series-cadence', () => {
    it('diz a frequência de cada conta e cai em "com frequência" quando não conhece', () => {
        expect(t(cadenceKey('monthly'))).toBe('todo mês');
        expect(t(cadenceKey('annual'))).toBe('todo ano');
        expect(t(cadenceKey('daily'))).toBe('com frequência');
    });

    it('monta a opção com o nome, o valor e a frequência', () => {
        const label: string = seriesLabel(
            t,
            { id: 'x', name: 'Financiamento Caixa', cadence: 'monthly', typicalAmountMinor: 185000 },
            'pt-BR'
        );
        expect(label.replace(/\s/g, ' ')).toBe('Financiamento Caixa, R$ 1.850,00 todo mês');
    });
});
