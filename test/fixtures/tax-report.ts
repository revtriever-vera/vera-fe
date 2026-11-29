import type {
    FromStatementItem,
    IncomeGroup,
    IncomePayer,
    SaleMonth,
    TaxReportAsset,
    TaxReportHolder,
    TaxReportIncome,
    TaxReportResponse
} from '@/features/portfolio/tax-report/types';

export function taxAsset(overrides: Partial<TaxReportAsset> = {}): TaxReportAsset {
    return {
        assetId: '00000000-0000-4000-8000-0000000000a1',
        symbol: 'PETR4',
        name: 'Petrobras PN',
        kind: 'stock',
        previous: { date: '2024-12-31', quantity: '100', costMinor: 300000 },
        current: { date: '2025-12-31', quantity: '150', costMinor: 525000 },
        today: { quantity: '150', costMinor: 525000 },
        status: 'verified',
        reason: null,
        operationsCount: 3,
        firstTradeDate: '2024-03-10',
        lastTradeDate: '2025-08-05',
        group: '03',
        code: '01',
        issuerCnpj: '33000167000101',
        description: '150 ações de Petrobras PN (PETR4), CNPJ 33.000.167/0001-01, custo médio de R$ 35,00 por unidade.',
        ...overrides
    };
}

export function incompleteAsset(overrides: Partial<TaxReportAsset> = {}): TaxReportAsset {
    return taxAsset({
        assetId: '00000000-0000-4000-8000-0000000000a2',
        symbol: 'WEGE3',
        name: 'WEG ON',
        previous: { date: '2024-12-31', quantity: '0', costMinor: 0 },
        current: { date: '2025-12-31', quantity: '50', costMinor: 200000 },
        today: { quantity: '150', costMinor: 500000 },
        status: 'incomplete_history',
        reason: 'position_mismatch',
        operationsCount: 1,
        firstTradeDate: '2025-04-01',
        lastTradeDate: '2025-04-01',
        issuerCnpj: null,
        description: '50 ações de WEG ON (WEGE3), custo médio de R$ 40,00 por unidade.',
        ...overrides
    });
}

export function manualAsset(overrides: Partial<TaxReportAsset> = {}): TaxReportAsset {
    return taxAsset({
        assetId: '00000000-0000-4000-8000-0000000000a3',
        symbol: 'ITSA4',
        name: 'Itaúsa PN',
        previous: null,
        current: null,
        today: { quantity: '300', costMinor: 270000 },
        status: 'no_history',
        reason: null,
        operationsCount: 0,
        firstTradeDate: null,
        lastTradeDate: null,
        issuerCnpj: null,
        description: null,
        ...overrides
    });
}

export function fromStatement(overrides: Partial<FromStatementItem> = {}): FromStatementItem {
    return { label: 'CDB Banco Exemplo 2027', institution: 'Banco Exemplo', reason: 'fixed_income', ...overrides };
}

export function incomePayer(overrides: Partial<IncomePayer> = {}): IncomePayer {
    return {
        assetId: '00000000-0000-4000-8000-0000000000a1',
        symbol: 'PETR4',
        name: 'Petrobras PN',
        issuerCnpj: '33000167000101',
        amountMinor: 15000,
        withholdingLikely: false,
        ...overrides
    };
}

export function dividendGroup(payers: IncomePayer[] = [incomePayer()]): IncomeGroup {
    return { sheet: 'exempt', code: '09', reason: null, label: 'Lucros e dividendos', payers };
}

export function jcpGroup(payers: IncomePayer[] = [incomePayer({ amountMinor: 8500 })]): IncomeGroup {
    return { sheet: 'exclusive', code: '10', reason: null, label: 'Juros sobre capital próprio, como creditado na B3', payers };
}

export function fiiIncomeGroup(payers: IncomePayer[] = [fiiPayer()]): IncomeGroup {
    return { sheet: 'exempt', code: '99', reason: null, label: 'Rendimentos de FII', payers };
}

export function fiiPayer(overrides: Partial<IncomePayer> = {}): IncomePayer {
    return incomePayer({
        assetId: '00000000-0000-4000-8000-0000000000b1',
        symbol: 'HGLG11',
        name: 'CSHG Logística',
        issuerCnpj: '11728688000147',
        amountMinor: 4200,
        ...overrides
    });
}

export function bdrReviewGroup(payers: IncomePayer[] = [bdrPayer()]): IncomeGroup {
    return { sheet: 'review', code: null, reason: 'bdr_income', label: 'Rendimento de BDR não é isento. Confira com o informe.', payers };
}

export function bdrPayer(overrides: Partial<IncomePayer> = {}): IncomePayer {
    return incomePayer({
        assetId: '00000000-0000-4000-8000-0000000000c1',
        symbol: 'AAPL34',
        name: 'Apple DRN',
        issuerCnpj: null,
        amountMinor: 320,
        ...overrides
    });
}

export function taxIncome(groups: IncomeGroup[] = [dividendGroup(), jcpGroup(), fiiIncomeGroup(), bdrReviewGroup()]): TaxReportIncome {
    return { source: groups.length === 0 ? 'none' : 'statement', groups };
}

export function saleMonth(overrides: Partial<SaleMonth> = {}): SaleMonth {
    return { month: '2025-03', stocksSoldMinor: 2200000, otherSoldMinor: 0, review: true, unknownAmount: false, ...overrides };
}

export function saleMonths(): SaleMonth[] {
    return [
        saleMonth(),
        saleMonth({ month: '2025-08', stocksSoldMinor: 225000, review: false }),
        saleMonth({ month: '2025-09', stocksSoldMinor: 0, otherSoldMinor: 105000 })
    ];
}

export function taxHolder(overrides: Partial<TaxReportHolder> = {}): TaxReportHolder {
    return { holderUserId: null, assets: [taxAsset()], fromStatements: [], ...overrides };
}

export function taxReport(overrides: Partial<TaxReportResponse> = {}): TaxReportResponse {
    return {
        year: 2025,
        partial: false,
        minYear: 2024,
        maxYear: 2026,
        codesFrom: { exercise: 2026, checkedOn: '2026-11-28', declarationExercise: 2026 },
        holders: [taxHolder()],
        ...overrides
    };
}

export function emptyTaxReport(): TaxReportResponse {
    return taxReport({
        year: 2026,
        partial: true,
        minYear: 2026,
        maxYear: 2026,
        codesFrom: { exercise: 2026, checkedOn: '2026-11-28', declarationExercise: 2027 },
        holders: []
    });
}
