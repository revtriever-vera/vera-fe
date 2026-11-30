import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useToast, type ToastApi } from '@/app/providers/toast-provider';
import { track } from '@/shared/lib/analytics';
import { formatCurrency } from '@/shared/lib/format/currency';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { portfolioKeys } from '../../api/portfolio-keys';

export interface RegisteredContribution {
    readonly name: string;
    readonly amountMinor: number;
    readonly currency: string;
    readonly remainderMinor: number | null;
}

export type ContributionAnnouncer = (registered: RegisteredContribution) => void;

export function useContributionToast(baseCurrency: string, onContinue: (amountMinor: number) => void): ContributionAnnouncer {
    const { t }: UseTranslationResponse<'portfolioContribution', undefined> = useTranslation('portfolioContribution');
    const toast: ToastApi = useToast();
    const locale: SupportedLocale = useLocale();
    const queryClient: QueryClient = useQueryClient();
    return (registered: RegisteredContribution): void => {
        const left: number | null = registered.remainderMinor;
        void queryClient.invalidateQueries({ queryKey: portfolioKeys.contributions() });
        track('portfolio_contribution_registered', { leftover: left !== null });
        toast.show({
            tone: 'positive',
            title: t('toasts.registered', {
                amount: formatCurrency(registered.amountMinor, registered.currency, locale),
                name: registered.name
            }),
            ...(left === null
                ? {}
                : {
                      action: {
                          label: t('toasts.remainder', { amount: formatCurrency(left, baseCurrency, locale) }),
                          onAction: (): void => {
                              onContinue(left);
                          }
                      }
                  })
        });
    };
}
