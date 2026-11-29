import { useId, useMemo, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { groupByTheme, visibleGroups } from '../lib/library-themes';
import { useThemeFilter, type ThemeFilterState } from '../lib/use-theme-filter';
import type { StudyMaterial, ThemeGroup } from '../types';
import { LearnMaterial } from './learn-material';
import { ThemeFilter } from './theme-filter';

function ThemeSection({ group }: { readonly group: ThemeGroup }): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const headingId: string = useId();
    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-4">
            <h3 id={headingId} className="text-base font-bold text-content">
                {t(`themes.${group.theme}`)}
            </h3>
            <ul className="m-0 grid list-none grid-cols-1 gap-x-10 gap-y-6 p-0 lg:grid-cols-2">
                {group.items.map((material: StudyMaterial): ReactElement => (
                    <li key={material.id} className="min-w-0">
                        <LearnMaterial material={material} point="learn_library" titleAs="h4" />
                    </li>
                ))}
            </ul>
        </section>
    );
}

export interface LearnLibraryProps {
    readonly items: readonly StudyMaterial[];
}

export function LearnLibrary({ items }: LearnLibraryProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const headingId: string = useId();
    const groups: readonly ThemeGroup[] = useMemo((): readonly ThemeGroup[] => groupByTheme(items), [items]);
    const { filter, choose }: ThemeFilterState = useThemeFilter(groups);
    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-6">
            <div className="flex flex-wrap items-end justify-between gap-3">
                <h2 id={headingId} className="text-lg font-bold">
                    {t('learn.libraryTitle')}
                </h2>
                <ThemeFilter groups={groups} value={filter} onChange={choose} />
            </div>
            <div className="flex flex-col gap-10">
                {visibleGroups(groups, filter).map((group: ThemeGroup): ReactElement => (
                    <ThemeSection key={group.theme} group={group} />
                ))}
            </div>
        </section>
    );
}
