import type { ReactElement } from 'react';
import type { ConversationCardType } from '../../types';
import { BankConnectCard } from './bank-connect-card';
import type { MessageCardProps } from './card-props';
import { ComingSoonCard } from './coming-soon-card';
import { ConsentCard } from './consent-card';
import { EvolutionPreviewCard } from './evolution-preview-card';
import { FixedIncomeCard } from './fixed-income-card';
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
    bankConnect: BankConnectCard,
    summary: SummaryCard,
    evolutionPreview: EvolutionPreviewCard
};

export function MessageCard(props: MessageCardProps): ReactElement | null {
    const Card: CardComponent | undefined = MESSAGE_CARDS[props.card.type];
    if (Card === undefined) {
        return props.open ? <ComingSoonCard /> : null;
    }
    return <Card {...props} />;
}
