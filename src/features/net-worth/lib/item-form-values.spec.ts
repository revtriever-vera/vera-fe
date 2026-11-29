import { describe, expect, it } from 'vitest';
import { createItemBody, editItemBody, emptyItemValues, nameOrNull, valueBody, type EditContext } from './item-form-values';

const TODAY: string = '2026-11-28';
const SERIES: string = '00000000-0000-4000-8000-0000000000c1';

function editOf(kind: EditContext['item']['kind'], multi: boolean = false, linked: string | null = null): EditContext {
    return { defaultName: 'Imóvel', multi, item: { kind, installmentMinor: null, recurringSeriesId: linked } };
}

describe('createItemBody', () => {
    it('manda só o tipo e o valor quando o resto é o padrão', () => {
        const values: ReturnType<typeof emptyItemValues> = { ...emptyItemValues('fgts', TODAY, 'FGTS'), valueMinor: 100 };
        expect(createItemBody(values, { defaultName: 'FGTS', multi: false, today: TODAY })).toEqual({ kind: 'fgts', valueMinor: 100 });
    });

    it('manda a data, o nome e o titular quando mudam', () => {
        const values: ReturnType<typeof emptyItemValues> = {
            ...emptyItemValues('vehicle', TODAY, 'Carro'),
            valueMinor: 5000000,
            valueDate: '2026-10-01',
            name: '  Moto  ',
            holder: 'user-2'
        };
        expect(createItemBody(values, { defaultName: 'Carro', multi: true, today: TODAY })).toEqual({
            kind: 'vehicle',
            valueMinor: 5000000,
            valueDate: '2026-10-01',
            name: 'Moto',
            holderUserId: 'user-2'
        });
    });

    it('com mais de uma pessoa, a Conta toda vai como nulo', () => {
        const values: ReturnType<typeof emptyItemValues> = { ...emptyItemValues('fgts', TODAY, 'FGTS'), valueMinor: 100 };
        expect(createItemBody(values, { defaultName: 'FGTS', multi: true, today: TODAY })).toMatchObject({ holderUserId: null });
    });
});

describe('nomes', () => {
    it('trata o nome vazio ou igual ao tipo como sem nome', () => {
        expect(nameOrNull(' ', 'FGTS')).toBeNull();
        expect(nameOrNull('FGTS', 'FGTS')).toBeNull();
        expect(nameOrNull('FGTS da Caixa', 'FGTS')).toBe('FGTS da Caixa');
    });

    it('na edição, manda o nome nulo para voltar ao tipo e o titular só com mais de uma pessoa', () => {
        const base: { installmentMinor: null; recurringSeriesId: string } = { installmentMinor: null, recurringSeriesId: '' };
        expect(editItemBody({ name: 'Imóvel', holder: 'all', ...base }, editOf('real_estate'))).toEqual({ name: null });
        expect(editItemBody({ name: 'Casa', holder: 'user-2', ...base }, editOf('real_estate', true))).toEqual({
            name: 'Casa',
            holderUserId: 'user-2'
        });
    });
});

describe('parcelas', () => {
    it('numa dívida, manda a parcela e as parcelas que faltam só quando informadas', () => {
        const values: ReturnType<typeof emptyItemValues> = {
            ...emptyItemValues('mortgage', TODAY, 'Financiamento do imóvel'),
            valueMinor: 10000000,
            installmentMinor: 185000,
            installmentsLeft: ' 100 '
        };
        const context: { defaultName: string; multi: boolean; today: string } = {
            defaultName: 'Financiamento do imóvel',
            multi: false,
            today: TODAY
        };
        expect(createItemBody(values, context)).toEqual({
            kind: 'mortgage',
            valueMinor: 10000000,
            installmentMinor: 185000,
            installmentsLeft: 100
        });
        expect(createItemBody({ ...values, installmentMinor: null, installmentsLeft: '' }, context)).toEqual({
            kind: 'mortgage',
            valueMinor: 10000000
        });
    });

    it('num bem, nunca manda parcelas', () => {
        const values: ReturnType<typeof emptyItemValues> = {
            ...emptyItemValues('real_estate', TODAY, 'Imóvel'),
            valueMinor: 100,
            installmentMinor: 5,
            installmentsLeft: '3'
        };
        expect(createItemBody(values, { defaultName: 'Imóvel', multi: false, today: TODAY })).toEqual({
            kind: 'real_estate',
            valueMinor: 100
        });
        expect(valueBody({ valueMinor: 100, installmentsLeft: '3' }, 'real_estate')).toEqual({ valueMinor: 100 });
        expect(valueBody({ valueMinor: 100, installmentsLeft: '97' }, 'mortgage')).toEqual({ valueMinor: 100, installmentsLeft: 97 });
    });

    it('na edição, liga e desliga a conta só quando muda, e nunca no cartão parcelado', () => {
        const values: { name: string; holder: string; installmentMinor: number; recurringSeriesId: string } = {
            name: 'Imóvel',
            holder: 'all',
            installmentMinor: 185000,
            recurringSeriesId: SERIES
        };
        expect(editItemBody(values, editOf('mortgage'))).toEqual({ name: null, installmentMinor: 185000, recurringSeriesId: SERIES });
        expect(editItemBody(values, editOf('mortgage', false, SERIES))).toEqual({ name: null, installmentMinor: 185000 });
        expect(editItemBody({ ...values, recurringSeriesId: '' }, editOf('mortgage', false, SERIES))).toMatchObject({
            recurringSeriesId: null
        });
        expect(editItemBody(values, editOf('card_installments'))).toEqual({ name: null, installmentMinor: 185000 });
    });
});
