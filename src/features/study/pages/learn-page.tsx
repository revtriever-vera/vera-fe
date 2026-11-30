import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useStudyMaterials } from '../api/use-study-materials.query';
import { useStudySuggestions } from '../api/use-study-suggestions.query';
import { LearnFocus } from '../components/learn-focus';
import { LearnLibrary } from '../components/learn-library';
import { LearnSuggestions } from '../components/learn-suggestions';
import { findMaterial } from '../lib/learn-materials';
import type { StudyMaterial, StudyMaterialsResponse } from '../types';
import { PageContainer } from '@/shared/ui/page-container';

function LearnLoading(): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <Loading label={t('learn.loading')} className="flex flex-col gap-section">
            <Skeleton className="h-40 w-full" />
            <Skeleton className="h-64 w-full" />
        </Loading>
    );
}

function LearnFailure({ error, onRetry }: { readonly error: Error; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <div className="flex flex-col items-start gap-3">
            <FailureAlert error={error} title={t('learn.loadError')} />
            <Button variant="secondary" onClick={onRetry}>
                {t('learn.retry')}
            </Button>
        </div>
    );
}

function LearnContent({ items, materialId }: { readonly items: readonly StudyMaterial[]; readonly materialId?: string }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const focused: StudyMaterial | null = findMaterial(items, materialId);
    if (items.length === 0) {
        return <p className="text-sm text-content-muted">{t('learn.empty')}</p>;
    }
    return (
        <>
            {focused === null ? null : <LearnFocus key={focused.id} material={focused} />}
            <LearnSuggestions focused={focused} />
            <LearnLibrary items={items} />
        </>
    );
}

function LearnBody({ materialId }: { readonly materialId?: string }): ReactElement {
    const query: UseQueryResult<StudyMaterialsResponse> = useStudyMaterials();
    useStudySuggestions();
    if (query.data !== undefined) {
        return <LearnContent items={query.data.items} materialId={materialId} />;
    }
    if (query.error !== null) {
        return (
            <LearnFailure
                error={query.error}
                onRetry={(): void => {
                    void query.refetch();
                }}
            />
        );
    }
    return <LearnLoading />;
}

export interface LearnPageProps {
    readonly materialId?: string;
}

export function LearnPage({ materialId }: LearnPageProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <PageContainer className="gap-8">
            <header className="flex flex-col gap-1">
                <h1 className="text-2xl font-extrabold">{t('learn.title')}</h1>
                <p className="text-sm text-pretty text-content-muted">{t('learn.description')}</p>
            </header>
            <LearnBody materialId={materialId} />
            <p className="border-t border-border pt-4 text-xs leading-normal text-pretty text-content-muted">{t('learn.disclaimer')}</p>
        </PageContainer>
    );
}
