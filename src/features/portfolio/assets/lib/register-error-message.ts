import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';

type RegisterErrorKey = 'register.errors.forbidden' | 'register.errors.tooMany' | 'register.errors.invalid' | 'register.errors.failed';

const ERROR_KEYS: Readonly<Record<string, RegisterErrorKey>> = {
    'members.forbidden_role': 'register.errors.forbidden',
    'core.too_many_attempts': 'register.errors.tooMany',
    validation_failed: 'register.errors.invalid'
};

const TOO_MANY_STATUS: number = 429;

function keyOf(error: ApiError): RegisterErrorKey {
    const known: RegisterErrorKey | undefined = ERROR_KEYS[error.problem.type];
    if (known !== undefined) {
        return known;
    }
    return error.status === TOO_MANY_STATUS ? 'register.errors.tooMany' : 'register.errors.failed';
}

export function registerErrorMessage(t: TFunction<'portfolioAssets'>, error: Error): string {
    return t(error instanceof ApiError ? keyOf(error) : 'register.errors.failed');
}
