import { useId, useRef, useState, type ReactElement, type ReactNode, type RefObject } from 'react';
import { ArrowLeft } from 'lucide-react';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import { Modal } from '@/shared/ui/modal';
import { toClassColorKey } from '../../lib/class-color';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import type { AssetClassView, HoldingView, Overview } from '../../types';
import type { FixedIncomeIndexer } from '../../assets/types';
import { useContributionSuggestion } from '../api/use-contribution-suggestion.query';
import { classPicker, type ClassPicker } from '../lib/class-picker';
import { contributionRows, type ContributionRow } from '../lib/contribution-rows';
import { useContributionFlow, type ContributionFlow, type ContributionPick } from '../lib/use-contribution-flow';
import { useContributionToast, type ContributionAnnouncer } from '../lib/use-contribution-toast';
import { useRememberAmount } from '../lib/use-remember-amount';
import { DISCARD_FOCUS, STEP_FOCUS, useStepFocus } from '../lib/use-step-focus';
import type { ContributionSuggestion } from '../types';
import { AssetStep } from './asset-step';
import { ClassStep } from './class-step';
import { ConfirmStep, type ConfirmStepInput } from './confirm-step';
import { ContributeFooter } from './contribute-footer';
import { TitleStep, type TitleStepInput } from './title-step';

const SUGGESTION_DEBOUNCE_MS: number = 400;

export interface ContributeData {
    readonly overview: Overview;
    readonly classes: readonly AssetClassView[];
    readonly holdings: readonly HoldingView[];
    readonly baseCurrency: string;
}

export interface ContributeFlowInput {
    readonly data: ContributeData;
    readonly initialAmountMinor: number | null;
    readonly holder: string;
    readonly onClose: () => void;
    readonly onContinue: (amountMinor: number) => void;
}

export interface ContributeFlowProps {
    readonly input: ContributeFlowInput;
}

interface FlowContext {
    readonly props: ContributeFlowInput;
    readonly flow: ContributionFlow;
    readonly suggestion: UseQueryResult<ContributionSuggestion>;
    readonly announce: ContributionAnnouncer;
    readonly formIds: { readonly bank: string; readonly confirm: string };
    readonly setBusy: (busy: boolean) => void;
    readonly assetClass: AssetClassView | undefined;
    readonly picker: ClassPicker | null;
    readonly row: ContributionRow | undefined;
    readonly className: string;
}

function prefillOf(context: FlowContext): number | null {
    const draft: number | null = context.flow.draftMinor;
    if (draft !== null && draft > 0) {
        return draft;
    }
    const suggested: number | null = context.row?.suggestedMinor ?? null;
    return suggested !== null && suggested > 0 ? suggested : null;
}

function titleInput(context: FlowContext, assetClass: AssetClassView, indexer: FixedIncomeIndexer): TitleStepInput {
    const { props, flow } = context;
    return {
        classes: props.data.classes,
        assetClass,
        colorKey: toClassColorKey(assetClass.colorKey),
        row: context.row,
        holdings: props.data.holdings,
        bankFormId: context.formIds.bank,
        indexer,
        tab: flow.titleTab,
        query: flow.query,
        totalMinor: flow.draftMinor,
        baseCurrency: props.data.baseCurrency,
        holder: props.holder,
        announce: context.announce,
        onTab: flow.setTitleTab,
        onQuery: flow.setQuery,
        onPick: flow.choosePick,
        onBusy: context.setBusy,
        onDone: props.onClose
    };
}

function StepTwo({ context }: { readonly context: FlowContext }): ReactElement | null {
    const { props, flow, assetClass, picker } = context;
    if (assetClass === undefined || picker === null) {
        return null;
    }
    if (picker.kind === 'title') {
        return <TitleStep input={titleInput(context, assetClass, picker.indexer)} />;
    }
    return (
        <AssetStep
            classId={assetClass.id}
            className={context.className}
            colorKey={toClassColorKey(assetClass.colorKey)}
            row={context.row}
            group={picker.group}
            holdings={props.data.holdings}
            query={flow.query}
            currency={props.data.baseCurrency}
            onQuery={flow.setQuery}
            onPick={flow.choosePick}
        />
    );
}

function confirmInput(context: FlowContext, pick: ContributionPick, assetClass: AssetClassView): ConfirmStepInput {
    const { props, flow } = context;
    return {
        formId: context.formIds.confirm,
        pick,
        classId: assetClass.id,
        className: context.className,
        colorKey: toClassColorKey(assetClass.colorKey),
        baseCurrency: props.data.baseCurrency,
        prefillMinor: prefillOf(context),
        totalMinor: flow.draftMinor,
        holder: props.holder,
        announce: context.announce,
        onBusy: context.setBusy,
        onDone: props.onClose
    };
}

