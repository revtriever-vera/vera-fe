import { describe, expect, it } from 'vitest';
import { declarationAmount, formatCnpj } from './declaration-format';

describe('declarationAmount', () => {
    it('escreve o valor com vírgula, sem R$ e sem separador de milhar', () => {
        expect(declarationAmount(525000)).toBe('5250,00');
        expect(declarationAmount(123456789)).toBe('1234567,89');
    });

    it('mantém os centavos com dois dígitos', () => {
        expect(declarationAmount(0)).toBe('0,00');
        expect(declarationAmount(5)).toBe('0,05');
        expect(declarationAmount(1010)).toBe('10,10');
    });
});

describe('formatCnpj', () => {
    it('pontua os 14 dígitos para leitura', () => {
        expect(formatCnpj('33000167000101')).toBe('33.000.167/0001-01');
    });

    it('devolve como veio o que não tem 14 dígitos', () => {
        expect(formatCnpj('123')).toBe('123');
    });
});
