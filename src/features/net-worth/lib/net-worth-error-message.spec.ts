import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { NET_WORTH_ERROR_KEYS, netWorthErrorMessage } from './net-worth-error-message';

const t: TFunction<'netWorth'> = i18n.getFixedT('pt-BR', 'netWorth');

function apiError(type: string, meta?: Record<string, unknown>): ApiError {
    return new ApiError({ type, title: 'x', status: 422, detail: 'x', requestId: null, ...(meta === undefined ? {} : { meta }) });
}

describe('netWorthErrorMessage', () => {
    it.each(Object.keys(NET_WORTH_ERROR_KEYS))('traduz %s', (code: string) => {
        const message: string = netWorthErrorMessage(t, apiError(code));
        expect(message).not.toBe(t('form.errors.generic'));
        expect(message).not.toContain('form.errors');
    });

    it.each([
        ['not_found', 'Essa conta não existe mais em Assinaturas e contas. Escolha outra.'],
        ['dismissed', 'Essa conta foi dispensada ou encerrada em Assinaturas e contas. Escolha outra.'],
        ['stopped', 'Essa conta foi dispensada ou encerrada em Assinaturas e contas. Escolha outra.'],
        ['already_linked', 'Essa conta já paga outra dívida. Escolha outra.'],
        ['other', 'Essa conta não existe mais em Assinaturas e contas. Escolha outra.']
    ])('diz por que a conta não pode ser ligada (%s)', (reason: string, message: string) => {
        expect(netWorthErrorMessage(t, apiError('net_worth.series_not_linkable', { seriesId: 'x', reason }))).toBe(message);
    });

    it('cai na mensagem genérica com código desconhecido ou falha de rede', () => {
        expect(netWorthErrorMessage(t, apiError('net_worth.other'))).toBe('Não deu para salvar. Confira a conexão e tente de novo.');
        expect(netWorthErrorMessage(t, new Error('network'))).toBe('Não deu para salvar. Confira a conexão e tente de novo.');
        expect(netWorthErrorMessage(t, null)).toBe('Não deu para salvar. Confira a conexão e tente de novo.');
    });
});
