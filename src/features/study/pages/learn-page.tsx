import { useRef, type ReactElement, type ReactNode, type RefObject } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { PageContainer } from '@/shared/ui/page-container';
import { PageHeader } from '@/shared/ui/page-header';
import { useStudyMaterials } from '../api/use-study-materials.query';
import { LearnFeed } from '../components/learn-feed';
import { LearnFocus } from '../components/learn-focus';
import { LearnToolbar } from '../components/learn-toolbar';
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
    readonly onSearchChange?: (patch: LearnFeedSearch) => void;
    readonly holderFilter?: ReactNode;
}

export function LearnPage({ materialId, search = {}, onSearchChange, holderFilter }: LearnPageProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const inputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement>(null);
    const onClearSearch: (() => void) | undefined =
        onSearchChange === undefined
            ? undefined
            : (): void => {
                  onSearchChange({ q: undefined });
                  inputRef.current?.focus();
              };
    return (
        <PageContainer className="max-w-3xl gap-6">
            <PageHeader title={t('learn.title')} />
            <p className="text-sm text-pretty text-content-muted">{t('learn.description')}</p>
            {materialId === undefined ? null : <FocusedMaterial materialId={materialId} />}
            {onSearchChange === undefined ? null : (
                <LearnToolbar search={search} onChange={onSearchChange} holderFilter={holderFilter} inputRef={inputRef} />
            )}
            <LearnFeed search={search} onClearSearch={onClearSearch} />
            <LearnNotes />
        </PageContainer>
    );
}
