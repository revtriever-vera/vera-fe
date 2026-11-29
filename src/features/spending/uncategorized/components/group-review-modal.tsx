import type { ReactElement, RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Navigate, useNavigate, type UseNavigateResult } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { ApiError } from '@/shared/lib/api/api-error';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Modal } from '@/shared/ui/modal';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import type { UncategorizedGroup, UncategorizedGroups } from '../../types';
import { useUncategorizedGroups } from '../api/use-uncategorized-groups.query';
import { isMissingRoute, pendingGroups } from '../lib/group-review';
import { useFocusOnMount } from '../lib/use-focus-on-mount';
import { useGroupReview, type GroupReview } from '../lib/use-group-review';
import { GroupCard } from './group-card';
import { ReviewOutcomeNote } from './review-outcome';

export interface GroupReviewModalProps {
    readonly month: string;
    readonly onClose: () => void;
}

function ReviewLoading(): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <Loading label={t('uncategorized.review.loading')} className="flex flex-col gap-3">
            <Skeleton className="h-6 w-2/3" />
            <Skeleton className="h-24 w-full" />
        </Loading>
    );
}

function ReviewFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('uncategorized.review.loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('uncategorized.review.retry')}
            </Button>
        </div>
    );
}

function ReviewDone({ month, onClose }: GroupReviewModalProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const navigate: UseNavigateResult<string> = useNavigate();
    const focus: RefObject<HTMLDivElement | null> = useFocusOnMount<HTMLDivElement>('button');
    return (
        <div ref={focus} className="flex flex-col items-start gap-2">
            <p className="text-base font-bold">{t('uncategorized.review.doneTitle')}</p>
            <p className="text-sm text-content-muted">{t('uncategorized.review.doneDetail')}</p>
            <Button
                className="mt-2"
                onClick={(): void => {
                    onClose();
                    void navigate({ to: '/spending', search: { month } });
                }}
            >
                {t('uncategorized.review.seeSummary')}
            </Button>
        </div>
    );
}

function ReviewSkipped({ count, onReview }: { readonly count: number; readonly onReview: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const focus: RefObject<HTMLDivElement | null> = useFocusOnMount<HTMLDivElement>('button');
    return (
        <div ref={focus} className="flex flex-col items-start gap-3">
            <p className="text-sm text-content">{t('uncategorized.review.skippedTitle', { count })}</p>
            <Button variant="secondary" onClick={onReview}>
                {t('uncategorized.review.reviewSkipped')}
            </Button>
        </div>
    );
}

interface ReviewBodyProps extends GroupReviewModalProps {
    readonly data: UncategorizedGroups;
    readonly review: GroupReview;
}

function ReviewBody({ data, review, month, onClose }: ReviewBodyProps): ReactElement {
    if (data.groups.length === 0) {
        return <ReviewDone month={month} onClose={onClose} />;
    }
    const queue: readonly UncategorizedGroup[] = pendingGroups(data.groups, review.skipped);
    const current: UncategorizedGroup | undefined = queue[0];
    if (current === undefined) {
        return <ReviewSkipped count={data.groups.length} onReview={review.reviewSkipped} />;
    }
    return (
        <GroupCard
            group={current}
            pending={review.pending}
            onPick={(categoryId: string): void => {
                review.apply(current, categoryId);
            }}
            onSkip={(): void => {
                review.skip(current);
            }}
        />
    );
}

function ReviewContent({
    groups,
    review,
    month,
    onClose
}: GroupReviewModalProps & {
    readonly groups: UseQueryResult<UncategorizedGroups, ApiError>;
    readonly review: GroupReview;
}): ReactElement {
    if (groups.data !== undefined) {
        return <ReviewBody data={groups.data} review={review} month={month} onClose={onClose} />;
    }
    if (groups.error !== null) {
        return (
            <ReviewFailure
                error={groups.error}
                onRetry={(): void => {
                    void groups.refetch();
                }}
            />
        );
    }
    return <ReviewLoading />;
}

export function GroupReviewModal({ month, onClose }: GroupReviewModalProps): ReactElement {
    const { t }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const groups: UseQueryResult<UncategorizedGroups, ApiError> = useUncategorizedGroups(month);
    const review: GroupReview = useGroupReview();
    if (isMissingRoute(groups.error)) {
        return <Navigate to="/spending/transactions" search={{ month, uncategorized: true }} />;
    }
    const remaining: number = groups.data?.count ?? 0;
    return (
        <Modal
            title={t('uncategorized.review.title')}
            description={remaining > 0 ? t('uncategorized.review.remaining', { count: remaining }) : undefined}
            onClose={onClose}
            footer={
                <Button variant="secondary" onClick={onClose}>
                    {t('uncategorized.review.close')}
                </Button>
            }
        >
            <div className="flex flex-col gap-3">
                <ReviewOutcomeNote outcome={review.outcome} pending={review.pending} onUndo={review.undo} />
                <ReviewContent groups={groups} review={review} month={month} onClose={onClose} />
            </div>
        </Modal>
    );
}
