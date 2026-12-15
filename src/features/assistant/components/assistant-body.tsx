import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { capReachedOf, type CapReached } from '@/shared/lib/billing/cap-reached';
import { AiLimitReached } from '@/shared/ui/ai-limit-reached';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { capResetsAt, assistantErrorMessage } from '../lib/assistant-error-message';
import { hasFreeMessages, visibleMessages } from '../lib/script-messages';
import type { AssistantChat } from '../lib/use-assistant-chat';
import { AssistantFollowUps } from './assistant-follow-ups';
import { AssistantMessages } from './assistant-messages';
import { AssistantSetupHistory } from './assistant-setup-history';
import { AssistantSuggestions } from './assistant-suggestions';
import { useLocale } from '@/shared/lib/i18n';
import { formatDayMonth } from '@/shared/lib/billing/billing-dates';
import type { SupportedLocale } from '@/shared/lib/locale';

export type AssistantBodyLayout = 'panel' | 'page';

export interface AssistantBodyProps {
    readonly chat: AssistantChat;
    readonly path: string;
    readonly layout?: AssistantBodyLayout;
}

function SendFailure({ error }: { readonly error: Error }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    const locale: SupportedLocale = useLocale();
    const cap: CapReached | null = capReachedOf(error);
    if (cap?.plan === 'free') {
        return <AiLimitReached resetsAt={cap.resetsAt} />;
    }
    const resetsAt: string | null = capResetsAt(error);
    const date: string | null = resetsAt === null ? null : formatDayMonth(resetsAt, locale);
    return <Alert tone="critical" title={assistantErrorMessage(t, error, date)} />;
}

function LoadFailure({ onRetry }: { readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'assistant', undefined> = useTranslation('assistant');
    return (
        <Alert
            tone="critical"
            title={t('panel.loadFailed')}
            action={
                <Button variant="ghost" size="sm" onClick={onRetry}>
                    {t('panel.retry')}
                </Button>
            }
        />
    );
}

interface ContentProps {
    readonly chat: AssistantChat;
    readonly path: string;
    readonly layout: AssistantBodyLayout;
}

function Greeting({ chat, path, layout }: ContentProps): ReactElement {
    const history: boolean = visibleMessages(chat.messages).length > 0;
    return (
        <div className={cn('flex flex-col gap-4', layout === 'page' && 'flex-1 justify-center')}>
            <AssistantSuggestions path={path} layout={layout} disabled={chat.busy} onPick={chat.send} />
            {history ? <AssistantSetupHistory messages={chat.messages} onRetry={chat.send} /> : null}
            {chat.sendError === null ? null : <SendFailure error={chat.sendError} />}
        </div>
    );
}

function LoadedBody({ chat, path, layout }: ContentProps): ReactElement {
    const [initialLastId] = useState<string | null>(() => visibleMessages(chat.messages).at(-1)?.id ?? null);
    if (!hasFreeMessages(chat.messages)) {
        return <Greeting chat={chat} path={path} layout={layout} />;
    }
    return (
        <div className="flex flex-col gap-4">
            <AssistantMessages messages={chat.messages} initialLastId={initialLastId} onRetry={chat.send} />
            <AssistantFollowUps path={path} messages={chat.messages} disabled={chat.busy} onPick={chat.send} />
            {chat.sendError === null ? null : <SendFailure error={chat.sendError} />}
        </div>
    );
}

export function AssistantBody({ chat, path, layout = 'panel' }: AssistantBodyProps): ReactElement {
    if (chat.conversation.isPending) {
        return <Skeleton className="h-16 w-full" />;
    }
    if (chat.conversation.isError) {
        return (
            <LoadFailure
                onRetry={(): void => {
                    void chat.conversation.refetch();
                }}
            />
        );
    }
    return <LoadedBody chat={chat} path={path} layout={layout} />;
}
