import type { SupportedLocale } from '@/shared/lib/locale';

export const studyKeys: {
    all: readonly ['study'];
    materials: (locale: SupportedLocale) => readonly ['study', 'materials', SupportedLocale];
    suggestions: (locale: SupportedLocale) => readonly ['study', 'suggestions', SupportedLocale];
} = {
    all: ['study'] as const,
    materials: (locale: SupportedLocale): readonly ['study', 'materials', SupportedLocale] =>
        [...studyKeys.all, 'materials', locale] as const,
    suggestions: (locale: SupportedLocale): readonly ['study', 'suggestions', SupportedLocale] =>
        [...studyKeys.all, 'suggestions', locale] as const
};
