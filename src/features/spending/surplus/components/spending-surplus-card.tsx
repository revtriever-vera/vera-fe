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

function undoLabelOf(notice: SurplusNotice, undoing: boolean, t: UseTranslationResponse<'newVera', undefined>['t']): string | undefined {
    if (!notice.canUndo) {
        return undefined;
    }
    return undoing ? t('spending.notice.undoing') : t('spending.notice.undo');
}

function renderNotice(
    notice: SurplusNotice | null,
    upload: SurplusUploadController,
    t: UseTranslationResponse<'newVera', undefined>['t']
): ReactElement | null {
    if (notice === null) {
        return null;
    }
    const leading: ReactElement | null =
        notice.accountLogoUrl === null ? null : <InstitutionAvatar name={notice.accountName} logoUrl={notice.accountLogoUrl} size="sm" />;
    const switchButton: ReactElement | null = notice.canSwitchAccount ? (
        <Button
            variant="ghost"
            size="sm"
            disabled={upload.busy}
            onClick={upload.openAccountSwitcher}
            className="min-h-11 px-2.5 text-sm shadow-none!"
        >
            {t('spending.notice.changeAccount')}
        </Button>
    ) : null;
    const handleUndo = (): void => {
        void upload.undoLastAction();
    };
    return (
        <AnswerNotice
            message={notice.text}
            tone={notice.tone}
            leading={leading}
            action={switchButton}
            undoLabel={undoLabelOf(notice, upload.undoing, t)}
            onUndo={notice.canUndo ? handleUndo : undefined}
            undoing={upload.undoing}
        />
    );
}

function UploadErrorAlert({ message, onChooseAnother }: { readonly message: string; readonly onChooseAnother: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <Alert
            tone="critical"
            title={message}
            action={
                <Button variant="secondary" size="sm" onClick={onChooseAnother} className="min-h-11">
                    {t('spending.errors.chooseAnother')}
                </Button>
            }
        />
    );
}

function MappingInlinePanel(props: {
    readonly mapping: PendingMappingState;
    readonly busy: boolean;
    readonly onSubmit: SurplusUploadController['submitMapping'];
    readonly onCancel: () => void;
}): ReactElement {
    const { mapping, busy, onSubmit, onCancel } = props;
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
            <Button variant="ghost" disabled={busy} onClick={onCancel} className="min-h-11 self-start shadow-none!">
                {t('spending.mapping.cancel')}
            </Button>
        </div>
    );
}

