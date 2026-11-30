import { http, HttpResponse, type RequestHandler } from 'msw';
import { learnFeedPage, studyMaterials } from '../../fixtures/study';

export const studyHandlers: RequestHandler[] = [
    http.get('*/study/materials', (): Response => HttpResponse.json(studyMaterials())),
    http.get('*/learn/feed', (): Response => HttpResponse.json(learnFeedPage()))
];
