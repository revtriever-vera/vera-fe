import type { UseQueryResult } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { MessageCircleQuestion } from 'lucide-react';
import { useCallback, useRef, useState, type ReactElement, type RefObject } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useAssistantAttachmentRequests } from '@/shared/lib/assistant-attachment-request';
import { COPILOT_PATH } from '../lib/assistant-screens';
import type { ConversationView } from '../types';
import { useConversation } from '../api/use-conversation.query';
import { AssistantPanel } from './assistant-panel';

interface LauncherState {
    readonly open: boolean;
    readonly attachRequest: number;
    readonly show: () => void;
    readonly hide: () => void;
}

function useLauncherState(disabled: boolean, onCopilot: boolean): LauncherState {
    const [open, setOpen] = useState<boolean>(false);
    const [attachRequest, setAttachRequest] = useState<number>(0);
    if (onCopilot && open) {
        setOpen(false);
        setAttachRequest(0);
    }
    useAssistantAttachmentRequests(
        useCallback((): void => {
            if (disabled || onCopilot) {
                return;
            }
            setOpen(true);
            setAttachRequest((current: number): number => current + 1);
        }, [disabled, onCopilot])
    );
    return {
        open,
        attachRequest,
        show: (): void => {
            setOpen(true);
        },
        hide: (): void => {
            setOpen(false);
            setAttachRequest(0);
        }
    };
}

export function AssistantLauncher(): ReactElement | null {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const path: string = useRouterState({ select: (state): string => state.location.pathname });
    const button: RefObject<HTMLButtonElement | null> = useRef<HTMLButtonElement | null>(null);
    const conversation: UseQueryResult<ConversationView> = useConversation(true);
    const disabled: boolean = conversation.data?.enabled === false;
    const onCopilot: boolean = path === COPILOT_PATH;
    const { open, attachRequest, show, hide }: LauncherState = useLauncherState(disabled, onCopilot);
    if (onCopilot || (!open && (conversation.isPending || disabled))) {
        return null;
    }
    return (
        <>
            <button
                ref={button}
                type="button"
                aria-expanded={open}
                onClick={show}
                className="fixed right-4 bottom-4 z-30 inline-flex h-11 items-center gap-2 rounded-full bg-accent-strong px-4 text-sm font-semibold text-accent-contrast shadow-popover transition-opacity hover:opacity-90"
            >
                <MessageCircleQuestion className="size-4" aria-hidden="true" />
                {t('launcher.label')}
            </button>
            {open ? (
                <AssistantPanel
                    path={path}
                    attachRequest={attachRequest}
                    onExpand={hide}
                    onClose={(): void => {
                        hide();
                        button.current?.focus();
                    }}
                />
            ) : null}
        </>
    );
}