function InlineStepPanels({ upload }: { readonly upload: SurplusUploadController }): ReactElement {
    const handlePick = (target: Parameters<SurplusUploadController['submitAccount']>[0]): void => {
        void upload.submitAccount(target);
    };
    return (
        <>
            {upload.pendingAccount === null ? null : (
                <AccountPickerPanel
                    state={upload.pendingAccount}
                    busy={upload.busy}
                    onPick={handlePick}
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
        </>
    );
}

function InlineUploadPanels(props: {
    readonly upload: SurplusUploadController;
    readonly currency: string;
    readonly onUploadClick: () => void;
    readonly onInspectEntries: () => void;
}): ReactElement | null {
    const { upload, currency, onUploadClick, onInspectEntries } = props;
    if (upload.error === null && upload.pendingAccount === null && upload.pendingMapping === null && upload.similar.length === 0) {
        return null;
    }
    const handleUndo = (): void => {
        void upload.undoLastAction();
    };
    return (
        <div className="flex flex-col gap-3">
            {upload.error === null ? null : <UploadErrorAlert message={upload.error} onChooseAnother={onUploadClick} />}
            <InlineStepPanels upload={upload} />
            {upload.similar.length === 0 ? null : (
                <SimilarTransactionsPanel
                    items={upload.similar}
                    currency={currency}
                    busy={upload.busy}
                    onKeep={upload.dismissSimilar}
                    onUndo={handleUndo}
                    onInspect={onInspectEntries}
                />
            )}
        </div>
    );
}

function EmptyUploadCta({ busy, onUploadClick }: { readonly busy: boolean; readonly onUploadClick: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <div className="flex flex-col gap-2">
            <Button variant="primary" size="lg" block loading={busy} onClick={onUploadClick} className="min-h-12 text-base font-extrabold">
                {busy ? t('spending.uploading') : t('spending.uploadButton')}
            </Button>
            <p className="text-sm text-content-muted">{t('spending.uploadHint')}</p>
        </div>
    );
}

function EmptySpendingBody(props: {
    readonly titleId: string;
    readonly canEdit: boolean;
    readonly upload: SurplusUploadController;
    readonly noticeSlot: ReactElement | null;
    readonly inlinePanelSlot: ReactElement | null;
    readonly onUploadClick: () => void;
}): ReactElement {
    const { titleId, canEdit, upload, noticeSlot, inlinePanelSlot, onUploadClick } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    return (
        <>
            <div className="flex flex-col gap-1.5">
                <h2
                    id={titleId}
                    className="text-[1.375rem] leading-tight font-extrabold tracking-[-0.02em] text-content min-[900px]:text-2xl"
                >
                    {t('spending.question')}
                </h2>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 min-[900px]:gap-5">
                    <p className="text-base leading-snug text-content">{t('spending.emptySubtitle')}</p>
                    <SpendingEmptyArt />
                </div>
            </div>
            {noticeSlot}
            {inlinePanelSlot}
            {canEdit ? <EmptyUploadCta busy={upload.busy} onUploadClick={onUploadClick} /> : null}
        </>
    );
}

function fallbackStatusOf(hasIncome: boolean, isPartial: boolean): MonthlySurplus['status'] {
    if (!hasIncome) {
        return 'no_income';
    }
    return isPartial ? 'partial' : 'certain';
}

function fallbackSurplusFrom(summary: MonthlySummary): MonthlySurplus {
    const hasIncome: boolean = summary.income.minor > 0;
    return {
        status: fallbackStatusOf(hasIncome, summary.isPartial),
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
        <output aria-label={t('spending.loadingLabel')} className="flex flex-col gap-4">
            <h2 id={titleId} className="text-sm font-extrabold text-accent-strong">
                {t('spending.question')}
            </h2>
            <Skeleton className="h-10 w-44" />
            <Skeleton className="h-4 w-56" />
            <Skeleton className="h-11 w-full" />
        </output>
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

interface CardContentProps {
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
}

function LoadedSurplusContent(props: {
    readonly titleId: string;
    readonly summary: MonthlySummary;
    readonly surplus: MonthlySurplus;
    readonly canEdit: boolean;
    readonly upload: SurplusUploadController;
    readonly noticeSlot: ReactElement | null;
    readonly inlinePanelSlot: ReactElement | null;
    readonly onUploadClick: () => void;
    readonly onOpenEntries: (filter: SurplusEntryFilter) => void;
}): ReactElement {
    const { titleId, summary, surplus, canEdit, upload, noticeSlot, inlinePanelSlot, onUploadClick, onOpenEntries } = props;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const handleConfirm = (): void => {
        void upload.confirmMonthComplete(summary.month, surplus.coverage.revision);
    };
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
                onConfirmComplete={handleConfirm}
                noticeSlot={noticeSlot}
                inlinePanelSlot={inlinePanelSlot}
            />
        </>
    );
}

function CardStateContent(props: CardContentProps): ReactElement | null {
    const { titleId, summary, surplus, isPending, isError, canEdit, upload, noticeSlot, inlinePanelSlot } = props;
    if (isPending && summary === undefined) {
        return <LoadingBody titleId={titleId} />;
    }
    if (isError && summary === undefined) {
        return <LoadErrorBody titleId={titleId} onRetry={props.onRetryLoad} />;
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
                onUploadClick={props.onUploadClick}
            />
        );
    }
    return (
        <LoadedSurplusContent
            titleId={titleId}
            summary={summary}
            surplus={surplus}
            canEdit={canEdit}
            upload={upload}
            noticeSlot={noticeSlot}
            inlinePanelSlot={inlinePanelSlot}
            onUploadClick={props.onUploadClick}
            onOpenEntries={props.onOpenEntries}
        />
    );
}

function renderEntriesModal(
    summary: MonthlySummary | undefined,
    surplus: MonthlySurplus | null,
    filter: SurplusEntryFilter | null,
    categories: readonly CategoryView[],
    accounts: readonly AccountView[],
    onClose: () => void
): ReactElement | null {
    if (summary === undefined || surplus === null || filter === null) {
        return null;
    }
    return (
        <SurplusEntriesModal
            month={summary.month}
            currency={summary.currency}
            entries={surplus.entries}
            categories={categories}
            accounts={accounts}
            initialFilter={filter}
            onClose={onClose}
        />
    );
}

function consumePickedFile(event: ChangeEvent<HTMLInputElement>, uploadFile: (file: File) => Promise<void>): void {
    const file: File | undefined = event.target.files?.[0];
    event.target.value = '';
    if (file !== undefined) {
        void uploadFile(file);
    }
}

interface SpendingCardBodyProps {
    readonly titleId: string;
    readonly cardProps: Omit<SpendingSurplusCardProps, 'fileInputRef'>;
    readonly onUploadClick: () => void;
}

function SpendingCardBody({ titleId, cardProps, onUploadClick }: SpendingCardBodyProps): ReactElement {
    const { summary, isPending, isError, onRetryLoad, accounts, categories, canEdit, upload } = cardProps;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const [entriesFilter, setEntriesFilter] = useState<SurplusEntryFilter | null>(null);
    const surplus: MonthlySurplus | null = summary?.hasData === true ? (summary.surplus ?? fallbackSurplusFrom(summary)) : null;
    const openAll = (): void => {
        setEntriesFilter('all');
    };
    const closeModal = (): void => {
        setEntriesFilter(null);
    };
    return (
        <>
            <CardStateContent
                titleId={titleId}
                summary={summary}
                surplus={surplus}
                isPending={isPending}
                isError={isError}
                canEdit={canEdit}
                upload={upload}
                noticeSlot={renderNotice(upload.notice, upload, t)}
                inlinePanelSlot={
                    <InlineUploadPanels
                        upload={upload}
                        currency={summary?.currency ?? SPENDING_CURRENCY}
                        onUploadClick={onUploadClick}
                        onInspectEntries={openAll}
                    />
                }
                onRetryLoad={onRetryLoad}
                onUploadClick={onUploadClick}
                onOpenEntries={setEntriesFilter}
            />
            {renderEntriesModal(summary, surplus, entriesFilter, categories, accounts, closeModal)}
        </>
    );
}

export function SpendingSurplusCard(props: SpendingSurplusCardProps): ReactElement {
    const { fileInputRef, ...bodyProps } = props;
    const { upload } = bodyProps;
    const { t }: UseTranslationResponse<'newVera', undefined> = useTranslation('newVera');
    const titleId: string = useId();
    const sectionRef: RefObject<HTMLElement | null> = useRef<HTMLElement | null>(null);
    const localInputRef: RefObject<HTMLInputElement | null> = useRef<HTMLInputElement | null>(null);
    const inputRef: RefObject<HTMLInputElement | null> = fileInputRef ?? localInputRef;
    useEffect((): void => {
        if (upload.notice !== null && upload.pendingAccount === null) {
            sectionRef.current?.focus();
        }
    }, [upload.notice, upload.pendingAccount]);
    const triggerPick = (): void => {
        if (!upload.busy) {
            inputRef.current?.click();
        }
    };
    const onChange = (event: ChangeEvent<HTMLInputElement>): void => {
        consumePickedFile(event, upload.uploadFile);
    };
    return (
        <section ref={sectionRef} tabIndex={-1} aria-labelledby={titleId} className="min-w-0 focus:outline-none">
            <Card className="flex min-w-0 flex-col gap-4 p-5 min-[900px]:gap-5 min-[900px]:p-8">
                <input
                    ref={inputRef}
                    type="file"
                    accept={FILE_ACCEPT}
                    aria-label={t('spending.fileInputLabel')}
                    onChange={onChange}
                    className="sr-only"
                />
                <SpendingCardBody titleId={titleId} cardProps={bodyProps} onUploadClick={triggerPick} />
            </Card>
        </section>
    );
}
