import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { MAX_FILE_BYTES } from '../../imports/lib/import-file-rules';
import type { ImportRemoved } from '../../types';

const ALLOWED_EXTENSIONS: readonly string[] = ['.ofx', '.csv', '.txt'];

type UploadErrorKey =
    | 'spending.errors.fileTooLarge'
    | 'spending.errors.unsupportedFormat'
    | 'spending.errors.invalidFile'
    | 'spending.errors.tooManyRows'
    | 'spending.errors.currencyMismatch'
    | 'spending.errors.limitReached'
    | 'spending.errors.tooManyAttempts'
    | 'spending.errors.generic';

const UPLOAD_ERROR_KEYS: Readonly<Record<string, UploadErrorKey>> = {
    'imports.file_too_large': 'spending.errors.fileTooLarge',
    'imports.unsupported_format': 'spending.errors.unsupportedFormat',
    'imports.invalid_file': 'spending.errors.invalidFile',
    'imports.too_many_rows': 'spending.errors.tooManyRows',
    'imports.currency_mismatch': 'spending.errors.currencyMismatch',
    'transactions.limit_reached': 'spending.errors.limitReached',
    'core.too_many_attempts': 'spending.errors.tooManyAttempts'
};

export function hasAllowedStatementExtension(fileName: string): boolean {
    const lower: string = fileName.trim().toLowerCase();
    return ALLOWED_EXTENSIONS.some((ext: string): boolean => lower.endsWith(ext));
}

export function validateStatementFile(file: File, t: TFunction<'newVera'>): string | null {
    if (!hasAllowedStatementExtension(file.name)) {
        return t('spending.errors.invalidType');
    }
    if (file.size > MAX_FILE_BYTES) {
        return t('spending.errors.fileTooLarge');
    }
    return null;
}

export function surplusUploadErrorMessage(t: TFunction<'newVera'>, error: Error | null): string {
    if (!(error instanceof ApiError)) {
        return t('spending.errors.generic');
    }
    const key: UploadErrorKey = UPLOAD_ERROR_KEYS[error.problem.type] ?? 'spending.errors.generic';
    return t(key);
}

export function formatUndoMessage(t: TFunction<'newVera'>, result: ImportRemoved): string {
    const restored: number = result.restored ?? 0;
    const skipped: number = result.skipped?.length ?? 0;
    if (skipped > 0) {
        return t('spending.notice.undoneSkipped', { removed: result.removed, restored, skipped });
    }
    if (restored > 0) {
        return t('spending.notice.undoneRestored', { removed: result.removed, restored });
    }
    return t('spending.notice.undone', { count: result.removed });
}
