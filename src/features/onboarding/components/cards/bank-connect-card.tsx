import type { ReactElement } from 'react';
import { useOnboardingSlots } from '../../lib/use-onboarding-slots';
import { CardFrame } from './card-frame';
import type { MessageCardProps } from './card-props';

export function BankConnectCard({ open, busy, onAction }: MessageCardProps): ReactElement | null {
    const { BankConnect } = useOnboardingSlots();
    if (!open) {
        return null;
    }
    return (
        <CardFrame open={open}>
            <BankConnect
                disabled={busy}
                onConnected={(): void => {
                    onAction({ type: 'BANK_CONNECTED' });
                }}
            />
        </CardFrame>
    );
}
