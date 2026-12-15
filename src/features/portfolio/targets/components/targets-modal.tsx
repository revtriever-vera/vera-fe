import { useEffect, useId, useRef, useState, type BaseSyntheticEvent, type ReactElement, type RefObject } from 'react';
import type { UseMutationResult, UseQueryResult } from '@tanstack/react-query';
import type { FieldArrayWithId } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { track } from '@/shared/lib/analytics';
import type { ApiError } from '@/shared/lib/api/api-error';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { useClasses } from '../../api/use-classes.query';
import { useOverview } from '../../api/use-overview.query';
import { usePortfolioSettings } from '../../api/use-portfolio-settings.query';
import { formatShareBps, formatTargetBps } from '../../lib/format-bps';
import { portfolioErrorMessage } from '../../lib/portfolio-error-message';
import { toClassColorKey } from '../../lib/class-color';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import { CLASS_BAR_COLORS } from '../../overview/lib/class-bar-color';
import type { AssetClassView, ClassesResponse, Overview, OverviewClass, SaveClassTargetsBody } from '../../types';
import { useSaveClassTargets } from '../api/use-save-class-targets.mutation';
import { moderateFormValues } from '../lib/moderate-targets';
import { targetsOrder } from '../lib/targets-order';
import { sumReceivedBps, toSaveBody } from '../lib/targets-form';
import { useClassTargetsForm, type ClassTargetsFormState } from '../lib/use-class-targets-form';
import type { ClassTargetsFormValues } from '../schemas/class-targets.schema';
import { TargetStepper } from './target-stepper';
import { TargetsTotalChip } from './targets-total-chip';

export interface TargetsModalProps {
    readonly onClose: () => void;
}

type SaveMutation = UseMutationResult<ClassesResponse, ApiError, SaveClassTargetsBody>;

type TargetField = FieldArrayWithId<ClassTargetsFormValues, 'targets'>;

interface RowProps {
    readonly assetClass: AssetClassView;
    readonly index: number;
    readonly today: OverviewClass | undefined;
    readonly currency: string;
    readonly state: ClassTargetsFormState;
}

function TargetRow({ assetClass, index, today, currency, state }: RowProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    const locale: SupportedLocale = useLocale();
    const label: ClassLabel = useClassLabel();
    const name: string = label(assetClass.systemKey, assetClass.name);
    const line: string =
        today === undefined
            ? t('modal.todayEmpty')
            : t('modal.today', {
                  share: formatShareBps(today.shareBps, locale),
                  value: formatCurrency(today.valueMinor, currency, locale)
              });
    return (
        <li className="flex items-center justify-between gap-3 py-2.5">
            <span className="flex min-w-0 items-center gap-2.5">
                <span
                    aria-hidden="true"
                    className={cn('size-2.5 shrink-0 rounded-full', CLASS_BAR_COLORS[toClassColorKey(assetClass.colorKey)])}
                />
                <span className="flex min-w-0 flex-col">
                    <b className="truncate text-sm font-semibold text-content">{name}</b>
                    <small className="numeric text-xs text-content-muted">{line}</small>
                </span>
            </span>
            <TargetStepper index={index} control={state.form.control} name={name} />
        </li>
    );
}

interface ListProps {
    readonly classes: readonly AssetClassView[];
    readonly overview: Overview;
    readonly order: readonly string[];
    readonly state: ClassTargetsFormState;
}

function TargetRows({ classes, overview, order, state }: ListProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    const byClass: ReadonlyMap<string, AssetClassView> = new Map(
        classes.map((item: AssetClassView): [string, AssetClassView] => [item.id, item])
    );
    const today: ReadonlyMap<string, OverviewClass> = new Map(
        overview.classes.map((item: OverviewClass): [string, OverviewClass] => [item.classId, item])
    );
    const indexes: ReadonlyMap<string, number> = new Map(
        state.fields.map((field: TargetField, index: number): [string, number] => [field.classId, index])
    );
    return (
        <ul aria-label={t('modal.listLabel')} className="divide-y divide-border">
            {order.map((classId: string): ReactElement | null => {
                const assetClass: AssetClassView | undefined = byClass.get(classId);
                const index: number | undefined = indexes.get(classId);
                return assetClass === undefined || index === undefined ? null : (
                    <TargetRow
                        key={classId}
                        assetClass={assetClass}
                        index={index}
                        today={overview.empty ? undefined : today.get(classId)}
                        currency={overview.baseCurrency}
                        state={state}
                    />
                );
            })}
        </ul>
    );
}

function useSubmit(state: ClassTargetsFormState, save: SaveMutation, onClose: () => void): (event?: BaseSyntheticEvent) => Promise<void> {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    const toast: ToastApi = useToast();
    return state.form.handleSubmit(async (input: ClassTargetsFormValues): Promise<void> => {
        if (!state.canSave) {
            return;
        }
        try {
            await save.mutateAsync(toSaveBody(input));
        } catch {
            return;
        }
        track('portfolio_targets_saved');
        toast.show({ tone: 'positive', title: t('targets.saved') });
        onClose();
    });
}

