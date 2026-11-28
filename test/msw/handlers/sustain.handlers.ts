import { http, HttpResponse, type RequestHandler } from 'msw';
import { unsupportedSustain } from '../../fixtures/sustain';

export function sustainHandlers(): RequestHandler[] {
    return [http.get('*/sustain', (): Response => HttpResponse.json(unsupportedSustain()))];
}
