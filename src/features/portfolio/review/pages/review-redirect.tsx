import type { ReactElement } from 'react';
import { Navigate } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { PageHeader } from '@/shared/ui/page-header';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useMonthlyReviews } from '../api/use-monthly-reviews.query';

type ReviewsQuery = ReturnType<typeof useMonthlyReviews>;

function RedirectFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioReview', undefined> = useTranslation('portfolioReview');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('retry')}
            </Button>
        </div>
    );
}

function RedirectState({ query }: { readonly query: ReviewsQuery }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioReview', undefined> = useTranslation('portfolioReview');
    if (query.error !== null) {
        return (
            <RedirectFailure
                error={query.error}
                onRetry={(): void => {
                    void query.refetch();
                }}
            />
        );
    }
    return (
        <Loading label={t('loading')} className="flex flex-col gap-section">
            <Skeleton className="h-40 w-full" />
        </Loading>
    );
}

export function ReviewRedirect(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioReview', undefined> = useTranslation('portfolioReview');
    const query: ReviewsQuery = useMonthlyReviews();
    if (query.data !== undefined) {
        const latest: string | undefined = query.data.items[0]?.month;
        return latest === undefined ? (
            <Navigate to="/learn" replace />
        ) : (
            <Navigate to="/learn/review/$month" params={{ month: latest }} replace />
        );
    }
    return (
        <>
            <PageHeader title={t('title')} />
            <RedirectState query={query} />
        </>
    );
}
