import type { ReactElement } from 'react';
import { useWatch, type UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { LucideIcon } from 'lucide-react';
import { GOAL_ICONS } from '../lib/goal-icons';
import type { GoalFormInput } from '../schemas/goal.schema';
import { GOAL_KIND, GOAL_MODEL_KINDS, type GoalKind } from '../types';

const CHIP: string =
    'inline-flex min-h-10 items-center gap-1.5 rounded-full border border-border bg-surface px-3.5 text-sm font-semibold text-content transition-colors hover:border-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent aria-pressed:border-accent aria-pressed:bg-accent/10 aria-pressed:text-accent-strong motion-reduce:transition-none';

export function GoalKindChips({ form }: { readonly form: UseFormReturn<GoalFormInput> }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const kind: GoalKind | null = useWatch({ control: form.control, name: 'kind' });
    const pick = (next: GoalKind): void => {
        const names: readonly string[] = GOAL_MODEL_KINDS.map((item: GoalKind): string => t(`form.models.${item}.name`));
        const current: string = form.getValues('name').trim();
        if (current === '' || names.includes(current)) {
            form.setValue('name', t(`form.models.${next}.name`), { shouldDirty: true });
        }
        form.setValue('kind', next, { shouldDirty: true });
        form.setValue('autoSource', true);
        if (next === GOAL_KIND.other) {
            form.setFocus('name');
        }
    };
    return (
        <fieldset className="flex min-w-0 flex-wrap gap-2">
            <legend className="sr-only">{t('form.kindLabel')}</legend>
            {GOAL_MODEL_KINDS.map((item: GoalKind): ReactElement => {
                const Icon: LucideIcon = GOAL_ICONS[item];
                return (
                    <button
                        key={item}
                        type="button"
                        aria-pressed={kind === item}
                        className={CHIP}
                        onClick={(): void => {
                            pick(item);
                        }}
                    >
                        <Icon aria-hidden="true" className="size-4" />
                        {t(`form.models.${item}.label`)}
                    </button>
                );
            })}
        </fieldset>
    );
}
