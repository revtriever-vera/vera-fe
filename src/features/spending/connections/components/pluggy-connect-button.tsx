import type { ReactElement } from 'react';
import { Landmark } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { usePluggyWidget, type PluggyWidget, type WidgetPhase } from '../lib/use-pluggy-widget';
import type { SpendingConnectionsKey } from '../types';

export interface PluggyConnectButtonProps {
    readonly id?: string;
    readonly disabled: boolean;
    readonly onConnected: () => void;
}

const STATUS_KEYS: Readonly<Record<WidgetPhase, SpendingConnectionsKey | null>> = {
    idle: 'script.widgetHint',
    opening: null,
    open: 'script.widgetOpen',
    saving: 'script.widgetSaving',
    closed: null,
    failed: null
};

const BUSY_PHASES: ReadonlySet<WidgetPhase> = new Set<WidgetPhase>(['opening', 'open', 'saving']);

const RETRY_PHASES: ReadonlySet<WidgetPhase> = new Set<WidgetPhase>(['closed', 'failed']);

function labelKey(phase: WidgetPhase): SpendingConnectionsKey {
    if (phase === 'opening') {
        return 'script.widgetOpening';
    }
    return RETRY_PHASES.has(phase) ? 'script.widgetReopen' : 'script.widgetAction';
}

function WidgetStatus({ widget }: { readonly widget: PluggyWidget }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    if (widget.phase === 'closed') {
        return <Alert tone="caution" title={t('script.widgetClosedTitle')} detail={t('script.widgetClosedDetail')} />;
    }
    if (widget.phase === 'failed') {
        return <Alert tone="critical" title={widget.error ?? t('credentials.results.failed')} />;
    }
    const key: SpendingConnectionsKey | null = STATUS_KEYS[widget.phase];
    return key === null ? null : <output className="m-0 block text-xs text-content-muted">{t(key)}</output>;
}

export function PluggyConnectButton({ id, disabled, onConnected }: PluggyConnectButtonProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const widget: PluggyWidget = usePluggyWidget(onConnected);
    const busy: boolean = BUSY_PHASES.has(widget.phase);
    const loading: boolean = widget.phase === 'opening' || widget.phase === 'saving';
    return (
        <div className="flex flex-col items-start gap-2">
            <WidgetStatus widget={widget} />
            <Button
                id={id}
                className="min-h-11 whitespace-normal"
                loading={loading}
                disabled={disabled || busy}
                onClick={(): void => {
                    void widget.open();
                }}
            >
                {loading ? null : <Landmark className="size-4" aria-hidden="true" />}
                {t(labelKey(widget.phase))}
            </Button>
        </div>
    );
}
