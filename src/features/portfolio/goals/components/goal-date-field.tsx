import { useId, type ReactElement } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Button } from '@/shared/ui/button';
import { SelectMenu, type SelectChoice } from '@/shared/ui/select-menu';
import { yearChoices } from '../lib/goal-month';
import type { GoalFormInput } from '../schemas/goal.schema';
import { GOAL_KIND, type GoalKind } from '../types';

const MONTHS: number = 12;
const YEARS_AHEAD: number = 30;

function monthChoices(locale: SupportedLocale): readonly SelectChoice[] {
    const format: Intl.DateTimeFormat = new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' });
    return Array.from({ length: MONTHS }, (_: unknown, index: number): SelectChoice => {
        const label: string = format.format(new Date(Date.UTC(2000, index, 1)));
        return { value: String(index + 1), label: label.charAt(0).toLocaleUpperCase(locale) + label.slice(1), warning: null };
    });
}

interface PartProps {
    readonly form: UseFormReturn<GoalFormInput>;
    readonly name: 'month' | 'year';
    readonly choices: readonly SelectChoice[];
    readonly placeholder: string;
    readonly labelledBy: string;
    readonly describedBy: string | undefined;
}

function DatePart({ form, name, choices, placeholder, labelledBy, describedBy }: PartProps): ReactElement {
    const value: string = useWatch({ control: form.control, name });
    return (
        <SelectMenu
            value={value}
            choices={choices}
            placeholder={placeholder}
            ariaLabelledBy={labelledBy}
            ariaDescribedBy={describedBy}
            invalid={form.formState.errors.month !== undefined}
            onChange={(next: string): void => {
                form.setValue(name, next, { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
            }}
        />
    );
}

function ClearDate({ form }: { readonly form: UseFormReturn<GoalFormInput> }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const kind: GoalKind | null = useWatch({ control: form.control, name: 'kind' });
    const month: string = useWatch({ control: form.control, name: 'month' });
    const year: string = useWatch({ control: form.control, name: 'year' });
    if (kind !== GOAL_KIND.emergencyReserve || (month === '' && year === '')) {
        return null;
    }
    return (
        <Button
            variant="ghost"
            size="sm"
            className="self-start"
            onClick={(): void => {
                form.setValue('month', '', { shouldDirty: true });
                form.setValue('year', '', { shouldDirty: true, shouldValidate: form.formState.isSubmitted });
            }}
        >
            {t('form.clearDate')}
        </Button>
    );
}

function DateLegend({ form, id }: { readonly form: UseFormReturn<GoalFormInput>; readonly id: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const kind: GoalKind | null = useWatch({ control: form.control, name: 'kind' });
    return (
        <legend id={id} className="mb-1.5 text-sm font-medium text-content">
            {t('form.date')}{' '}
            {kind === GOAL_KIND.emergencyReserve ? <span className="font-normal text-content-muted">{t('form.dateOptional')}</span> : null}
        </legend>
    );
}

function yearOptions(today: string): readonly SelectChoice[] {
    return yearChoices(today, YEARS_AHEAD).map((year: string): SelectChoice => ({ value: year, label: year, warning: null }));
}

function DateError({ id, error }: { readonly id: string; readonly error: string | undefined }): ReactElement | null {
    if (error === undefined) {
        return null;
    }
    return (
        <p id={id} role="alert" className="text-2xs text-critical">
            {error}
        </p>
    );
}

function DateLabels({ monthId, yearId }: { readonly monthId: string; readonly yearId: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    return (
        <>
            <span id={monthId} className="sr-only">
                {t('form.month')}
            </span>
            <span id={yearId} className="sr-only">
                {t('form.year')}
            </span>
        </>
    );
}

export function GoalDateField({ form, today }: { readonly form: UseFormReturn<GoalFormInput>; readonly today: string }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const ids: { legend: string; month: string; year: string; error: string } = {
        legend: useId(),
        month: useId(),
        year: useId(),
        error: useId()
    };
    const error: string | undefined = form.formState.errors.month?.message;
    const common: Pick<PartProps, 'form' | 'describedBy'> = { form, describedBy: error === undefined ? undefined : ids.error };
    return (
        <fieldset className="flex min-w-0 flex-col gap-1.5">
            <DateLegend form={form} id={ids.legend} />
            <DateLabels monthId={ids.month} yearId={ids.year} />
            <div className="grid grid-cols-[minmax(0,3fr)_minmax(0,2fr)] gap-2">
                <DatePart
                    {...common}
                    name="month"
                    choices={monthChoices(locale)}
                    placeholder={t('form.month')}
                    labelledBy={`${ids.legend} ${ids.month}`}
                />
                <DatePart
                    {...common}
                    name="year"
                    choices={yearOptions(today)}
                    placeholder={t('form.year')}
                    labelledBy={`${ids.legend} ${ids.year}`}
                />
            </div>
            <DateError id={ids.error} error={error} />
            <ClearDate form={form} />
        </fieldset>
    );
}
