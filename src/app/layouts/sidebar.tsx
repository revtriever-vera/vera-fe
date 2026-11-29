import type { ReactElement, ReactNode } from 'react';
import { Link, useRouterState } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { BrandLogo } from '@/shared/ui/brand-logo';
import { activeNavId, type NavBadge, type NavGroup, type NavItem, type NavLabelKey } from './app-nav';
import { useInboxBadgeCount, useNavBadgeCount, useRecurringBadgeCount } from './use-nav-badge-count';

const GROUP_ORDER: readonly NavGroup[] = ['portfolio', 'spending'];

const GROUP_LABEL: Readonly<Record<NavGroup, NavLabelKey>> = {
    portfolio: 'navGroupPortfolio',
    spending: 'navGroupSpending'
};

interface SectionProps {
    readonly items: readonly NavItem[];
    readonly activeId: string | null;
    readonly heading?: string;
    readonly badgeCounts: BadgeCounts;
}

type BadgeCounts = Readonly<Record<NavBadge, number>>;

const BADGE_LABEL: Readonly<Record<NavBadge, 'navSpendingUncategorizedCount' | 'navRecurringReviewCount' | 'navSpendingInboxCount'>> = {
    spendingUncategorized: 'navSpendingUncategorizedCount',
    recurringReview: 'navRecurringReviewCount',
    spendingInbox: 'navSpendingInboxCount'
};

function CountBadge({ badge, count }: { readonly badge: NavBadge; readonly count: number }): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <>
            <span
                aria-hidden="true"
                className="ml-auto grid min-w-5 place-items-center rounded-full bg-caution-soft px-1.5 text-2xs font-bold text-caution"
            >
                {count}
            </span>
            <span className="sr-only">{t(BADGE_LABEL[badge], { count })}</span>
        </>
    );
}

function NavSection({ items, activeId, heading, badgeCounts }: SectionProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <div className="flex flex-col gap-0.5">
            {heading === undefined ? null : (
                <h6 className="mb-1.5 px-2.5 text-[11px] font-bold tracking-[0.08em] text-content-muted uppercase">{heading}</h6>
            )}
            {items.map((item: NavItem): ReactElement => (
                <Link
                    key={item.id}
                    to={item.to}
                    activeOptions={{ exact: item.id !== activeId }}
                    className={cn(
                        'group flex min-h-11 items-center gap-2.5 rounded-control px-2.5 py-1.5 font-medium transition-colors hover:bg-accent-tint',
                        item.id === activeId && 'bg-accent-soft font-semibold'
                    )}
                >
                    <span
                        className={cn(
                            'grid size-[30px] shrink-0 place-items-center rounded-control',
                            item.id === activeId ? 'bg-accent text-accent-contrast' : 'bg-surface-muted text-content-muted'
                        )}
                    >
                        <item.icon className="size-4" aria-hidden="true" />
                    </span>
                    {t(item.labelKey)}
                    {item.badge !== undefined && badgeCounts[item.badge] > 0 ? (
                        <CountBadge badge={item.badge} count={badgeCounts[item.badge]} />
                    ) : null}
                </Link>
            ))}
        </div>
    );
}

function groupItems(items: readonly NavItem[]): ReadonlyMap<NavGroup | undefined, readonly NavItem[]> {
    const groups: Map<NavGroup | undefined, NavItem[]> = new Map<NavGroup | undefined, NavItem[]>();
    for (const item of items) {
        groups.set(item.group, [...(groups.get(item.group) ?? []), item]);
    }
    return groups;
}

function leadingUngrouped(items: readonly NavItem[]): readonly NavItem[] {
    const firstGrouped: number = items.findIndex((item: NavItem): boolean => item.group !== undefined);
    const head: readonly NavItem[] = firstGrouped === -1 ? items : items.slice(0, firstGrouped);
    return head.filter((item: NavItem): boolean => item.group === undefined);
}

export interface SidebarContentProps {
    readonly items: readonly NavItem[];
    readonly topSlot?: ReactNode;
}

export function SidebarContent({ items, topSlot }: SidebarContentProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    const pathname: string = useRouterState({ select: (state): string => state.location.pathname });
    const activeId: string | null = activeNavId(pathname, items);
    const byGroup: ReadonlyMap<NavGroup | undefined, readonly NavItem[]> = groupItems(items);
    const leading: readonly NavItem[] = leadingUngrouped(items);
    const leadingIds: ReadonlySet<string> = new Set(leading.map((item: NavItem): string => item.id));
    const trailing: readonly NavItem[] = (byGroup.get(undefined) ?? []).filter((item: NavItem): boolean => !leadingIds.has(item.id));
    const badgeCounts: BadgeCounts = {
        spendingUncategorized: useNavBadgeCount(items),
        recurringReview: useRecurringBadgeCount(items),
        spendingInbox: useInboxBadgeCount(items)
    };

    return (
        <div className="flex h-full flex-col gap-5">
            <div className="px-2">
                <BrandLogo />
            </div>
            {topSlot}
            <nav aria-label={t('navLabel')} className="flex flex-1 flex-col gap-5 overflow-y-auto">
                {leading.length > 0 ? <NavSection items={leading} activeId={activeId} badgeCounts={badgeCounts} /> : null}
                {GROUP_ORDER.map((group: NavGroup): ReactElement | null => {
                    const inGroup: readonly NavItem[] = byGroup.get(group) ?? [];
                    return inGroup.length === 0 ? null : (
                        <NavSection
                            key={group}
                            items={inGroup}
                            activeId={activeId}
                            heading={t(GROUP_LABEL[group])}
                            badgeCounts={badgeCounts}
                        />
                    );
                })}
                {trailing.length > 0 ? <NavSection items={trailing} activeId={activeId} badgeCounts={badgeCounts} /> : null}
            </nav>
        </div>
    );
}

export function Sidebar(props: SidebarContentProps): ReactElement {
    return (
        <aside className="sticky top-0 hidden h-dvh overflow-y-auto border-r border-border bg-surface px-3.5 py-5 min-[861px]:block">
            <SidebarContent {...props} />
        </aside>
    );
}
