import i18next, { type i18n as I18nInstance } from 'i18next';
import { initReactI18next, useTranslation, type UseTranslationResponse } from 'react-i18next';
import ptBRCommon from './resources/pt-BR/common.json';
import enCommon from './resources/en/common.json';
import ptBRAuth from './resources/pt-BR/auth.json';
import enAuth from './resources/en/auth.json';
import ptBRNotices from './resources/pt-BR/notices.json';
import enNotices from './resources/en/notices.json';
import ptBRAccount from './resources/pt-BR/account.json';
import ptBRMembers from './resources/pt-BR/members.json';
import ptBRIntegrations from './resources/pt-BR/integrations.json';
import ptBRWhatsapp from './resources/pt-BR/whatsapp.json';
import ptBRCalendar from './resources/pt-BR/calendar.json';
import enAccount from './resources/en/account.json';
import enMembers from './resources/en/members.json';
import enIntegrations from './resources/en/integrations.json';
import enWhatsapp from './resources/en/whatsapp.json';
import enCalendar from './resources/en/calendar.json';
import ptBRPortfolio from './resources/pt-BR/portfolio.json';
import enPortfolio from './resources/en/portfolio.json';
import ptBRPortfolioOverview from './resources/pt-BR/portfolioOverview.json';
import enPortfolioOverview from './resources/en/portfolioOverview.json';
import ptBRPortfolioAssets from './resources/pt-BR/portfolioAssets.json';
import enPortfolioAssets from './resources/en/portfolioAssets.json';
import ptBRPortfolioImports from './resources/pt-BR/portfolioImports.json';
import enPortfolioImports from './resources/en/portfolioImports.json';
import ptBRPortfolioFixedIncome from './resources/pt-BR/portfolioFixedIncome.json';
import enPortfolioFixedIncome from './resources/en/portfolioFixedIncome.json';
import ptBRPortfolioTargets from './resources/pt-BR/portfolioTargets.json';
import enPortfolioTargets from './resources/en/portfolioTargets.json';
import ptBRPortfolioContribution from './resources/pt-BR/portfolioContribution.json';
import enPortfolioContribution from './resources/en/portfolioContribution.json';
import ptBRPortfolioGoals from './resources/pt-BR/portfolioGoals.json';
import enPortfolioGoals from './resources/en/portfolioGoals.json';
import ptBRPortfolioAgenda from './resources/pt-BR/portfolioAgenda.json';
import enPortfolioAgenda from './resources/en/portfolioAgenda.json';
import ptBRPortfolioTaxReport from './resources/pt-BR/portfolioTaxReport.json';
import enPortfolioTaxReport from './resources/en/portfolioTaxReport.json';
import ptBRPortfolioChanges from './resources/pt-BR/portfolioChanges.json';
import ptBRPortfolioReview from './resources/pt-BR/portfolioReview.json';
import enPortfolioChanges from './resources/en/portfolioChanges.json';
import enPortfolioReview from './resources/en/portfolioReview.json';
import ptBRPortfolioEvolution from './resources/pt-BR/portfolioEvolution.json';
import enPortfolioEvolution from './resources/en/portfolioEvolution.json';
import ptBRNetWorth from './resources/pt-BR/netWorth.json';
import enNetWorth from './resources/en/netWorth.json';
import ptBRSpendingRecurring from './resources/pt-BR/spendingRecurring.json';
import enSpendingRecurring from './resources/en/spendingRecurring.json';
import ptBROnboarding from './resources/pt-BR/onboarding.json';
import enOnboarding from './resources/en/onboarding.json';
import ptBRSpending from './resources/pt-BR/spending.json';
import enSpending from './resources/en/spending.json';
import ptBRSpendingSummary from './resources/pt-BR/spendingSummary.json';
import enSpendingSummary from './resources/en/spendingSummary.json';
import ptBRSpendingTransactions from './resources/pt-BR/spendingTransactions.json';
import enSpendingTransactions from './resources/en/spendingTransactions.json';
import ptBRSpendingCuts from './resources/pt-BR/spendingCuts.json';
import enSpendingCuts from './resources/en/spendingCuts.json';
import ptBRSpendingConnections from './resources/pt-BR/spendingConnections.json';
import enSpendingConnections from './resources/en/spendingConnections.json';
import ptBRSpendingInbox from './resources/pt-BR/spendingInbox.json';
import enSpendingInbox from './resources/en/spendingInbox.json';
import ptBRSpendingImports from './resources/pt-BR/spendingImports.json';
import enSpendingImports from './resources/en/spendingImports.json';
import ptBRSpendingRules from './resources/pt-BR/spendingRules.json';
import enSpendingRules from './resources/en/spendingRules.json';
import ptBRSettings from './resources/pt-BR/settings.json';
import enSettings from './resources/en/settings.json';
import ptBRBilling from './resources/pt-BR/billing.json';
import enBilling from './resources/en/billing.json';
import ptBRSummaries from './resources/pt-BR/summaries.json';
import enSummaries from './resources/en/summaries.json';
import ptBRAdmin from './resources/pt-BR/admin.json';
import ptBRAssistant from './resources/pt-BR/assistant.json';
import enAdmin from './resources/en/admin.json';
import enAssistant from './resources/en/assistant.json';
import ptBRStudy from './resources/pt-BR/study.json';
import enStudy from './resources/en/study.json';
import ptBRSustain from './resources/pt-BR/sustain.json';
import enSustain from './resources/en/sustain.json';
import { DEFAULT_LOCALE, resolveLocale, type SupportedLocale } from './resolve-locale';

