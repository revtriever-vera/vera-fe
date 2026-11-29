import { http, HttpResponse, type RequestHandler } from 'msw';
import { unsupportedSustain } from '../../fixtures/sustain';

export function sustainHandlers(): RequestHandler[] {
    return [
        http.get('*/sustain', (): Response => HttpResponse.json(unsupportedSustain())),
        http.patch('*/sustain/settings', async ({ request }): Promise<Response> => HttpResponse.json(await request.json()))
    ];
}
