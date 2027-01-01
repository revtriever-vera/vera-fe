import { describe, expect, it } from 'vitest';
import { digitsOnly, formatCpf, isValidCpf } from './cpf';

describe('cpf', () => {
    it('extracts only digits', () => {
        expect(digitsOnly('529.982.247-25')).toBe('52998224725');
        expect(digitsOnly('abc 123-4')).toBe('1234');
    });

    it('formats progressively up to 11 digits', () => {
        expect(formatCpf('529')).toBe('529');
        expect(formatCpf('529982')).toBe('529.982');
        expect(formatCpf('529982247')).toBe('529.982.247');
        expect(formatCpf('52998224725')).toBe('529.982.247-25');
        expect(formatCpf('52998224725999')).toBe('529.982.247-25');
    });

    it('accepts valid CPFs with or without punctuation', () => {
        expect(isValidCpf('529.982.247-25')).toBe(true);
        expect(isValidCpf('52998224725')).toBe(true);
    });

    it.each(['', '123', '111.111.111-11', '00000000000', '529.982.247-24', '529.982.247-15'])('rejects invalid CPF %s', (value: string) => {
        expect(isValidCpf(value)).toBe(false);
    });
});
