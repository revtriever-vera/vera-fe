import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { inboxErrorMessage, isReceivingUnavailable } from './inbox-error-message';

const t: TFunction<'spendingInbox'> = i18n.getFixedT('pt-BR', 'spendingInbox');

function apiError(type: string, status: number): ApiError {
    return new ApiError({ type, title: type, status, detail: type, requestId: null });
}

describe('inboxErrorMessage', () => {
    it.each([
        ['inbox.item_not_found', 404, 'Este e-mail não está mais na lista. Ele pode ter sido descartado ou passado do prazo.'],
        ['inbox.sender_not_accepted', 409, 'Aceite o remetente antes de ler este e-mail.'],
        ['inbox.nothing_to_read', 422, 'Não há mais nada para ler neste e-mail.'],
        ['core.too_many_attempts', 429, 'Muitas tentativas. Tente de novo daqui a pouco.'],
        ['inbox.item_already_confirmed', 409, 'Este e-mail já foi salvo nos gastos.'],
        ['inbox.item_not_ready', 409, 'Este e-mail ainda não está pronto para salvar.'],
        ['imports.currency_mismatch', 422, 'A moeda do extrato é diferente da moeda da conta. Escolha outra conta ou crie uma nova.'],
        ['inbox.sender_not_acceptable', 409, 'Só dá para aceitar o remetente de um e-mail que veio de remetente novo.'],
        ['inbox.sender_not_found', 404, 'Este remetente já não estava na lista.'],
        ['transactions.account_not_found', 404, 'Essa conta não existe mais. Escolha outra.'],
        ['members.forbidden_role', 403, 'Só o Dono ou um Editor pode fazer isso.'],
        ['inbox.receiving_unavailable', 503, 'O recebimento por e-mail não está ligado nesta instalação.'],
        ['validation_failed', 400, 'Confira os campos e tente de novo.']
    ])('traduz %s', (type: string, status: number, message: string) => {
        expect(inboxErrorMessage(t, apiError(type, status))).toBe(message);
    });

    it('cai na mensagem genérica para código desconhecido e falha de rede', () => {
        expect(inboxErrorMessage(t, apiError('outro.erro', 500))).toBe('Não foi possível concluir. Tente de novo.');
        expect(inboxErrorMessage(t, new Error('rede'))).toBe('Não foi possível concluir. Tente de novo.');
        expect(inboxErrorMessage(t, 'texto')).toBe('Não foi possível concluir. Tente de novo.');
    });
});

describe('isReceivingUnavailable', () => {
    it('reconhece o 503 do recebimento e a rota que não existe', () => {
        expect(isReceivingUnavailable(apiError('inbox.receiving_unavailable', 503))).toBe(true);
        expect(isReceivingUnavailable(apiError('core.not_found', 404))).toBe(true);
        expect(isReceivingUnavailable(apiError('members.forbidden_role', 403))).toBe(false);
        expect(isReceivingUnavailable(null)).toBe(false);
    });
});
