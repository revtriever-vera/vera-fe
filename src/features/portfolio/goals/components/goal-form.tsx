import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { AlertCircle } from 'lucide-react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Field } from '@/shared/ui/field';
import { MoneyInput } from '@/shared/ui/money-input';
import { HolderField } from '../../assets/components/holder-field';
import { holderValueOf } from '../../lib/holder-filter';
import type { GoalFormState } from '../lib/use-goal-form';
import type { GoalFormInput } from '../schemas/goal.schema';
import { GOAL_BASE_CURRENCY, GOAL_KIND, type GoalKind, type GoalView } from '../types';
import { GoalDateField } from './goal-date-field';
import { GoalKindChips } from './goal-kind-chips';
import { ReserveChangedAlert, ReserveSuggestionButton } from './goal-reserve-field';
import { OptionalSourceField, ReserveSourceField } from './goal-source-field';

export const GOAL_FORM_ID: string = 'goal-form';

export interface GoalFormProps {
    readonly state: GoalFormState;
    readonly goal: GoalView | null;
    readonly goals: readonly GoalView[];
}

type FormApi = UseFormReturn<GoalFormInput>;

function TargetField({ form }: { readonly form: FormApi }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const kind: GoalKind | null = useWatch({ control: form.control, name: 'kind' });
    return (
        <div className="flex min-w-0 flex-col gap-2">
            <Controller
                control={form.control}
                name="targetMinor"
                render={({ field }): ReactElement => (
                    <MoneyInput
                        label={t('form.target')}
                        currency={GOAL_BASE_CURRENCY}
                        value={field.value}
                        error={form.formState.errors.targetMinor?.message}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        ref={field.ref}
                    />
                )}
            />
            {kind === GOAL_KIND.emergencyReserve ? <ReserveSuggestionButton form={form} /> : null}
        </div>
    );
}

function existingReserve(goals: readonly GoalView[], holder: string): GoalView | undefined {
    return goals.find((item: GoalView): boolean => item.kind === GOAL_KIND.emergencyReserve && holderValueOf(item.holderUserId) === holder);
}

function ReserveExists({ form, goals }: { readonly form: FormApi; readonly goals: readonly GoalView[] }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const kind: GoalKind | null = useWatch({ control: form.control, name: 'kind' });
    const holder: string = useWatch({ control: form.control, name: 'holder' });
    const existing: GoalView | undefined = kind === GOAL_KIND.emergencyReserve ? existingReserve(goals, holder) : undefined;
    if (existing === undefined) {
        return null;
    }
    return (
        <p
            role="alert"
            className="flex items-start gap-2 rounded-control border border-critical/30 bg-critical/10 px-3 py-2.5 text-xs font-semibold text-critical"
        >
            <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            <span>
                {t('form.reserveExists')}{' '}
                <Link
                    to="/portfolio/goals"
                    search={(previous: Record<string, unknown>): Record<string, unknown> => ({
                        ...previous,
                        create: undefined,
                        edit: existing.id
                    })}
                    className="underline"
                >
                    {t('form.editExisting')}
                </Link>
            </span>
        </p>
    );
}

function HolderControl({ form }: { readonly form: FormApi }): ReactElement {
    const holder: string = useWatch({ control: form.control, name: 'holder' });
    return (
        <HolderField
            value={holder}
            onChange={(next: string): void => {
                form.setValue('holder', next, { shouldDirty: true });
            }}
        />
    );
}

function SourceField({ state, goal }: { readonly state: GoalFormState; readonly goal: GoalView | null }): ReactElement {
    const kind: GoalKind | null = useWatch({ control: state.form.control, name: 'kind' });
    if (kind === GOAL_KIND.emergencyReserve) {
        return <ReserveSourceField state={state} />;
    }
    const linked: boolean = goal !== null && (goal.holdings.length > 0 || goal.manualMinor > 0);
    return <OptionalSourceField state={state} initiallyOpen={linked} />;
}

export function GoalForm({ state, goal, goals }: GoalFormProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const { form }: GoalFormState = state;
    return (
        <form
            id={GOAL_FORM_ID}
            noValidate
            className="flex flex-col gap-4"
            onSubmit={(event): void => {
                event.preventDefault();
                void state.submit();
            }}
        >
            {state.alertMessage === null ? null : <Alert title={state.alertMessage} />}
            {goal === null ? <GoalKindChips form={form} /> : null}
            {goal === null ? <ReserveExists form={form} goals={goals} /> : null}
            {goal === null ? null : <ReserveChangedAlert goal={goal} form={form} />}
            <Field
                label={t('form.name')}
                autoComplete="off"
                placeholder={t('form.namePlaceholder')}
                error={form.formState.errors.name?.message}
                {...form.register('name')}
            />
            <div className="grid items-start gap-4 sm:grid-cols-2">
                <TargetField form={form} />
                <GoalDateField form={form} today={state.today} />
            </div>
            <SourceField state={state} goal={goal} />
            <HolderControl form={form} />
        </form>
    );
}
