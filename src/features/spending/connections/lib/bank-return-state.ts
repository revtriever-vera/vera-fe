import { ApiError } from '@/shared/lib/api/api-error';
import type { ConnectionView } from '../../types';
import type { BankReturnSearch } from '../schemas/bank-return-search.schema';
import { CONNECTION_STATUS, type SpendingConnectionsKey } from '../types';
import { canReauthorizeConnection } from './connection-help';

export type ReturnHint = 'cancelled' | 'error' | null;
export type ConnectionPhase = 'ready' | 'syncing' | 'sync_failed' | 'awaiting' | 'expired' | 'attention' | 'revoked';
export type ReturnIconKind = 'check' | 'spin' | 'clock' | 'alert' | 'error' | 'none';
export type ReturnActionKind = 'spending' | 'check' | 'authorize' | 'sync' | 'retry' | 'banks' | 'onboarding';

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
const MISSING_VIEW: ReturnViewSpec = {
    icon: 'none',
    title: 'bankReturn.missingTitle',
    detail: 'bankReturn.missingDetail',
    actions: ['banks']
};
const CHECKING_VIEW: ReturnViewSpec = { icon: 'spin', title: 'bankReturn.checkingTitle', detail: 'bankReturn.checkingDetail', actions: [] };

const STATIC_VIEWS: Readonly<Record<'viewer' | 'cancelled' | 'error', ReturnViewSpec>> = {
    viewer: { icon: 'none', title: 'bankReturn.viewerTitle', detail: 'bankReturn.viewerDetail', actions: ['banks'] },
    cancelled: { icon: 'none', title: 'bankReturn.cancelledTitle', detail: 'bankReturn.cancelledDetail', actions: ['banks'] },
    error: { icon: 'none', title: 'bankReturn.errorTitle', detail: 'bankReturn.errorDetail', actions: ['banks'] }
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
    return error !== '' || status === 'error' || status === 'failed' ? 'error' : null;
}

function classifyActivePhase(connection: ConnectionView): ConnectionPhase {
    if (connection.syncing) {
        return 'syncing';
    }
    if (connection.lastSuccessAt !== null) {
        return 'ready';
    }
    return connection.lastRun?.status === 'failed' ? 'sync_failed' : 'syncing';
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
    return connection.status === CONNECTION_STATUS.revoked ? 'revoked' : 'attention';
}

function resolveErrorView(error: Error): ReturnViewSpec {
    const code: string | null = error instanceof ApiError ? error.problem.type : null;
    if (code !== null && MISSING_CODES.has(code)) {
        return MISSING_VIEW;
    }
    if (code === 'connections.provider_disabled') {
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

function mapOnboardingActions(actions: readonly ReturnActionKind[]): readonly ReturnActionKind[] {
    const seen: Set<ReturnActionKind> = new Set<ReturnActionKind>();
    const mapped: ReturnActionKind[] = [];
    for (const kind of actions) {
        const next: ReturnActionKind = kind === 'spending' || kind === 'banks' ? 'onboarding' : kind;
        if (!seen.has(next)) {
            seen.add(next);
            mapped.push(next);
        }
    }
    return mapped;
}

const ONBOARDING_DETAIL_OVERRIDES: Readonly<Partial<Record<SpendingConnectionsKey, SpendingConnectionsKey>>> = {
    'bankReturn.syncingDetail': 'bankReturn.syncingOnboardingDetail',
    'bankReturn.syncFailedDetail': 'bankReturn.syncFailedOnboardingDetail',
    'bankReturn.expiredReconnectDetail': 'bankReturn.expiredReconnectOnboardingDetail',
    'bankReturn.revokedDetail': 'bankReturn.revokedOnboardingDetail',
    'connect.providerDisabledDetail': 'bankReturn.providerDisabledOnboardingDetail'
};

export function applyReturnDestination(view: ReturnViewSpec, returnToOnboarding: boolean): ReturnViewSpec {
    if (!returnToOnboarding) {
        return view;
    }
    const detail: SpendingConnectionsKey = ONBOARDING_DETAIL_OVERRIDES[view.detail] ?? view.detail;
    return { ...view, detail, actions: mapOnboardingActions(view.actions) };
}

export function resolveStaticReturnView(kind: 'viewer' | ReturnHint, returnToOnboarding: boolean = false): ReturnViewSpec {
    return applyReturnDestination(kind === null ? MISSING_VIEW : STATIC_VIEWS[kind], returnToOnboarding);
}

function resolvePhaseView(connection: ConnectionView, timedOut: boolean): ReturnViewSpec {
    const phase: ConnectionPhase = classifyConnectionPhase(connection);
    const base: ReturnViewSpec = PHASE_VIEWS[phase];
    if (phase === 'awaiting' && timedOut) {
        return { ...base, detail: 'banks.progress.awaitingStalledDetail' };
    }
    if (phase === 'syncing' && timedOut) {
        return { ...base, icon: 'clock', detail: 'banks.stalled', actions: ['check', 'banks'] };
    }
    if (phase === 'expired' && !canReauthorizeConnection(connection)) {
        return { ...base, detail: 'bankReturn.expiredReconnectDetail', actions: ['banks'] };
    }
    if (phase === 'attention' && canReauthorizeConnection(connection)) {
        return { ...base, actions: ['authorize', 'banks'] };
    }
    return base;
}

export function resolveReturnView(params: {
    readonly connection: ConnectionView | null;
    readonly error: Error | null;
    readonly initialChecking: boolean;
    readonly manualChecking?: boolean;
    readonly timedOut: boolean;
    readonly returnToOnboarding?: boolean;
}): ReturnViewSpec {
    const { connection, error, initialChecking, manualChecking = false, timedOut, returnToOnboarding = false } = params;
    if (initialChecking || (manualChecking && connection === null)) {
        return CHECKING_VIEW;
    }
    if (error !== null) {
        return applyReturnDestination(resolveErrorView(error), returnToOnboarding);
    }
    const base: ReturnViewSpec = connection === null ? MISSING_VIEW : resolvePhaseView(connection, timedOut);
    return applyReturnDestination(base, returnToOnboarding);
}
