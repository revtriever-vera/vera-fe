import type { paths } from '@/shared/lib/api/schema';

type TaxReportOperation = paths['/tax-report']['get'];

type GeneratedResponse = TaxReportOperation['responses']['200']['content']['application/json'];
type GeneratedHolder = GeneratedResponse['holders'][number];

export type TaxReportIncome = GeneratedHolder['income'];
export type IncomeGroup = TaxReportIncome['groups'][number];
export type IncomePayer = IncomeGroup['payers'][number];
export type IncomeSheet = IncomeGroup['sheet'];
export type IncomeReviewReason = NonNullable<IncomeGroup['reason']>;
export type SaleMonth = GeneratedHolder['saleMonths'][number];

export type TaxReportHolder = Omit<GeneratedHolder, 'income' | 'saleMonths'> & {
    readonly income?: TaxReportIncome;
    readonly saleMonths?: readonly SaleMonth[];
};
export type TaxReportResponse = Omit<GeneratedResponse, 'holders'> & { readonly holders: readonly TaxReportHolder[] };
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

export const TAX_REPORT_REASONS = {
    bonusCost: 'bonus_cost'
} as const satisfies Record<string, TaxReportReason>;

export const INCOME_SHEETS = {
    exempt: 'exempt',
    exclusive: 'exclusive',
    review: 'review'
} as const satisfies Record<string, IncomeSheet>;

export const INCOME_SOURCES = {
    statement: 'statement',
    none: 'none'
} as const satisfies Record<string, TaxReportIncome['source']>;

export const INCOME_REVIEW_REASONS = [
    'bdr_income',
    'etf_income',
    'stock_other_income',
    'fii_other_income',
    'interest_or_staking',
    'outside_b3'
] as const satisfies readonly IncomeReviewReason[];

export const STOCK_SALES_REVIEW_LIMIT_MINOR: number = 2_000_000;

export const REVAR_URL: string = 'https://www.gov.br/pt-br/servicos/apurar-imposto-sobre-renda-variavel';

export const SALE_NOTES = {
    stocks: 'stocks',
    others: 'others',
    unknown: 'unknown'
} as const;

export type SaleNote = (typeof SALE_NOTES)[keyof typeof SALE_NOTES];

export const TAX_REPORT_YEAR_OUT_OF_RANGE: string = 'tax_report.year_out_of_range';

export const REPORT_YEAR_BOUNDS = { min: 2000, max: 2100 } as const;

export type ReportYearRange = Pick<GeneratedResponse, 'minYear' | 'maxYear'>;

export const COPY_FIELDS = ['group', 'code', 'cnpj', 'description', 'previous', 'current'] as const;

export type CopyField = (typeof COPY_FIELDS)[number];

export const REPORT_CURRENCY: string = 'BRL';

export const QUANTITY_DECIMALS: number = 8;
