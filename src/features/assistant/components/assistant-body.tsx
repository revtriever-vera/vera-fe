import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { capReachedOf, type CapReached } from '@/shared/lib/billing/cap-reached';
import { AiLimitReached } from '@/shared/ui/ai-limit-reached';
import { Alert } from '@/shared/ui/alert';
import { Button } from '@/shared/ui/button';
import { Skeleton } from '@/shared/ui/skeleton';
import { cn } from '@/shared/lib/cn';
import { capResetsAt, assistantErrorMessage } from '../lib/assistant-error-message';
import { hasFreeMessages } from '../lib/script-messages';
import type { AssistantChat } from '../lib/use-assistant-chat';
import { AssistantMessages } from './assistant-messages';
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
    const suggesting: boolean = !hasFreeMessages(chat.messages);
    return (
        <div className={cn('flex flex-col gap-4', layout === 'page' && suggesting && 'flex-1 justify-center')}>
            {chat.messages.length === 0 ? null : <AssistantMessages messages={chat.messages} onRetry={chat.send} />}
            {suggesting ? <AssistantSuggestions path={path} layout={layout} disabled={chat.busy} onPick={chat.send} /> : null}
            {chat.sendError === null ? null : <SendFailure error={chat.sendError} />}
        </div>
    );
}
