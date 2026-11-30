import { useEffect, useRef, type ReactElement, type RefObject } from 'react';
import { useRole } from '@/app/providers/use-role';
import type { AssistantChat } from '../lib/use-assistant-chat';
import { useAssistantSlots } from '../lib/use-assistant-slots';
import { useFooterInset } from '../lib/use-footer-inset';
import { AssistantBody, type AssistantBodyLayout } from './assistant-body';
import { AssistantComposer } from './assistant-composer';
import { AssistantQuota } from './assistant-quota';

interface LayoutProps {
    readonly chat: AssistantChat;
    readonly path: string;
    readonly inputRef: RefObject<HTMLTextAreaElement | null>;
    readonly attachRequest?: number;
}

export interface AssistantConversationProps extends LayoutProps {
    readonly layout: AssistantBodyLayout;
}

export function useComposerFocusOnOpen(): RefObject<HTMLTextAreaElement | null> {
    const input: RefObject<HTMLTextAreaElement | null> = useRef<HTMLTextAreaElement | null>(null);
    useEffect((): void => {
        input.current?.focus();
    }, []);
    return input;
}

interface FooterProps {
    readonly chat: AssistantChat;
    readonly inputRef: RefObject<HTMLTextAreaElement | null>;
    readonly attachRequest: number;
    readonly divided: boolean;
}

function ConversationFooter({ chat, inputRef, attachRequest, divided }: FooterProps): ReactElement {
    const { canEdit }: { canEdit: boolean } = useRole();
    const { ScriptResume } = useAssistantSlots();
    return (
        <>
            <ScriptResume />
            <AssistantQuota usage={chat.usage} />
            <div className={divided ? 'border-t border-border' : undefined}>
                <AssistantComposer
                    inputRef={inputRef}
                    usage={chat.usage}
                    busy={chat.busy}
                    canAttach={canEdit}
                    attachRequest={attachRequest}
                    onSend={chat.send}
                />
            </div>
        </>
    );
}

function PanelConversation({ chat, path, inputRef, attachRequest = 0 }: LayoutProps): ReactElement {
    return (
        <>
            <div className="flex-1 overflow-y-auto p-4">
                <AssistantBody chat={chat} path={path} layout="panel" />
            </div>
            <ConversationFooter chat={chat} inputRef={inputRef} attachRequest={attachRequest} divided />
        </>
    );
}

function PageConversation({ chat, path, inputRef, attachRequest = 0 }: LayoutProps): ReactElement {
    const root: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);
    const footer: RefObject<HTMLDivElement | null> = useRef<HTMLDivElement | null>(null);
    useFooterInset(root, footer);
    return (
        <div ref={root} className="flex flex-1 flex-col">
            <div className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-page-x pt-4 pb-6 [&_*]:scroll-mb-(--assistant-footer-inset)">
                <AssistantBody chat={chat} path={path} layout="page" />
            </div>
            <div ref={footer} className="sticky bottom-0 z-10 bg-canvas pb-2">
                <div className="mx-auto w-full max-w-2xl px-[calc(var(--spacing-page-x)-0.75rem)]">
                    <ConversationFooter chat={chat} inputRef={inputRef} attachRequest={attachRequest} divided={false} />
                </div>
            </div>
        </div>
    );
}

export function AssistantConversation({ layout, ...props }: AssistantConversationProps): ReactElement {
    return layout === 'page' ? <PageConversation {...props} /> : <PanelConversation {...props} />;
}
