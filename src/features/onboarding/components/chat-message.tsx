import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { positionMode } from '../lib/card-fields';
import { useOnboardingSlots } from '../lib/use-onboarding-slots';
import { messageParagraphs } from '../lib/message-paragraphs';
import { INCOME_CARD, MESSAGE_ROLE, type ConversationAction, type ConversationMessage, type OnboardingConversation } from '../types';
import type { CardFiles } from './cards/card-props';
import { IncomeGoal } from './cards/income-goal';
import { MessageCard } from './cards/message-card';
import { ChatChips } from './chat-chips';

export interface ChatMessageProps {
    readonly message: ConversationMessage;
    readonly conversation: OnboardingConversation;
    readonly busy: boolean;
    readonly files: CardFiles;
    readonly onAction: (action: ConversationAction) => void;
}

function showResult(conversation: OnboardingConversation, open: boolean): boolean {
    return open && conversation.step === 'target' && conversation.pending.some((item) => item.key === 'portfolio.positionDetails');
}
function Extras({ message, conversation, busy, files, onAction }: ChatMessageProps): ReactElement | null {
    const { PositionResult } = useOnboardingSlots();

    const payload: ConversationMessage['payload'] = message.payload;
    if (payload === undefined) {
        return null;
    }
    const open: boolean = payload.open && !busy;
    if (payload.card?.type === INCOME_CARD) {
        return <IncomeGoal chips={payload.chips ?? []} open={payload.open} busy={busy} onAction={onAction} />;
    }
    return (
        <>
            {showResult(conversation, payload.open) ? <PositionResult /> : null}
            {payload.card === undefined ? null : (
                <MessageCard
                    card={payload.card}
                    open={payload.open}
                    busy={busy}
                    conversation={conversation}
                    files={files}
                    onAction={onAction}
                />
            )}
            {payload.chips === undefined || payload.chips.length === 0 ? null : (
                <ChatChips chips={payload.chips} enabled={open} onAction={onAction} />
            )}
        </>
    );
}

export function ChatMessage(props: ChatMessageProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const positions: boolean = positionMode(props.message.payload?.card) !== undefined;
    const fromPerson: boolean = props.message.role === MESSAGE_ROLE.person;
    return (
        <li className={cn('flex flex-col gap-1', fromPerson && 'items-end')}>
            <span className="text-2xs font-semibold text-content-subtle">{fromPerson ? t('personName') : t('veraName')}</span>
            <div
                className={cn(
                    'flex max-w-[min(560px,88%)] flex-col gap-2 rounded-card px-3.5 py-2.5 text-sm [overflow-wrap:anywhere]',
                    fromPerson ? 'rounded-br-sm bg-accent-strong text-accent-contrast' : 'rounded-bl-sm bg-surface-muted text-content'
                )}
            >
                {messageParagraphs(positions ? t('positionIntro') : props.message.text).map((paragraph: string): ReactElement => (
                    <p key={paragraph} className="m-0 whitespace-pre-line">
                        {paragraph}
                    </p>
                ))}
                {fromPerson ? null : <Extras {...props} />}
            </div>
        </li>
    );
}
