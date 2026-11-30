import { http, HttpResponse } from 'msw';
import type { CatalogAsset, Quote } from '@/features/portfolio/assets/types';
import { issuerItem, positionView, titleView } from '../fixtures/assets';
import { sampleSuggestion } from '../fixtures/contribution';
import { defaultClasses, portfolioSettings, sampleHoldings, sampleOverview } from '../fixtures/portfolio';
import { server } from '../msw/server';

export interface ContributeRequest {
    readonly method: string;
    readonly path: string;
    readonly body: unknown;
}

export interface ContributeModalApiOptions {
    readonly catalog?: readonly CatalogAsset[];
    readonly quotes?: readonly Quote[];
}

export interface ContributeModalApi {
    readonly writes: ContributeRequest[];
    readonly catalogQueries: string[];
}

async function recorded(request: Request, writes: ContributeRequest[]): Promise<void> {
    writes.push({ method: request.method, path: new URL(request.url).pathname, body: await request.json() });
}

export function installContributeModalApi(options: ContributeModalApiOptions = {}): ContributeModalApi {
    const writes: ContributeRequest[] = [];
    const catalogQueries: string[] = [];
    server.use(
        http.get('*/portfolio/overview', () => HttpResponse.json(sampleOverview())),
        http.get('*/portfolio/holdings', () => HttpResponse.json(sampleHoldings())),
        http.get('*/allocation/classes', () => HttpResponse.json(defaultClasses())),
        http.get('*/allocation/settings', () => HttpResponse.json(portfolioSettings())),
        http.post('*/portfolio/contributions/suggest', () => HttpResponse.json(sampleSuggestion())),
        http.get('*/catalog/assets', ({ request }) => {
            catalogQueries.push(new URL(request.url).search);
            return HttpResponse.json({ data: options.catalog ?? [] });
        }),
        http.get('*/market-data/quotes', () => HttpResponse.json({ quotes: options.quotes ?? [], pendingAssetIds: [] })),
        http.get('*/issuers', () => HttpResponse.json({ items: [issuerItem()] })),
        http.patch('*/positions/:id', async ({ request }) => {
            await recorded(request, writes);
            return HttpResponse.json(positionView());
        }),
        http.post('*/positions', async ({ request }) => {
            await recorded(request, writes);
            return HttpResponse.json(positionView(), { status: 201 });
        }),
        http.post('*/fixed-income/titles', async ({ request }) => {
            await recorded(request, writes);
            return HttpResponse.json(titleView(), { status: 201 });
        })
    );
    return { writes, catalogQueries };
}
