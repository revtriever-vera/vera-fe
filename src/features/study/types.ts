import type { paths } from '@/shared/lib/api/schema';

export type StudyMaterialsResponse = paths['/study/materials']['get']['responses']['200']['content']['application/json'];
export type StudyMaterial = StudyMaterialsResponse['items'][number];
export type StudySource = StudyMaterial['source'];
export type StudyFormat = StudyMaterial['format'];

export const STUDY_FORMAT = {
    page: 'page',
    pdf: 'pdf'
} as const satisfies Readonly<Record<string, StudyFormat>>;

export const EXPLAIN_LIMIT = 2;
