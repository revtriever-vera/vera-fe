import { personName, type PortfolioPerson } from '../../lib/holder-filter';
import type { FromStatementItem, SaleMonth, TaxReportAsset, TaxReportHolder, TaxReportIncome } from '../types';
import { mergeIncome } from './merge-income';
import { mergeSaleMonths } from './sale-months';

const ACCOUNT_KEY: string = 'account';

export interface HolderGroup {
    readonly key: string;
    readonly title: string | null;
    readonly assets: readonly TaxReportAsset[];
    readonly fromStatements: readonly FromStatementItem[];
    readonly income: TaxReportIncome | undefined;
    readonly saleMonths: readonly SaleMonth[] | undefined;
}

export interface HolderNames {
    readonly people: readonly PortfolioPerson[];
    readonly account: string;
}

function titleOf(holder: TaxReportHolder, names: HolderNames): string {
    return holder.holderUserId === null ? names.account : personName(names.people, holder.holderUserId);
}

export function holderGroups(holders: readonly TaxReportHolder[], multi: boolean, names: HolderNames): readonly HolderGroup[] {
    if (multi) {
        return holders.map((holder: TaxReportHolder): HolderGroup => ({
            key: holder.holderUserId ?? ACCOUNT_KEY,
            title: titleOf(holder, names),
            assets: holder.assets,
            fromStatements: holder.fromStatements,
            income: holder.income,
            saleMonths: holder.saleMonths
        }));
    }
    return [
        {
            key: ACCOUNT_KEY,
            title: null,
            assets: holders.flatMap((holder: TaxReportHolder): readonly TaxReportAsset[] => holder.assets),
            fromStatements: holders.flatMap((holder: TaxReportHolder): readonly FromStatementItem[] => holder.fromStatements),
            income: mergeIncome(holders.map((holder: TaxReportHolder): TaxReportIncome | undefined => holder.income)),
            saleMonths: mergeSaleMonths(holders.map((holder: TaxReportHolder): readonly SaleMonth[] | undefined => holder.saleMonths))
        }
    ];
}
