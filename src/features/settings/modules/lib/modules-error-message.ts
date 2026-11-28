import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';

export type ModulesErrorKey = 'modules.lastOn' | 'modules.errors.generic';

export const MODULES_ERROR_KEYS: Readonly<Record<string, ModulesErrorKey>> = {
    'account.modules_empty': 'modules.lastOn'
};

export function modulesErrorMessage(t: TFunction<'settings'>, error: Error | null): string {
    if (!(error instanceof ApiError)) {
        return t('modules.errors.generic');
    }
    return t(MODULES_ERROR_KEYS[error.problem.type] ?? 'modules.errors.generic');
}
