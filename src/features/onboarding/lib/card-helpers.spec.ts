import { describe, expect, it } from 'vitest';
import { card, GUIDES, reviewCard, uploadCard, WALLET_ROWS } from '../../../../test/fixtures/onboarding-portfolio';
import {
    readConsentFileName,
    readGuide,
    readReviewCard,
    readSourceOptions,
    readUploadCard,
    type ReviewCardFields,
    type SourceOption,
    type UploadCardFields
} from './card-fields';
import { quotedParts } from './quoted-parts';
import { formatReviewQuantity } from './review-quantity';
import { acceptLabel } from './upload-accept';

describe('card-fields', () => {
    it('lê as opções de fonte e descarta as incompletas', () => {
        const options: readonly SourceOption[] = readSourceOptions(
            card('sources', { options: [{ id: 'b3', label: 'Brasil', hint: 'B3' }, { id: 'x' }, 'lixo'] })
        );

        expect(options).toEqual([{ id: 'b3', label: 'Brasil', hint: 'B3' }]);
        expect(readSourceOptions(card('sources'))).toEqual([]);
    });

    it('lê o guia do cartão de envio e só aceita link https', () => {
        const fields: UploadCardFields = readUploadCard(uploadCard('b3neg', 'a Negociação'));

        expect(fields.accept).toBe('');
        expect(fields.expect).toBe('a Negociação');
        expect(fields.guide?.checked).toBe(true);
        expect(fields.guide?.reviewedOn).toBe('2026-11-28');
        expect(readGuide({ ...GUIDES['inter'], links: [{ label: 'x', url: 'javascript:alert(1)' }] })?.links).toEqual([]);
        expect(readGuide(null)).toBeNull();
        expect(readUploadCard(uploadCard(null, '')).guide).toBeNull();
    });

    it('lê a conferência e o nome do arquivo da permissão', () => {
        const fields: ReviewCardFields = readReviewCard(reviewCard(WALLET_ROWS, true));

        expect(fields.positions.map((position) => position.ticker)).toEqual(['BTC', 'ETH']);
        expect(fields.missingCost).toBe(true);
        expect(fields.assets).toBe(2);
        expect(readReviewCard(card('review', { positions: [{ ticker: 'X', quantity: 3 }] })).positions).toEqual([
            { ticker: 'X', name: '', quantity: null }
        ]);
        expect(readConsentFileName(card('consent', { fileName: 'a.pdf' }))).toBe('a.pdf');
        expect(readConsentFileName(card('consent'))).toBe('');
    });
});

describe('helpers do cartão', () => {
    it('destaca o texto entre aspas', () => {
        expect(quotedParts('Abra "Extratos" e "Baixar".')).toEqual([
            { text: 'Abra ', quoted: false },
            { text: '"Extratos"', quoted: true },
            { text: ' e ', quoted: false },
            { text: '"Baixar"', quoted: true },
            { text: '.', quoted: false }
        ]);
    });

    it('nomeia os formatos aceitos ou nenhum', () => {
        expect(acceptLabel('.csv')).toBe('CSV');
        expect(acceptLabel('.pdf, .png')).toBe('PDF, PNG');
        expect(acceptLabel('')).toBeNull();
    });

    it('formata a quantidade no idioma, com até 8 casas', () => {
        expect(formatReviewQuantity('0.04213', 'pt-BR')).toBe('0,04213');
        expect(formatReviewQuantity('1500', 'en')).toBe('1,500');
        expect(formatReviewQuantity('abc', 'pt-BR')).toBe('abc');
    });
});
