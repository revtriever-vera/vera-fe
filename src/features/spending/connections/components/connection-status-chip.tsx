import type { ReactElement } from 'react';
import { CircleAlert, CircleCheck, CircleHelp, CirclePause, CircleX, Clock, TriangleAlert, type LucideIcon } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Badge } from '@/shared/ui/badge';
import { CONNECTION_STATUS, type ConnectionStatus, type SpendingConnectionsKey } from '../types';

type Tone = 'positive' | 'caution' | 'critical' | 'neutral' | 'accent';

interface StatusPresentation {
    readonly tone: Tone;
    readonly icon: LucideIcon;
    readonly label: SpendingConnectionsKey;
}

const PRESENTATION: ReadonlyMap<string, StatusPresentation> = new Map<string, StatusPresentation>([
    [CONNECTION_STATUS.awaitingAuthorization, { tone: 'accent', icon: Clock, label: 'banks.status.awaiting_authorization' }],
    [CONNECTION_STATUS.active, { tone: 'positive', icon: CircleCheck, label: 'banks.status.active' }],
    [CONNECTION_STATUS.needsAttention, { tone: 'caution', icon: CircleAlert, label: 'banks.status.needs_attention' }],
    [CONNECTION_STATUS.expired, { tone: 'caution', icon: TriangleAlert, label: 'banks.status.expired' }],
    [CONNECTION_STATUS.revoked, { tone: 'critical', icon: CircleX, label: 'banks.status.revoked' }],
    [CONNECTION_STATUS.paused, { tone: 'neutral', icon: CirclePause, label: 'banks.status.paused' }]
]);

const FALLBACK: StatusPresentation = {
    tone: 'neutral',
    icon: CircleHelp,
    label: 'banks.status.unknown'
};

export interface ConnectionStatusChipProps {
    readonly status: ConnectionStatus | (string & {});
}

export function ConnectionStatusChip({ status }: ConnectionStatusChipProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingConnections', undefined> = useTranslation('spendingConnections');
    const presentation: StatusPresentation = PRESENTATION.get(status) ?? FALLBACK;
    const Icon: LucideIcon = presentation.icon;
    return (
        <Badge tone={presentation.tone}>
            <Icon className="size-3.5" aria-hidden="true" />
            {t(presentation.label)}
        </Badge>
    );
}
