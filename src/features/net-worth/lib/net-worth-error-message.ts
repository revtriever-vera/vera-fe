import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';

export type NetWorthErrorKey =
    | 'form.errors.generic'
    | 'form.errors.validationFailed'
    | 'form.errors.valueNotPositive'
    | 'form.errors.dateFuture'
    | 'form.errors.limitReached'
    | 'form.errors.itemNotFound'
    | 'form.errors.invalidHolder';

export const NET_WORTH_ERROR_KEYS: Readonly<Record<string, NetWorthErrorKey>> = {
    validation_failed: 'form.errors.validationFailed',
    'net_worth.value_not_positive': 'form.errors.valueNotPositive',
    'net_worth.date_in_future': 'form.errors.dateFuture',
    'net_worth.limit_reached': 'form.errors.limitReached',
    'net_worth.item_not_found': 'form.errors.itemNotFound',
    'members.invalid_holder': 'form.errors.invalidHolder'
};

export function netWorthErrorMessage(t: TFunction<'netWorth'>, error: Error | null): string {
    const key: NetWorthErrorKey | undefined = error instanceof ApiError ? NET_WORTH_ERROR_KEYS[error.problem.type] : undefined;
    return t(key ?? 'form.errors.generic');
}
