import { useId, useState, type ReactElement } from 'react';
import { ChevronDown, Info } from 'lucide-react';
import { Controller, useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { MoneyInput } from '@/shared/ui/money-input';
import { Skeleton } from '@/shared/ui/skeleton';
import type { GoalFormState } from '../lib/use-goal-form';
import type { GoalFormInput } from '../schemas/goal.schema';
import { GOAL_BASE_CURRENCY } from '../types';
import { GoalHoldingsField } from './goal-holdings-field';
import { ReserveAutoList } from './goal-reserve-auto';

type FormApi = UseFormReturn<GoalFormInput>;

const LINK_BUTTON: string =
    'min-h-9 rounded-control px-1 text-sm font-semibold text-accent-strong hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent';

export function ManualField({ form, optional }: { readonly form: FormApi; readonly optional: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    return (
        <Controller
            control={form.control}
            name="manualMinor"
            render={({ field }): ReactElement => (
                <MoneyInput
                    label={optional ? t('form.manualOptional') : t('form.manual')}
                    hint={optional ? t('form.manualOptionalHint') : t('form.manualHint')}
                    currency={GOAL_BASE_CURRENCY}
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    ref={field.ref}
                />
            )}
        />
    );
}

function ModeToggle({ form, auto }: { readonly form: FormApi; readonly auto: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    return (
        <button
            type="button"
            className={LINK_BUTTON}
            onClick={(): void => {
                form.setValue('autoSource', !auto, { shouldDirty: true });
            }}
        >
            {auto ? t('form.source.adjust') : t('form.source.auto')}
        </button>
    );
}

function ReserveBody({ state, auto }: { readonly state: GoalFormState; readonly auto: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    if (state.reserve.holdings.isError) {
        return (
            <>
                <p role="alert" className="text-sm text-critical">
                    {t('form.holdings.loadError')}
                </p>
                <ManualField form={state.form} optional />
            </>
        );
    }
    if (state.reserve.holdings.data === undefined) {
        return <Skeleton className="h-16 w-full" />;
    }
    if (state.reserve.daily.length === 0) {
        return (
            <>
                <p className="text-sm text-content-muted">{t('form.source.noDaily')}</p>
                <ManualField form={state.form} optional />
            </>
        );
    }
    if (auto) {
        return <ReserveAutoList state={state} />;
    }
    return (
        <>
            <fieldset className="flex min-w-0 flex-col gap-2">
                <legend className="sr-only">{t('form.source.dailyLegend')}</legend>
                <GoalHoldingsField form={state.form} usedBps={state.usedBps} holdings={state.reserve.holdings} only={state.reserve.daily} />
            </fieldset>
            <ManualField form={state.form} optional />
        </>
    );
}

export function ReserveSourceField({ state }: { readonly state: GoalFormState }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const auto: boolean = useWatch({ control: state.form.control, name: 'autoSource' });
    return (
        <section className="flex flex-col gap-2.5 rounded-control border border-border p-3" aria-labelledby="goal-source-title">
            <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 id="goal-source-title" className="text-sm font-bold">
                    {t('form.source.title')}
                </h3>
                {state.reserve.daily.length > 0 ? <ModeToggle form={state.form} auto={auto} /> : null}
            </div>
            <p className="flex items-start gap-2 text-xs text-content-muted">
                <Info aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-accent-strong" />
                <span>{t('form.source.why')}</span>
            </p>
            <ReserveBody state={state} auto={auto} />
        </section>
    );
}

export function OptionalSourceField({
    state,
    initiallyOpen
}: {
    readonly state: GoalFormState;
    readonly initiallyOpen: boolean;
}): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const [open, setOpen] = useState<boolean>(initiallyOpen);
    const panelId: string = useId();
    return (
        <div className="flex flex-col gap-3">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={panelId}
                className="flex w-full items-center justify-between gap-2 rounded-control border border-dashed border-border-strong px-3 py-2.5 text-start text-sm font-semibold text-content focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                onClick={(): void => {
                    setOpen(!open);
                }}
            >
                <span>
                    {t('form.source.optional')} <span className="font-normal text-content-muted">{t('form.source.optionalTag')}</span>
                </span>
                <ChevronDown
                    aria-hidden="true"
                    className={cn('size-4 shrink-0 transition-transform motion-reduce:transition-none', open && 'rotate-180')}
                />
            </button>
            <div id={panelId} hidden={!open} className="flex flex-col gap-3 rounded-control border border-border p-3">
                <fieldset className="flex min-w-0 flex-col gap-2">
                    <legend className="mb-1 text-sm font-medium text-content">{t('form.source.title')}</legend>
                    <p className="text-2xs text-content-subtle">{t('form.holdings.hint')}</p>
                    <GoalHoldingsField form={state.form} usedBps={state.usedBps} holdings={state.reserve.holdings} />
                </fieldset>
                <ManualField form={state.form} optional={false} />
            </div>
        </div>
    );
}
