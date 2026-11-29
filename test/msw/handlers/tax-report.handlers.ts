import { http, HttpResponse, type RequestHandler } from 'msw';
import { emptyTaxReport } from '../../fixtures/tax-report';

export function taxReportHandlers(): RequestHandler[] {
    return [http.get('*/tax-report', (): Response => HttpResponse.json(emptyTaxReport()))];
}