interface FooterProps {
    readonly formId: string;
    readonly state: ClassTargetsFormState;
    readonly saving: boolean;
    readonly onRestore: () => void;
    readonly onClose: () => void;
}

function TargetsFooter({ formId, state, saving, onRestore, onClose }: FooterProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    return (
        <>
            <button
                type="button"
                onClick={onRestore}
                className="me-auto self-center rounded-control text-sm font-semibold text-accent-strong underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            >
                {t('targets.reset')}
            </button>
            <Button variant="ghost" disabled={saving} onClick={onClose}>
                {t('targets.cancel')}
            </Button>
            <Button type="submit" form={formId} disabled={!state.canSave} loading={saving}>
                {saving ? t('targets.saving') : t('targets.save')}
            </Button>
        </>
    );
}

function SaveFailure({ error }: { readonly error: Error | null }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    const { t: tp }: UseTranslationResponse<'portfolio', undefined> = useTranslation('portfolio');
    const locale: SupportedLocale = useLocale();
    if (error === null) {
        return null;
    }
    const received: number | null = sumReceivedBps(error);
    const extra: string = received === null ? '' : ` ${t('targets.sumReceived', { sum: formatTargetBps(received, locale) })}`;
    return <Alert title={t('targets.saveFailed')} detail={`${portfolioErrorMessage(tp, error)}${extra}`} />;
}

interface EditorProps {
    readonly classes: readonly AssetClassView[];
    readonly overview: Overview;
    readonly suggested: boolean;
    readonly onClose: () => void;
}

function TargetsEditor({ classes, overview, suggested, onClose }: EditorProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    const state: ClassTargetsFormState = useClassTargetsForm(classes, undefined, suggested);
    const save: SaveMutation = useSaveClassTargets();
    const [order] = useState<readonly string[]>((): readonly string[] => targetsOrder(classes, overview));
    const submit: (event?: BaseSyntheticEvent) => Promise<void> = useSubmit(state, save, onClose);
    const body: RefObject<HTMLFormElement | null> = useRef<HTMLFormElement | null>(null);
    const formId: string = useId();
    useEffect((): void => {
        body.current?.querySelector<HTMLInputElement>('input')?.focus();
    }, []);
    const restore = (): void => {
        state.form.setValue('targets', moderateFormValues(classes).targets, { shouldValidate: true });
    };
    return (
        <Modal
            title={suggested ? t('modal.titleSuggested') : t('modal.title')}
            description={suggested ? t('modal.descriptionSuggested') : t('modal.description')}
            onClose={onClose}
            footer={<TargetsFooter formId={formId} state={state} saving={save.isPending} onRestore={restore} onClose={onClose} />}
        >
            <form
                ref={body}
                id={formId}
                noValidate
                onSubmit={(event: BaseSyntheticEvent): void => {
                    void submit(event);
                }}
                className="flex flex-col gap-3"
            >
                <SaveFailure error={save.error} />
                <TargetRows classes={classes} overview={overview} order={order} state={state} />
                <span className="self-start">
                    <TargetsTotalChip sumBps={state.sum} />
                </span>
            </form>
        </Modal>
    );
}

function TargetsWaiting({
    failed,
    onRetry,
    onClose
}: {
    readonly failed: boolean;
    readonly onRetry: () => void;
    readonly onClose: () => void;
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioTargets', undefined> = useTranslation('portfolioTargets');
    return (
        <Modal
            title={t('modal.title')}
            description={t('modal.description')}
            onClose={onClose}
            footer={
                <Button variant="ghost" onClick={onClose}>
                    {t('targets.cancel')}
                </Button>
            }
        >
            {failed ? (
                <div className="flex flex-col items-start gap-3">
                    <Alert title={t('modal.loadError')} />
                    <Button variant="secondary" onClick={onRetry}>
                        {t('modal.retry')}
                    </Button>
                </div>
            ) : (
                <Loading label={t('modal.loading')}>
                    <Skeleton className="h-64 w-full" />
                </Loading>
            )}
        </Modal>
    );
}

export function TargetsModal({ onClose }: TargetsModalProps): ReactElement {
    const classes: UseQueryResult<ClassesResponse> = useClasses();
    const overview: UseQueryResult<Overview> = useOverview();
    const suggested: boolean = usePortfolioSettings().data?.targetsDefined === false;
    if (classes.data === undefined || overview.data === undefined) {
        return (
            <TargetsWaiting
                failed={classes.isError || overview.isError}
                onRetry={(): void => {
                    void classes.refetch();
                    void overview.refetch();
                }}
                onClose={onClose}
            />
        );
    }
    return <TargetsEditor classes={classes.data.data} overview={overview.data} suggested={suggested} onClose={onClose} />;
}
