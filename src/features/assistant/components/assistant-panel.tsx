import { Link } from '@tanstack/react-router';
import { Maximize2, Trash2, X } from 'lucide-react';
import { useEffect, useId, useState, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { Balloon } from '@/shared/ui/tooltip';
import { hasFreeMessages } from '../lib/script-messages';
import { useAssistantChat, type AssistantChat } from '../lib/use-assistant-chat';
import { AssistantChatDialogs } from './assistant-chat-dialogs';
import { AssistantConversation, useComposerFocusOnOpen } from './assistant-conversation';

export interface AssistantPanelProps {
    readonly path: string;
    readonly onClose: () => void;
    readonly onExpand: () => void;
    readonly attachRequest?: number;
}

const ICON_BUTTON: string =
    'inline-flex size-8 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface-muted hover:text-content disabled:opacity-50';

interface HeaderProps {
    readonly titleId: string;
    readonly canDelete: boolean;
    readonly onExpand: () => void;
    readonly onDelete: () => void;
    readonly onClose: () => void;
}

function ExpandLink({ onExpand }: { readonly onExpand: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <Balloon text={t('panel.expand')}>
            <Link to="/copilot" aria-label={t('panel.expand')} onClick={onExpand} className={cn(ICON_BUTTON, 'max-sm:hidden')}>
                <Maximize2 className="size-4" aria-hidden="true" />
            </Link>
        </Balloon>
    );
}

function PanelHeader({ titleId, canDelete, onExpand, onDelete, onClose }: HeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <header className="flex items-center justify-between gap-2 border-b border-border px-4 py-3">
            <h2 id={titleId} className="m-0 text-base font-semibold text-content">
                {t('panel.title')}
            </h2>
            <div className="flex items-center gap-1">
                <ExpandLink onExpand={onExpand} />
                <Balloon text={t('panel.delete')}>
                    <button type="button" disabled={!canDelete} aria-label={t('panel.delete')} onClick={onDelete} className={ICON_BUTTON}>
                        <Trash2 className="size-4" aria-hidden="true" />
                    </button>
                </Balloon>
                <button type="button" aria-label={t('panel.close')} onClick={onClose} className={ICON_BUTTON}>
                    <X className="size-4" aria-hidden="true" />
                </button>
            </div>
        </header>
    );
}

function useEscape(onClose: () => void, active: boolean): void {
    useEffect((): (() => void) => {
        const onKey = (event: KeyboardEvent): void => {
            if (active && event.key === 'Escape' && !event.defaultPrevented) {
                onClose();
            }
        };
        window.addEventListener('keydown', onKey);
        return (): void => {
            window.removeEventListener('keydown', onKey);
        };
    }, [onClose, active]);
}

export function AssistantPanel({ path, onClose, onExpand, attachRequest = 0 }: AssistantPanelProps): ReactElement {
    const titleId: string = useId();
    const chat: AssistantChat = useAssistantChat(path);
    const input: RefObject<HTMLTextAreaElement | null> = useComposerFocusOnOpen();
    const [deleting, setDeleting] = useState<boolean>(false);
    useEscape(onClose, !deleting && !chat.askingConsent);
    const conversationId: string | null = chat.conversation.data?.conversationId ?? null;
    return (
        <>
            <section
                aria-labelledby={titleId}
                className="fixed inset-0 z-40 flex flex-col border-border bg-surface shadow-popover sm:left-auto sm:w-[26rem] sm:border-l"
            >
                <PanelHeader
                    titleId={titleId}
                    canDelete={conversationId !== null && hasFreeMessages(chat.messages)}
                    onExpand={onExpand}
                    onDelete={(): void => {
                        setDeleting(true);
                    }}
                    onClose={onClose}
                />
                <AssistantConversation chat={chat} path={path} layout="panel" inputRef={input} attachRequest={attachRequest} />
            </section>
            <AssistantChatDialogs
                chat={chat}
                deletingId={deleting ? conversationId : null}
                onStopDeleting={(): void => {
                    setDeleting(false);
                }}
            />
        </>
    );
}
