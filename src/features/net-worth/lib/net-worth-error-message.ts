import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';

export type NetWorthErrorKey =
    | 'form.errors.generic'
    | 'form.errors.validationFailed'
    | 'form.errors.valueNotPositive'
    | 'form.errors.dateFuture'
    | 'form.errors.limitReached'
    | 'form.errors.itemNotFound'
    | 'form.errors.invalidHolder'
    | 'form.errors.installmentsNotAllowed'
    | 'form.errors.seriesNotFound'
    | 'form.errors.seriesEnded'
    | 'form.errors.seriesAlreadyLinked';

const SERIES_NOT_LINKABLE: string = 'net_worth.series_not_linkable';

export const NET_WORTH_ERROR_KEYS: Readonly<Record<string, NetWorthErrorKey>> = {
    validation_failed: 'form.errors.validationFailed',
    'net_worth.value_not_positive': 'form.errors.valueNotPositive',
    'net_worth.date_in_future': 'form.errors.dateFuture',
    'net_worth.limit_reached': 'form.errors.limitReached',
    'net_worth.item_not_found': 'form.errors.itemNotFound',
    'members.invalid_holder': 'form.errors.invalidHolder',
    'net_worth.installments_not_allowed': 'form.errors.installmentsNotAllowed',
    [SERIES_NOT_LINKABLE]: 'form.errors.seriesNotFound'
};

export const SERIES_REASON_KEYS: Readonly<Record<string, NetWorthErrorKey>> = {
    not_found: 'form.errors.seriesNotFound',
    dismissed: 'form.errors.seriesEnded',
    stopped: 'form.errors.seriesEnded',
    already_linked: 'form.errors.seriesAlreadyLinked'
};

function keyOf(error: ApiError): NetWorthErrorKey | undefined {
    const reason: unknown = error.problem.meta?.['reason'];
    const byReason: NetWorthErrorKey | undefined =
        error.problem.type === SERIES_NOT_LINKABLE && typeof reason === 'string' ? SERIES_REASON_KEYS[reason] : undefined;
    return byReason ?? NET_WORTH_ERROR_KEYS[error.problem.type];
}

export function netWorthErrorMessage(t: TFunction<'netWorth'>, error: Error | null): string {
    const key: NetWorthErrorKey | undefined = error instanceof ApiError ? keyOf(error) : undefined;
    return t(key ?? 'form.errors.generic');
}
