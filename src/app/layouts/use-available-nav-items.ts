import { useInboxAvailability } from '@/features/spending/inbox/lib/use-inbox-availability';
import { availableNavItems, type NavItem } from './app-nav';

export function useAvailableNavItems(items: readonly NavItem[]): readonly NavItem[] {
    const wanted: boolean = items.some((item: NavItem): boolean => item.availability === 'spendingInbox');
    const inbox: boolean = useInboxAvailability(wanted);
    return availableNavItems(items, { spendingInbox: inbox });
}
