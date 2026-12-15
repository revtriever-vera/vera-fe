import { ArrowDown } from 'lucide-react';
import { Button } from '@/shared/ui/button';
import { useRef, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { draftTextOf } from '../lib/draft-text';
import { isScriptMessage, visibleMessages } from '../lib/script-messages';
import { useAssistantSlots } from '../lib/use-assistant-slots';
import { useScrollToEnd } from '../lib/use-scroll-to-end';
import { TURN_STATUS, type MessageView } from '../types';
import { AssistantMessage } from './assistant-message';

export interface AssistantMessagesProps {
    readonly messages: readonly MessageView[];
    readonly initialLastId?: string | null;
    readonly onRetry: (text: string) => void;
}

function JumpToEnd({ end }: { readonly end: RefObject<HTMLElement | null> }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <div className="sticky bottom-[var(--assistant-footer-inset,0px)] z-10 flex h-0 justify-center">
            <Button
                variant="secondary"
                className="absolute bottom-2 h-auto min-h-11 min-w-11 rounded-full py-2 shadow-popover"
                onClick={(): void => {
                    end.current?.scrollIntoView({ block: 'end' });
                }}
            >
                <ArrowDown className="size-4" aria-hidden="true" />
                {t('message.jumpToEnd')}
            </Button>
        </div>
    );
}

export function AssistantMessages({ messages: all, initialLastId, onRetry }: AssistantMessagesProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const { ScriptMessage } = useAssistantSlots();
    const list: RefObject<HTMLUListElement | null> = useRef<HTMLUListElement | null>(null);
    const end: RefObject<HTMLLIElement | null> = useRef<HTMLLIElement | null>(null);
    const messages: readonly MessageView[] = visibleMessages(all);
    const writing: boolean = all.some((msg: MessageView): boolean => msg.status === TURN_STATUS.pending && draftTextOf(msg.text) !== '');
    const atEnd: boolean = useScrollToEnd(list, end, all, initialLastId);
    return (
        <div>
            <ul
                ref={list}
                role="log"
                aria-live="polite"
                aria-busy={writing}
                aria-label={t('message.log')}
                className="m-0 flex list-none flex-col gap-4 p-0"
            >
                {messages.map((message: MessageView, index: number): ReactElement =>
                    isScriptMessage(message) ? (
                        <ScriptMessage key={message.id} message={message} />
                    ) : (
                        <AssistantMessage
                            key={message.id}
                            message={message}
                            onRetry={(): void => {
                                onRetry(messages[index - 1]?.text ?? '');
                            }}
                        />
                    )
                )}
                <li ref={end} aria-hidden="true" className="relative top-(--assistant-footer-inset) h-px scroll-mb-0!" />
            </ul>
            {atEnd ? null : <JumpToEnd end={end} />}
        </div>
    );
}
