import type { paths } from './schema';

export type PendingCardIssue = 'missing_card_statement' | 'card_total_mismatch' | 'ambiguous_card_payment';

export type PendingSurplusReason = 'incomplete_month' | PendingCardIssue | 'unverified_inflows';

export type PendingEntryKind = 'income' | 'expense' | 'refund' | 'unverified_inflow' | 'card_payment';

export interface PendingSurplusCoverage {
    confirmed: boolean;
    revision: string | null;
    complete: boolean;
    incompleteAccountIds: string[];
}

export interface PendingSurplusEntry {
    transactionId: string;
    accountId: string;
    categoryId: string | null;
    date: string;
    description: string;
    kind: PendingEntryKind;
    amountMinor: number;
    countedMinor: number;
    cardIssue: PendingCardIssue | null;
    refundOfId: string | null;
}

export interface PendingMonthlySurplus {
    status: 'certain' | 'partial' | 'no_income';
    reasons: PendingSurplusReason[];
    incomeMinor: number;
    expensesMinor: number;
    savedMinor: number | null;
    undetailedCardMinor: number;
    unverifiedInflowMinor: number;
    coverage: PendingSurplusCoverage;
    entries: PendingSurplusEntry[];
}

export interface PendingSimilarTransaction {
    transactionId: string;
    existingTransactionId: string;
    date: string;
    amountMinor: number;
    description: string;
    existingDate: string;
    existingDescription: string;
}

export interface PendingCoverageChangeBody {
    month: string;
    confirmed: boolean;
    expectedRevision: string | null;
}

export interface PendingCoverageResult {
    month: string;
    confirmed: boolean;
    revision: string | null;
    previousConfirmed: boolean;
    outcome: 'changed' | 'unchanged' | 'conflict';
}

interface PendingJson<Body> {
    headers: {
        [name: string]: unknown;
    };
    content: {
        'application/json': Body;
    };
}

type AuthMePath = paths['/auth/me'];
type AuthMe200 = AuthMePath['get']['responses']['200']['content']['application/json'];

type SummaryPath = paths['/spending/summary'];
type Summary200 = SummaryPath['get']['responses']['200']['content']['application/json'];

type ImportsPath = paths['/spending/imports'];
type ImportsPostBody = ImportsPath['post']['requestBody']['content']['multipart/form-data'];
type ImportsPost201 = ImportsPath['post']['responses']['201']['content']['application/json'];

type ImportByIdPath = paths['/spending/imports/{id}'];
type ImportDelete200 = ImportByIdPath['delete']['responses']['200']['content']['application/json'];

export interface PendingPathOverrides {
    '/auth/me': Omit<AuthMePath, 'get'> & {
        get: Omit<AuthMePath['get'], 'responses'> & {
            responses: Omit<AuthMePath['get']['responses'], 200> & {
                200: PendingJson<AuthMe200 & { newVeraEnabled?: boolean }>;
            };
        };
    };
    '/spending/summary': Omit<SummaryPath, 'get'> & {
        get: Omit<SummaryPath['get'], 'parameters' | 'responses'> & {
            parameters: Omit<SummaryPath['get']['parameters'], 'query'> & {
                query?: {
                    month?: string;
                    includeSurplus?: 'true' | 'false';
                };
            };
            responses: Omit<SummaryPath['get']['responses'], 200> & {
                200: PendingJson<Summary200 & { surplus?: PendingMonthlySurplus }>;
            };
        };
    };
    '/spending/summary/coverage': {
        parameters: {
            query?: never;
            header?: never;
            path?: never;
            cookie?: never;
        };
        get?: never;
        put: {
            parameters: {
                query?: never;
                header?: never;
                path?: never;
                cookie?: never;
            };
            requestBody: {
                content: {
                    'application/json': PendingCoverageChangeBody;
                };
            };
            responses: {
                200: PendingJson<PendingCoverageResult>;
            };
        };
        post?: never;
        delete?: never;
        options?: never;
        head?: never;
        patch?: never;
        trace?: never;
    };
    '/spending/imports': Omit<ImportsPath, 'post'> & {
        post: Omit<ImportsPath['post'], 'requestBody' | 'responses'> & {
            requestBody: {
                content: {
                    'multipart/form-data': Omit<ImportsPostBody, 'format'> & {
                        format?: ImportsPostBody['format'];
                    };
                };
            };
            responses: Omit<ImportsPath['post']['responses'], 201> & {
                201: PendingJson<ImportsPost201 & { similar?: PendingSimilarTransaction[] }>;
            };
        };
    };
    '/spending/imports/{id}': Omit<ImportByIdPath, 'delete'> & {
        delete: Omit<ImportByIdPath['delete'], 'responses'> & {
            responses: Omit<ImportByIdPath['delete']['responses'], 200> & {
                200: PendingJson<ImportDelete200 & { restored?: number; skipped?: string[] }>;
            };
        };
    };
}
