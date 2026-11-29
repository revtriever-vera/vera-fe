import type { paths } from '@/shared/lib/api/schema';

type TaxReportOperation = paths['/tax-report']['get'];

export type TaxReportResponse = TaxReportOperation['responses']['200']['content']['application/json'];
export type TaxReportHolder = TaxReportResponse['holders'][number];
export type TaxReportAsset = TaxReportHolder['assets'][number];
export type TaxReportHolding = NonNullable<TaxReportAsset['current']>;
export type TaxReportToday = NonNullable<TaxReportAsset['today']>;
export type TaxReportStatus = TaxReportAsset['status'];
export type TaxReportReason = NonNullable<TaxReportAsset['reason']>;
export type FromStatementItem = TaxReportHolder['fromStatements'][number];
export type FromStatementReason = FromStatementItem['reason'];
export type TaxReportCodesFrom = TaxReportResponse['codesFrom'];

export const TAX_REPORT_STATUSES = {
    verified: 'verified',
    incompleteHistory: 'incomplete_history',
    noHistory: 'no_history'
} as const satisfies Record<string, TaxReportStatus>;

export const TAX_REPORT_YEAR_OUT_OF_RANGE: string = 'tax_report.year_out_of_range';

export const REPORT_YEAR_BOUNDS = { min: 2000, max: 2100 } as const;

export const REPORT_YEARS_SHOWN: number = 6;

export const COPY_FIELDS = ['group', 'code', 'cnpj', 'description', 'previous', 'current'] as const;

export type CopyField = (typeof COPY_FIELDS)[number];

export const REPORT_CURRENCY: string = 'BRL';

export const QUANTITY_DECIMALS: number = 8;
