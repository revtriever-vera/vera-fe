import type { ReactElement } from 'react';
import { useOnboardingSlots } from '../../lib/use-onboarding-slots';
import type { MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';

export function PluggyConnectCard({ open, busy, onAction }: MessageCardProps): ReactElement | null {
    const { PluggyConnect } = useOnboardingSlots();
    if (!open) {
        return null;
    }
    return (
        <CardFrame open={open}>
            <PluggyConnect
                disabled={busy}
                onConnected={(): void => {
                    onAction({ type: 'PLUGGY_CONNECTED' });
                }}
            />
        </CardFrame>
    );
}
