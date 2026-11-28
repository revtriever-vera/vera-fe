import { describe, expect, it } from 'vitest';
import { messageParagraphs } from './message-paragraphs';

describe('messageParagraphs', () => {
    it('separa pela linha em branco e descarta sobras', () => {
        expect(messageParagraphs('Oi!\n\nPara começar:\n  \n\nfim\n')).toEqual(['Oi!', 'Para começar:', 'fim']);
    });

    it('mantém a quebra simples dentro do parágrafo', () => {
        expect(messageParagraphs('linha 1\nlinha 2')).toEqual(['linha 1\nlinha 2']);
    });
});
