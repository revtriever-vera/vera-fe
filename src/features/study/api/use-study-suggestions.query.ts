import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { StudySuggestionsResponse } from '../types';
import { studyKeys } from './study-keys';

export function useStudySuggestions(): UseQueryResult<StudySuggestionsResponse> {
    const locale: SupportedLocale = useLocale();
    return useQuery({
        queryKey: studyKeys.suggestions(locale),
        queryFn: async ({ signal }): Promise<StudySuggestionsResponse> => unwrap(await apiClient.GET('/study/suggestions', { signal }))
    });
}
