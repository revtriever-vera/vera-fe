import type { AccountModules } from '@/features/auth/types';
import type ptBRCommon from '@/shared/lib/i18n/resources/pt-BR/common.json';
import { Flag, List, Mail, PieChart, Receipt, Repeat, Scissors, Target, Wallet, Zap, type LucideIcon } from 'lucide-react';

export type NavGroup = keyof AccountModules;

export type NavLabelKey = keyof typeof ptBRCommon;

export type NavBadge = 'spendingUncategorized' | 'recurringReview' | 'spendingInbox';

export type NavAvailability = 'spendingInbox';

export interface NavItem {
    readonly id: string;
    readonly to: string;
    readonly labelKey: NavLabelKey;
    readonly icon: LucideIcon;
    readonly group?: NavGroup;
    readonly badge?: NavBadge;
    readonly exact?: boolean;
    readonly availability?: NavAvailability;
}

export const APP_NAV_ITEMS: readonly NavItem[] = [
    { id: 'portfolio-overview', to: '/portfolio', labelKey: 'navPortfolioOverview', icon: PieChart, group: 'portfolio' },
    { id: 'portfolio-targets', to: '/portfolio/targets', labelKey: 'navPortfolioTargets', icon: Target, group: 'portfolio' },
    { id: 'portfolio-contribution', to: '/portfolio/contribution', labelKey: 'navPortfolioContribution', icon: Zap, group: 'portfolio' },
    { id: 'portfolio-goals', to: '/portfolio/goals', labelKey: 'navPortfolioGoals', icon: Flag, group: 'portfolio' },
    { id: 'portfolio-assets', to: '/portfolio/assets', labelKey: 'navPortfolioAssets', icon: Wallet, group: 'portfolio' },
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
        id: 'spending-inbox',
        to: '/spending/inbox',
        labelKey: 'navSpendingInbox',
        icon: Mail,
        group: 'spending',
        badge: 'spendingInbox',
        availability: 'spendingInbox'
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

export function availableNavItems(items: readonly NavItem[], available: Readonly<Record<NavAvailability, boolean>>): readonly NavItem[] {
    return items.filter((item: NavItem): boolean => item.availability === undefined || available[item.availability]);
}
