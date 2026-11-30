import type { AccountModules } from '@/features/auth/types';
import type ptBRCommon from '@/shared/lib/i18n/resources/pt-BR/common.json';
import {
    BookOpen,
    Flag,
    History,
    Landmark,
    List,
    ListFilter,
    Mail,
    Receipt,
    Repeat,
    Scale,
    ScanSearch,
    Scissors,
    Wallet,
    Zap,
    type LucideIcon
} from 'lucide-react';

export type NavGroup = keyof AccountModules;

export type NavLabelKey = keyof typeof ptBRCommon;

export type NavBadge = 'spendingUncategorized' | 'recurringReview' | 'spendingInbox';

export type NavRequirement = 'studyLibrary' | 'spendingInbox';

export type NavAvailability = Readonly<Record<NavRequirement, boolean>>;

export type NavCarriedSearch = 'holder';

export interface NavItem {
    readonly id: string;
    readonly to: string;
    readonly labelKey: NavLabelKey;
    readonly icon: LucideIcon;
    readonly group?: NavGroup;
    readonly badge?: NavBadge;
    readonly exact?: boolean;
    readonly requires?: NavRequirement;
    readonly carrySearch?: readonly NavCarriedSearch[];
    readonly alsoAt?: readonly string[];
}

export interface NavArea {
    readonly id: string;
    readonly to: string;
    readonly labelKey: NavLabelKey;
    readonly icon: LucideIcon;
    readonly group?: NavGroup;
    readonly requires?: NavRequirement;
    readonly alsoUnder?: readonly string[];
    readonly items: readonly NavItem[];
}

export const COPILOT_PATH: string = '/copilot';

const HOLDER: readonly NavCarriedSearch[] = ['holder'];

function portfolioItem(id: string, to: string, labelKey: NavLabelKey, icon: LucideIcon, carry: boolean): NavItem {
    return { id, to, labelKey, icon, group: 'portfolio', ...(carry ? { carrySearch: HOLDER } : {}) };
}

const NET_WORTH_ITEMS: readonly NavItem[] = [
    {
        id: 'net-worth',
        to: '/net-worth',
        labelKey: 'navNetWorthOverview',
        icon: Scale,
        carrySearch: HOLDER,
        alsoAt: ['/portfolio', '/portfolio/evolution']
    },
    {
        ...portfolioItem('portfolio-contribution', '/portfolio/contribution', 'navPortfolioContribution', Zap, false),
        alsoAt: ['/portfolio/targets', '/portfolio/classes/*']
    },
    portfolioItem('portfolio-goals', '/portfolio/goals', 'navPortfolioGoals', Flag, true),
    portfolioItem('portfolio-assets', '/portfolio/assets', 'navPortfolioAssets', Wallet, true),
    portfolioItem('portfolio-changes', '/portfolio/changes', 'navPortfolioChanges', History, true),
    portfolioItem('portfolio-review', '/portfolio/review', 'navPortfolioReview', ScanSearch, true),
    portfolioItem('portfolio-tax-report', '/portfolio/tax-report', 'navPortfolioTaxReport', Landmark, true)
];

const SPENDING_ITEMS: readonly NavItem[] = [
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
        requires: 'spendingInbox'
    },
    {
        id: 'spending-recurring',
        to: '/spending/recurring',
        labelKey: 'navSpendingRecurring',
        icon: Repeat,
        group: 'spending',
        badge: 'recurringReview'
    },
    { id: 'spending-cuts', to: '/spending/cuts', labelKey: 'navSpendingCuts', icon: Scissors, group: 'spending' },
    { id: 'spending-rules', to: '/spending/rules', labelKey: 'navSpendingRules', icon: ListFilter, group: 'spending' }
];

export const APP_NAV_AREAS: readonly NavArea[] = [
    { id: 'net-worth', to: '/net-worth', labelKey: 'navNetWorth', icon: Scale, alsoUnder: ['/portfolio'], items: NET_WORTH_ITEMS },
    { id: 'spending', to: '/spending', labelKey: 'navGroupSpending', icon: Receipt, group: 'spending', items: SPENDING_ITEMS },
    { id: 'learn', to: '/learn', labelKey: 'navLearn', icon: BookOpen, requires: 'studyLibrary', items: [] }
];

function pathMatches(pathname: string, to: string, exact: boolean): boolean {
    return pathname === to || (!exact && pathname.startsWith(`${to}/`));
}

const PREFIX_WILDCARD: string = '/*';

function alsoAtMatches(pathname: string, at: string): boolean {
    return at.endsWith(PREFIX_WILDCARD) ? pathname.startsWith(at.slice(0, -1)) : pathname === at;
}

function itemMatches(pathname: string, item: NavItem): boolean {
    return (
        pathMatches(pathname, item.to, item.exact === true) ||
        (item.alsoAt ?? []).some((at: string): boolean => alsoAtMatches(pathname, at))
    );
}

export function activeNavId(pathname: string, items: readonly NavItem[]): string | null {
    const matches: readonly NavItem[] = items.filter((item: NavItem): boolean => itemMatches(pathname, item));
    const best: NavItem | undefined = [...matches].sort((a: NavItem, b: NavItem): number => b.to.length - a.to.length)[0];
    return best?.id ?? null;
}

export function activeAreaId(pathname: string, areas: readonly NavArea[]): string | null {
    const area: NavArea | undefined = areas.find(
        (candidate: NavArea): boolean =>
            activeNavId(pathname, candidate.items) !== null ||
            [candidate.to, ...(candidate.alsoUnder ?? [])].some((root: string): boolean => pathMatches(pathname, root, false))
    );
    return area?.id ?? null;
}

export function navAreaItems(areas: readonly NavArea[]): readonly NavItem[] {
    return areas.flatMap((area: NavArea): readonly NavItem[] => area.items);
}

type Gated = Pick<NavItem, 'group' | 'requires'>;

function available(entry: Gated, modules: AccountModules, availability: NavAvailability): boolean {
    const moduleOn: boolean = entry.group === undefined || modules[entry.group];
    return moduleOn && (entry.requires === undefined || availability[entry.requires]);
}

function withAvailableItems(area: NavArea, modules: AccountModules, availability: NavAvailability): NavArea {
    return { ...area, items: area.items.filter((item: NavItem): boolean => available(item, modules, availability)) };
}

export function navAreasFor(areas: readonly NavArea[], modules: AccountModules, availability: NavAvailability): readonly NavArea[] {
    return areas
        .filter((area: NavArea): boolean => available(area, modules, availability))
        .map((area: NavArea): NavArea => withAvailableItems(area, modules, availability));
}
