import { ApiError } from '@/shared/lib/api/api-error';
import type { ConnectionView } from '../../types';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import { CONNECTION_STATUS, type SpendingConnectionsKey } from '../types';
import { canReauthorizeStatus } from './connection-help';

export type ReturnHint = 'cancelled' | 'error' | null;

export type ConnectionPhase = 'ready' | 'syncing' | 'sync_failed' | 'awaiting' | 'expired' | 'attention' | 'revoked';

export type ReturnIconKind = 'check' | 'spin' | 'clock' | 'alert' | 'error' | 'none';

export type ReturnActionKind = 'spending' | 'check' | 'authorize' | 'sync' | 'retry' | 'banks';

export interface ReturnViewSpec {
    readonly icon: ReturnIconKind;
    readonly title: SpendingConnectionsKey;
    readonly detail: SpendingConnectionsKey;
    readonly alertTone?: 'caution' | 'critical';
    readonly useErrorDetail?: boolean;
    readonly actions: readonly ReturnActionKind[];
    readonly showAccounts?: boolean;
    readonly showHint?: boolean;
}

const CANCEL_VALUES: ReadonlySet<string> = new Set<string>(['cancelled', 'canceled', 'user_cancelled', 'user_canceled', 'access_denied']);
const MISSING_CODES: ReadonlySet<string> = new Set<string>(['connections.connection_not_found', 'validation_failed']);
const PROVIDER_DISABLED: string = 'connections.provider_disabled';

const MISSING_VIEW: ReturnViewSpec = {
    icon: 'none',
    title: 'bankReturn.missingTitle',
    detail: 'bankReturn.missingDetail',
    actions: ['banks']
};

const CHECKING_VIEW: ReturnViewSpec = {
    icon: 'spin',
    title: 'bankReturn.checkingTitle',
    detail: 'bankReturn.checkingDetail',
    actions: []
};

const PHASE_VIEWS: Readonly<Record<ConnectionPhase, ReturnViewSpec>> = {
    ready: {
        icon: 'check',
        title: 'bankReturn.successTitle',
        detail: 'bankReturn.successDetail',
        actions: ['spending', 'banks'],
        showAccounts: true
    },
    syncing: { icon: 'spin', title: 'bankReturn.syncingTitle', detail: 'bankReturn.syncingDetail', actions: ['banks'] },
    sync_failed: { icon: 'alert', title: 'bankReturn.syncFailedTitle', detail: 'bankReturn.syncFailedDetail', actions: ['sync', 'banks'] },
    awaiting: {
        icon: 'clock',
        title: 'bankReturn.awaitingTitle',
        detail: 'bankReturn.awaitingDetail',
        actions: ['check', 'authorize', 'banks'],
        showHint: true
    },
    expired: { icon: 'alert', title: 'bankReturn.expiredTitle', detail: 'bankReturn.expiredDetail', actions: ['authorize', 'banks'] },
    attention: { icon: 'alert', title: 'bankReturn.attentionTitle', detail: 'bankReturn.attentionDetail', actions: ['banks'] },
    revoked: { icon: 'error', title: 'bankReturn.revokedTitle', detail: 'bankReturn.revokedDetail', actions: ['banks'] }
};

export function classifyReturnHint(search: BankReturnSearch): ReturnHint {
    if (search.cancelled === true || search.canceled === true) {
        return 'cancelled';
    }
    const status: string = (search.status ?? '').toLowerCase();
    const error: string = (search.error ?? '').toLowerCase();
    if (CANCEL_VALUES.has(status) || CANCEL_VALUES.has(error)) {
        return 'cancelled';
    }
    if (error !== '' || status === 'error' || status === 'failed') {
        return 'error';
    }
    return null;
}

function classifyActivePhase(connection: ConnectionView): ConnectionPhase {
    if (connection.syncing) {
        return 'syncing';
    }
    if (connection.lastSuccessAt !== null) {
        return 'ready';
    }
    if (connection.lastRun?.status === 'failed') {
        return 'sync_failed';
    }
    return 'syncing';
}

export function classifyConnectionPhase(connection: ConnectionView): ConnectionPhase {
    if (connection.status === CONNECTION_STATUS.active) {
        return classifyActivePhase(connection);
    }
    if (connection.status === CONNECTION_STATUS.awaitingAuthorization) {
        return 'awaiting';
    }
    if (connection.status === CONNECTION_STATUS.expired) {
        return 'expired';
    }
    if (connection.status === CONNECTION_STATUS.revoked) {
        return 'revoked';
    }
    return 'attention';
}

function resolveErrorView(error: Error): ReturnViewSpec {
    const code: string | null = error instanceof ApiError ? error.problem.type : null;
    if (code !== null && MISSING_CODES.has(code)) {
        return MISSING_VIEW;
    }
    if (code === PROVIDER_DISABLED) {
        return {
            icon: 'none',
            alertTone: 'caution',
            title: 'connect.providerDisabledTitle',
            detail: 'connect.providerDisabledDetail',
            actions: ['banks']
        };
    }
    return {
        icon: 'none',
        alertTone: 'critical',
        title: 'bankReturn.checkErrorTitle',
        detail: 'bankReturn.checkErrorTitle',
        useErrorDetail: true,
        actions: ['retry', 'banks']
    };
}

export function resolveStaticReturnView(kind: 'viewer' | ReturnHint): ReturnViewSpec {
    if (kind === 'viewer') {
        return { icon: 'none', title: 'bankReturn.viewerTitle', detail: 'bankReturn.viewerDetail', actions: ['banks'] };
    }
    if (kind === 'cancelled') {
        return { icon: 'none', title: 'bankReturn.cancelledTitle', detail: 'bankReturn.cancelledDetail', actions: ['banks'] };
    }
    if (kind === 'error') {
        return { icon: 'none', title: 'bankReturn.errorTitle', detail: 'bankReturn.errorDetail', actions: ['banks'] };
    }
    return MISSING_VIEW;
}

export function resolveReturnView(params: {
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly initialChecking: boolean;
    readonly timedOut: boolean;
}): ReturnViewSpec {
    const { connection, error, initialChecking, timedOut } = params;
    if (initialChecking) {
        return CHECKING_VIEW;
    }
    if (error !== null) {
        return resolveErrorView(error);
    }
    if (connection === null) {
        return MISSING_VIEW;
    }
    const phase: ConnectionPhase = classifyConnectionPhase(connection);
    const base: ReturnViewSpec = PHASE_VIEWS[phase];
    if (phase === 'awaiting' && timedOut) {
        return { ...base, detail: 'banks.progress.awaitingStalledDetail' };
    }
    if (phase === 'syncing' && timedOut) {
        return { ...base, icon: 'clock', detail: 'banks.stalled', actions: ['check', 'banks'] };
    }
    if (phase === 'attention' && canReauthorizeStatus(connection.status, connection.statusReason)) {
        return { ...base, actions: ['authorize', 'banks'] };
    }
    return base;
}
