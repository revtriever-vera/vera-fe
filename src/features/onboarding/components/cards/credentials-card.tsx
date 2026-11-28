import type { ReactElement } from 'react';
import { readCredentialsCard, type CredentialsCardFields } from '../../lib/card-fields';
import { useOnboardingSlots } from '../../lib/use-onboarding-slots';
import type { MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';
import { DownloadGuide } from './download-guide';

export function CredentialsCard({ card, open, busy, onAction }: MessageCardProps): ReactElement {
    const { PluggyCredentials } = useOnboardingSlots();
    const fields: CredentialsCardFields = readCredentialsCard(card);
    return (
        <CardFrame open={open}>
            {fields.guide === null || fields.retry ? null : <DownloadGuide guide={fields.guide} />}
            {open ? (
                <PluggyCredentials
                    disabled={busy}
                    onSaved={(): void => {
                        onAction({ type: 'CREDENTIALS_SAVED' });
                    }}
                />
            ) : null}
        </CardFrame>
    );
}
