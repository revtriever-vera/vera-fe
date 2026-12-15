import { useEffect, useRef, useState, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { UseMutationResult } from '@tanstack/react-query';
import type { ApiError } from '@/shared/lib/api/api-error';
import { track } from '@/shared/lib/analytics';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { openPluggyConnect, type PluggyConnectWidget } from '@/shared/lib/pluggy-connect';
import { spendingErrorMessage } from '../../lib/spending-error-message';
import { useConnectResult } from '../api/use-connect-result.mutation';
import { useConnectToken } from '../api/use-connect-token.mutation';
import type { ConnectResult, ConnectResultBody, ConnectToken, ItemResult, SpendingConnectionsKey } from '../types';

export type WidgetPhase = 'idle' | 'opening' | 'open' | 'saving' | 'closed' | 'failed';

export interface PluggyWidget {
    readonly phase: WidgetPhase;
    readonly error: string | null;
    readonly open: () => Promise<void>;
}

const OUTCOME_KEYS: Readonly<Record<string, SpendingConnectionsKey>> = {
    not_found: 'credentials.results.notFound',
    limit_reached: 'credentials.results.limitReached',
    failed: 'credentials.results.failed'
};

const CONNECTED_OUTCOMES: ReadonlySet<string> = new Set<string>(['connected', 'already_connected']);

function widgetLanguage(locale: SupportedLocale): string {
    return locale.startsWith('pt') ? 'pt' : 'en';
}

function failedOutcome(response: ConnectResult): SpendingConnectionsKey | null {
    if (response.results.some((result: ItemResult): boolean => CONNECTED_OUTCOMES.has(result.outcome))) {
        return null;
    }
    return OUTCOME_KEYS[response.results[0]?.outcome ?? 'failed'] ?? 'credentials.results.failed';
}

function useWidgetCleanup(widget: RefObject<PluggyConnectWidget | null>): void {
    useEffect(
        (): (() => void) => (): void => {
            void widget.current?.close();
        },
        [widget]
    );
}

interface WidgetState {
    readonly phase: WidgetPhase;
    readonly error: string | null;
    readonly set: (phase: WidgetPhase, error?: string | null) => void;
}

function useWidgetState(): WidgetState {
    const [phase, setPhase] = useState<WidgetPhase>('idle');
    const [error, setError] = useState<string | null>(null);
    return {
        phase,
        error,
        set: (next: WidgetPhase, message: string | null = null): void => {
            setPhase(next);
            setError(message);
        }
    };
}

function useRegister(state: WidgetState, onConnected: () => void): (itemId: string) => Promise<void> {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const result: UseMutationResult<ConnectResult, ApiError, ConnectResultBody> = useConnectResult();
    return async (itemId: string): Promise<void> => {
        state.set('saving');
        try {
            const response: ConnectResult = await result.mutateAsync({ itemIds: [itemId] });
            const failed: SpendingConnectionsKey | null = failedOutcome(response);
            track('spending_items_added', {
                connected: response.results.filter((item: ItemResult) => item.outcome === 'connected').length,
                failed: response.results.filter((item: ItemResult) => !CONNECTED_OUTCOMES.has(item.outcome)).length
            });
            if (failed === null) {
                onConnected();
                return;
            }
            state.set('failed', t(failed));
        } catch (error) {
            state.set('failed', spendingErrorMessage(ts, error as Error));
        }
    };
}

export function usePluggyWidget(onConnected: () => void): PluggyWidget {
    const { t: ts }: UseTranslationResponse<'spending', undefined> = useTranslation('spending');
    const locale: SupportedLocale = useLocale();
    const token: UseMutationResult<ConnectToken, ApiError, undefined> = useConnectToken();
    const widget: RefObject<PluggyConnectWidget | null> = useRef<PluggyConnectWidget | null>(null);
    const succeeded: RefObject<boolean> = useRef<boolean>(false);
    const state: WidgetState = useWidgetState();
    const register: (itemId: string) => Promise<void> = useRegister(state, onConnected);
    useWidgetCleanup(widget);
    const open = async (): Promise<void> => {
        succeeded.current = false;
        state.set('opening');
        try {
            const { accessToken, connectorId }: ConnectToken = await token.mutateAsync(undefined);
            token.reset();
            widget.current = await openPluggyConnect({
                connectToken: accessToken,
                connectorId,
                language: widgetLanguage(locale),
                onSuccess: (itemId: string): void => {
                    succeeded.current = true;
                    void register(itemId);
                },
                onClose: (): void => {
                    widget.current = null;
                    if (!succeeded.current) {
                        state.set('closed');
                    }
                }
            });
            state.set('open');
        } catch (error) {
            token.reset();
            state.set('failed', spendingErrorMessage(ts, error as Error));
        }
    };
    return { phase: state.phase, error: state.error, open };
}
