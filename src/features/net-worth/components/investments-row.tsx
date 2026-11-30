import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { ChevronRight, TrendingUp } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Money } from '@/shared/ui/money';
import type { NetWorthOverview } from '../types';
import { RowShell } from './row-shell';

export interface InvestmentsRowProps {
    readonly overview: NetWorthOverview;
}

export function InvestmentsRow({ overview }: InvestmentsRowProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const missing: number = overview.investments.missingQuotes;
    return (
        <RowShell
            icon={TrendingUp}
            name={t('investments.name')}
            meta={
                <>
                    <Link
                        to="/portfolio/assets"
                        className="inline-flex items-center gap-0.5 font-semibold text-accent-strong underline-offset-4 hover:underline"
                    >
                        {t('investments.link')}
                        <ChevronRight aria-hidden="true" className="size-3.5" />
                    </Link>
                    {missing > 0 ? <span className="text-caution">{t('investments.missingQuotes', { count: missing })}</span> : null}
                </>
            }
            value={<Money amountMinor={overview.investments.valueMinor} currency={overview.baseCurrency} />}
        />
    );
}
