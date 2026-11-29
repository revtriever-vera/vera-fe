import type { FromStatementItem, TaxReportAsset, TaxReportHolder, TaxReportResponse } from '@/features/portfolio/tax-report/types';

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

export function taxHolder(overrides: Partial<TaxReportHolder> = {}): TaxReportHolder {
    return { holderUserId: null, assets: [taxAsset()], fromStatements: [], ...overrides };
}

export function taxReport(overrides: Partial<TaxReportResponse> = {}): TaxReportResponse {
    return {
        year: 2025,
        partial: false,
        codesFrom: { exercise: 2026, checkedOn: '2026-11-28', declarationExercise: 2026 },
        holders: [taxHolder()],
        ...overrides
    };
}

export function emptyTaxReport(): TaxReportResponse {
    return taxReport({
        year: 2026,
        partial: true,
        codesFrom: { exercise: 2026, checkedOn: '2026-11-28', declarationExercise: 2027 },
        holders: []
    });
}
