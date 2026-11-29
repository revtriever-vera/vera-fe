import { describe, expect, it } from 'vitest';
import { createItemBody, editItemBody, emptyItemValues, nameOrNull } from './item-form-values';

const TODAY: string = '2026-11-28';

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
        expect(editItemBody({ name: 'Imóvel', holder: 'all' }, 'Imóvel', false)).toEqual({ name: null });
        expect(editItemBody({ name: 'Casa', holder: 'user-2' }, 'Imóvel', true)).toEqual({ name: 'Casa', holderUserId: 'user-2' });
    });
});
