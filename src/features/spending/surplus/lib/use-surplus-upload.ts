import { useRef, useState, type RefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import { useCommitImport, type CommitImportInput } from '../../imports/api/use-commit-import.mutation';
import { usePreviewImport, type PreviewImportInput } from '../../imports/api/use-preview-import.mutation';
import { useUndoImport } from '../../imports/api/use-undo-import.mutation';
import type { ImportTarget } from '../../imports/lib/build-import-form-data';
import { loadSavedMapping, saveMapping } from '../../imports/lib/saved-mapping';
import { EMPTY_MAPPING_VALUES, toMappingFormValues, type CsvMapping, type MappingFormValues } from '../../imports/schemas/mapping.schema';
import type {
    AccountView,
    CoverageChangeBody,
    CoverageResult,
    ImportCreated,
    ImportPreview,
    ImportRemoved,
    SimilarTransaction
} from '../../types';
import { useConfirmCoverage } from '../api/use-confirm-coverage.mutation';
import {
    accountsAsCandidates,
    accountsByIdMap,
    officialLogoUrl,
    parseAccountCandidates,
    withOfficialLogos,
    type AccountCandidate
} from './account-candidates';
import { formatUndoMessage, surplusUploadErrorMessage, validateStatementFile } from './upload-validation';

export interface SurplusNotice {
    readonly kind: 'import' | 'coverage' | 'info';
    readonly tone: 'positive' | 'caution' | 'neutral';
    readonly text: string;
    readonly accountId: string | null;
    readonly accountLogoUrl: string | null;
    readonly accountName: string | null;
    readonly canSwitchAccount: boolean;
    readonly canUndo: boolean;
}

export interface PendingMappingState {
    readonly file: File;
    readonly columns: readonly string[];
    readonly initial: MappingFormValues;
}

export interface PendingAccountState {
    readonly mode: 'select' | 'switch';
    readonly file: File;
    readonly mapping?: CsvMapping;
    readonly candidates: readonly AccountCandidate[];
    readonly currentAccountId: string | null;
}

interface LastImport {
    readonly result: ImportCreated;
    readonly file: File;
    readonly mapping?: CsvMapping;
}

interface LastCoverage {
    readonly month: string;
    readonly previousConfirmed: boolean;
    readonly revision: string | null;
}

export interface UseSurplusUploadOptions {
    readonly accounts: readonly AccountView[];
    readonly onMonthImported: (month: string) => void;
    readonly onImportUndone: () => void;
}

export interface SurplusUploadController {
    readonly busy: boolean;
    readonly undoing: boolean;
    readonly confirmingCoverage: boolean;
    readonly error: string | null;
    readonly notice: SurplusNotice | null;
    readonly pendingMapping: PendingMappingState | null;
    readonly pendingAccount: PendingAccountState | null;
    readonly similar: readonly SimilarTransaction[];
    readonly uploadFile: (file: File) => Promise<void>;
    readonly submitMapping: (mapping: CsvMapping) => Promise<void>;
    readonly submitAccount: (target: ImportTarget) => Promise<void>;
    readonly openAccountSwitcher: () => void;
    readonly undoLastAction: () => Promise<void>;
    readonly confirmMonthComplete: (month: string, expectedRevision: string | null) => Promise<void>;
    readonly dismissSimilar: () => void;
    readonly cancelMapping: () => void;
    readonly cancelAccountPicker: () => void;
}

interface UploadState {
    readonly error: string | null;
    readonly notice: SurplusNotice | null;
    readonly lastImport: LastImport | null;
    readonly lastCoverage: LastCoverage | null;
    readonly pendingMapping: PendingMappingState | null;
    readonly pendingAccount: PendingAccountState | null;
    readonly similar: readonly SimilarTransaction[];
    readonly setError: (value: string | null) => void;
    readonly setNotice: (value: SurplusNotice | null) => void;
    readonly setLastImport: (value: LastImport | null) => void;
    readonly setLastCoverage: (value: LastCoverage | null) => void;
    readonly setPendingMapping: (value: PendingMappingState | null) => void;
    readonly setPendingAccount: (value: PendingAccountState | null) => void;
    readonly setSimilar: (value: readonly SimilarTransaction[]) => void;
}

interface UploadContext {
    readonly state: UploadState;
    readonly accounts: readonly AccountView[];
    readonly accountsById: ReadonlyMap<string, AccountView>;
    readonly t: TFunction<'newVera'>;
    readonly commit: UseMutationResult<ImportCreated, ApiError, CommitImportInput>;
    readonly preview: UseMutationResult<ImportPreview, ApiError, PreviewImportInput>;
    readonly undo: UseMutationResult<ImportRemoved, ApiError, string>;
    readonly coverage: UseMutationResult<CoverageResult, ApiError, CoverageChangeBody>;
    readonly onMonthImported: (month: string) => void;
    readonly onImportUndone: () => void;
}

interface SendOptions {
    readonly file: File;
    readonly mapping?: CsvMapping;
    readonly target?: ImportTarget;
    readonly moved: boolean;
    readonly detachedFrom?: string;
}

function isApiCode(error: unknown, code: string): error is ApiError {
    return error instanceof ApiError && error.problem.type === code;
}

function infoNotice(text: string, tone: 'positive' | 'caution' | 'neutral' = 'neutral'): SurplusNotice {
    return {
        kind: 'info',
        tone,
        text,
        accountId: null,
        accountLogoUrl: null,
        accountName: null,
        canSwitchAccount: false,
        canUndo: false
    };
}

function importNotice(
    t: TFunction<'newVera'>,
    created: ImportCreated,
    moved: boolean,
    accountsById: ReadonlyMap<string, AccountView>
): SurplusNotice {
    const account: AccountView | undefined = accountsById.get(created.accountId);
    const text: string = moved
        ? t('spending.notice.movedAccount', { account: created.accountName })
        : t('spending.notice.imported', { account: created.accountName, count: created.inserted });
    return {
        kind: 'import',
        tone: 'positive',
        text,
        accountId: created.accountId,
        accountLogoUrl: officialLogoUrl(account?.institutionLogoUrl),
        accountName: account?.institutionName ?? created.accountName,
        canSwitchAccount: true,
        canUndo: true
    };
}

function coverageNotice(t: TFunction<'newVera'>, result: CoverageResult, isUndo: boolean): SurplusNotice {
    if (result.outcome === 'conflict') {
        return infoNotice(t('spending.partial.conflictNotice'), 'caution');
    }
    if (isUndo) {
        return infoNotice(t('spending.partial.undoneNotice'), 'positive');
    }
    return {
        kind: 'coverage',
        tone: 'positive',
        text: t('spending.partial.confirmedNotice'),
        accountId: null,
        accountLogoUrl: null,
        accountName: null,
        canSwitchAccount: false,
        canUndo: result.outcome === 'changed'
    };
}

function savedMappingFor(fileName: string): MappingFormValues {
    const saved: CsvMapping | null = loadSavedMapping(fileName);
    return saved === null ? EMPTY_MAPPING_VALUES : toMappingFormValues(saved);
}

function useUploadState(): UploadState {
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<SurplusNotice | null>(null);
    const [lastImport, setLastImport] = useState<LastImport | null>(null);
    const [lastCoverage, setLastCoverage] = useState<LastCoverage | null>(null);
    const [pendingMapping, setPendingMapping] = useState<PendingMappingState | null>(null);
    const [pendingAccount, setPendingAccount] = useState<PendingAccountState | null>(null);
    const [similar, setSimilar] = useState<readonly SimilarTransaction[]>([]);
    return {
        error,
        notice,
        lastImport,
        lastCoverage,
        pendingMapping,
        pendingAccount,
        similar,
        setError,
        setNotice,
        setLastImport,
        setLastCoverage,
        setPendingMapping,
        setPendingAccount,
        setSimilar
    };
}

async function openMappingFor(file: File, ctx: UploadContext): Promise<void> {
    try {
        const result: ImportPreview = await ctx.preview.mutateAsync({ file });
        ctx.state.setPendingMapping({ file, columns: result.columns ?? [], initial: savedMappingFor(file.name) });
    } catch (error: unknown) {
        ctx.state.setError(surplusUploadErrorMessage(ctx.t, error instanceof Error ? error : null));
    }
}

async function handleSendError(error: unknown, options: SendOptions, ctx: UploadContext): Promise<void> {
    if (isApiCode(error, 'imports.account_selection_required')) {
        const candidates: readonly AccountCandidate[] = withOfficialLogos(parseAccountCandidates(error.problem.meta), ctx.accountsById);
        ctx.state.setPendingMapping(null);
        ctx.state.setPendingAccount({ mode: 'select', file: options.file, mapping: options.mapping, candidates, currentAccountId: null });
        return;
    }
    if (isApiCode(error, 'imports.mapping_required') && options.mapping === undefined) {
        await openMappingFor(options.file, ctx);
        return;
    }
    const reason: string = surplusUploadErrorMessage(ctx.t, error instanceof Error ? error : null);
    if (options.detachedFrom !== undefined) {
        ctx.state.setPendingAccount({
            mode: 'select',
            file: options.file,
            mapping: options.mapping,
            candidates: accountsAsCandidates(ctx.accounts),
            currentAccountId: null
        });
        ctx.state.setError(ctx.t('spending.errors.switchReuploadFailed', { account: options.detachedFrom, reason }));
        return;
    }
    ctx.state.setError(reason);
}

async function sendStatement(options: SendOptions, ctx: UploadContext): Promise<void> {
    try {
        const created: ImportCreated = await ctx.commit.mutateAsync({
            file: options.file,
            format: options.mapping === undefined ? undefined : 'csv_generic',
            mapping: options.mapping,
            target: options.target
        });
        ctx.state.setPendingMapping(null);
        ctx.state.setPendingAccount(null);
        ctx.state.setLastCoverage(null);
        ctx.state.setLastImport({ result: created, file: options.file, mapping: options.mapping });
        ctx.state.setSimilar(created.similar ?? []);
        ctx.state.setNotice(importNotice(ctx.t, created, options.moved, ctx.accountsById));
        if (created.periodEnd !== null && created.periodEnd.length >= 7) {
            ctx.onMonthImported(created.periodEnd.slice(0, 7));
        }
    } catch (error: unknown) {
        await handleSendError(error, options, ctx);
    }
}

async function switchAccountStatement(pending: PendingAccountState, target: ImportTarget, ctx: UploadContext): Promise<void> {
    const current: LastImport | null = ctx.state.lastImport;
    if (pending.mode !== 'switch' || current === null) {
        await sendStatement({ file: pending.file, mapping: pending.mapping, target, moved: false }, ctx);
        return;
    }
    const previousAccount: string = current.result.accountName;
    try {
        await ctx.undo.mutateAsync(current.result.id);
        ctx.state.setLastImport(null);
        ctx.state.setSimilar([]);
        ctx.state.setNotice(null);
    } catch {
        ctx.state.setError(ctx.t('spending.errors.undoFailed'));
        return;
    }
    await sendStatement({ file: pending.file, mapping: pending.mapping, target, moved: true, detachedFrom: previousAccount }, ctx);
}

async function updateCoverage(body: CoverageChangeBody, isUndo: boolean, ctx: UploadContext): Promise<void> {
    ctx.state.setError(null);
    try {
        const result: CoverageResult = await ctx.coverage.mutateAsync(body);
        ctx.state.setNotice(coverageNotice(ctx.t, result, isUndo));
        if (result.outcome === 'conflict' || isUndo) {
            ctx.state.setLastCoverage(null);
            return;
        }
        ctx.state.setLastImport(null);
        ctx.state.setLastCoverage({ month: result.month, previousConfirmed: result.previousConfirmed, revision: result.revision });
    } catch {
        ctx.state.setError(ctx.t('spending.errors.coverageFailed'));
    }
}

async function undoAction(ctx: UploadContext): Promise<void> {
    ctx.state.setError(null);
    if (ctx.state.notice?.kind === 'coverage' && ctx.state.lastCoverage !== null) {
        const { month, previousConfirmed, revision }: LastCoverage = ctx.state.lastCoverage;
        await updateCoverage({ month, confirmed: previousConfirmed, expectedRevision: revision }, true, ctx);
        return;
    }
    if (ctx.state.lastImport === null) {
        return;
    }
    try {
        const removed: ImportRemoved = await ctx.undo.mutateAsync(ctx.state.lastImport.result.id);
        ctx.state.setLastImport(null);
        ctx.state.setSimilar([]);
        ctx.state.setPendingAccount(null);
        ctx.state.setNotice(infoNotice(formatUndoMessage(ctx.t, removed), 'positive'));
        ctx.onImportUndone();
    } catch (error: unknown) {
        if (isApiCode(error, 'imports.import_not_found')) {
            ctx.state.setLastImport(null);
            ctx.state.setSimilar([]);
            ctx.state.setNotice(infoNotice(ctx.t('spending.notice.alreadyUndone')));
            return;
        }
        ctx.state.setError(ctx.t('spending.errors.undoFailed'));
    }
}

function useUploadContext(options: UseSurplusUploadOptions): UploadContext {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return {
        state: useUploadState(),
        accounts: options.accounts,
        accountsById: accountsByIdMap(options.accounts),
        t,
        commit: useCommitImport(),
        preview: usePreviewImport(),
        undo: useUndoImport(),
        coverage: useConfirmCoverage(),
        onMonthImported: options.onMonthImported,
        onImportUndone: options.onImportUndone
    };
}

function openSwitcherFor(ctx: UploadContext): void {
    const current: LastImport | null = ctx.state.lastImport;
    if (current === null) {
        return;
    }
    ctx.state.setError(null);
    ctx.state.setPendingAccount({
        mode: 'switch',
        file: current.file,
        mapping: current.mapping,
        candidates: accountsAsCandidates(ctx.accounts),
        currentAccountId: current.result.accountId
    });
}

async function uploadSelectedFile(file: File, ctx: UploadContext): Promise<void> {
    ctx.state.setError(null);
    const invalid: string | null = validateStatementFile(file, ctx.t);
    if (invalid !== null) {
        ctx.state.setError(invalid);
        return;
    }
    await sendStatement({ file, moved: false }, ctx);
}

async function applyMapping(mapping: CsvMapping, ctx: UploadContext): Promise<void> {
    const pending: PendingMappingState | null = ctx.state.pendingMapping;
    if (pending === null) {
        return;
    }
    ctx.state.setError(null);
    saveMapping(pending.file.name, mapping);
    await sendStatement({ file: pending.file, mapping, moved: false }, ctx);
}

async function applyAccount(target: ImportTarget, ctx: UploadContext): Promise<void> {
    const pending: PendingAccountState | null = ctx.state.pendingAccount;
    if (pending === null) {
        return;
    }
    ctx.state.setError(null);
    await switchAccountStatement(pending, target, ctx);
}

type UploadControllerBase = Omit<
    SurplusUploadController,
    'uploadFile' | 'submitMapping' | 'submitAccount' | 'undoLastAction' | 'confirmMonthComplete'
>;

function resolveNotice(notice: SurplusNotice | null, accountsById: ReadonlyMap<string, AccountView>): SurplusNotice | null {
    const accountId: string | null = notice?.accountId ?? null;
    if (notice === null || accountId === null) {
        return notice;
    }
    const account: AccountView | undefined = accountsById.get(accountId);
    if (account === undefined) {
        return notice;
    }
    return {
        ...notice,
        accountLogoUrl: officialLogoUrl(account.institutionLogoUrl) ?? notice.accountLogoUrl,
        accountName: account.institutionName ?? account.name
    };
}

function controllerBase(ctx: UploadContext): UploadControllerBase {
    return {
        busy: ctx.commit.isPending || ctx.preview.isPending || ctx.undo.isPending || ctx.coverage.isPending,
        undoing: ctx.undo.isPending,
        confirmingCoverage: ctx.coverage.isPending,
        error: ctx.state.error,
        notice: resolveNotice(ctx.state.notice, ctx.accountsById),
        pendingMapping: ctx.state.pendingMapping,
        pendingAccount: ctx.state.pendingAccount,
        similar: ctx.state.similar,
        openAccountSwitcher: (): void => {
            openSwitcherFor(ctx);
        },
        dismissSimilar: (): void => {
            ctx.state.setSimilar([]);
        },
        cancelMapping: (): void => {
            ctx.state.setPendingMapping(null);
        },
        cancelAccountPicker: (): void => {
            ctx.state.setPendingAccount(null);
        }
    };
}

export function useSurplusUpload(options: UseSurplusUploadOptions): SurplusUploadController {
    const ctx: UploadContext = useUploadContext(options);
    const lockRef: RefObject<boolean> = useRef<boolean>(false);
    const run = async (work: () => Promise<void>): Promise<void> => {
        if (lockRef.current) {
            return;
        }
        lockRef.current = true;
        try {
            await work();
        } finally {
            lockRef.current = false;
        }
    };
    return {
        ...controllerBase(ctx),
        uploadFile: (file: File): Promise<void> => run((): Promise<void> => uploadSelectedFile(file, ctx)),
        submitMapping: (mapping: CsvMapping): Promise<void> => run((): Promise<void> => applyMapping(mapping, ctx)),
        submitAccount: (target: ImportTarget): Promise<void> => run((): Promise<void> => applyAccount(target, ctx)),
        undoLastAction: (): Promise<void> => run((): Promise<void> => undoAction(ctx)),
        confirmMonthComplete: (month: string, expectedRevision: string | null): Promise<void> =>
            run((): Promise<void> => updateCoverage({ month, confirmed: true, expectedRevision }, false, ctx))
    };
}
