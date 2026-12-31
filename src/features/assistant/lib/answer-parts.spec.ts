import { describe, expect, it } from 'vitest';
import { splitAnswer, type AnswerPart } from './answer-parts';

describe('splitAnswer', () => {
    it('separa texto, negrito e link interno', () => {
        const parts: readonly AnswerPart[] = splitAnswer('Veja **Onde aportar** em [Aportes](/portfolio/contribution) agora');
        expect(parts.map((part) => part.kind)).toEqual(['text', 'bold', 'text', 'link', 'text']);
        expect(parts[3]).toMatchObject({ text: 'Aportes', href: '/portfolio/contribution' });
    });

    it('não transforma link externo nem protocolo relativo em link', () => {
        const parts: readonly AnswerPart[] = splitAnswer('[a](https://example.com) [b](//example.com)');
        expect(parts.every((part) => part.kind === 'text')).toBe(true);
    });

    it('devolve o texto inteiro quando não há marcação', () => {
        expect(splitAnswer('sem marcação')).toEqual([{ kind: 'text', text: 'sem marcação', offset: 0 }]);
    });

    it('prende o símbolo da moeda ao valor para não quebrar a linha no meio', () => {
        const parts: readonly AnswerPart[] = splitAnswer('Faltam R$ 1.234,56 e **US$ 20.00** para a meta');
        expect(parts.map((part) => part.text)).toEqual(['Faltam R$\u00a01.234,56 e ', 'US$\u00a020.00', ' para a meta']);
    });
});
