import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { SelectMenu, type SelectChoice } from '@/shared/ui/select-menu';
import { availableFilter } from '../lib/library-themes';
import { ALL_THEMES, type ThemeFilter as ThemeFilterValue, type ThemeGroup } from '../types';

export interface ThemeFilterProps {
    readonly groups: readonly ThemeGroup[];
    readonly value: ThemeFilterValue;
    readonly onChange: (next: ThemeFilterValue) => void;
}

export function ThemeFilter({ groups, value, onChange }: ThemeFilterProps): ReactElement {
    const { t }: UseTranslationResponse<'study', undefined> = useTranslation('study');
    const labelId: string = useId();
    const choices: readonly SelectChoice[] = [
        { value: ALL_THEMES, label: t('learn.allThemes'), warning: null },
        ...groups.map((group: ThemeGroup): SelectChoice => ({ value: group.theme, label: t(`themes.${group.theme}`), warning: null }))
    ];
    return (
        <div className="flex w-full flex-col gap-1 sm:w-64">
            <span id={labelId} className="text-xs font-semibold text-content-muted">
                {t('learn.themeLabel')}
            </span>
            <SelectMenu
                value={value}
                choices={choices}
                placeholder={t('learn.allThemes')}
                ariaLabelledBy={labelId}
                onChange={(next: string): void => {
                    onChange(availableFilter(groups, next));
                }}
            />
        </div>
    );
}
