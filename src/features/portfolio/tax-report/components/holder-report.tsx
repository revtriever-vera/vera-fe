import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { HolderGroup } from '../lib/holder-groups';
import type { TaxReportAsset } from '../types';
import { FromStatementsList } from './from-statements-list';
import { HoldingCard } from './holding-card';
import { IncomeSection } from './income-section';
import { SaleMonthsSection } from './sale-months-section';
import { deeper, SectionHeading, type HeadingLevel } from './section-heading';
import { InfoHint } from '@/shared/ui/info-hint';

export interface HolderReportProps {
    readonly group: HolderGroup;
    readonly year: number;
    readonly partial: boolean;
}

interface AssetsSectionProps extends HolderReportProps {
    readonly level: HeadingLevel;
}

function AssetsSection({ group, year, partial, level }: AssetsSectionProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const titleId: string = useId();
    return (
        <section aria-labelledby={titleId} className="flex flex-col gap-2">
            <div className="flex items-center gap-1.5">
                <SectionHeading level={level} id={titleId} className="text-base font-semibold text-content">
                    {t('assets.title')}
                </SectionHeading>
                <InfoHint title={t('assets.title')} text={t('assets.info')} />
            </div>
            {group.assets.length === 0 ? (
                <p className="text-sm text-content-muted">{t('assets.none')}</p>
            ) : (
                <ul className="flex flex-col gap-3">
                    {group.assets.map((asset: TaxReportAsset): ReactElement => (
                        <HoldingCard key={asset.assetId} asset={asset} year={year} partial={partial} level={deeper(level)} />
                    ))}
                </ul>
            )}
        </section>
    );
}

export function HolderReport({ group, year, partial }: HolderReportProps): ReactElement {
    const titleId: string = useId();
    const level: HeadingLevel = group.title === null ? 3 : 4;
    return (
        <section aria-labelledby={group.title === null ? undefined : titleId} className="flex flex-col gap-6">
            {group.title === null ? null : (
                <h3 id={titleId} className="text-lg font-bold text-content">
                    {group.title}
                </h3>
            )}
            <AssetsSection group={group} year={year} partial={partial} level={level} />
            <FromStatementsList items={group.fromStatements} level={level} />
            <IncomeSection income={group.income} year={year} level={level} />
            <SaleMonthsSection months={group.saleMonths} year={year} level={level} />
        </section>
    );
}
