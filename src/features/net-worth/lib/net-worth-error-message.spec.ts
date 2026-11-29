import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { NET_WORTH_ERROR_KEYS, netWorthErrorMessage } from './net-worth-error-message';

const t: TFunction<'netWorth'> = i18n.getFixedT('pt-BR', 'netWorth');

function apiError(type: string): ApiError {
    return new ApiError({ type, title: 'x', status: 422, detail: 'x', requestId: null });
}

describe('netWorthErrorMessage', () => {
    it.each(Object.keys(NET_WORTH_ERROR_KEYS))('traduz %s', (code: string) => {
        const message: string = netWorthErrorMessage(t, apiError(code));
        expect(message).not.toBe(t('form.errors.generic'));
        expect(message).not.toContain('form.errors');
    });

    it('cai na mensagem genérica com código desconhecido ou falha de rede', () => {
        expect(netWorthErrorMessage(t, apiError('net_worth.other'))).toBe('Não deu para salvar. Confira a conexão e tente de novo.');
        expect(netWorthErrorMessage(t, new Error('network'))).toBe('Não deu para salvar. Confira a conexão e tente de novo.');
        expect(netWorthErrorMessage(t, null)).toBe('Não deu para salvar. Confira a conexão e tente de novo.');
    });
});
