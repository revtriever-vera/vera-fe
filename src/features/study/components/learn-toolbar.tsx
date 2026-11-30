import type { ReactElement, ReactNode, RefObject } from 'react';
import { Check } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { SearchInput } from '@/shared/ui/search-input';
import { toggleFilter } from '../lib/learn-search';
import { useSearchText, type SearchText } from '../lib/use-search-text';
import { LEARN_FEED_FILTERS, type LearnFeedSearch, type LearnQuickFilter } from '../types';

const CHIP: string =
    'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-sm font-semibold transition-colors aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent-strong';

function QuickFilters({ search, onChange }: Pick<LearnToolbarProps, 'search' | 'onChange'>): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    return (
        <fieldset className="flex flex-wrap gap-2">
            <legend className="sr-only">{t('feed.filters.label')}</legend>
            {LEARN_FEED_FILTERS.map((filter: LearnQuickFilter): ReactElement => (
                <button
                    key={filter}
                    type="button"
                    aria-pressed={search.filter === filter}
                    className={cn(CHIP, 'border-border bg-surface text-content-muted hover:text-content')}
                    onClick={(): void => {
                        onChange({ filter: toggleFilter(search.filter, filter) });
                    }}
                >
                    {search.filter === filter ? <Check aria-hidden="true" className="size-3.5" /> : null}
                    {t(`feed.filters.${filter}`)}
                </button>
            ))}
        </fieldset>
    );
}

export interface LearnToolbarProps {
    readonly search: LearnFeedSearch;
    readonly onChange: (patch: LearnFeedSearch) => void;
    readonly holderFilter?: ReactNode;
    readonly inputRef: RefObject<HTMLInputElement | null>;
}

export function LearnToolbar({ search, onChange, holderFilter, inputRef }: LearnToolbarProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const typed: SearchText = useSearchText(search.q, onChange);
    return (
        <div role="search" className="flex flex-col gap-3">
            <SearchInput
                value={typed.text}
                onChange={typed.change}
                inputRef={inputRef}
                label={t('feed.search.label')}
                placeholder={t('feed.search.placeholder')}
                clear={{
                    label: t('feed.empty.clearSearch'),
                    onClear: (): void => {
                        typed.clear();
                        inputRef.current?.focus();
                    }
                }}
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
                <QuickFilters search={search} onChange={onChange} />
                {holderFilter}
            </div>
        </div>
    );
}
