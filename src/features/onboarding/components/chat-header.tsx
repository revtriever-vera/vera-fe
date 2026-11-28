import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { BrandLogo } from '@/shared/ui/brand-logo';
import type { OnboardingConversation } from '../types';
import { ChatProgress } from './chat-progress';

export interface ChatHeaderProps {
    readonly conversation: OnboardingConversation;
}

export function ChatHeader({ conversation }: ChatHeaderProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border px-4 py-3 sm:px-5">
            <div className="flex items-center gap-3">
                <BrandLogo />
                <span className="text-xs text-content-subtle">{t('chatSubtitle')}</span>
            </div>
            <ChatProgress conversation={conversation} />
        </header>
    );
}
