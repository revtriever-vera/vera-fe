import type { ReactElement } from 'react';
import type { ConversationCardType } from '../../types';
import type { MessageCardProps } from './card-props';
import { ComingSoonCard } from './coming-soon-card';
import { SummaryCard } from './summary-card';

type CardComponent = (props: MessageCardProps) => ReactElement;

export const MESSAGE_CARDS: Readonly<Partial<Record<ConversationCardType, CardComponent>>> = {
    summary: SummaryCard
};

export function MessageCard(props: MessageCardProps): ReactElement {
    const Card: CardComponent | undefined = MESSAGE_CARDS[props.card.type];
    if (Card === undefined) {
        return <ComingSoonCard />;
    }
    return <Card {...props} />;
}
