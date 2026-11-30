import { useEffect, useState, type ReactElement } from 'react';
import { useNavigate, useSearch, type UseNavigateResult } from '@tanstack/react-router';
import type { UseQueryResult } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useSession } from '@/app/providers/session-provider';
import { writeContributionMinor } from '@/shared/lib/contribution-amount-store';
import { useLocale } from '@/shared/lib/i18n';
import { track } from '@/shared/lib/analytics';
import type { SupportedLocale } from '@/shared/lib/locale';
import { useDebouncedValue } from '@/shared/lib/use-debounced-value';
import type { BaseCurrency } from '../../types';
import { useEvolution } from '../../evolution/api/use-evolution.query';
import type { Evolution } from '../../evolution/types';
import { useContributionSuggestion } from '../api/use-contribution-suggestion.query';
import { majorToMinor, minorToMajor } from '../lib/amount-minor';
import { DEFAULT_AMOUNT } from '../lib/quick-amounts';
import type { ContributionSuggestion } from '../types';
import { AmountInput } from './amount-input';
import { GoalsPriorityToggle } from './goals-priority-toggle';
import { SuggestionPanel } from './suggestion-panel';

const DEBOUNCE_MS: number = 400;
const EMPTY_AMOUNT: number = 0;

function initialMinor(amount: number | undefined, currency: BaseCurrency, locale: SupportedLocale): number | null {
    const minor: number = majorToMinor(amount ?? DEFAULT_AMOUNT, currency, locale);
    return minor > 0 ? minor : null;
}

function useAmountInUrl(amountMinor: number | null, currency: BaseCurrency): void {
    const locale: SupportedLocale = useLocale();
    const search: { amount?: number } = useSearch({ from: '/_auth/_app/portfolio/contribution' });
    const navigate: UseNavigateResult<string> = useNavigate();
    const amount: number = amountMinor === null ? EMPTY_AMOUNT : minorToMajor(amountMinor, currency, locale);
    useEffect((): void => {
        if (amount !== search.amount) {
            void navigate({ to: '/portfolio/contribution', search: (previous) => ({ ...previous, amount }), replace: true });
        }
    }, [amount, search.amount, navigate]);
}

function useTrackCalculated(suggestion: ContributionSuggestion | undefined, currency: BaseCurrency): void {
    useEffect((): void => {
        if (suggestion !== undefined) {
            track('portfolio_contribution_calculated', { classesFunded: suggestion.classes.length, currency });
        }
    }, [suggestion, currency]);
}

function useRememberAmount(amountMinor: number | null): void {
    const { user } = useSession();
    const companyId: string | undefined = user?.companyId;
    useEffect((): void => {
        if (companyId !== undefined && amountMinor !== null && amountMinor > 0) {
            writeContributionMinor(companyId, amountMinor);
        }
    }, [companyId, amountMinor]);
}

export function ContributionPlanner({ currency }: { readonly currency: BaseCurrency }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const search: { amount?: number } = useSearch({ from: '/_auth/_app/portfolio/contribution' });
    const [draft, setDraft] = useState<number | null>((): number | null => initialMinor(search.amount, currency, locale));
    const amountMinor: number | null = useDebouncedValue(draft, DEBOUNCE_MS);
    const [prioritize, setPrioritize] = useState<boolean>(true);
    const query: UseQueryResult<ContributionSuggestion> = useContributionSuggestion(amountMinor, prioritize);
    const evolution: UseQueryResult<Evolution> = useEvolution(undefined);
    useAmountInUrl(amountMinor, currency);
    useRememberAmount(amountMinor);
    useTrackCalculated(query.data, currency);
    return (
        <section aria-labelledby="contribution-planner-title" className="flex flex-col gap-4">
            <h3 id="contribution-planner-title" className="text-lg font-bold">
                {t('planner.title')}
            </h3>
            <AmountInput value={draft} currency={currency} onChange={setDraft} />
            <GoalsPriorityToggle
                checked={prioritize}
                onChange={(next: boolean): void => {
                    track('portfolio_contribution_goals_toggled', { on: next });
                    setPrioritize(next);
                }}
            />
            <SuggestionPanel amountMinor={amountMinor} query={query} evolution={evolution.data} />
        </section>
    );
}
