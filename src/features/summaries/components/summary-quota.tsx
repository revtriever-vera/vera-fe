import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { BillingState } from '@/shared/lib/billing/billing-context';
import { formatDayMonth, periodMonthName, usedPercent } from '@/shared/lib/billing/billing-dates';
import { useBilling } from '@/shared/lib/billing/use-billing';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { AiLimitReached } from '@/shared/ui/ai-limit-reached';
import { Alert } from '@/shared/ui/alert';
import type { SummaryView } from '../types';

export function QuotaPausedNotice({ resetsAt }: { readonly resetsAt: string | null }): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const locale: SupportedLocale = useLocale();
    const billing: BillingState = useBilling();
    if (billing.plan === 'free') {
        return <AiLimitReached resetsAt={resetsAt} />;
    }
    const title: string =
        resetsAt === null ? t('banner.pausedTitleNoDate') : t('banner.pausedTitle', { date: formatDayMonth(resetsAt, locale) });
    return <Alert tone="critical" title={title} detail={t('banner.paused')} />;
}

export function SummaryQuota({ usage }: { readonly usage: SummaryView['usage'] }): ReactElement | null {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const locale: SupportedLocale = useLocale();
    if (usage.state === 'paused') {
        return <QuotaPausedNotice resetsAt={usage.resetsAt} />;
    }
    if (usage.state === 'warning') {
        const date: string = formatDayMonth(usage.resetsAt, locale);
        const percent: number = usedPercent(usage.usedBps);
        const month: string = periodMonthName(usage.resetsAt, locale);
        return <Alert tone="caution" title={t('banner.warningTitle', { percent, month })} detail={t('banner.warning', { date })} />;
    }
    return null;
}
