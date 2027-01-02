import { useEffect, useId, useRef, useState, type ChangeEvent, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { AnswerNotice } from '@/shared/ui/answer-notice';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Skeleton } from '@/shared/ui/skeleton';
import { InstitutionAvatar } from '../../components/institution-avatar';
import { MappingForm } from '../../imports/components/mapping-form';
import { SPENDING_CURRENCY, type AccountView, type CategoryView, type MonthlySummary, type MonthlySurplus } from '../../types';
import type { SurplusEntryFilter } from '../lib/surplus-entries';
import type { PendingMappingState, SurplusNotice, SurplusUploadController } from '../lib/use-surplus-upload';
import { AccountPickerPanel } from './account-picker-panel';
import { SimilarTransactionsPanel } from './similar-transactions-panel';
import { SpendingEmptyArt } from './spending-empty-art';
import { SurplusAnswerBody } from './surplus-answer-body';
import { SurplusEntriesModal } from './surplus-entries-modal';

export interface SpendingSurplusCardProps {
    readonly summary: MonthlySummary | undefined;
    readonly isPending: boolean;
    readonly isError: boolean;
    readonly onRetryLoad: () => void;
    readonly accounts: readonly AccountView[];
    readonly categories: readonly CategoryView[];
    readonly canEdit: boolean;
    readonly upload: SurplusUploadController;
    readonly fileInputRef?: RefObject<HTMLInputElement | null>;
}

const FILE_ACCEPT: string = '.ofx,.csv,.txt';

function renderNotice(
    notice: SurplusNotice | null,
    upload: SurplusUploadController,
    t: UseTranslationResponse<'newVera', undefined>['t']
): ReactElement | null {
    if (notice === null) {
        return null;
    }
    const leading: ReactElement | null =
        notice.accountLogoUrl === null ? null : (
            <InstitutionAvatar name={notice.accountName} logoUrl={notice.accountLogoUrl} size="sm" />
        );
    const switchButton: ReactElement | null = notice.canSwitchAccount ? (
        <Button variant="ghost" size="sm" disabled={upload.busy} onClick={upload.openAccountSwitcher} className="min-h-11 px-2.5 text-sm">
            {t('spending.notice.changeAccount')}
        </Button>
    ) : null;
    const undoLabel: string | undefined = notice.canUndo
        ? upload.undoing
            ? t('spending.notice.undoing')
            : t('spending.notice.undo')
        : undefined;
    return (
        <AnswerNotice
            message={notice.text}
            tone={notice.tone}
            leading={leading}
            action={switchButton}
            undoLabel={undoLabel}
            onUndo={notice.canUndo ? (): void => void upload.undoLastAction() : undefined}
            undoing={upload.undoing}
        />
    );
}

function MappingInlinePanel({
    mapping,
    busy,
    onSubmit,
    onCancel
}: {
    readonly mapping: PendingMappingState;
    readonly busy: boolean;
    readonly onSubmit: SurplusUploadController['submitMapping'];
    readonly onCancel: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-col gap-2">
            <MappingForm
                columns={mapping.columns}
                initial={mapping.initial}
                busy={busy}
                onSubmit={(next): void => {
                    void onSubmit(next);
                }}
            />
            <Button variant="ghost" disabled={busy} onClick={onCancel} className="min-h-11 self-start">
                {t('spending.mapping.cancel')}
            </Button>
        </div>
    );
}

function InlineUploadPanels({
    upload,
    currency,
    onUploadClick,
    onInspectEntries
}: {
    readonly upload: SurplusUploadController;
    readonly currency: string;
    readonly onUploadClick: () => void;
    readonly onInspectEntries: () => void;
}): ReactElement | null {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    if (upload.error === null && upload.pendingAccount === null && upload.pendingMapping === null && upload.similar.length === 0) {
        return null;
    }
    return (
        <div className="flex flex-col gap-3">
            {upload.error === null ? null : (
                <Alert
                    tone="critical"
                    title={upload.error}
                    action={
                        <Button variant="secondary" size="sm" onClick={onUploadClick} className="min-h-11">
                            {t('spending.errors.chooseAnother')}
                        </Button>
                    }
                />
            )}
            {upload.pendingAccount === null ? null : (
                <AccountPickerPanel
                    state={upload.pendingAccount}
                    busy={upload.busy}
                    onPick={(target): void => void upload.submitAccount(target)}
                    onCancel={upload.cancelAccountPicker}
                />
            )}
            {upload.pendingMapping === null ? null : (
                <MappingInlinePanel
                    mapping={upload.pendingMapping}
                    busy={upload.busy}
                    onSubmit={upload.submitMapping}
                    onCancel={upload.cancelMapping}
                />
            )}
            {upload.similar.length === 0 ? null : (
                <SimilarTransactionsPanel
                    items={upload.similar}
                    currency={currency}
                    busy={upload.busy}
                    onKeep={upload.dismissSimilar}
                    onUndo={(): void => void upload.undoLastAction()}
                    onInspect={onInspectEntries}
                />
            )}
        </div>
    );
}

