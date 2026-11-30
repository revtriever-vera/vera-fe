import { useId, type ReactElement } from 'react';
import { ExternalLink } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { needsReview } from '../lib/sale-months';
import { REVAR_URL, type SaleMonth } from '../types';
import { SaleMonthItem } from './sale-month-item';
import { deeper, SectionHeading, type HeadingLevel } from './section-heading';
import { InfoHint } from '@/shared/ui/info-hint';

export interface SaleMonthsSectionProps {
    readonly months: readonly SaleMonth[] | undefined;
    readonly year: number;
    readonly level: HeadingLevel;
}

function RevarLink(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <a
            href={REVAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-9 items-center gap-1.5 self-start text-sm font-semibold text-content underline underline-offset-2"
        >
            {t('sales.revar')} <ExternalLink className="size-3.5 shrink-0" aria-hidden="true" />
            <span className="sr-only">{t('sales.newTab')}</span>
        </a>
    );
}

export function SaleMonthsSection({ months, year, level }: SaleMonthsSectionProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const titleId: string = useId();
    if (months === undefined) {
        return null;
    }
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
                <SectionHeading level={level} id={titleId} className="text-base font-semibold text-content">
                    {t('sales.title')}
                </SectionHeading>
                <InfoHint title={t('sales.title')} text={t('sales.info')} />
            </div>
            {months.length === 0 ? (
                <p className="text-sm text-content-muted">{t('sales.none', { year })}</p>
            ) : (
                <ul className="surface-card divide-y divide-border">
                    {months.map((month: SaleMonth): ReactElement => (
                        <SaleMonthItem key={month.month} month={month} level={deeper(level)} />
                    ))}
                </ul>
            )}
            {needsReview(months) ? <RevarLink /> : null}
        </section>
    );
}
