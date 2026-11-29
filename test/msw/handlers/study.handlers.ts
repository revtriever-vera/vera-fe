import { http, HttpResponse, type RequestHandler } from 'msw';
import { studyMaterials, studySuggestions } from '../../fixtures/study';

export const studyHandlers: RequestHandler[] = [
    http.get('*/study/materials', (): Response => HttpResponse.json(studyMaterials())),
    http.get('*/study/suggestions', (): Response => HttpResponse.json(studySuggestions()))
];
