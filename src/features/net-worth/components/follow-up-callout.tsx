import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import type { NetWorthKind } from '../types';

export interface FollowUpCalloutProps {
    readonly kind: NetWorthKind | null;
    readonly onAccept: () => void;
    readonly onDismiss: () => void;
}

type FollowUpKey = 'followUp.real_estate' | 'followUp.vehicle';

function questionKey(kind: NetWorthKind): FollowUpKey {
    return kind === 'vehicle' ? 'followUp.vehicle' : 'followUp.real_estate';
}

export function FollowUpCallout({ kind, onAccept, onDismiss }: FollowUpCalloutProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <output className="block empty:hidden">
            {kind === null ? null : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent/30 bg-accent-soft px-4 py-3">
                    <p className="text-sm font-medium text-content">{t(questionKey(kind))}</p>
                    <div className="flex gap-2">
                        <Button variant="ghost" size="sm" onClick={onDismiss}>
                            {t('followUp.dismiss')}
                        </Button>
                        <Button size="sm" onClick={onAccept}>
                            {t('followUp.action')}
                        </Button>
                    </div>
                </div>
            )}
        </output>
    );
}
