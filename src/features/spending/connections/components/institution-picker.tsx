import { useEffect, useMemo, useRef, useState, type ReactElement, type RefObject } from 'react';
import { CircleOff, TriangleAlert } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { UseQueryResult } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/api/api-error';
import { Alert } from '@/shared/ui/alert';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { SearchInput } from '@/shared/ui/search-input';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import { INSTITUTION_AVAILABILITY, type InstitutionView, type InstitutionsResponse } from '../types';
import { filterInstitutions } from '../lib/institution-match';

export interface InstitutionPickerProps {
    readonly query: UseQueryResult<InstitutionsResponse>;
    readonly onSelect: (institution: InstitutionView) => void;
}

const PROVIDER_DISABLED: string = 'connections.provider_disabled';

function PickerLoading(): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    return (
        <Loading label={t('connect.loadingBanks')} className="flex flex-col gap-2">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
        </Loading>
    );
}

function PickerError({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    if (error instanceof ApiError && error.problem.type === PROVIDER_DISABLED) {
        return <Alert tone="caution" title={t('connect.providerDisabledTitle')} detail={t('connect.providerDisabledDetail')} />;
    }
    return (
        <div className="flex flex-col items-start gap-3">
            <Alert tone="critical" title={t('connect.loadBanksError')} detail={spendingErrorMessage(ts, error)} />
            <Button type="button" variant="secondary" size="sm" onClick={onRetry}>
                {t('page.retry')}
            </Button>
        </div>
    );
}

function AvailabilityBadge({ availability }: { readonly availability: InstitutionView['availability'] }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (availability === INSTITUTION_AVAILABILITY.unstable) {
        return (
            <Badge tone="caution">
                <TriangleAlert className="size-3" aria-hidden="true" />
                {t('connect.availability.unstable')}
            </Badge>
        );
    }
    if (availability === INSTITUTION_AVAILABILITY.offline) {
        return (
            <Badge tone="neutral">
                <CircleOff className="size-3" aria-hidden="true" />
                {t('connect.availability.offline')}
            </Badge>
        );
    }
    return null;
}

function InstitutionRow({
    institution,
    onSelect
}: {
    readonly institution: InstitutionView;
    readonly onSelect: (institution: InstitutionView) => void;
}): ReactElement {
    const offline: boolean = institution.availability === INSTITUTION_AVAILABILITY.offline;
    return (
        <li>
            <button
                type="button"
                disabled={offline}
                onClick={(): void => {
                    onSelect(institution);
                }}
                className="flex min-h-12 w-full items-center justify-between gap-3 rounded-control border border-border bg-surface px-3 py-2 text-start transition-colors hover:border-accent hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent disabled:cursor-not-allowed disabled:opacity-60 disabled:hover:border-border disabled:hover:bg-surface"
            >
                <span className="flex min-w-0 items-center gap-3">
                    <InstitutionAvatar name={institution.name} logoUrl={institution.logoUrl} size="md" />
                    <span className="break-words text-sm font-medium text-content">{institution.name}</span>
                </span>
                <AvailabilityBadge availability={institution.availability} />
            </button>
        </li>
    );
}

function FilteredList({
    institutions,
    search,
    onClearSearch,
    onSelect
}: {
    readonly institutions: readonly InstitutionView[];
    readonly search: string;
    readonly onClearSearch: () => void;
    readonly onSelect: (institution: InstitutionView) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (institutions.length === 0 && search.trim() !== '') {
        return (
            <div className="flex flex-col items-start gap-2 rounded-card border border-border bg-surface-muted p-4 text-sm text-content-muted">
                <p className="m-0">{t('connect.emptySearch', { query: search.trim() })}</p>
                <Button type="button" variant="secondary" size="sm" onClick={onClearSearch}>
                    {t('connect.clearSearch')}
                </Button>
            </div>
        );
    }
    if (institutions.length === 0) {
        return <p className="m-0 py-4 text-sm text-content-muted">{t('connect.emptyList')}</p>;
    }
    return (
        <ul
            aria-label={t('connect.banksListLabel')}
            className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain pr-1 sm:max-h-80"
        >
            {institutions.map((institution: InstitutionView): ReactElement => (
                <InstitutionRow key={institution.id} institution={institution} onSelect={onSelect} />
            ))}
        </ul>
    );
}

function PickerSearch({
    institutions,
    onSelect
}: {
    readonly institutions: readonly InstitutionView[];
    readonly onSelect: (institution: InstitutionView) => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const searchRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    const [search, setSearch] = useState<string>('');
    const filtered: readonly InstitutionView[] = useMemo(
        (): readonly InstitutionView[] => filterInstitutions(institutions, search),
        [institutions, search]
    );
    useEffect((): void => {
        searchRef.current?.focus();
    }, []);
    const clearSearch = (): void => {
        setSearch('');
    };
    return (
        <div className="flex h-full min-h-0 flex-col gap-3">
            <SearchInput
                inputRef={searchRef}
                className="shrink-0 [&_input]:text-base sm:[&_input]:text-sm"
                value={search}
                onChange={setSearch}
                placeholder={t('connect.searchPlaceholder')}
                label={t('connect.searchLabel')}
                clear={{ label: t('connect.clearSearch'), onClear: clearSearch }}
            />
            <div role="status" aria-live="polite" className="sr-only">
                {search.trim() === '' ? '' : t('connect.resultsCount', { count: filtered.length })}
            </div>
            <FilteredList institutions={filtered} search={search} onClearSearch={clearSearch} onSelect={onSelect} />
        </div>
    );
}

export function InstitutionPicker({ query, onSelect }: InstitutionPickerProps): ReactElement {
    if (query.isPending) {
        return <PickerLoading />;
    }
    if (query.isError) {
        return (
            <PickerError
                error={query.error}
                onRetry={(): void => {
                    void query.refetch();
                }}
            />
        );
    }
    return <PickerSearch institutions={query.data.institutions} onSelect={onSelect} />;
}
