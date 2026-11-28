import type { ReactElement } from 'react';
import { useOnboardingSlots } from '../../lib/use-onboarding-slots';
import type { EvolutionPreviewCard as EvolutionPreviewFields } from '../../types';
import type { MessageCardProps } from './card-props';
import { ComingSoonCard } from './coming-soon-card';

function isEvolutionPreview(card: MessageCardProps['card']): card is EvolutionPreviewFields {
    return card.type === 'evolutionPreview';
}

export function EvolutionPreviewCard({ card }: MessageCardProps): ReactElement {
    const { EvolutionPreview } = useOnboardingSlots();
    if (!isEvolutionPreview(card)) {
        return <ComingSoonCard />;
    }
    return (
        <EvolutionPreview
            firstMonth={card.firstMonth}
            operationCount={card.operationCount}
            contributionMinor={card.contributionMinor}
            currency={card.currency}
            status={card.status}
        />
    );
}
