import type { SupportedLocale } from '@/shared/lib/locale';
import type { LearnFeedSearch } from '../types';

type FeedKey = readonly ['study', 'feed', SupportedLocale, string, string, string];

export const studyKeys: {
    all: readonly ['study'];
    materials: (locale: SupportedLocale) => readonly ['study', 'materials', SupportedLocale];
    suggestions: (locale: SupportedLocale) => readonly ['study', 'suggestions', SupportedLocale];
    feed: (locale: SupportedLocale, search: LearnFeedSearch) => FeedKey;
} = {
    all: ['study'] as const,
    materials: (locale: SupportedLocale): readonly ['study', 'materials', SupportedLocale] =>
        [...studyKeys.all, 'materials', locale] as const,
    suggestions: (locale: SupportedLocale): readonly ['study', 'suggestions', SupportedLocale] =>
        [...studyKeys.all, 'suggestions', locale] as const,
    feed: (locale: SupportedLocale, search: LearnFeedSearch): FeedKey =>
        [...studyKeys.all, 'feed', locale, search.q ?? '', search.filter ?? '', search.holder ?? ''] as const
};
