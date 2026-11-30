import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format/number';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Card } from '@/shared/ui/card';
import { QuotaMeter } from '@/shared/ui/quota-meter';
import { aiCredits, usageCapCents } from '../lib/plan-limits';
import type { BillingMe, BillingUsage } from '../types';
import { InfoHint } from '@/shared/ui/info-hint';

export interface UsageCardProps {
    readonly me: BillingMe;
    readonly usage: BillingUsage;
}

function CapLine({ me, usage }: UsageCardProps): ReactElement | null {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const locale: SupportedLocale = useLocale();
    const cents: number | null = usageCapCents(usage, me.plan);
    if (cents === null || me.plan === 'self_hosted') {
        return null;
    }
    return (
        <p className="m-0 text-sm font-medium text-content">
            {t('planTab.usage.cap', { plan: t(`plan.${me.plan}`), credits: formatNumber(aiCredits(cents), locale) })}
        </p>
    );
}

export function UsageCard({ me, usage }: UsageCardProps): ReactElement {
    const { t }: UseTranslationResponse<'billing', undefined> = useTranslation('billing');
    const free: boolean = me.plan === 'free';
    const cents: number | null = usageCapCents(usage, me.plan);
    const credits: number | undefined = cents === null || me.plan === 'self_hosted' ? undefined : aiCredits(cents);
    return (
        <Card className="flex flex-col gap-3">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                    <h2 className="m-0 text-base font-semibold text-content">{t('planTab.usage.title')}</h2>
                    <InfoHint title={t('planTab.usage.title')} text={t('planTab.usage.info')} />
                </div>
                <CapLine me={me} usage={usage} />
                <p className="m-0 text-sm text-content-muted">{t(free ? 'planTab.usage.descriptionFree' : 'planTab.usage.description')}</p>
            </div>
            <QuotaMeter usage={usage} full withWhatsapp={!free} credits={credits} />
        </Card>
    );
}
