import { useSession } from '@/app/providers/session-provider';
import { useTutorialProgress, type TutorialProgress } from '@/shared/lib/use-tutorial-progress';
import type { ReactElement } from 'react';
import { readCredentialsCard, type CredentialsCardFields } from '../../lib/card-fields';
import { useOnboardingSlots } from '../../lib/use-onboarding-slots';
import type { MessageCardProps } from './card-props';
import { CardFrame } from './card-frame';
import { DownloadGuide } from './download-guide';

export function CredentialsCard({ card, open, busy, onAction, conversation }: MessageCardProps): ReactElement {
    const { PluggyCredentials } = useOnboardingSlots();
    const { user } = useSession();
    const connecting: boolean = conversation.step === 'pluggyWidget';
    const progress: TutorialProgress = useTutorialProgress(user?.companyId ?? '', connecting, false);
    const fields: CredentialsCardFields = readCredentialsCard(card);
    return (
        <CardFrame open={open}>
            {fields.guide === null || fields.retry ? null : (
                <DownloadGuide guide={fields.guide} progress={open || connecting ? progress : undefined} />
            )}
            {open ? (
                <PluggyCredentials
                    disabled={busy}
                    onStart={progress.startForm}
                    onSaved={(): void => {
                        onAction({ type: 'CREDENTIALS_SAVED' });
                    }}
                />
            ) : null}
        </CardFrame>
    );
}
