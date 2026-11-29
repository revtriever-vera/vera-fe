import { useId, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Money } from '@/shared/ui/money';
import { formatQuantity } from '../../assets/lib/format-quantity';
import { declarationAmount, formatCnpj } from '../lib/declaration-format';
import { yearEnd } from '../lib/report-year';
import { QUANTITY_DECIMALS, REPORT_CURRENCY, TAX_REPORT_STATUSES, type TaxReportAsset, type TaxReportHolding } from '../types';
import { DeclarationField, type DeclarationValue } from './declaration-field';
import { HoldingStatus } from './holding-status';
import { SectionHeading, type HeadingLevel } from './section-heading';

interface SituationProps {
    readonly asset: TaxReportAsset;
    readonly year: number;
    readonly partial: boolean;
}

export interface HoldingCardProps extends SituationProps {
    readonly level: HeadingLevel;
}

function textValue(value: string | null): DeclarationValue | null {
    return value === null ? null : { shown: value, copied: value };
}

function costValue(holding: TaxReportHolding | null): DeclarationValue | null {
    if (holding?.costMinor === null || holding?.costMinor === undefined) {
        return null;
    }
    return {
        shown: <Money amountMinor={holding.costMinor} currency={REPORT_CURRENCY} className="whitespace-nowrap" />,
        copied: declarationAmount(holding.costMinor)
    };
}

function SituationFields({ asset, year, partial }: SituationProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const locale: SupportedLocale = useLocale();
    const quantityHint = (holding: TaxReportHolding | null): string | undefined =>
        holding === null ? undefined : t('quantity', { quantity: formatQuantity(holding.quantity, QUANTITY_DECIMALS, locale) });
    const unverified: boolean = asset.status !== TAX_REPORT_STATUSES.verified;
    const currentLabel: string = partial ? t('field.today') : t('field.situation', { date: formatIsoDate(yearEnd(year), locale) });
    return (
        <>
            <DeclarationField
                label={t('field.situation', { date: formatIsoDate(yearEnd(year - 1), locale) })}
                symbol={asset.symbol}
                value={costValue(asset.previous)}
                hint={quantityHint(asset.previous)}
                stacked
                unverified={unverified}
            />
            <DeclarationField
                label={currentLabel}
                symbol={asset.symbol}
                value={costValue(asset.current)}
                hint={quantityHint(asset.current)}
                stacked
                unverified={unverified}
            />
        </>
    );
}

function IdentityFields({ asset }: { readonly asset: TaxReportAsset }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const cnpj: DeclarationValue | null =
        asset.issuerCnpj === null ? null : { shown: formatCnpj(asset.issuerCnpj), copied: asset.issuerCnpj };
    return (
        <>
            <DeclarationField label={t('field.group')} symbol={asset.symbol} value={textValue(asset.group)} />
            <DeclarationField label={t('field.code')} symbol={asset.symbol} value={textValue(asset.code)} />
            <DeclarationField label={t('field.cnpj')} symbol={asset.symbol} value={cnpj} wide />
            <DeclarationField
                label={t('field.description')}
                symbol={asset.symbol}
                value={textValue(asset.description)}
                wide
                unverified={asset.status !== TAX_REPORT_STATUSES.verified}
            />
        </>
    );
}

export function HoldingCard({ asset, year, partial, level }: HoldingCardProps): ReactElement {
    const titleId: string = useId();
    return (
        <li>
            <article aria-labelledby={titleId} className="surface-card flex flex-col gap-3 p-4">
                <div className="flex flex-col gap-2">
                    <SectionHeading
                        level={level}
                        id={titleId}
                        className="flex flex-wrap items-baseline gap-x-2 text-base font-semibold text-content"
                    >
                        {asset.symbol}
                        <span className="text-sm font-normal text-content-muted">{asset.name}</span>
                    </SectionHeading>
                    <HoldingStatus asset={asset} />
                </div>
                <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                    <IdentityFields asset={asset} />
                    {asset.status === TAX_REPORT_STATUSES.noHistory ? null : (
                        <SituationFields asset={asset} year={year} partial={partial} />
                    )}
                </dl>
            </article>
        </li>
    );
}
