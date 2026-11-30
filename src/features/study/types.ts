import type { paths } from '@/shared/lib/api/schema';

export type StudyMaterialsResponse = paths['/study/materials']['get']['responses']['200']['content']['application/json'];
export type StudyMaterial = StudyMaterialsResponse['items'][number];
export type StudySource = StudyMaterial['source'];
export type StudyFormat = StudyMaterial['format'];
export type StudyTheme = StudyMaterial['theme'];

export const STUDY_FORMAT = {
    page: 'page',
    pdf: 'pdf'
} as const satisfies Readonly<Record<string, StudyFormat>>;

export const EXPLAIN_LIMIT = 2;

export type LearnFeedOperation = paths['/learn/feed']['get'];
export type LearnFeedResponse = LearnFeedOperation['responses']['200']['content']['application/json'];
export type LearnFeedItem = LearnFeedResponse['items'][number];
export type LearnFeedDocument = Extract<LearnFeedItem, { type: 'document' }>;
export type LearnFeedReview = Extract<LearnFeedItem, { type: 'review' }>;
export type LearnFeedStudy = Extract<LearnFeedItem, { type: 'study' }>;
export type LearnFeedKind = NonNullable<LearnFeedDocument['kind']>;
export type LearnFeedFilter = NonNullable<NonNullable<LearnFeedOperation['parameters']['query']>['filter']>;

export const LEARN_FEED_FILTERS = ['assets', 'study'] as const satisfies readonly LearnFeedFilter[];

export type LearnQuickFilter = (typeof LEARN_FEED_FILTERS)[number];

export interface LearnFeedSearch {
    readonly q?: string;
    readonly filter?: LearnQuickFilter;
    readonly holder?: string;
}

export const LEARN_FEED_PAGE_SIZE = 20;
export const LEARN_SEARCH_MIN = 2;
export const LEARN_SEARCH_MAX = 80;
