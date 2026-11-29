import type { AccountModules } from '@/features/auth/types';
import type ptBRCommon from '@/shared/lib/i18n/resources/pt-BR/common.json';
import { Flag, Landmark, List, PieChart, Receipt, Repeat, Scissors, Target, Wallet, Zap, type LucideIcon } from 'lucide-react';

export type NavGroup = keyof AccountModules;

export type NavLabelKey = keyof typeof ptBRCommon;

export type NavBadge = 'spendingUncategorized' | 'recurringReview';

export interface NavItem {
    readonly id: string;
    readonly to: string;
    readonly labelKey: NavLabelKey;
    readonly icon: LucideIcon;
    readonly group?: NavGroup;
    readonly badge?: NavBadge;
    readonly exact?: boolean;
}

export const APP_NAV_ITEMS: readonly NavItem[] = [
    { id: 'portfolio-overview', to: '/portfolio', labelKey: 'navPortfolioOverview', icon: PieChart, group: 'portfolio' },
    { id: 'portfolio-targets', to: '/portfolio/targets', labelKey: 'navPortfolioTargets', icon: Target, group: 'portfolio' },
    { id: 'portfolio-contribution', to: '/portfolio/contribution', labelKey: 'navPortfolioContribution', icon: Zap, group: 'portfolio' },
    { id: 'portfolio-goals', to: '/portfolio/goals', labelKey: 'navPortfolioGoals', icon: Flag, group: 'portfolio' },
    { id: 'portfolio-assets', to: '/portfolio/assets', labelKey: 'navPortfolioAssets', icon: Wallet, group: 'portfolio' },
    { id: 'portfolio-tax-report', to: '/portfolio/tax-report', labelKey: 'navPortfolioTaxReport', icon: Landmark, group: 'portfolio' },
    { id: 'spending-summary', to: '/spending', labelKey: 'navSpendingSummary', icon: Receipt, group: 'spending', exact: true },
    {
        id: 'spending-transactions',
        to: '/spending/transactions',
        labelKey: 'navSpendingTransactions',
        icon: List,
        group: 'spending',
        badge: 'spendingUncategorized'
    },
    {
        id: 'spending-recurring',
        to: '/spending/recurring',
        labelKey: 'navSpendingRecurring',
        icon: Repeat,
        group: 'spending',
        badge: 'recurringReview'
    },
    { id: 'spending-cuts', to: '/spending/cuts', labelKey: 'navSpendingCuts', icon: Scissors, group: 'spending' }
];

export function activeNavId(pathname: string, items: readonly NavItem[]): string | null {
    const matches: readonly NavItem[] = items.filter(
        (item: NavItem): boolean => pathname === item.to || (item.exact !== true && pathname.startsWith(`${item.to}/`))
    );
    const best: NavItem | undefined = [...matches].sort((a: NavItem, b: NavItem): number => b.to.length - a.to.length)[0];
    return best?.id ?? null;
}

export function navItemsFor(items: readonly NavItem[], modules: AccountModules): readonly NavItem[] {
    return items.filter((item: NavItem): boolean => item.group === undefined || modules[item.group]);
}
