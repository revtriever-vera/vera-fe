import type { ReactElement } from 'react';
import { TriangleAlert } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Money } from '@/shared/ui/money';
import { declarationAmount, formatCnpj } from '../lib/declaration-format';
import type { IncomeReviewNote, IncomeRow } from '../lib/income-blocks';
import { REPORT_CURRENCY, type IncomePayer } from '../types';
import { DeclarationField, type DeclarationValue } from './declaration-field';

type Translate = UseTranslationResponse<'portfolioTaxReport', undefined>['t'];

export interface IncomePayerRowProps {
    readonly row: IncomeRow;
    readonly code: string | null;
}

function reviewText(t: Translate, note: IncomeReviewNote): string {
    return note.reason === null ? note.label : t(`income.reason.${note.reason}`);
}

function cnpjValue(payer: IncomePayer): DeclarationValue | null {
    return payer.issuerCnpj === null ? null : { shown: formatCnpj(payer.issuerCnpj), copied: payer.issuerCnpj };
}

function WithholdingNote(): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    return (
        <p className="flex items-start gap-1.5 text-xs text-content">
            <TriangleAlert className="mt-px size-3.5 shrink-0 text-caution" aria-hidden="true" />
            {t('income.withholding')}
        </p>
    );
}

export function IncomePayerRow({ row, code }: IncomePayerRowProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTaxReport', undefined> = useTranslation('portfolioTaxReport');
    const { payer, note }: IncomeRow = row;
    const context: string =
        code === null ? t('income.reviewContext', { symbol: payer.symbol }) : t('income.codedContext', { symbol: payer.symbol, code });
    const amount: DeclarationValue = {
        shown: <Money amountMinor={payer.amountMinor} currency={REPORT_CURRENCY} className="whitespace-nowrap" />,
        copied: declarationAmount(payer.amountMinor)
    };
    return (
        <li className="flex flex-col gap-3 px-4 py-3">
            <div className="flex flex-col gap-0.5">
                <p className="flex flex-wrap items-baseline gap-x-2 text-sm font-semibold text-content">
                    {payer.symbol}
                    <span className="font-normal text-content-muted">{payer.name}</span>
                </p>
                {note === null ? null : <p className="text-xs text-content-muted">{reviewText(t, note)}</p>}
            </div>
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
                <DeclarationField label={t('field.cnpj')} symbol={context} value={cnpjValue(payer)} stacked />
                <DeclarationField label={t('income.amount')} symbol={context} value={amount} stacked />
            </dl>
            {payer.withholdingLikely ? <WithholdingNote /> : null}
        </li>
    );
}
