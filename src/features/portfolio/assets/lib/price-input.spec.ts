import { describe, expect, it } from 'vitest';
import { isValidPrice, parsePriceInput, toPriceInput } from './price-input';

describe('parsePriceInput', () => {
    it.each([
        ['230,10', '230.10'],
        ['230.10', '230.10'],
        ['500.000,00', '500000.00'],
        ['500,000.00', '500000.00'],
        ['1.234.567', '1234567'],
        ['R$ 1.234,5', '1234.5'],
        ['US$ 0,00001234', '0.00001234'],
        ['42', '42']
    ])('%s vira %s', (input: string, expected: string) => {
        expect(parsePriceInput(input)).toBe(expected);
    });
});

describe('isValidPrice', () => {
    it('aceita decimal positivo dentro dos limites da API', () => {
        expect(isValidPrice('230.10')).toBe(true);
        expect(isValidPrice('0.0000000001')).toBe(true);
        expect(isValidPrice('1234567890123456')).toBe(true);
    });

    it('recusa zero, sinal, texto e excesso de casas', () => {
        expect(isValidPrice('0')).toBe(false);
        expect(isValidPrice('-5')).toBe(false);
        expect(isValidPrice(parsePriceInput('-5'))).toBe(false);
        expect(isValidPrice('abc')).toBe(false);
        expect(isValidPrice('')).toBe(false);
        expect(isValidPrice('0.00000000001')).toBe(false);
        expect(isValidPrice('12345678901234567')).toBe(false);
    });
});

describe('toPriceInput', () => {
    it('usa o separador decimal do idioma', () => {
        expect(toPriceInput('230.10', 'pt-BR')).toBe('230,10');
        expect(toPriceInput('230.10', 'en')).toBe('230.10');
    });
});
