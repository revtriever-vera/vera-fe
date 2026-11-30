import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { BookOpen, FileText } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button, buttonVariants } from '@/shared/ui/button';
import { EmptyState } from '@/shared/ui/empty-state';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton, SkeletonText } from '@/shared/ui/skeleton';
import type { LearnFeedSearch } from '../types';

const SKELETON_CARDS: readonly number[] = [0, 1, 2];

export function LearnFeedLoading(): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <Loading label={t('feed.loading')} className="flex flex-col gap-4">
            {SKELETON_CARDS.map((card: number): ReactElement => (
                <div key={card} className="surface-card flex flex-col overflow-hidden sm:flex-row sm:gap-4 sm:p-4">
                    <Skeleton className="aspect-video w-full rounded-none sm:w-52 sm:rounded-control" />
                    <div className="flex flex-1 flex-col gap-3 p-4 sm:p-0">
                        <Skeleton className="h-3 w-32" />
                        <Skeleton className="h-4 w-3/4" />
                        <SkeletonText lines={2} />
                    </div>
                </div>
            ))}
        </Loading>
    );
}

export function LearnFeedFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('feed.loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('learn.retry')}
            </Button>
        </div>
    );
}

function AssetsEmpty(): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <EmptyState
            icon={<FileText className="size-6" />}
            title={t('feed.empty.assetsTitle')}
            description={t('feed.empty.assetsDescription')}
            action={
                <Link to="/portfolio/assets" search={{ add: true }} className={buttonVariants({ variant: 'secondary' })}>
                    {t('feed.empty.addAssets')}
                </Link>
            }
        />
    );
}

export interface LearnFeedEmptyProps {
    readonly search: LearnFeedSearch;
    readonly onClearSearch?: () => void;
}

export function LearnFeedEmpty({ search, onClearSearch }: LearnFeedEmptyProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    if (search.q !== undefined) {
        return (
            <EmptyState
                title={t('feed.empty.searchTitle', { q: search.q })}
                description={t('feed.empty.searchDescription')}
                action={
                    onClearSearch === undefined ? undefined : (
                        <Button variant="secondary" onClick={onClearSearch}>
                            {t('feed.empty.clearSearch')}
                        </Button>
                    )
                }
            />
        );
    }
    if (search.filter === 'study') {
        return <EmptyState icon={<BookOpen className="size-6" />} title={t('feed.empty.studyTitle')} description={t('learn.empty')} />;
    }
    return <AssetsEmpty />;
}
