import { http, HttpResponse, type RequestHandler } from 'msw';
import { netWorthHistory, netWorthOverview } from '../../fixtures/net-worth';

export function netWorthHandlers(): RequestHandler[] {
    return [
        http.get('*/net-worth', (): Response => HttpResponse.json(netWorthOverview())),
        http.get('*/net-worth/history', (): Response => HttpResponse.json(netWorthHistory()))
    ];
}
