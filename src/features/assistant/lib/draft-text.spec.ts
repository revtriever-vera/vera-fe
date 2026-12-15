import { describe, expect, it } from 'vitest';
import { draftTextOf } from './draft-text';

describe('draftTextOf', () => {
    it('segura a tabela até a linha de separação chegar', () => {
        expect(draftTextOf('Sua carteira:\n\n| Classe | Valor |')).toBe('Sua carteira:');
        expect(draftTextOf('| Classe | Valor |')).toBe('');
    });

    it('mostra a tabela quando ela já tem cabeçalho e separação', () => {
        const text: string = 'Sua carteira:\n| Classe | Valor |\n|---|:---:|\n| Ações | R$ 1 |';
        expect(draftTextOf(text)).toBe(text);
    });

    it('não mexe em texto sem tabela no fim', () => {
        expect(draftTextOf('- um\n- dois')).toBe('- um\n- dois');
        expect(draftTextOf('| a | b |\n|---|---|\n\nDepois.')).toBe('| a | b |\n|---|---|\n\nDepois.');
    });
});
