import { http, HttpResponse } from 'msw';
import type { ConnectionView } from '@/features/spending/types';
import type { InstitutionView, StartConnectionBody } from '@/features/spending/connections/types';
import { NUBANK_LOGO_URL, accountId, canonicalInstitutions, connectionView, notConfiguredCredentials } from '../fixtures/spending';
import { server } from '../msw/server';
import { problemBody } from './rules-api';

export const VALID_CPF: string = '529.982.247-25';
export const VALID_CPF_DIGITS: string = '52998224725';

const SYNC_ERRORS: Readonly<Record<number, string>> = {
    409: 'connections.sync_in_progress',
    422: 'connections.item_not_found',
    503: 'connections.sync_unavailable'
};

export interface ConnectionsApi {
    connections: ConnectionView[];
    institutions: InstitutionView[];
    started: StartConnectionBody[];
    reauthorized: string[];
    checked: string[];
    removedConnections: { id: string; purge: string | null }[];
    syncs: string[];
    syncAll: number;
    gets: number;
    settleOnGet: number | null;
    syncStatus: number;
    authorizationUrl: string | null;
    reauthorizeUrl: string | null;
    reauthorizeActiveValid: boolean;
    checkStatusOnPoll: ConnectionView['status'];
}

export interface ConnectionsApiOptions {
    readonly connections?: ConnectionView[];
    readonly institutions?: InstitutionView[];
    readonly settleOnGet?: number;
    readonly syncStatus?: number;
    readonly authorizationUrl?: string | null;
    readonly reauthorizeUrl?: string | null;
    readonly reauthorizeActiveValid?: boolean;
    readonly checkStatusOnPoll?: ConnectionView['status'];
}

function settle(api: ConnectionsApi): void {
    if (api.settleOnGet === null || api.gets < api.settleOnGet) {
        return;
    }
    api.connections = api.connections.map((connection: ConnectionView): ConnectionView => ({
        ...connection,
        status: 'active',
        syncing: false,
        lastSuccessAt: new Date().toISOString(),
        accounts:
            connection.accounts.length > 0
                ? connection.accounts
                : [
                      { accountId: accountId('nubank-card'), name: 'Nubank Cartão', kind: 'credit_card', numberLast4: '4321' },
                      { accountId: accountId('nubank-checking'), name: 'Nubank Conta', kind: 'checking', numberLast4: '8765' }
                  ]
    }));
}

function createdConnection(body: StartConnectionBody, institutions: readonly InstitutionView[]): ConnectionView {
    const bank: InstitutionView | undefined = institutions.find((item: InstitutionView): boolean => item.id === body.connectorId);
    return connectionView({
        id: `conn-${String(body.connectorId)}`,
        connectorName: bank?.name ?? 'Nubank',
        institutionLogoUrl: bank?.logoUrl ?? NUBANK_LOGO_URL,
        status: 'awaiting_authorization',
        statusReason: null,
        consentExpiresAt: null,
        lastSyncAt: null,
        lastSuccessAt: null,
        syncing: false,
        accounts: [],
        lastRun: null
    });
}

function updateChecked(api: ConnectionsApi, id: string): ConnectionView {
    const existing: ConnectionView =
        api.connections.find((item: ConnectionView): boolean => item.id === id) ?? connectionView({ id, status: 'awaiting_authorization' });
    const updated: ConnectionView =
        api.checkStatusOnPoll === 'active'
            ? { ...existing, status: 'active', syncing: true }
            : { ...existing, status: api.checkStatusOnPoll };
    api.connections = api.connections.map((item: ConnectionView): ConnectionView => (item.id === id ? updated : item));
    return updated;
}

export function installConnectionsApi(options: ConnectionsApiOptions = {}): ConnectionsApi {
    const api: ConnectionsApi = {
        connections: options.connections ?? [],
        institutions: options.institutions ?? [...canonicalInstitutions().institutions],
        started: [],
        reauthorized: [],
        checked: [],
        removedConnections: [],
        syncs: [],
        syncAll: 0,
        gets: 0,
        settleOnGet: options.settleOnGet ?? null,
        syncStatus: options.syncStatus ?? 202,
        authorizationUrl: options.authorizationUrl ?? null,
        reauthorizeUrl: options.reauthorizeUrl ?? null,
        reauthorizeActiveValid: options.reauthorizeActiveValid ?? false,
        checkStatusOnPoll: options.checkStatusOnPoll ?? 'active'
    };
    server.use(
        http.get('*/spending/connections', () => {
            api.gets += 1;
            settle(api);
            return HttpResponse.json({ credentials: notConfiguredCredentials(), connections: api.connections });
        }),
        http.get('*/spending/connections/institutions', () => HttpResponse.json({ institutions: api.institutions })),
        http.post('*/spending/connections', async ({ request }) => {
            const body: StartConnectionBody = (await request.json()) as StartConnectionBody;
            api.started.push(body);
            const connection: ConnectionView = createdConnection(body, api.institutions);
            api.connections = [...api.connections, connection];
            return HttpResponse.json({ connection, authorizationUrl: api.authorizationUrl }, { status: 201 });
        }),
        http.post('*/spending/connections/:id/check', ({ params }) => {
            const id: string = String(params['id']);
            api.checked.push(id);
            return HttpResponse.json({ connection: updateChecked(api, id) });
        }),
        http.post('*/spending/connections/:id/reauthorize', ({ params }) => {
            const id: string = String(params['id']);
            api.reauthorized.push(id);
            const existing: ConnectionView =
                api.connections.find((item: ConnectionView): boolean => item.id === id) ?? connectionView({ id });
            if (api.reauthorizeActiveValid) {
                const active: ConnectionView = { ...existing, status: 'active', syncing: false };
                return HttpResponse.json({ connection: active, authorizationUrl: null });
            }
            const awaiting: ConnectionView = { ...existing, status: 'awaiting_authorization', statusReason: null, syncing: false };
            api.connections = api.connections.map((item: ConnectionView): ConnectionView => (item.id === id ? awaiting : item));
            return HttpResponse.json({ connection: awaiting, authorizationUrl: api.reauthorizeUrl });
        }),
        http.post('*/spending/connections/sync', () => {
            api.syncAll += 1;
            return api.syncStatus === 202
                ? HttpResponse.json({ queued: api.connections.length }, { status: 202 })
                : HttpResponse.json(problemBody(SYNC_ERRORS[api.syncStatus] ?? 'connections.sync_in_progress', api.syncStatus), {
                      status: api.syncStatus
                  });
        }),
        http.post('*/spending/connections/:id/sync', ({ params }) => {
            api.syncs.push(String(params['id']));
            return api.syncStatus === 202
                ? HttpResponse.json({ queued: true }, { status: 202 })
                : HttpResponse.json(problemBody(SYNC_ERRORS[api.syncStatus] ?? 'connections.sync_in_progress', api.syncStatus), {
                      status: api.syncStatus
                  });
        }),
        http.delete('*/spending/connections/:id', ({ params, request }) => {
            api.removedConnections.push({ id: String(params['id']), purge: new URL(request.url).searchParams.get('purgeTransactions') });
            api.connections = api.connections.filter((connection: ConnectionView): boolean => connection.id !== params['id']);
            return new HttpResponse(null, { status: 204 });
        })
    );
    return api;
}
