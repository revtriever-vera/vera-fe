import { useId, type ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { InfoHint } from '@/shared/ui/info-hint';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useStudySuggestions } from '../api/use-study-suggestions.query';
import { suggestionsWithout } from '../lib/learn-materials';
import type { StudyMaterial, StudySuggestion, StudySuggestionsResponse } from '../types';
import { LearnMaterial } from './learn-material';

function SuggestionsFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <p className="text-sm text-content-muted">{t('learn.suggestionsError')}</p>
            <Button variant="secondary" size="sm" onClick={onRetry}>
                {t('learn.retry')}
            </Button>
        </div>
    );
}

function SuggestionList({ items }: { readonly items: readonly StudySuggestion[] }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const headingId: string = useId();
    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-3">
            <div className="flex items-center gap-1.5">
                <h2 id={headingId} className="text-lg font-bold">
                    {t('learn.suggestionsTitle')}
                </h2>
                <InfoHint title={t('learn.suggestionsTitle')} text={t('learn.suggestionsInfo')} />
            </div>
            <ol className="m-0 flex list-none flex-col divide-y divide-border rounded-card border border-border bg-surface p-0 shadow-card">
                {items.map((suggestion: StudySuggestion): ReactElement => (
                    <li key={suggestion.material.id} className="flex flex-col gap-2 p-4 sm:p-5">
                        <p className="text-sm font-semibold text-pretty text-accent-strong">{suggestion.reason}</p>
                        <LearnMaterial material={suggestion.material} point="learn_suggestion" titleAs="h3" />
                    </li>
                ))}
            </ol>
        </section>
    );
}

export interface LearnSuggestionsProps {
    readonly focused: StudyMaterial | null;
}

export function LearnSuggestions({ focused }: LearnSuggestionsProps): ReactElement | null {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const query: UseQueryResult<StudySuggestionsResponse> = useStudySuggestions();
    if (query.data !== undefined) {
        const items: readonly StudySuggestion[] = suggestionsWithout(query.data.items, focused);
        return items.length === 0 ? null : <SuggestionList items={items} />;
    }
    if (query.error !== null) {
        return (
            <SuggestionsFailure
                onRetry={(): void => {
                    void query.refetch();
                }}
            />
        );
    }
    return (
        <Loading label={t('learn.loading')}>
            <Skeleton className="h-40 w-full" />
        </Loading>
    );
}
