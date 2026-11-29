import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { registerErrorMessage } from './register-error-message';

const t: TFunction<'portfolioAssets'> = i18n.getFixedT('pt-BR', 'portfolioAssets');

function apiError(type: string, status: number): ApiError {
    return new ApiError({ type, title: type, status, detail: type, requestId: null });
}

describe('registerErrorMessage', () => {
    it('traduz os códigos conhecidos', () => {
        expect(registerErrorMessage(t, apiError('members.forbidden_role', 403))).toBe('Só quem edita a carteira pode cadastrar um ativo.');
        expect(registerErrorMessage(t, apiError('core.too_many_attempts', 429))).toBe(
            'Você cadastrou muitos ativos na última hora. Tente de novo mais tarde.'
        );
        expect(registerErrorMessage(t, apiError('validation_failed', 400))).toBe('Confira o ticker, o nome e o tipo.');
    });

    it('trata qualquer 429 como excesso de cadastros', () => {
        expect(registerErrorMessage(t, apiError('throttler.limit', 429))).toBe(
            'Você cadastrou muitos ativos na última hora. Tente de novo mais tarde.'
        );
    });

    it('cai no genérico para código desconhecido e falha de rede', () => {
        expect(registerErrorMessage(t, apiError('unknown', 500))).toBe('Não deu para cadastrar. Tente de novo em instantes.');
        expect(registerErrorMessage(t, new Error('offline'))).toBe('Não deu para cadastrar. Tente de novo em instantes.');
    });
});