function StepBody({ context }: { readonly context: FlowContext }): ReactElement | null {
    const { props, flow } = context;
    if (flow.step === 1) {
        return (
            <ClassStep
                overview={props.data.overview}
                suggestion={context.suggestion}
                draftMinor={flow.draftMinor}
                currency={props.data.baseCurrency}
                focusClassId={flow.classId}
                onDraft={flow.setDraft}
                onChoose={flow.chooseClass}
            />
        );
    }
    if (flow.step === 2 || flow.pick === null || context.assetClass === undefined) {
        return <StepTwo context={context} />;
    }
    return <ConfirmStep input={confirmInput(context, flow.pick, context.assetClass)} />;
}

function useStepTitle(context: FlowContext): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const titles: Readonly<Record<number, string>> = {
        1: t('modal.title'),
        2: t('where.title', { name: context.className }),
        3: t('confirm.title')
    };
    return titles[context.flow.step] ?? t('modal.title');
}

function submitFormOf(context: FlowContext): string | null {
    if (context.flow.step === 3) {
        return context.formIds.confirm;
    }
    const bankForm: boolean = context.flow.step === 2 && context.picker?.kind === 'title' && context.flow.titleTab === 'bank';
    return bankForm ? context.formIds.bank : null;
}

function BackButton({ context, busy }: { readonly context: FlowContext; readonly busy: boolean }): ReactNode {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    if (context.flow.step === 1) {
        return null;
    }
    return (
        <button
            type="button"
            disabled={busy}
            aria-label={context.flow.step === 2 ? t('where.back') : t('confirm.back')}
            onClick={context.flow.back}
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface-muted hover:text-content disabled:opacity-50"
        >
            <ArrowLeft aria-hidden="true" className="size-4" />
        </button>
    );
}

function useFlowContext(props: ContributeFlowInput, setBusy: (busy: boolean) => void): FlowContext {
    const flow: ContributionFlow = useContributionFlow(props.initialAmountMinor);
    const amount: number | null = useDebouncedValue(flow.draftMinor, SUGGESTION_DEBOUNCE_MS);
    const suggestion: UseQueryResult<ContributionSuggestion> = useContributionSuggestion(amount, false);
    const announce: ContributionAnnouncer = useContributionToast(props.data.baseCurrency, props.onContinue);
    const label: ClassLabel = useClassLabel();
    useRememberAmount(amount);
    const assetClass: AssetClassView | undefined = props.data.classes.find((item: AssetClassView): boolean => item.id === flow.classId);
    const rows: readonly ContributionRow[] = contributionRows(props.data.overview, flow.draftMinor === null ? undefined : suggestion.data);
    const formId: string = useId();
    return {
        props,
        flow,
        suggestion,
        announce,
        formIds: { bank: `${formId}-bank`, confirm: `${formId}-confirm` },
        setBusy,
        assetClass,
        picker: assetClass === undefined ? null : classPicker(assetClass),
        row: rows.find((item: ContributionRow): boolean => item.classId === flow.classId),
        className: assetClass === undefined ? '' : label(assetClass.systemKey, assetClass.name)
    };
}

function useCloseRequest(flow: ContributionFlow, busy: boolean, onClose: () => void): () => void {
    return (): void => {
        if (!busy && flow.askClose()) {
            onClose();
        }
    };
}

export function ContributeFlow({ input: props }: ContributeFlowProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const [busy, setBusy] = useState<boolean>(false);
    const context: FlowContext = useFlowContext(props, setBusy);
    const { flow } = context;
    const title: string = useStepTitle(context);
    const titleRef: RefObject<HTMLHeadingElement | null> = useRef<HTMLHeadingElement | null>(null);
    useStepFocus(titleRef, `${String(flow.step)}:${String(flow.discarding)}`, flow.discarding ? DISCARD_FOCUS : STEP_FOCUS);
    const requestClose: () => void = useCloseRequest(flow, busy, props.onClose);
    return (
        <Modal
            title={title}
            eyebrow={t('modal.step', { step: flow.step })}
            titleRef={titleRef}
            leading={<BackButton context={context} busy={busy} />}
            onClose={requestClose}
            footer={
                <ContributeFooter
                    discarding={flow.discarding}
                    closeLabel={flow.step === 1 ? 'close' : 'cancel'}
                    submitFormId={submitFormOf(context)}
                    busy={busy}
                    onClose={requestClose}
                    onKeep={flow.keepEditing}
                    onDiscard={props.onClose}
                />
            }
        >
            <output className="sr-only">{t('modal.stepAnnounce', { step: flow.step, title })}</output>
            {/* eslint-disable-next-line sonar/S6819 -- listens for typing anywhere in the step to know when closing loses work */}
            <div role="presentation" onInput={flow.step === 1 ? undefined : flow.touch}>
                <StepBody context={context} />
            </div>
        </Modal>
    );
}
