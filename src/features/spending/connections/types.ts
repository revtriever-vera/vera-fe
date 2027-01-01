import type { ApiPaths } from '@/shared/lib/api/api-paths';
import type ptBRSpendingConnections from '@/shared/lib/i18n/resources/pt-BR/spendingConnections.json';
import type { ConnectionView } from '../types';

type Leaves<Dictionary, Prefix extends string = ''> = {
    [Key in keyof Dictionary & string]: Dictionary[Key] extends string ? `${Prefix}${Key}` : Leaves<Dictionary[Key], `${Prefix}${Key}.`>;
}[keyof Dictionary & string];

export type SpendingConnectionsKey = Leaves<typeof ptBRSpendingConnections>;

export type ConnectionStatus = ConnectionView['status'];

export const CONNECTION_STATUS = {
    awaitingAuthorization: 'awaiting_authorization',
    active: 'active',
    needsAttention: 'needs_attention',
    revoked: 'revoked',
    paused: 'paused',
    expired: 'expired'
} as const satisfies Readonly<Record<string, ConnectionStatus>>;

export type InstitutionsResponse = ApiPaths['/spending/connections/institutions']['get']['responses'][200]['content']['application/json'];

export type InstitutionView = InstitutionsResponse['institutions'][number];

export type InstitutionAvailability = InstitutionView['availability'];

export const INSTITUTION_AVAILABILITY = {
    online: 'online',
    unstable: 'unstable',
    offline: 'offline'
} as const satisfies Readonly<Record<string, InstitutionAvailability>>;

export type StartConnectionBody = NonNullable<ApiPaths['/spending/connections']['post']['requestBody']>['content']['application/json'];

export type ConnectionAuthorizationResponse = ApiPaths['/spending/connections']['post']['responses'][201]['content']['application/json'];

export type ConnectionCheckResponse = ApiPaths['/spending/connections/{id}/check']['post']['responses'][200]['content']['application/json'];

export interface RemoveOptions {
    readonly purgeTransactions: boolean;
}

export interface RemoveConnectionInput extends RemoveOptions {
    readonly id: string;
}
