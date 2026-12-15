import { describe, expect, it } from 'vitest';
import { numericColumns, splitBlocks, type AnswerBlock } from './answer-blocks';

describe('splitBlocks', () => {
    it('quebra em parágrafos nas linhas em branco e descarta vazios', () => {
        const blocks: readonly AnswerBlock[] = splitBlocks('um\n\n\ndois\n\n  ');
        expect(blocks.map((block) => block.kind === 'paragraph' && block.text)).toEqual(['um', 'dois']);
    });

    it('separa a lista do parágrafo que a apresenta mesmo sem linha em branco', () => {
        const blocks: readonly AnswerBlock[] = splitBlocks('Três coisas:\n- Ações\n* Renda fixa\n• FIIs\nE só.');
        expect(blocks).toEqual([
            { kind: 'paragraph', key: 'text-0', text: 'Três coisas:' },
            { kind: 'list', key: 'list-1', ordered: false, start: 1, items: ['Ações', 'Renda fixa', 'FIIs'] },
            { kind: 'paragraph', key: 'text-4', text: 'E só.' }
        ]);
    });

    it('lê a lista numerada e o número em que começa', () => {
        const blocks: readonly AnswerBlock[] = splitBlocks('3. Terceiro\n4) Quarto');
        expect(blocks).toEqual([{ kind: 'list', key: 'list-0', ordered: true, start: 3, items: ['Terceiro', 'Quarto'] }]);
    });

    it('lê a tabela com cabeçalho e completa a linha curta', () => {
        const blocks: readonly AnswerBlock[] = splitBlocks('| Classe | Valor |\n|:---|---:|\n| Ações | R$ 10 |\n| FIIs |');
        expect(blocks).toEqual([
            {
                kind: 'table',
                key: 'table-0',
                header: ['Classe', 'Valor'],
                rows: [
                    ['Ações', 'R$ 10'],
                    ['FIIs', '']
                ]
            }
        ]);
    });

    it('aceita a separação com um traço só, que a trava da API também aceita', () => {
        const blocks: readonly AnswerBlock[] = splitBlocks('| Classe | Valor |\n| - | - |\n| Ações | R$ 10 |');
        expect(blocks).toEqual([{ kind: 'table', key: 'table-0', header: ['Classe', 'Valor'], rows: [['Ações', 'R$ 10']] }]);
    });

    it('sem a linha de separação, a tabela fica como texto', () => {
        const blocks: readonly AnswerBlock[] = splitBlocks('| a | b |\n| c | d |');
        expect(blocks).toEqual([{ kind: 'paragraph', key: 'table-0', text: '| a | b |\n| c | d |' }]);
    });

    it('título vira uma linha em negrito', () => {
        expect(splitBlocks('### **Resumo**')).toEqual([{ kind: 'paragraph', key: 'heading-0', text: '**Resumo**' }]);
    });
});

describe('numericColumns', () => {
    it('marca só as colunas em que toda célula é número, moeda ou percentual', () => {
        const rows: readonly (readonly string[])[] = [
            ['Ações', 'R$ 1.200,00', '12%', '-'],
            ['FIIs', '**R$ 300,50**', '-3,5 pp', '']
        ];
        expect(numericColumns(rows, 4)).toEqual([false, true, true, false]);
    });
});
