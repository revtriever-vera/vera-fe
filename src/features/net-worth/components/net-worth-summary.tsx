import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { InfoHint } from '@/shared/ui/info-hint';
import { Money } from '@/shared/ui/money';
import type { NetWorthOverview } from '../types';

export interface NetWorthSummaryProps {
    readonly overview: NetWorthOverview;
}

interface FigureProps {
    readonly label: string;
    readonly amountMinor: number;
    readonly currency: string;
}

function Figure({ label, amountMinor, currency }: FigureProps): ReactElement {
    return (
        <div className="flex min-w-0 flex-col gap-0.5">
            <dt className="text-xs font-medium text-content-muted">{label}</dt>
            <dd>
                <Money amountMinor={amountMinor} currency={currency} className="text-base font-semibold text-content" />
            </dd>
        </div>
    );
}

function Figures({ overview }: NetWorthSummaryProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const currency: string = overview.baseCurrency;
    return (
        <dl aria-label={t('summary.figures')} className="flex flex-wrap gap-x-8 gap-y-3">
            {overview.investments.included ? (
                <Figure label={t('summary.investments')} amountMinor={overview.investments.valueMinor} currency={currency} />
            ) : null}
            <Figure label={t('summary.assets')} amountMinor={overview.assetsMinor} currency={currency} />
            <Figure label={t('summary.debts')} amountMinor={overview.debtsMinor} currency={currency} />
        </dl>
    );
}

export function NetWorthSummary({ overview }: NetWorthSummaryProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const labelId: string = useId();
    return (
        <section aria-labelledby={labelId} className="surface-card flex flex-col gap-4 p-5">
            <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                    <h2 id={labelId} className="text-sm font-medium text-content-muted">
                        {t('summary.title')}
                    </h2>
                    <InfoHint title={t('summary.title')} text={t('summary.info')} />
                </div>
                <Money
                    amountMinor={overview.netMinor}
                    currency={overview.baseCurrency}
                    className="text-3xl font-extrabold tracking-tight"
                />
                <p className="text-sm text-content-muted">{t('summary.netHint')}</p>
            </div>
            <Figures overview={overview} />
            {overview.missingRate ? <p className="text-xs text-caution">{t('summary.missingRate')}</p> : null}
        </section>
    );
}
