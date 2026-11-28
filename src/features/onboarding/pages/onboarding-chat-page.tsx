import type { ReactElement, ReactNode } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Alert } from '@/shared/ui/alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { OnboardingChat } from '../components/onboarding-chat';
import { useOnboardingChat, type OnboardingChat as Chat } from '../lib/use-onboarding-chat';

function Frame({ children }: { readonly children: ReactNode }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <main aria-label={t('regionLabel')} className="flex h-dvh flex-col bg-canvas sm:px-4">
            {children}
        </main>
    );
}

function LoadError({ onRetry }: { readonly onRetry: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <div className="mx-auto w-full max-w-3xl p-4">
            <Alert
                title={t('loadErrorTitle')}
                detail={t('loadErrorDetail')}
                action={
                    <button type="button" onClick={onRetry} className="underline">
                        {t('retry')}
                    </button>
                }
            />
        </div>
    );
}

export function OnboardingChatPage(): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    const chat: Chat = useOnboardingChat();
    const { data, isError, refetch } = chat.query;
    if (isError && data === undefined) {
        return (
            <Frame>
                <LoadError
                    onRetry={(): void => {
                        void refetch();
                    }}
                />
            </Frame>
        );
    }
    if (data === undefined) {
        return (
            <Frame>
                <Loading label={t('loading')} className="mx-auto w-full max-w-3xl p-4">
                    <Skeleton className="h-96" />
                </Loading>
            </Frame>
        );
    }
    return (
        <Frame>
            <OnboardingChat
                conversation={data}
                busy={chat.busy}
                error={chat.error}
                picker={chat.picker}
                onFile={chat.sendFile}
                onAction={chat.act}
            />
        </Frame>
    );
}
