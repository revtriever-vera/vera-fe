import { describe, expect, it } from 'vitest';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { MAX_FILE_BYTES } from '../../imports/lib/import-file-rules';
import { formatUndoMessage, surplusUploadErrorMessage, validateStatementFile } from './upload-validation';

const ptBR: TFunction<'newVera'> = i18n.getFixedT('pt-BR', 'newVera');
const en: TFunction<'newVera'> = i18n.getFixedT('en', 'newVera');

function apiError(type: string, status: number = 422): ApiError {
    return new ApiError({ type, title: 'Err', status, detail: 'detail', requestId: null });
}

describe('uploadValidation', () => {
    it('aceita OFX e CSV dentro do limite e recusa PDF ou arquivo grande com instrução clara', () => {
        const validOfx: File = new File(['OFX'], 'extrato-dezembro.OFX', { type: 'application/x-ofx' });
        const validCsv: File = new File(['a,b'], 'fatura.csv', { type: 'text/csv' });
        const pdfFile: File = new File(['%PDF'], 'extrato.pdf', { type: 'application/pdf' });
        const hugeFile: File = new File([new Uint8Array(MAX_FILE_BYTES + 1)], 'grande.ofx');

        expect(validateStatementFile(validOfx, ptBR)).toBeNull();
        expect(validateStatementFile(validCsv, ptBR)).toBeNull();
        expect(validateStatementFile(pdfFile, ptBR)).toContain('OFX ou CSV');
        expect(validateStatementFile(hugeFile, ptBR)).toContain('5 MB');
    });

    it('traduz erros da API de envio nos dois idiomas com o que fazer', () => {
        const codes: readonly string[] = [
            'imports.file_too_large',
            'imports.unsupported_format',
            'imports.invalid_file',
            'imports.too_many_rows',
            'imports.currency_mismatch',
            'transactions.limit_reached',
            'core.too_many_attempts'
        ];
        for (const code of codes) {
            expect(surplusUploadErrorMessage(ptBR, apiError(code))).not.toBe(ptBR('spending.errors.generic'));
            expect(surplusUploadErrorMessage(en, apiError(code))).not.toBe(en('spending.errors.generic'));
        }
        expect(surplusUploadErrorMessage(ptBR, new Error('network'))).toBe(ptBR('spending.errors.generic'));
    });

    it('monta a mensagem do desfazer com removidos, restaurados e mantidos', () => {
        expect(formatUndoMessage(ptBR, { removed: 74, restored: 0, skipped: [] })).toBe('Envio desfeito: 74 lançamentos removidos.');
        expect(formatUndoMessage(ptBR, { removed: 3, restored: 2, skipped: [] })).toBe('Envio desfeito: 3 removidos e 2 restaurados.');
        expect(formatUndoMessage(ptBR, { removed: 2, restored: 1, skipped: ['tx-9'] })).toContain('1 mantidos');
    });
});