type CommonResource = typeof ptBRCommon;
type AuthResource = typeof ptBRAuth;

type LocaleResources = {
    readonly common: CommonResource;
    readonly auth: AuthResource;
    readonly account: typeof ptBRAccount;
    readonly notices: typeof ptBRNotices;
    readonly members: typeof ptBRMembers;
    readonly integrations: typeof ptBRIntegrations;
    readonly whatsapp: typeof ptBRWhatsapp;
    readonly calendar: typeof ptBRCalendar;
    readonly portfolio: typeof ptBRPortfolio;
    readonly portfolioOverview: typeof ptBRPortfolioOverview;
    readonly portfolioAssets: typeof ptBRPortfolioAssets;
    readonly portfolioImports: typeof ptBRPortfolioImports;
    readonly portfolioFixedIncome: typeof ptBRPortfolioFixedIncome;
    readonly portfolioTargets: typeof ptBRPortfolioTargets;
    readonly portfolioContribution: typeof ptBRPortfolioContribution;
    readonly portfolioGoals: typeof ptBRPortfolioGoals;
    readonly portfolioAgenda: typeof ptBRPortfolioAgenda;
    readonly portfolioTaxReport: typeof ptBRPortfolioTaxReport;
    readonly portfolioChanges: typeof ptBRPortfolioChanges;
    readonly portfolioReview: typeof ptBRPortfolioReview;
    readonly portfolioEvolution: typeof ptBRPortfolioEvolution;
    readonly netWorth: typeof ptBRNetWorth;
    readonly spendingRecurring: typeof ptBRSpendingRecurring;
    readonly onboarding: typeof ptBROnboarding;
    readonly spending: typeof ptBRSpending;
    readonly spendingSummary: typeof ptBRSpendingSummary;
    readonly spendingTransactions: typeof ptBRSpendingTransactions;
    readonly spendingCuts: typeof ptBRSpendingCuts;
    readonly spendingConnections: typeof ptBRSpendingConnections;
    readonly spendingInbox: typeof ptBRSpendingInbox;
    readonly spendingImports: typeof ptBRSpendingImports;
    readonly spendingRules: typeof ptBRSpendingRules;
    readonly settings: typeof ptBRSettings;
    readonly billing: typeof ptBRBilling;
    readonly summaries: typeof ptBRSummaries;
    readonly admin: typeof ptBRAdmin;
    readonly assistant: typeof ptBRAssistant;
    readonly study: typeof ptBRStudy;
    readonly sustain: typeof ptBRSustain;
};

