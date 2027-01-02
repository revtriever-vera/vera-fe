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

type FileHandlers = Pick<SurplusUploadController, 'uploadFile' | 'submitMapping' | 'submitAccount'>;
type ActionHandlers = Pick<SurplusUploadController, 'openAccountSwitcher' | 'undoLastAction' | 'confirmMonthComplete'>;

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

function buildFileHandlers(state: UploadStateBundle, deps: UploadFlowDeps, lockRef: MutableRefObject<boolean>): FileHandlers {
    const uploadFile = async (file: File): Promise<void> => {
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
    const submitMapping = async (mapping: CsvMapping): Promise<void> => {
        const pending: PendingMappingState | null = state.pendingMapping;
        if (pending === null) {
            return;
        }
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            saveMapping(pending.file.name, mapping);
            await attemptCommit({ file: pending.file, mapping, moved: false }, deps);
        });
    };
    const submitAccount = async (target: ImportTarget): Promise<void> => {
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
    return { uploadFile, submitMapping, submitAccount };
}

function buildActionHandlers(
    state: UploadStateBundle,
    accounts: readonly AccountView[],
    deps: UploadFlowDeps,
    lockRef: MutableRefObject<boolean>
): ActionHandlers {
    const openAccountSwitcher = (): void => {
        if (state.lastImport === null) {
            return;
        }
        deps.setters.setError(null);
        deps.setters.setPendingAccount({
            mode: 'switch',
            file: state.lastImport.file,
            mapping: state.lastImport.mapping,
            candidates: accountsAsCandidates(accounts),
            currentAccountId: state.lastImport.result.accountId
        });
    };
    const undoLastAction = async (): Promise<void> => {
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
    const confirmMonthComplete = async (month: string, expectedRevision: string | null): Promise<void> => {
        await runExclusive(lockRef, async (): Promise<void> => {
            deps.setters.setError(null);
            await performCoverageUpdate({ month, confirmed: true, expectedRevision }, false, deps);
        });
    };
    return { openAccountSwitcher, undoLastAction, confirmMonthComplete };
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
    const fileHandlers: FileHandlers = buildFileHandlers(state, deps, lockRef);
    const actionHandlers: ActionHandlers = buildActionHandlers(state, accounts, deps, lockRef);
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
        ...fileHandlers,
        ...actionHandlers,
        dismissSimilar: (): void => state.setters.setSimilar([]),
        cancelMapping: (): void => state.setters.setPendingMapping(null),
        cancelAccountPicker: (): void => state.setters.setPendingAccount(null),
        clearError: (): void => state.setters.setError(null)
    };
}
