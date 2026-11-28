import type { ReactElement } from 'react';
import { useOnboardingSlots } from '../../lib/use-onboarding-slots';
import type { MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';

export function FixedIncomeCard({ open, busy, onAction }: MessageCardProps): ReactElement {
    const { BankFixedIncome } = useOnboardingSlots();
    return (
        <CardFrame open={open}>
            <BankFixedIncome
                disabled={!open || busy}
                onSaved={(issuer: string): void => {
                    onAction({ type: 'BANK_FIXED', issuer });
                }}
            />
        </CardFrame>
    );
}
