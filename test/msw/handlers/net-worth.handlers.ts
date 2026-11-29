import { http, HttpResponse, type RequestHandler } from 'msw';
import { netWorthOverview } from '../../fixtures/net-worth';

export function netWorthHandlers(): RequestHandler[] {
    return [http.get('*/net-worth', (): Response => HttpResponse.json(netWorthOverview()))];
}
