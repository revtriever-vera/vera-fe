import type { ReactElement } from 'react';
import type { UseQueryResult } from '@tanstack/react-query';
import { Sparkles } from 'lucide-react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { useEmergencySuggestion } from '../api/use-emergency-suggestion.query';
import { formatMonthName } from '../lib/format-goal-date';
import type { GoalFormInput } from '../schemas/goal.schema';
import { DEFAULT_RESERVE_MONTHS, GOAL_BASE_CURRENCY, type EmergencySuggestion, type GoalView } from '../types';

function useMoney(): (minor: number) => string {
    const locale: SupportedLocale = useLocale();
    return (minor: number): string => formatCurrency(minor, GOAL_BASE_CURRENCY, locale);
}

function infoOf(
    data: EmergencySuggestion,
    locale: SupportedLocale
): { key: 'form.reserve.useSixInfoRange' | 'form.reserve.useSixInfoOne'; from: string; to: string } {
    const first: string = data.averageMonths[0] ?? '';
    const last: string = data.averageMonths.at(-1) ?? first;
    return {
        key: data.averageMonths.length > 1 ? 'form.reserve.useSixInfoRange' : 'form.reserve.useSixInfoOne',
        from: formatMonthName(first, locale),
        to: formatMonthName(last, locale)
    };
}

export function ReserveSuggestionButton({ form }: { readonly form: UseFormReturn<GoalFormInput> }): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const locale: SupportedLocale = useLocale();
    const money: (minor: number) => string = useMoney();
    const suggestion: UseQueryResult<EmergencySuggestion> = useEmergencySuggestion(DEFAULT_RESERVE_MONTHS, true);
    const data: EmergencySuggestion | undefined = suggestion.data;
    const suggestedMinor: number | null = data?.suggestedMinor ?? null;
    const averageMinor: number | null = data?.averageMinor ?? null;
    if (data === undefined || suggestedMinor === null || averageMinor === null) {
        return null;
    }
    const suggested: number = suggestedMinor;
    const info: ReturnType<typeof infoOf> = infoOf(data, locale);
    return (
        <div className="flex flex-col items-start gap-1">
            <Button
                variant="secondary"
                size="sm"
                onClick={(): void => {
                    form.setValue('reserveMonths', DEFAULT_RESERVE_MONTHS, { shouldDirty: true });
                    form.setValue('targetMinor', suggested, { shouldDirty: true, shouldValidate: true });
                }}
            >
                <Sparkles aria-hidden="true" className="size-4" />
                {t('form.reserve.useSix', { suggested: money(suggested) })}
            </Button>
            <p className="numeric text-2xs text-content-subtle">
                {t(info.key, { from: info.from, to: info.to, average: money(averageMinor), suggested: money(suggested) })}
            </p>
        </div>
    );
}

export function ReserveChangedAlert({
    goal,
    form
}: {
    readonly goal: GoalView;
    readonly form: UseFormReturn<GoalFormInput>;
}): ReactElement | null {
    const { t }: UseTranslationResponse<'portfolioGoals', undefined> = useTranslation('portfolioGoals');
    const money: (minor: number) => string = useMoney();
    const reserve: GoalView['reserve'] = goal.reserve;
    if (reserve === null || !reserve.shouldUpdate || reserve.averageMinor === null || reserve.suggestedMinor === null) {
        return null;
    }
    const suggestedMinor: number = reserve.suggestedMinor;
    return (
        <Alert
            tone="caution"
            title={t('form.reserve.changed', { average: money(reserve.averageMinor), suggested: money(suggestedMinor) })}
            action={
                <Button
                    variant="secondary"
                    size="sm"
                    onClick={(): void => {
                        form.setValue('reserveMonths', reserve.months, { shouldDirty: true });
                        form.setValue('targetMinor', suggestedMinor, { shouldDirty: true, shouldValidate: true });
                    }}
                >
                    {t('form.reserve.update')}
                </Button>
            }
        />
    );
}
