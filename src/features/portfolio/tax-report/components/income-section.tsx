import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ImportOperationsButton } from '../../imports/components/import-operations-button';
import { incomeBlocks, type IncomeBlock } from '../lib/income-blocks';
import type { TaxReportIncome } from '../types';
import { IncomeBlockCard } from './income-block';
import { deeper, SectionHeading, type HeadingLevel } from './section-heading';
import { InfoHint } from '@/shared/ui/info-hint';

export interface IncomeSectionProps {
    readonly income: TaxReportIncome | undefined;
    readonly year: number;
    readonly level: HeadingLevel;
}

function NoIncome({ year }: { readonly year: number }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <div className="flex flex-col items-start gap-3">
            <p className="text-sm text-content-muted">{t('income.none', { year })}</p>
            <ImportOperationsButton />
        </div>
    );
}

export function IncomeSection({ income, year, level }: IncomeSectionProps): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const titleId: string = useId();
    if (income === undefined) {
        return null;
    }
    const blocks: readonly IncomeBlock[] = incomeBlocks(income.groups);
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
                <SectionHeading level={level} id={titleId} className="text-base font-semibold text-content">
                    {t('income.title', { year })}
                </SectionHeading>
                <InfoHint title={t('income.title', { year })} text={t('income.info')} />
            </div>
            {blocks.length === 0 ? (
                <NoIncome year={year} />
            ) : (
                <ul className="flex flex-col gap-3">
                    {blocks.map((block: IncomeBlock): ReactElement => (
                        <IncomeBlockCard key={block.key} block={block} level={deeper(level)} />
                    ))}
                </ul>
            )}
        </section>
    );
}
