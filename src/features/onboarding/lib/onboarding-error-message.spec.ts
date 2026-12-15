import type { TFunction } from 'i18next';
import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { i18n } from '@/shared/lib/i18n';
import ptBROnboarding from '@/shared/lib/i18n/resources/pt-BR/onboarding.json';
import enOnboarding from '@/shared/lib/i18n/resources/en/onboarding.json';
import { problem } from '../../../../test/fixtures/auth';
import { FileTooLargeError } from './file-too-large-error';
import { isAlreadyClosed, onboardingErrorMessage } from './onboarding-error-message';

const CODES: Readonly<Record<string, { key: keyof typeof ptBROnboarding; status: number }>> = {
    'ai.repeated_request': { key: 'errorTooManyAttempts', status: 429 },
    'positions.limit_reached': { key: 'positionLimit', status: 422 },
    'model.unreadable': { key: 'positionUnreadable', status: 422 },
    'file.unreadable': { key: 'positionUnreadable', status: 422 },
    'file.too_many_pages': { key: 'positionUnreadable', status: 422 },
    'format.too_many_rows': { key: 'positionUnreadable', status: 422 },
    'ai.unsupported_content': { key: 'positionUnreadable', status: 422 },
    'onboarding.already_closed': { key: 'errorAlreadyClosed', status: 409 },
    'onboarding.action_out_of_step': { key: 'errorOutOfStep', status: 409 },
    'onboarding.sample_unavailable': { key: 'errorSampleUnavailable', status: 409 },
    'onboarding.sample_failed': { key: 'errorSampleFailed', status: 500 },
    'core.too_many_attempts': { key: 'errorTooManyAttempts', status: 429 },
    'file.too_large': { key: 'errorFileTooLarge', status: 413 },
    'file.required': { key: 'errorFileMissing', status: 400 },
    'model.unavailable': { key: 'errorModelUnavailable', status: 503 },
    'imports.model_unavailable': { key: 'errorModelUnavailable', status: 503 },
    'preview.expired': { key: 'errorReviewExpired', status: 410 },
    'imports.preview_expired': { key: 'errorReviewExpired', status: 410 },
    'usage.cap_reached': { key: 'errorAiCapReached', status: 402 }
};

it('indica a linha da posição rejeitada pela API', () => {
    const t: TFunction<'onboarding'> = i18n.getFixedT('pt-BR', 'onboarding');
    const error: ApiError = new ApiError({ ...problem('import.unresolved_position', 422), meta: { index: 1 } });
    expect(onboardingErrorMessage(t, error)).toBe(t('positionRejected', { row: 2 }));
});
describe('onboardingErrorMessage', () => {
    it.each(Object.entries(CODES))('traduz %s nos dois idiomas', (code: string, { key, status }): void => {
        const error: ApiError = new ApiError(problem(code, status));

        expect(onboardingErrorMessage(i18n.getFixedT('pt-BR', 'onboarding'), error)).toBe(ptBROnboarding[key]);
        expect(onboardingErrorMessage(i18n.getFixedT('en', 'onboarding'), error)).toBe(enOnboarding[key]);
    });

    it('cai no genérico para código desconhecido e para erro que não é da API', () => {
        const t: TFunction<'onboarding'> = i18n.getFixedT('pt-BR', 'onboarding');

        expect(onboardingErrorMessage(t, new ApiError(problem('x.y', 500)))).toBe(ptBROnboarding.errorGeneric);
        expect(onboardingErrorMessage(t, new Error('rede'))).toBe(ptBROnboarding.errorGeneric);
    });

    it('avisa o limite de tamanho quando a tela barra o arquivo antes de enviar', () => {
        expect(onboardingErrorMessage(i18n.getFixedT('pt-BR', 'onboarding'), new FileTooLargeError('grande.pdf'))).toBe(
            ptBROnboarding.errorFileTooLarge
        );
    });

    it('nunca expõe o detalhe técnico', () => {
        const t: TFunction<'onboarding'> = i18n.getFixedT('pt-BR', 'onboarding');

        expect(onboardingErrorMessage(t, new ApiError(problem('onboarding.sample_failed', 500)))).not.toContain('detalhe técnico');
    });

    it('reconhece o já encerrado', () => {
        expect(isAlreadyClosed(new ApiError(problem('onboarding.already_closed', 409)))).toBe(true);
        expect(isAlreadyClosed(new ApiError(problem('x', 409)))).toBe(false);
        expect(isAlreadyClosed(new Error('x'))).toBe(false);
    });
});
