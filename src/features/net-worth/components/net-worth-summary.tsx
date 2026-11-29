import { useId, type ReactElement } from 'react';
import { Trans, useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Money } from '@/shared/ui/money';
import type { NetWorthOverview } from '../types';

export interface NetWorthSummaryProps {
    readonly overview: NetWorthOverview;
}

function AmountLine({
    i18nKey,
    amountMinor,
    currency
}: {
    readonly i18nKey: 'summary.have' | 'summary.owe';
    readonly amountMinor: number;
    readonly currency: string;
}): ReactElement {
    return (
        <span>
            <Trans
                i18nKey={i18nKey}
                ns="netWorth"
                components={{ amount: <Money amountMinor={amountMinor} currency={currency} className="font-semibold text-content" /> }}
            />
        </span>
    );
}

export function NetWorthSummary({ overview }: NetWorthSummaryProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const labelId: string = useId();
    const haveMinor: number = overview.investments.valueMinor + overview.assetsMinor;
    return (
        <section aria-labelledby={labelId} className="surface-card flex flex-col gap-3 p-5">
            <div className="flex flex-col gap-1">
                <h3 id={labelId} className="text-sm font-medium text-content-muted">
                    {t('summary.net')}
                </h3>
                <Money
                    amountMinor={overview.netMinor}
                    currency={overview.baseCurrency}
                    className="text-3xl font-extrabold tracking-tight"
                />
            </div>
            <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-content-muted">
                <AmountLine i18nKey="summary.have" amountMinor={haveMinor} currency={overview.baseCurrency} />
                <AmountLine i18nKey="summary.owe" amountMinor={overview.debtsMinor} currency={overview.baseCurrency} />
            </p>
            {overview.missingRate ? <p className="text-xs text-caution">{t('summary.missingRate')}</p> : null}
        </section>
    );
}
