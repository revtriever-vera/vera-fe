import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';

type ContributionErrorKey = 'projection.errorInvalid' | 'projection.errorForbidden' | 'projection.errorGeneric';

const FORBIDDEN: number = 403;

const ERROR_KEYS: Readonly<Record<string, ContributionErrorKey>> = {
    'sustain.invalid_contribution': 'projection.errorInvalid'
};

export function contributionErrorMessage(t: TFunction<'sustain'>, error: Error, max: string): string {
    if (!(error instanceof ApiError)) {
        return t('projection.errorGeneric');
    }
    if (error.status === FORBIDDEN) {
        return t('projection.errorForbidden');
    }
    return t(ERROR_KEYS[error.problem.type] ?? 'projection.errorGeneric', { max });
}
