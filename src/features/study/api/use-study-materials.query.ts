import { useQuery, type UseQueryResult } from '@tanstack/react-query';
import { apiClient, unwrap } from '@/shared/lib/api/client';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import type { StudyMaterialsResponse } from '../types';
import { studyKeys } from './study-keys';

export function useStudyMaterials(): UseQueryResult<StudyMaterialsResponse> {
    const locale: SupportedLocale = useLocale();
    return useQuery({
        queryKey: studyKeys.materials(locale),
        staleTime: Infinity,
        gcTime: Infinity,
        retryOnMount: false,
        queryFn: async ({ signal }): Promise<StudyMaterialsResponse> => unwrap(await apiClient.GET('/study/materials', { signal }))
    });
}
