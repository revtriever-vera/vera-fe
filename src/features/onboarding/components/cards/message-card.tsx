import type { ReactElement } from 'react';
import type { ConversationCardType } from '../../types';
import { AiConsentCard } from './ai-consent-card';
import type { MessageCardProps } from './card-props';
import { ComingSoonCard } from './coming-soon-card';
import { ConsentCard } from './consent-card';
import { CredentialsCard } from './credentials-card';
import { EvolutionPreviewCard } from './evolution-preview-card';
import { FixedIncomeCard } from './fixed-income-card';
import { PluggyConnectCard } from './pluggy-connect-card';
import { ReviewCard } from './review-card';
import { SourcesCard } from './sources-card';
import { SummaryCard } from './summary-card';
import { UploadCard } from './upload-card';

type CardComponent = (props: MessageCardProps) => ReactElement | null;

export const MESSAGE_CARDS: Readonly<Partial<Record<ConversationCardType, CardComponent>>> = {
    sources: SourcesCard,
    upload: UploadCard,
    review: ReviewCard,
    consent: ConsentCard,
    fixedIncome: FixedIncomeCard,
    credentials: CredentialsCard,
    pluggyConnect: PluggyConnectCard,
    summary: SummaryCard,
    evolutionPreview: EvolutionPreviewCard,
    aiConsent: AiConsentCard
};

export function MessageCard(props: MessageCardProps): ReactElement {
    const Card: CardComponent | undefined = MESSAGE_CARDS[props.card.type];
    if (Card === undefined) {
        return <ComingSoonCard />;
    }
    return <Card {...props} />;
}
