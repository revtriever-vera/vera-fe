import { useEffect } from 'react';
import { useSession } from '@/app/providers/session-provider';
import { writeContributionMinor } from '@/shared/lib/contribution-amount-store';

export function useRememberAmount(amountMinor: number | null): void {
    const { user } = useSession();
    const companyId: string | undefined = user?.companyId;
    useEffect((): void => {
        if (companyId !== undefined && amountMinor !== null && amountMinor > 0) {
            writeContributionMinor(companyId, amountMinor);
        }
    }, [companyId, amountMinor]);
}
