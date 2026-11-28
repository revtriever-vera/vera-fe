import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import { problem } from '../../../../../test/fixtures/auth';
import { MODULES_ERROR_KEYS, modulesErrorMessage } from './modules-error-message';

const t: TFunction<'settings'> = i18n.getFixedT('pt-BR', 'settings');

describe('modulesErrorMessage', () => {
    it('traduz cada código conhecido', () => {
        for (const [code, key] of Object.entries(MODULES_ERROR_KEYS)) {
            expect(modulesErrorMessage(t, new ApiError(problem(code, 422)))).toBe(t(key));
        }
        expect(modulesErrorMessage(t, new ApiError(problem('account.modules_empty', 422)))).toBe(
            'Um módulo precisa ficar ligado. Ligue o outro antes de desligar este.'
        );
    });

    it('cai no texto genérico para código desconhecido e para falha de rede', () => {
        expect(modulesErrorMessage(t, new ApiError(problem('algo.novo', 500)))).toBe(t('modules.errors.generic'));
        expect(modulesErrorMessage(t, new Error('rede'))).toBe(t('modules.errors.generic'));
        expect(modulesErrorMessage(t, null)).toBe(t('modules.errors.generic'));
    });
});