const resources: Record<SupportedLocale, LocaleResources> = {
    'pt-BR': {
        common: ptBRCommon,
        auth: ptBRAuth,
        account: ptBRAccount,
        notices: ptBRNotices,
        members: ptBRMembers,
        integrations: ptBRIntegrations,
        whatsapp: ptBRWhatsapp,
        calendar: ptBRCalendar,
        portfolio: ptBRPortfolio,
        portfolioOverview: ptBRPortfolioOverview,
        portfolioAssets: ptBRPortfolioAssets,
        portfolioImports: ptBRPortfolioImports,
        portfolioFixedIncome: ptBRPortfolioFixedIncome,
        portfolioTargets: ptBRPortfolioTargets,
        portfolioContribution: ptBRPortfolioContribution,
        portfolioGoals: ptBRPortfolioGoals,
        portfolioAgenda: ptBRPortfolioAgenda,
        portfolioTaxReport: ptBRPortfolioTaxReport,
        portfolioChanges: ptBRPortfolioChanges,
        portfolioReview: ptBRPortfolioReview,
        portfolioEvolution: ptBRPortfolioEvolution,
        netWorth: ptBRNetWorth,
        spendingRecurring: ptBRSpendingRecurring,
        onboarding: ptBROnboarding,
        spending: ptBRSpending,
        spendingSummary: ptBRSpendingSummary,
        spendingTransactions: ptBRSpendingTransactions,
        spendingCuts: ptBRSpendingCuts,
        spendingConnections: ptBRSpendingConnections,
        spendingInbox: ptBRSpendingInbox,
        spendingImports: ptBRSpendingImports,
        spendingRules: ptBRSpendingRules,
        settings: ptBRSettings,
        billing: ptBRBilling,
        summaries: ptBRSummaries,
        admin: ptBRAdmin,
        assistant: ptBRAssistant,
        study: ptBRStudy,
        sustain: ptBRSustain
    },
    en: {
        common: enCommon,
        auth: enAuth,
        account: enAccount,
        notices: enNotices,
        members: enMembers,
        integrations: enIntegrations,
        whatsapp: enWhatsapp,
        calendar: enCalendar,
        portfolio: enPortfolio,
        portfolioOverview: enPortfolioOverview,
        portfolioAssets: enPortfolioAssets,
        portfolioImports: enPortfolioImports,
        portfolioFixedIncome: enPortfolioFixedIncome,
        portfolioTargets: enPortfolioTargets,
        portfolioContribution: enPortfolioContribution,
        portfolioGoals: enPortfolioGoals,
        portfolioAgenda: enPortfolioAgenda,
        portfolioTaxReport: enPortfolioTaxReport,
        portfolioChanges: enPortfolioChanges,
        portfolioReview: enPortfolioReview,
        portfolioEvolution: enPortfolioEvolution,
        netWorth: enNetWorth,
        spendingRecurring: enSpendingRecurring,
        onboarding: enOnboarding,
        spending: enSpending,
        spendingSummary: enSpendingSummary,
        spendingTransactions: enSpendingTransactions,
        spendingCuts: enSpendingCuts,
        spendingConnections: enSpendingConnections,
        spendingInbox: enSpendingInbox,
        spendingImports: enSpendingImports,
        spendingRules: enSpendingRules,
        settings: enSettings,
        billing: enBilling,
        summaries: enSummaries,
        admin: enAdmin,
        assistant: enAssistant,
        study: enStudy,
        sustain: enSustain
    }
};

function initialLocale(): SupportedLocale {
    const navigatorLanguage: string | null = typeof navigator === 'undefined' ? null : navigator.language;
    return resolveLocale({ navigatorLanguage });
}

void i18next.use(initReactI18next).init({
    resources,
    lng: initialLocale(),
    fallbackLng: DEFAULT_LOCALE,
    ns: [
        'common',
        'auth',
        'account',
        'notices',
        'members',
        'integrations',
        'whatsapp',
        'calendar',
        'portfolio',
        'portfolioOverview',
        'portfolioAssets',
        'portfolioImports',
        'portfolioFixedIncome',
        'portfolioTargets',
        'portfolioContribution',
        'portfolioGoals',
        'portfolioAgenda',
        'portfolioTaxReport',
        'portfolioChanges',
        'portfolioReview',
        'portfolioEvolution',
        'netWorth',
        'spendingRecurring',
        'onboarding',
        'spending',
        'spendingSummary',
        'spendingTransactions',
        'spendingCuts',
        'spendingConnections',
        'spendingInbox',
        'spendingImports',
        'spendingRules',
        'settings',
        'billing',
        'summaries',
        'admin',
        'assistant',
        'study',
        'sustain'
    ],
    defaultNS: 'common',
    interpolation: { escapeValue: false },
    returnNull: false
});

export const i18n: I18nInstance = i18next;

export function useLocale(): SupportedLocale {
    const { i18n: instance }: UseTranslationResponse<'common', undefined> = useTranslation();
    return resolveLocale({ navigatorLanguage: instance.language });
}
