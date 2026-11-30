import type { ReactElement, ReactNode } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';
import { useStudyMaterials } from '../api/use-study-materials.query';
import { LearnFeed } from '../components/learn-feed';
import { LearnFocus } from '../components/learn-focus';
import { findMaterial } from '../lib/learn-materials';
import type { LearnFeedSearch, StudyMaterial, StudyMaterialsResponse } from '../types';

function FocusedMaterial({ materialId }: { readonly materialId: string }): ReactElement | null {
    const query: UseQueryResult<StudyMaterialsResponse> = useStudyMaterials();
    const focused: StudyMaterial | null = findMaterial(query.data?.items ?? [], materialId);
    return focused === null ? null : <LearnFocus key={focused.id} material={focused} />;
}

function LearnNotes(): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <div className="flex flex-col gap-1 border-t border-border pt-4 text-xs leading-normal text-pretty text-content-muted">
            <p>{t('feed.aiNotice')}</p>
            <p>{t('learn.disclaimer')}</p>
        </div>
    );
}

export interface LearnPageProps {
    readonly materialId?: string;
    readonly search?: LearnFeedSearch;
    readonly toolbar?: ReactNode;
    readonly onClearSearch?: () => void;
}

export function LearnPage({ materialId, search = {}, toolbar, onClearSearch }: LearnPageProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <PageContainer className="max-w-3xl gap-6">
            <PageHeader title={t('learn.title')} />
            <p className="text-sm text-pretty text-content-muted">{t('learn.description')}</p>
            {materialId === undefined ? null : <FocusedMaterial materialId={materialId} />}
            {toolbar}
            <LearnFeed search={search} onClearSearch={onClearSearch} />
            <LearnNotes />
        </PageContainer>
    );
}
