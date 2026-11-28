import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { i18n } from '@/shared/lib/i18n';
import type { ShareTrend } from './share-trend';
import { shareTrendText } from './share-trend-text';

const PT: TFunction<'portfolioContribution'> = i18n.getFixedT('pt-BR', 'portfolioContribution');
const EN: TFunction<'portfolioContribution'> = i18n.getFixedT('en', 'portfolioContribution');

const FELL: ShareTrend = {
    direction: 'fell',
    fromBps: 4000,
    toBps: 3100,
    targetBps: 4000,
    months: 6,
    estimated: false,
    aboveTarget: false
};

describe('shareTrendText', () => {
    it('queda abaixo da meta', () => {
        expect(shareTrendText(PT, FELL, 'Renda fixa', 'pt-BR')).toBe(
            'O peso de Renda fixa caiu de 40% para 31% em seis meses. A meta é 40%.'
        );
    });

    it('alta acima da meta', () => {
        const rose: ShareTrend = { ...FELL, direction: 'rose', fromBps: 2000, toBps: 2800, targetBps: 2500, aboveTarget: true };

        expect(shareTrendText(PT, rose, 'Ações', 'pt-BR')).toBe(
            'O peso de Ações subiu de 20% para 28% em seis meses, acima da meta de 25%.'
        );
    });

    it('estável, série curta e ponto antigo estimado', () => {
        const stable: ShareTrend = { ...FELL, direction: 'stable', fromBps: 3080, toBps: 3100, months: 3 };
        const estimated: ShareTrend = { ...FELL, months: 1, estimated: true };

        expect(shareTrendText(PT, stable, 'Renda fixa', 'pt-BR')).toBe('O peso de Renda fixa ficou estável em 31% nos últimos três meses.');
        expect(shareTrendText(PT, estimated, 'Renda fixa', 'pt-BR')).toBe(
            'O peso de Renda fixa caiu de 40% (estimado) para 31% em um mês. A meta é 40%.'
        );
    });

    it('em inglês', () => {
        expect(shareTrendText(EN, FELL, 'Fixed income', 'en')).toBe('Fixed income fell from 40% to 31% in six months. The target is 40%.');
    });
});
