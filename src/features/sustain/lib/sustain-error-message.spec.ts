import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { contributionErrorMessage } from './sustain-error-message';

const t: TFunction<'sustain'> = i18n.getFixedT('pt-BR', 'sustain');
const MAX: string = 'R$ 1.000.000,00';

function apiError(type: string, status: number): ApiError {
    return new ApiError({ type, title: 'Error', status, detail: 'x', requestId: null });
}

describe('mensagem de erro ao guardar o aporte', () => {
    it('traduz o valor fora da faixa com o limite', () => {
        expect(contributionErrorMessage(t, apiError('sustain.invalid_contribution', 422), MAX)).toBe(
            'Use um valor entre zero e R$ 1.000.000,00.'
        );
    });

    it('diz que a Leitura não guarda', () => {
        expect(contributionErrorMessage(t, apiError('identity.forbidden', 403), MAX)).toBe(
            'Seu acesso é só de leitura: você pode testar valores, mas não guardar.'
        );
    });

    it('cai na mensagem geral para código desconhecido e falha de rede', () => {
        const generic: string = 'Não consegui guardar o aporte. Tente de novo em instantes.';
        expect(contributionErrorMessage(t, apiError('core.internal', 500), MAX)).toBe(generic);
        expect(contributionErrorMessage(t, new Error('offline'), MAX)).toBe(generic);
    });
});
