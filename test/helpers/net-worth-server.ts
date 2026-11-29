import { http, HttpResponse } from 'msw';
import type { NetWorthItem, NetWorthKind } from '@/features/net-worth/types';
import { itemDetail, NET_WORTH_AS_OF, netWorthItem, overviewWith } from '../fixtures/net-worth';
import { server } from '../msw/server';

export interface NetWorthRequest {
    readonly method: string;
    readonly path: string;
    readonly body: unknown;
}

export interface FakeNetWorth {
    readonly requests: NetWorthRequest[];
}

const DEBT_KINDS: ReadonlySet<NetWorthKind> = new Set<NetWorthKind>([
    'mortgage',
    'vehicle_loan',
    'personal_loan',
    'card_installments',
    'other_debt'
]);

interface CreateBody {
    readonly kind: NetWorthKind;
    readonly valueMinor: number;
    readonly name?: string | null;
}

function created(body: CreateBody, index: number): NetWorthItem {
    return netWorthItem({
        id: `00000000-0000-4000-8000-0000000001${String(index).padStart(2, '0')}`,
        kind: body.kind,
        side: DEBT_KINDS.has(body.kind) ? 'debt' : 'asset',
        name: body.name ?? null,
        valueMinor: body.valueMinor,
        nativeValueMinor: body.valueMinor,
        valueDate: NET_WORTH_AS_OF
    });
}

function patchItem(items: NetWorthItem[], id: string, change: Partial<NetWorthItem>): NetWorthItem {
    const index: number = items.findIndex((item: NetWorthItem): boolean => item.id === id);
    const next: NetWorthItem = { ...(items[index] as NetWorthItem), ...change };
    items.splice(index, 1, next);
    return next;
}

export function fakeNetWorth(initial: readonly NetWorthItem[], investmentsMinor: number = 4000000): FakeNetWorth {
    const items: NetWorthItem[] = [...initial];
    const requests: NetWorthRequest[] = [];
    const log = async (request: Request): Promise<unknown> => {
        const body: unknown = request.method === 'GET' || request.method === 'DELETE' ? null : await request.json();
        requests.push({ method: request.method, path: new URL(request.url).pathname, body });
        return body;
    };
    server.use(
        http.get('*/net-worth', (): Response => HttpResponse.json(overviewWith(items, investmentsMinor))),
        http.post('*/net-worth/items', async ({ request }): Promise<Response> => {
            const item: NetWorthItem = created((await log(request)) as CreateBody, items.length);
            items.push(item);
            return HttpResponse.json(itemDetail(item), { status: 201 });
        }),
        http.post('*/net-worth/items/:id/values', async ({ request, params }): Promise<Response> => {
            const body: { valueMinor: number } = (await log(request)) as { valueMinor: number };
            const change: Partial<NetWorthItem> = {
                valueMinor: body.valueMinor,
                nativeValueMinor: body.valueMinor,
                valueDate: NET_WORTH_AS_OF,
                stale: false
            };
            return HttpResponse.json(itemDetail(patchItem(items, String(params['id']), change)), { status: 201 });
        }),
        http.patch('*/net-worth/items/:id', async ({ request, params }): Promise<Response> => {
            const body: Partial<NetWorthItem> = (await log(request)) as Partial<NetWorthItem>;
            return HttpResponse.json(itemDetail(patchItem(items, String(params['id']), { ...body, stale: false })));
        }),
        http.delete('*/net-worth/items/:id', async ({ request, params }): Promise<Response> => {
            await log(request);
            items.splice(
                items.findIndex((item: NetWorthItem): boolean => item.id === params['id']),
                1
            );
            return new HttpResponse(null, { status: 204 });
        })
    );
    return { requests };
}
