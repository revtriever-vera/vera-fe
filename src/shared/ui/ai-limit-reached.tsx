import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { track } from '@/shared/lib/analytics';
import type { BillingState } from '@/shared/lib/billing/billing-context';
import { formatDayMonth } from '@/shared/lib/billing/billing-dates';
import { useBilling } from '@/shared/lib/billing/use-billing';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from './alert';
import { PremiumAction } from './premium-action';

export interface AiLimitReachedProps {
    readonly resetsAt: string | null;
}

export function AiLimitReached({ resetsAt }: AiLimitReachedProps): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const billing: BillingState = useBilling();
    const locale: SupportedLocale = useLocale();
    const detail: string =
        resetsAt === null ? t('limit.freeReachedNoDate') : t('limit.freeReached', { date: formatDayMonth(resetsAt, locale) });
    return (
        <Alert
            tone="caution"
            title={t('limit.freeReachedTitle')}
            detail={detail}
            action={
                <PremiumAction
                    action={billing.canManage ? 'premium' : 'ownerOnly'}
                    onClick={(): void => {
                        track('premium_gate_clicked', { feature: 'ai' });
                    }}
                />
            }
        />
    );
}
