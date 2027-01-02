import type { MutableRefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import type { TFunction } from 'i18next';
import { ApiError } from '@/shared/lib/api/api-error';
import type { CommitImportInput } from '../../imports/api/use-commit-import.mutation';
import type { PreviewImportInput } from '../../imports/api/use-preview-import.mutation';
import type { ImportTarget } from '../../imports/lib/build-import-form-data';
import { loadSavedMapping } from '../../imports/lib/saved-mapping';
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
import { officialLogoUrl, parseAccountCandidates, withOfficialLogos, type AccountCandidate } from './account-candidates';
import { formatUndoMessage, surplusUploadErrorMessage } from './upload-validation';

const MAPPING_REQUIRED: string = 'imports.mapping_required';
const ACCOUNT_SELECTION_REQUIRED: string = 'imports.account_selection_required';
const IMPORT_NOT_FOUND: string = 'imports.import_not_found';

export interface SurplusNotice {
    readonly kind: 'import' | 'coverage' | 'info';
    readonly tone: 'positive' | 'caution' | 'neutral';
    readonly text: string;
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

export interface LastImportState {
    readonly result: ImportCreated;
    readonly file: File;
    readonly mapping?: CsvMapping;
}

export interface LastCoverageState {
    readonly month: string;
    readonly previousConfirmed: boolean;
    readonly revision: string | null;
}

export interface UploadFlowMutations {
    readonly commit: UseMutationResult<ImportCreated, ApiError, CommitImportInput>;
    readonly preview: UseMutationResult<ImportPreview, ApiError, PreviewImportInput>;
    readonly undo: UseMutationResult<ImportRemoved, ApiError, string>;
    readonly coverage: UseMutationResult<CoverageResult, ApiError, CoverageChangeBody>;
}

export interface UploadFlowSetters {
    readonly setError: (value: string | null) => void;
    readonly setNotice: (value: SurplusNotice | null) => void;
    readonly setLastImport: (value: LastImportState | null) => void;
    readonly setLastCoverage: (value: LastCoverageState | null) => void;
    readonly setPendingMapping: (value: PendingMappingState | null) => void;
    readonly setPendingAccount: (value: PendingAccountState | null) => void;
    readonly setSimilar: (value: readonly SimilarTransaction[]) => void;
}

export interface UploadFlowDeps {
    readonly mutations: UploadFlowMutations;
    readonly setters: UploadFlowSetters;
    readonly accountsById: ReadonlyMap<string, AccountView>;
    readonly t: TFunction<'newVera'>;
    readonly onMonthImported: (month: string) => void;
    readonly onImportUndone: () => void;
}

export interface CommitContext {
    readonly file: File;
    readonly mapping?: CsvMapping;
    readonly target?: ImportTarget;
    readonly moved: boolean;
}

function monthFromPeriod(periodEnd: string | null): string | null {
    if (periodEnd === null || periodEnd.length < 7) {
        return null;
    }
    return periodEnd.slice(0, 7);
}

function initialMappingFor(fileName: string): MappingFormValues {
    const saved: CsvMapping | null = loadSavedMapping(fileName);
    return saved === null ? EMPTY_MAPPING_VALUES : toMappingFormValues(saved);
}

function importNoticeOf(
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
        accountLogoUrl: officialLogoUrl(account?.institutionLogoUrl),
        accountName: account?.institutionName ?? created.accountName,
        canSwitchAccount: true,
        canUndo: true
    };
}

function infoNotice(text: string, tone: 'positive' | 'caution' | 'neutral' = 'neutral'): SurplusNotice {
    return { kind: 'info', tone, text, accountLogoUrl: null, accountName: null, canSwitchAccount: false, canUndo: false };
}

function isErrorType(error: unknown, type: string): error is ApiError {
    return error instanceof ApiError && error.problem.type === type;
}

export async function runExclusive(lock: MutableRefObject<boolean>, work: () => Promise<void>): Promise<void> {
    if (lock.current) {
        return;
    }
    lock.current = true;
    try {
        await work();
    } finally {
        lock.current = false;
    }
}

async function openMappingStep(file: File, deps: UploadFlowDeps): Promise<void> {
    try {
        const preview: ImportPreview = await deps.mutations.preview.mutateAsync({ file });
        deps.setters.setPendingMapping({ file, columns: preview.columns ?? [], initial: initialMappingFor(file.name) });
    } catch (caught: unknown) {
        deps.setters.setError(surplusUploadErrorMessage(deps.t, caught instanceof Error ? caught : null));
    }
}

async function handleCommitError(caught: unknown, context: CommitContext, deps: UploadFlowDeps): Promise<void> {
    if (isErrorType(caught, ACCOUNT_SELECTION_REQUIRED)) {
        const candidates: readonly AccountCandidate[] = withOfficialLogos(parseAccountCandidates(caught.problem.meta), deps.accountsById);
        deps.setters.setPendingMapping(null);
        deps.setters.setPendingAccount({
            mode: 'select',
            file: context.file,
            mapping: context.mapping,
            candidates,
            currentAccountId: null
        });
        return;
    }
    if (isErrorType(caught, MAPPING_REQUIRED) && context.mapping === undefined) {
        await openMappingStep(context.file, deps);
        return;
    }
    deps.setters.setError(surplusUploadErrorMessage(deps.t, caught instanceof Error ? caught : null));
}

export async function attemptCommit(context: CommitContext, deps: UploadFlowDeps): Promise<void> {
    try {
        const created: ImportCreated = await deps.mutations.commit.mutateAsync({
            file: context.file,
            format: context.mapping === undefined ? undefined : 'csv_generic',
            mapping: context.mapping,
            target: context.target
        });
        deps.setters.setPendingMapping(null);
        deps.setters.setPendingAccount(null);
        deps.setters.setLastCoverage(null);
        deps.setters.setLastImport({ result: created, file: context.file, mapping: context.mapping });
        deps.setters.setSimilar(created.similar ?? []);
        deps.setters.setNotice(importNoticeOf(deps.t, created, context.moved, deps.accountsById));
        const month: string | null = monthFromPeriod(created.periodEnd);
        if (month !== null) {
            deps.onMonthImported(month);
        }
    } catch (caught: unknown) {
        await handleCommitError(caught, context, deps);
    }
}

export async function switchImportAccount(
    lastImport: LastImportState,
    pending: PendingAccountState,
    target: ImportTarget,
    deps: UploadFlowDeps
): Promise<void> {
    try {
        await deps.mutations.undo.mutateAsync(lastImport.result.id);
        deps.setters.setLastImport(null);
        deps.setters.setSimilar([]);
    } catch {
        deps.setters.setError(deps.t('spending.errors.undoFailed'));
        return;
    }
    await attemptCommit({ file: pending.file, mapping: pending.mapping, target, moved: true }, deps);
}

export async function performUndoImport(importId: string, deps: UploadFlowDeps): Promise<void> {
    try {
        const result: ImportRemoved = await deps.mutations.undo.mutateAsync(importId);
        deps.setters.setLastImport(null);
        deps.setters.setSimilar([]);
        deps.setters.setPendingAccount(null);
        deps.setters.setNotice(infoNotice(formatUndoMessage(deps.t, result), 'positive'));
        deps.onImportUndone();
    } catch (caught: unknown) {
        if (isErrorType(caught, IMPORT_NOT_FOUND)) {
            deps.setters.setLastImport(null);
            deps.setters.setSimilar([]);
            deps.setters.setNotice(infoNotice(deps.t('spending.notice.alreadyUndone')));
            return;
        }
        deps.setters.setError(deps.t('spending.errors.undoFailed'));
    }
}

export async function performCoverageUpdate(body: CoverageChangeBody, isUndo: boolean, deps: UploadFlowDeps): Promise<void> {
    try {
        const result: CoverageResult = await deps.mutations.coverage.mutateAsync(body);
        if (result.outcome === 'conflict') {
            deps.setters.setLastCoverage(null);
            deps.setters.setNotice(infoNotice(deps.t('spending.partial.conflictNotice'), 'caution'));
            return;
        }
        if (isUndo) {
            deps.setters.setLastCoverage(null);
            deps.setters.setNotice(infoNotice(deps.t('spending.partial.undoneNotice'), 'positive'));
            return;
        }
        deps.setters.setLastImport(null);
        deps.setters.setLastCoverage({ month: result.month, previousConfirmed: result.previousConfirmed, revision: result.revision });
        deps.setters.setNotice({
            kind: 'coverage',
            tone: 'positive',
            text: deps.t('spending.partial.confirmedNotice'),
            accountLogoUrl: null,
            accountName: null,
            canSwitchAccount: false,
            canUndo: result.outcome === 'changed'
        });
    } catch {
        deps.setters.setError(deps.t('spending.errors.coverageFailed'));
    }
}
