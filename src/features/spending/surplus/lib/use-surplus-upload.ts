import { useRef, useState, type MutableRefObject } from 'react';
import type { UseMutationResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { ApiError } from '@/shared/lib/api/api-error';
import { useCommitImport, type CommitImportInput } from '../../imports/api/use-commit-import.mutation';
import { usePreviewImport, type PreviewImportInput } from '../../imports/api/use-preview-import.mutation';
import { useUndoImport } from '../../imports/api/use-undo-import.mutation';
import type { ImportTarget } from '../../imports/lib/build-import-form-data';
import { saveMapping } from '../../imports/lib/saved-mapping';
import type { CsvMapping } from '../../imports/schemas/mapping.schema';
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
import { accountsAsCandidates, accountsByIdMap } from './account-candidates';
import {
    attemptCommit,
    performCoverageUpdate,
    performUndoImport,
    runExclusive,
    switchImportAccount,
    type LastCoverageState,
    type LastImportState,
    type PendingAccountState,
    type PendingMappingState,
    type SurplusNotice,
    type UploadFlowDeps,
    type UploadFlowMutations,
    type UploadFlowSetters
} from './surplus-upload-actions';
import { validateStatementFile } from './upload-validation';

export type { PendingAccountState, PendingMappingState, SurplusNotice };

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
    readonly clearError: () => void;
}

interface UploadStateBundle {
    readonly error: string | null;
    readonly notice: SurplusNotice | null;
    readonly lastImport: LastImportState | null;
    readonly lastCoverage: LastCoverageState | null;
    readonly pendingMapping: PendingMappingState | null;
    readonly pendingAccount: PendingAccountState | null;
    readonly similar: readonly SimilarTransaction[];
    readonly setters: UploadFlowSetters;
}

function useUploadState(): UploadStateBundle {
    const [error, setError] = useState<string | null>(null);
    const [notice, setNotice] = useState<SurplusNotice | null>(null);
    const [lastImport, setLastImport] = useState<LastImportState | null>(null);
    const [lastCoverage, setLastCoverage] = useState<LastCoverageState | null>(null);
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
        setters: { setError, setNotice, setLastImport, setLastCoverage, setPendingMapping, setPendingAccount, setSimilar }
    };
}

function useUploadMutations(): UploadFlowMutations {
    const commit: UseMutationResult<ImportCreated, ApiError, CommitImportInput> = useCommitImport();
    const preview: UseMutationResult<ImportPreview, ApiError, PreviewImportInput> = usePreviewImport();
    const undo: UseMutationResult<ImportRemoved, ApiError, string> = useUndoImport();
    const coverage: UseMutationResult<CoverageResult, ApiError, CoverageChangeBody> = useConfirmCoverage();
    return { commit, preview, undo, coverage };
}

function uploadFileHandler(deps: UploadFlowDeps, lockRef: MutableRefObject<boolean>): (file: File) => Promise<void> {
    return async (file: File): Promise<void> => {
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            const invalid: string | null = validateStatementFile(file, deps.t);
            if (invalid !== null) {
                deps.setters.setError(invalid);
                return;
            }
            await attemptCommit({ file, moved: false }, deps);
        });
    };
}

function submitMappingHandler(
    pending: PendingMappingState | null,
    deps: UploadFlowDeps,
    lockRef: MutableRefObject<boolean>
): (mapping: CsvMapping) => Promise<void> {
    return async (mapping: CsvMapping): Promise<void> => {
        if (pending === null) {
            return;
        }
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            saveMapping(pending.file.name, mapping);
            await attemptCommit({ file: pending.file, mapping, moved: false }, deps);
        });
    };
}

function submitAccountHandler(
    state: UploadStateBundle,
    deps: UploadFlowDeps,
    lockRef: MutableRefObject<boolean>
): (target: ImportTarget) => Promise<void> {
    return async (target: ImportTarget): Promise<void> => {
        const pending: PendingAccountState | null = state.pendingAccount;
        if (pending === null) {
            return;
        }
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            if (pending.mode === 'switch' && state.lastImport !== null) {
                await switchImportAccount(state.lastImport, pending, target, deps);
                return;
            }
            await attemptCommit({ file: pending.file, mapping: pending.mapping, target, moved: false }, deps);
        });
    };
}

function undoHandler(state: UploadStateBundle, deps: UploadFlowDeps, lockRef: MutableRefObject<boolean>): () => Promise<void> {
    return async (): Promise<void> => {
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            if (state.notice?.kind === 'coverage' && state.lastCoverage !== null) {
                const { month, previousConfirmed, revision }: LastCoverageState = state.lastCoverage;
                await performCoverageUpdate({ month, confirmed: previousConfirmed, expectedRevision: revision }, true, deps);
                return;
            }
            if (state.lastImport !== null) {
                await performUndoImport(state.lastImport.result.id, deps);
            }
        });
    };
}

function openSwitcherHandler(
    lastImport: LastImportState | null,
    accounts: readonly AccountView[],
    setters: UploadFlowSetters
): () => void {
    return (): void => {
        if (lastImport === null) {
            return;
        }
        setters.setError(null);
        setters.setPendingAccount({
            mode: 'switch',
            file: lastImport.file,
            mapping: lastImport.mapping,
            candidates: accountsAsCandidates(accounts),
            currentAccountId: lastImport.result.accountId
        });
    };
}

function confirmCoverageHandler(
    deps: UploadFlowDeps,
    lockRef: MutableRefObject<boolean>
): (month: string, expectedRevision: string | null) => Promise<void> {
    return async (month: string, expectedRevision: string | null): Promise<void> => {
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            await performCoverageUpdate({ month, confirmed: true, expectedRevision }, false, deps);
        });
    };
}

export function useSurplusUpload({ accounts, onMonthImported, onImportUndone }: UseSurplusUploadOptions): SurplusUploadController {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const state: UploadStateBundle = useUploadState();
    const mutations: UploadFlowMutations = useUploadMutations();
    const lockRef: MutableRefObject<boolean> = useRef<boolean>(false);
    const deps: UploadFlowDeps = {
        mutations,
        setters: state.setters,
        accountsById: accountsByIdMap(accounts),
        t,
        onMonthImported,
        onImportUndone
    };
    const busy: boolean =
        mutations.commit.isPending || mutations.preview.isPending || mutations.undo.isPending || mutations.coverage.isPending;
    return {
        busy,
        undoing: mutations.undo.isPending,
        confirmingCoverage: mutations.coverage.isPending,
        error: state.error,
        notice: state.notice,
        pendingMapping: state.pendingMapping,
        pendingAccount: state.pendingAccount,
        similar: state.similar,
        uploadFile: uploadFileHandler(deps, lockRef),
        submitMapping: submitMappingHandler(state.pendingMapping, deps, lockRef),
        submitAccount: submitAccountHandler(state, deps, lockRef),
        openAccountSwitcher: openSwitcherHandler(state.lastImport, accounts, state.setters),
        undoLastAction: undoHandler(state, deps, lockRef),
        confirmMonthComplete: confirmCoverageHandler(deps, lockRef),
        dismissSimilar: (): void => state.setters.setSimilar([]),
        cancelMapping: (): void => state.setters.setPendingMapping(null),
        cancelAccountPicker: (): void => state.setters.setPendingAccount(null),
        clearError: (): void => state.setters.setError(null)
    };
}
