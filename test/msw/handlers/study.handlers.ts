import { http, HttpResponse, type RequestHandler } from 'msw';
import { studyMaterials } from '../../fixtures/study';

export const studyHandlers: RequestHandler[] = [http.get('*/study/materials', (): Response => HttpResponse.json(studyMaterials()))];
