import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import type { NavBadge, NavCarriedSearch, NavItem } from './app-nav';
import { useInboxBadgeCount, useNavBadgeCount, useRecurringBadgeCount } from './use-nav-badge-count';

export type BadgeCounts = Readonly<Record<NavBadge, number>>;

type SearchRecord = Readonly<Record<string, unknown>>;

type SearchCarrier = (previous: SearchRecord) => SearchRecord;

const BADGE_LABEL: Readonly<Record<NavBadge, 'navSpendingUncategorizedCount' | 'navRecurringReviewCount' | 'navSpendingInboxCount'>> = {
    spendingUncategorized: 'navSpendingUncategorizedCount',
    recurringReview: 'navRecurringReviewCount',
    spendingInbox: 'navSpendingInboxCount'
};

export function useBadgeCounts(items: readonly NavItem[]): BadgeCounts {
    return {
        spendingUncategorized: useNavBadgeCount(items),
        recurringReview: useRecurringBadgeCount(items),
        spendingInbox: useInboxBadgeCount(items)
    };
}

export function badgeCountOf(item: NavItem, counts: BadgeCounts): number {
    return item.badge === undefined ? 0 : counts[item.badge];
}

export function carriedSearch(keys: readonly NavCarriedSearch[] | undefined): SearchCarrier | undefined {
    if (keys === undefined) {
        return undefined;
    }
    return (previous: SearchRecord): SearchRecord =>
        Object.fromEntries(keys.map((key: NavCarriedSearch): readonly [string, unknown] => [key, previous[key]]));
}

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

export interface NavItemLinkProps {
    readonly item: NavItem;
    readonly active: boolean;
    readonly count: number;
    readonly withIcon?: boolean;
}

export function NavItemLink({ item, active, count, withIcon = false }: NavItemLinkProps): ReactElement {
    const { t }: UseTranslationResponse<'common', undefined> = useTranslation();
    return (
        <Link
            to={item.to}
            search={carriedSearch(item.carrySearch)}
            activeOptions={{ exact: !active }}
            aria-current={active ? 'page' : undefined}
            className={cn(
                'flex min-h-10 items-center gap-2.5 rounded-control px-2.5 py-1.5 text-sm font-medium transition-colors hover:bg-accent-tint',
                active && 'bg-accent-soft font-semibold'
            )}
        >
            {withIcon ? (
                <span
                    className={cn(
                        'grid size-[30px] shrink-0 place-items-center rounded-control',
                        active ? 'bg-accent text-accent-contrast' : 'bg-surface-muted text-content-muted'
                    )}
                >
                    <item.icon className="size-4" aria-hidden="true" />
                </span>
            ) : null}
            {t(item.labelKey)}
            {item.badge !== undefined && count > 0 ? <CountBadge badge={item.badge} count={count} /> : null}
        </Link>
    );
}
