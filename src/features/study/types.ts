import type { paths } from '@/shared/lib/api/schema';

export type StudyMaterialsResponse = paths['/study/materials']['get']['responses']['200']['content']['application/json'];
export type StudyMaterial = StudyMaterialsResponse['items'][number];
export type StudySource = StudyMaterial['source'];
export type StudyFormat = StudyMaterial['format'];
export type StudyTheme = StudyMaterial['theme'];

export type StudySuggestionsResponse = paths['/study/suggestions']['get']['responses']['200']['content']['application/json'];
export type StudySuggestion = StudySuggestionsResponse['items'][number];

export const STUDY_FORMAT = {
    page: 'page',
    pdf: 'pdf'
} as const satisfies Readonly<Record<string, StudyFormat>>;

export const EXPLAIN_LIMIT = 2;

export const ALL_THEMES = 'all';

export type ThemeFilter = StudyTheme | typeof ALL_THEMES;

export interface ThemeGroup {
    readonly theme: StudyTheme;
    readonly items: readonly StudyMaterial[];
}