function EmptySpendingBody({
    titleId,
    canEdit,
    upload,
    noticeSlot,
    inlinePanelSlot,
    onUploadClick
}: {
    readonly titleId: string;
    readonly canEdit: boolean;
    readonly upload: SurplusUploadController;
    readonly noticeSlot: ReactElement | null;
    readonly inlinePanelSlot: ReactElement | null;
    readonly onUploadClick: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <>
            <div className="flex flex-col gap-1.5">
                <h2 id={titleId} className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em] text-content min-[900px]:text-2xl">
                    {t('spending.question')}
                </h2>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 min-[900px]:gap-5">
                    <p className="text-base leading-snug text-content">{t('spending.emptySubtitle')}</p>
                    <SpendingEmptyArt />
                </div>
            </div>
            {noticeSlot}
            {inlinePanelSlot}
            {canEdit ? (
                <div className="flex flex-col gap-2">
                    <Button variant="primary" size="lg" block loading={upload.busy} onClick={onUploadClick} className="min-h-12 text-base font-extrabold">
                        {upload.busy ? t('spending.uploading') : t('spending.uploadButton')}
                    </Button>
                    <p className="text-sm text-content-muted">{t('spending.uploadHint')}</p>
                </div>
            ) : null}
        </>
    );
}

function fallbackSurplusFrom(summary: MonthlySummary): MonthlySurplus {
    const hasIncome: boolean = summary.income.minor > 0;
    return {
        status: hasIncome ? (summary.isPartial ? 'partial' : 'certain') : 'no_income',
        reasons: summary.isPartial ? ['incomplete_month'] : [],
        incomeMinor: summary.income.minor,
        expensesMinor: summary.expensesMinor,
        savedMinor: hasIncome ? summary.savedMinor : null,
        undetailedCardMinor: 0,
        unverifiedInflowMinor: summary.uncategorizedInflowMinor,
        coverage: { confirmed: false, revision: null, complete: !summary.isPartial, incompleteAccountIds: [] },
        entries: []
    };
}

function LoadingBody({ titleId }: { readonly titleId: string }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div role="status" aria-label={t('spending.loadingLabel')} className="flex flex-col gap-4">
            <h2 id={titleId} className="text-sm font-extrabold text-accent-strong">
                {t('spending.question')}
            </h2>
            <Skeleton className="h-10 w-44" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-11 w-full" />
        </div>
    );
}

function LoadErrorBody({ titleId, onRetry }: { readonly titleId: string; readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-col gap-3">
            <h2 id={titleId} className="text-sm font-extrabold text-accent-strong">
                {t('spending.question')}
            </h2>
            <Alert
                tone="critical"
                title={t('spending.errors.loadFailed')}
                action={
                    <Button variant="secondary" size="sm" onClick={onRetry} className="min-h-11">
                        {t('spending.errors.retry')}
                    </Button>
                }
            />
        </div>
    );
}

