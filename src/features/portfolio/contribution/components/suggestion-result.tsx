import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { InfoHint } from '@/shared/ui/info-hint';
import { shareTrends, type ShareTrend } from '../lib/share-trend';
import type { ContributionClass, ContributionSuggestion } from '../types';
import type { Evolution } from '../../evolution/types';
import { CalculationNote } from './calculation-note';
import { ContributionGoalsBlock } from './contribution-goals-block';
import { ContributionClassCard } from './contribution-class-card';
import { ContributionWarnings } from './contribution-warnings';

export interface SuggestionResultProps {
    readonly suggestion: ContributionSuggestion;
    readonly evolution?: Evolution;
}

function SuggestionHeading({ suggestion }: { readonly suggestion: ContributionSuggestion }): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const calculation: string = t('note.calculation', {
        total: formatCurrency(suggestion.totalAfterMinor, suggestion.baseCurrency, locale)
    });
    return (
        <div className="flex items-center gap-1.5">
            <h4 className="text-base font-semibold">{t('suggestionTitle')}</h4>
            <InfoHint title={t('note.title')} text={calculation} />
        </div>
    );
}

export function SuggestionResult({ suggestion, evolution }: SuggestionResultProps): ReactElement {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const locale: SupportedLocale = useLocale();
    const portfolioEmpty: boolean = suggestion.totalBeforeMinor === 0;
    const trends: ReadonlyMap<string, ShareTrend> = shareTrends(evolution, suggestion.classes);
    return (
        <div className="flex flex-col gap-4">
            <output className="sr-only">
                {t('announce', { amount: formatCurrency(suggestion.amountMinor, suggestion.baseCurrency, locale) })}
            </output>
            <SuggestionHeading suggestion={suggestion} />
            <ContributionWarnings warnings={suggestion.warnings} unknownClasses={suggestion.unknownClasses} />
            <ContributionGoalsBlock goals={suggestion.goals} totalMinor={suggestion.goalsAmountMinor} currency={suggestion.baseCurrency} />
            <ul aria-label={t('listLabel')} className="flex flex-col gap-3">
                {suggestion.classes.map((item: ContributionClass): ReactElement => (
                    <ContributionClassCard
                        key={item.classId}
                        item={item}
                        currency={suggestion.baseCurrency}
                        portfolioEmpty={portfolioEmpty}
                        trend={trends.get(item.classId)}
                    />
                ))}
            </ul>
            <CalculationNote />
        </div>
    );
}
