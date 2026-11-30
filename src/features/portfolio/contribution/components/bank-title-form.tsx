import { useEffect, useMemo, type ReactElement } from 'react';
import { useWatch } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { useClassLabel, type ClassLabel } from '../../lib/use-class-label';
import type { AssetClassView } from '../../types';
import { FixedIncomeForm } from '../../assets/components/fixed-income-form';
import { defaultRateText, indexerClassKey, localTodayIso } from '../../assets/lib/fixed-income-defaults';
import { defaultClassId } from '../../assets/lib/position-defaults';
import { useFixedIncomeForm, type FixedIncomeFormState } from '../../assets/lib/use-fixed-income-form';
import type { FixedIncomeFormInput } from '../../assets/schemas/fixed-income.schema';
import type { FixedIncomeIndexer } from '../../assets/types';
import { remainderMinor } from '../lib/confirm-math';
import type { ContributionAnnouncer } from '../lib/use-contribution-toast';

export interface BankTitleInput {
    readonly formId: string;
    readonly classes: readonly AssetClassView[];
    readonly assetClass: AssetClassView;
    readonly indexer: FixedIncomeIndexer;
    readonly totalMinor: number | null;
    readonly baseCurrency: string;
    readonly holder: string;
    readonly announce: ContributionAnnouncer;
    readonly onBusy: (busy: boolean) => void;
    readonly onDone: () => void;
}

function useOverrides({ classes, assetClass, indexer, totalMinor, baseCurrency, holder }: BankTitleInput): Partial<FixedIncomeFormInput> {
    const locale: SupportedLocale = useLocale();
    return useMemo(
        (): Partial<FixedIncomeFormInput> => ({
            indexer,
            rate: defaultRateText(indexer, locale),
            classId: defaultClassId(classes, indexerClassKey(indexer), undefined) || assetClass.id,
            applied: baseCurrency === 'BRL' ? totalMinor : null,
            appliedAt: localTodayIso(),
            holder
        }),
        [classes, assetClass.id, indexer, totalMinor, baseCurrency, holder, locale]
    );
}

function useIndexerHint(state: FixedIncomeFormState, classes: readonly AssetClassView[], assetClass: AssetClassView): string {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const label: ClassLabel = useClassLabel();
    const classId: string = useWatch({ control: state.form.control, name: 'classId' });
    const target: AssetClassView | undefined = classes.find((item: AssetClassView): boolean => item.id === classId);
    if (target === undefined || target.id === assetClass.id) {
        return t('where.suggestedIndexer', { name: label(assetClass.systemKey, assetClass.name) });
    }
    return t('where.movesClass', { name: label(target.systemKey, target.name) });
}

function titleAnnouncer({ totalMinor, baseCurrency, announce }: BankTitleInput): (input: FixedIncomeFormInput) => void {
    return (input: FixedIncomeFormInput): void => {
        const applied: number = input.applied ?? 0;
        announce({
            name: input.name.trim(),
            amountMinor: applied,
            currency: input.currency,
            remainderMinor: input.currency === baseCurrency ? remainderMinor(totalMinor, applied) : null
        });
    };
}

export interface BankTitleFormProps {
    readonly input: BankTitleInput;
}

export function BankTitleForm({ input: props }: BankTitleFormProps): ReactElement {
    const { formId, classes, assetClass, onBusy, onDone }: BankTitleInput = props;
    const state: FixedIncomeFormState = useFixedIncomeForm({
        classes,
        initialClassId: undefined,
        overrides: useOverrides(props),
        onSaved: onDone,
        announce: titleAnnouncer(props)
    });
    const hint: string = useIndexerHint(state, classes, assetClass);
    useEffect((): void => {
        onBusy(state.busy);
    }, [onBusy, state.busy]);
    return (
        <FixedIncomeForm
            form={state.form}
            classes={classes}
            today={state.today}
            formId={formId}
            alertMessage={state.alertMessage}
            showClass={false}
            issuerPicker="dropdown"
            indexerHint={hint}
            onIndexerChange={state.changeIndexer}
            onKindChange={state.changeKind}
            onIssuerChange={state.changeIssuer}
            onNameEdit={state.markNameTouched}
            onSubmit={(): void => {
                void state.submit();
            }}
        />
    );
}
