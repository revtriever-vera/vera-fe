import type { ReactElement, ReactNode } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { formatMonthName } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { buttonVariants } from '@/shared/ui/button';
import { formatWholeMoney } from '../lib/sustain-view';
import type { Sustain } from '../types';

const BANKS_TAB: { readonly tab: string } = { tab: 'banks' };
const IMPORT_SEARCH: { readonly import: true } = { import: true };
const MONTH_LENGTH: number = 7;

function PendingMessage({ text, action }: { readonly text: string; readonly action: ReactNode }): ReactElement {
    const { canEdit } = useRole();
    return (
        <div className="flex flex-col items-start gap-3">
            <p className="numeric text-base font-semibold text-balance">{text}</p>
            {canEdit ? action : null}
        </div>
    );
}

function PortfolioPending(): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const action: ReactElement = (
        <Link to="/portfolio/get-started" className={buttonVariants({ variant: 'secondary' })}>
            {t('pending.portfolioAction')}
        </Link>
    );
    return <PendingMessage text={t('pending.portfolio')} action={action} />;
}

export function SustainPending({ sustain }: { readonly sustain: Sustain }): ReactElement {
    const { t }: UseTranslationResponse<'sustain', undefined> = useTranslation('sustain');
    const locale: SupportedLocale = useLocale();
    if (sustain.state === 'needs_portfolio_data') {
        return <PortfolioPending />;
    }
    const income: string = formatWholeMoney(sustain.sustainable?.monthlyMinor ?? 0, sustain.currency, locale);
    if (sustain.state === 'needs_spending_data') {
        const action: ReactElement = (
            <Link to="/settings/$tab" params={BANKS_TAB} search={IMPORT_SEARCH} className={buttonVariants({ variant: 'secondary' })}>
                {t('pending.spendingAction')}
            </Link>
        );
        return <PendingMessage text={t('pending.spending', { income })} action={action} />;
    }
    const month: string = formatMonthName((sustain.spending?.availableOn ?? '').slice(0, MONTH_LENGTH), locale);
    return <PendingMessage text={t('pending.closedMonth', { income, month })} action={null} />;
}
