import type { UseQueryResult } from '@tanstack/react-query';
import { useRole } from '@/app/providers/use-role';
import { useInboxAddress } from '../api/use-inbox-address.query';
import { useInboxItems } from '../api/use-inbox-items.query';
import type { InboxAddress, InboxItemList } from '../types';

export function useInboxAvailability(enabled: boolean = true): boolean {
    const { canEdit } = useRole();
    const address: UseQueryResult<InboxAddress> = useInboxAddress({ enabled: enabled && canEdit });
    const items: UseQueryResult<InboxItemList> = useInboxItems({ enabled: enabled && !canEdit });
    if (!enabled) {
        return false;
    }
    return canEdit ? address.isSuccess : items.isSuccess;
}
