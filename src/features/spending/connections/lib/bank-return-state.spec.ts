import { describe, expect, it } from 'vitest';
import { ApiError } from '@/shared/lib/api/api-error';
import { connectionView } from '../../../../../test/fixtures/spending';
import {
    classifyConnectionPhase,
    classifyReturnHint,
    resolveReturnView,
    resolveStaticReturnView,
    type ReturnViewSpec
} from './bank-return-state';

describe('bank-return-state', () => {
    it('classifica dicas de cancelamento e erro da URL', () => {
        expect(classifyReturnHint({ cancelled: true })).toBe('cancelled');
        expect(classifyReturnHint({ canceled: true })).toBe('cancelled');
        expect(classifyReturnHint({ error: 'access_denied' })).toBe('cancelled');
        expect(classifyReturnHint({ status: 'canceled' })).toBe('cancelled');
        expect(classifyReturnHint({ error: 'server_error' })).toBe('error');
        expect(classifyReturnHint({ status: 'failed' })).toBe('error');
        expect(classifyReturnHint({ status: 'inventado' })).toBeNull();
    });

    it('só classifica como pronta após a primeira importação concluída', () => {
        expect(
            classifyConnectionPhase(connectionView({ status: 'active', syncing: false, lastSuccessAt: '2026-10-01T12:00:00.000Z' }))
        ).toBe('ready');
        expect(classifyConnectionPhase(connectionView({ status: 'active', syncing: true, lastSuccessAt: null, lastRun: null }))).toBe(
            'syncing'
        );
        expect(classifyConnectionPhase(connectionView({ status: 'active', syncing: false, lastSuccessAt: null, lastRun: null }))).toBe(
            'syncing'
        );
        expect(
            classifyConnectionPhase(
                connectionView({
                    status: 'active',
                    syncing: false,
                    lastSuccessAt: null,
                    lastRun: {
                        trigger: 'initial',
                        status: 'failed',
                        startedAt: '2026-10-01T12:00:00.000Z',
                        finishedAt: '2026-10-01T12:01:00.000Z',
                        inserted: 0,
                        failureCode: 'provider_error'
                    }
                })
            )
        ).toBe('sync_failed');
    });

    it('classifica os demais estados apenas pela resposta da API', () => {
        expect(classifyConnectionPhase(connectionView({ status: 'awaiting_authorization' }))).toBe('awaiting');
        expect(classifyConnectionPhase(connectionView({ status: 'expired' }))).toBe('expired');
        expect(classifyConnectionPhase(connectionView({ status: 'revoked' }))).toBe('revoked');
        expect(classifyConnectionPhase(connectionView({ status: 'needs_attention' }))).toBe('attention');
        expect(classifyConnectionPhase(connectionView({ status: 'paused' }))).toBe('attention');
    });

    it('resolve tabela de visualização para erro, timeout e estados estáticos', () => {
        const missing: ApiError = new ApiError({
            type: 'connections.connection_not_found',
            title: 'NotFound',
            status: 404,
            detail: '',
            requestId: null
        });
        const disabled: ApiError = new ApiError({
            type: 'connections.provider_disabled',
            title: 'Disabled',
            status: 503,
            detail: '',
            requestId: null
        });
        const unavailable: ApiError = new ApiError({
            type: 'connections.provider_unavailable',
            title: 'Unavailable',
            status: 503,
            detail: '',
            requestId: null
        });

        expect(resolveReturnView({ connection: null, error: null, initialChecking: true, timedOut: false }).icon).toBe('spin');
        expect(resolveReturnView({ connection: null, error: missing, initialChecking: false, timedOut: false }).actions).toEqual(['banks']);
        expect(resolveReturnView({ connection: null, error: disabled, initialChecking: false, timedOut: false }).alertTone).toBe('caution');
        expect(resolveReturnView({ connection: null, error: unavailable, initialChecking: false, timedOut: false }).actions).toEqual([
            'retry',
            'banks'
        ]);
        expect(
            resolveReturnView({
                connection: connectionView({ status: 'awaiting_authorization' }),
                error: null,
                initialChecking: false,
                timedOut: true
            }).detail
        ).toBe('banks.progress.awaitingStalledDetail');
        expect(
            resolveReturnView({
                connection: connectionView({ status: 'active', syncing: true, lastSuccessAt: null }),
                error: null,
                initialChecking: false,
                timedOut: true
            }).actions
        ).toEqual(['check', 'banks']);
        expect(
            resolveReturnView({
                connection: connectionView({ status: 'needs_attention', statusReason: 'login_error' }),
                error: null,
                initialChecking: false,
                timedOut: false
            }).actions
        ).toEqual(['authorize', 'banks']);
        expect(
            resolveReturnView({
                connection: connectionView({ status: 'needs_attention', statusReason: 'item_not_found' }),
                error: null,
                initialChecking: false,
                timedOut: false
            }).actions
        ).toEqual(['banks']);
        expect(resolveStaticReturnView('viewer').title).toBe('bankReturn.viewerTitle');
        expect(resolveStaticReturnView('cancelled').title).toBe('bankReturn.cancelledTitle');
        expect(resolveStaticReturnView('error').title).toBe('bankReturn.errorTitle');
        expect(resolveStaticReturnView(null).title).toBe('bankReturn.missingTitle');
    });

    it('troca os destinos finais por Voltar à conversa quando o primeiro uso está em bankConnect', () => {
        expect(
            resolveReturnView({
                connection: connectionView({ status: 'active' }),
                error: null,
                initialChecking: false,
                timedOut: false,
                returnToOnboarding: true
            }).actions
        ).toEqual(['onboarding']);
        const syncing: ReturnViewSpec = resolveReturnView({
            connection: connectionView({ status: 'active', syncing: true, lastSuccessAt: null }),
            error: null,
            initialChecking: false,
            timedOut: false,
            returnToOnboarding: true
        });
        expect(syncing.actions).toEqual(['onboarding']);
        expect(syncing.detail).toBe('bankReturn.syncingOnboardingDetail');
        const syncFailed: ReturnViewSpec = resolveReturnView({
            connection: connectionView({
                status: 'active',
                syncing: false,
                lastSuccessAt: null,
                lastRun: {
                    trigger: 'initial',
                    status: 'failed',
                    startedAt: '2026-10-01T12:00:00.000Z',
                    finishedAt: '2026-10-01T12:01:00.000Z',
                    inserted: 0,
                    failureCode: 'provider_error'
                }
            }),
            error: null,
            initialChecking: false,
            timedOut: false,
            returnToOnboarding: true
        });
        expect(syncFailed.actions).toEqual(['sync', 'onboarding']);
        expect(syncFailed.detail).toBe('bankReturn.syncFailedOnboardingDetail');
        const revoked: ReturnViewSpec = resolveReturnView({
            connection: connectionView({ status: 'revoked' }),
            error: null,
            initialChecking: false,
            timedOut: false,
            returnToOnboarding: true
        });
        expect(revoked.actions).toEqual(['onboarding']);
        expect(revoked.detail).toBe('bankReturn.revokedOnboardingDetail');
        const disabled: ReturnViewSpec = resolveReturnView({
            connection: null,
            error: new ApiError({ type: 'connections.provider_disabled', title: 'Disabled', status: 503, detail: '', requestId: null }),
            initialChecking: false,
            timedOut: false,
            returnToOnboarding: true
        });
        expect(disabled.actions).toEqual(['onboarding']);
        expect(disabled.detail).toBe('bankReturn.providerDisabledOnboardingDetail');
        expect(
            resolveReturnView({
                connection: connectionView({ status: 'awaiting_authorization' }),
                error: null,
                initialChecking: false,
                timedOut: false,
                returnToOnboarding: true
            }).actions
        ).toEqual(['check', 'authorize', 'onboarding']);
        expect(resolveStaticReturnView('cancelled', true).actions).toEqual(['onboarding']);
    });

    it('diferencia expirada nunca autorizada de expirada com histórico com e sem conversa', () => {
        const unfinished: ReturnViewSpec = resolveReturnView({
            connection: connectionView({ status: 'expired', lastSuccessAt: null, accounts: [], lastRun: null }),
            error: null,
            initialChecking: false,
            timedOut: false
        });
        expect(unfinished.detail).toBe('bankReturn.expiredReconnectDetail');
        expect(unfinished.actions).toEqual(['banks']);

        const unfinishedOnboarding: ReturnViewSpec = resolveReturnView({
            connection: connectionView({ status: 'expired', lastSuccessAt: null, accounts: [], lastRun: null }),
            error: null,
            initialChecking: false,
            timedOut: false,
            returnToOnboarding: true
        });
        expect(unfinishedOnboarding.detail).toBe('bankReturn.expiredReconnectOnboardingDetail');
        expect(unfinishedOnboarding.actions).toEqual(['onboarding']);

        const renewable: ReturnViewSpec = resolveReturnView({
            connection: connectionView({ status: 'expired' }),
            error: null,
            initialChecking: false,
            timedOut: false
        });
        expect(renewable.detail).toBe('bankReturn.expiredDetail');
        expect(renewable.actions).toEqual(['authorize', 'banks']);

        const renewableOnboarding: ReturnViewSpec = resolveReturnView({
            connection: connectionView({ status: 'expired' }),
            error: null,
            initialChecking: false,
            timedOut: false,
            returnToOnboarding: true
        });
        expect(renewableOnboarding.detail).toBe('bankReturn.expiredDetail');
        expect(renewableOnboarding.actions).toEqual(['authorize', 'onboarding']);
    });
});