function CardStateContent({
    titleId,
    summary,
    surplus,
    isPending,
    isError,
    canEdit,
    upload,
    noticeSlot,
    inlinePanelSlot,
    onRetryLoad,
    onUploadClick,
    onOpenEntries
}: {
    readonly titleId: string;
    readonly summary: MonthlySummary | undefined;
    readonly surplus: MonthlySurplus | null;
    readonly isPending: boolean;
    readonly isError: boolean;
    readonly canEdit: boolean;
    readonly upload: SurplusUploadController;
    readonly noticeSlot: ReactElement | null;
    readonly inlinePanelSlot: ReactElement | null;
    readonly onRetryLoad: () => void;
    readonly onUploadClick: () => void;
    readonly onOpenEntries: (filter: SurplusEntryFilter) => void;
}): ReactElement | null {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    if (isPending && summary === undefined) {
        return <LoadingBody titleId={titleId} />;
    }
    if (isError && summary === undefined) {
        return <LoadErrorBody titleId={titleId} onRetry={onRetryLoad} />;
    }
    if (summary === undefined) {
        return null;
    }
    if (surplus === null) {
        return (
            <EmptySpendingBody
                titleId={titleId}
                canEdit={canEdit}
                upload={upload}
                noticeSlot={noticeSlot}
                inlinePanelSlot={inlinePanelSlot}
                onUploadClick={onUploadClick}
            />
        );
    }
    return (
        <>
            <h2 id={titleId} className="text-sm font-extrabold text-accent-strong">
                {t('spending.question')}
            </h2>
            <SurplusAnswerBody
                summary={summary}
                surplus={surplus}
                canEdit={canEdit}
                busy={upload.busy}
                confirmingCoverage={upload.confirmingCoverage}
                onOpenEntries={onOpenEntries}
                onUploadClick={onUploadClick}
                onConfirmComplete={(): void => void upload.confirmMonthComplete(summary.month, surplus.coverage.revision)}
                noticeSlot={noticeSlot}
                inlinePanelSlot={inlinePanelSlot}
            />
        </>
    );
}

export function SpendingSurplusCard({
    summary,
    isPending,
    isError,
    onRetryLoad,
    accounts,
    categories,
    canEdit,
    upload,
    fileInputRef
}: SpendingSurplusCardProps): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const titleId: string = useId();
    const sectionRef: RefObject<HTMLElement | null> = useRef<HTMLElement | null>(null);
    const fallbackInputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    const inputRef: RefObject<HTMLInputElement | null> = fileInputRef ?? fallbackInputRef;
    const [entriesFilter, setEntriesFilter] = useState<SurplusEntryFilter | null>(null);
    useEffect((): void => {
        if (upload.notice !== null && upload.pendingAccount === null) {
            sectionRef.current?.focus();
        }
    }, [upload.notice, upload.pendingAccount]);
    const triggerFilePick = (): void => {
        if (!upload.busy) {
            inputRef.current?.click();
        }
    };
    const handleFileChange = (event: ChangeEvent<HTMLInputElement>): void => {
        const file: File | undefined = event.target.files?.[0];
        event.target.value = '';
        if (file !== undefined) {
            void upload.uploadFile(file);
        }
    };
    const currency: string = summary?.currency ?? SPENDING_CURRENCY;
    const surplus: MonthlySurplus | null = summary?.hasData === true ? (summary.surplus ?? fallbackSurplusFrom(summary)) : null;
    const inlinePanelSlot: ReactElement | null = (
        <InlineUploadPanels
            upload={upload}
            currency={currency}
            onUploadClick={triggerFilePick}
            onInspectEntries={(): void => setEntriesFilter('all')}
        />
    );
    return (
        <section ref={sectionRef} tabIndex={-1} aria-labelledby={titleId} className="min-w-0 focus:outline-none">
            <Card className="flex min-w-0 flex-col gap-4 p-5 min-[900px]:gap-5 min-[900px]:p-8">
                <input
                    ref={inputRef}
                    type="file"
                    accept={FILE_ACCEPT}
                    aria-label={t('spending.fileInputLabel')}
                    onChange={handleFileChange}
                    className="sr-only"
                />
                <CardStateContent
                    titleId={titleId}
                    summary={summary}
                    surplus={surplus}
                    isPending={isPending}
                    isError={isError}
                    canEdit={canEdit}
                    upload={upload}
                    noticeSlot={renderNotice(upload.notice, upload, t)}
                    inlinePanelSlot={inlinePanelSlot}
                    onRetryLoad={onRetryLoad}
                    onUploadClick={triggerFilePick}
                    onOpenEntries={setEntriesFilter}
                />
            </Card>
            {summary !== undefined && surplus !== null && entriesFilter !== null ? (
                <SurplusEntriesModal
                    month={summary.month}
                    currency={summary.currency}
                    entries={surplus.entries}
                    categories={categories}
                    accounts={accounts}
                    initialFilter={entriesFilter}
                    onClose={(): void => setEntriesFilter(null)}
                />
            ) : null}
        </section>
    );
}
