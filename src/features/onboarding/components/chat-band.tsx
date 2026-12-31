import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { CONVERSATION_STATUS, type ConversationAction, type OnboardingConversation } from '../types';

export interface ChatBandProps {
    readonly conversation: OnboardingConversation;
    readonly busy: boolean;
    readonly onAction: (action: ConversationAction) => void;
}

const BAND_BUTTON: string = 'max-sm:h-11';

const BAND: string =
    'flex flex-wrap items-center justify-between gap-x-3 gap-y-2 border-b border-border bg-surface-muted px-4 py-2 text-xs text-content-muted sm:px-5';

function FinishButton({ busy, onAction }: Omit<ChatBandProps, 'conversation'>): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <Button
            variant="secondary"
            size="sm"
            className={BAND_BUTTON}
            disabled={busy}
            onClick={(): void => {
                onAction({ type: 'FINISH_NOW' });
            }}
        >
            {t('finishNow')}
        </Button>
    );
}

function PausedBand({ conversation, busy, onAction }: ChatBandProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <div className={BAND}>
            <span>{t('bandPaused', { count: conversation.remainingSteps })}</span>
            <div className="flex flex-wrap gap-2">
                <Button
                    size="sm"
                    className={BAND_BUTTON}
                    disabled={busy}
                    onClick={(): void => {
                        onAction({ type: 'RESUME' });
                    }}
                >
                    {t('resume')}
                </Button>
                <FinishButton busy={busy} onAction={onAction} />
            </div>
        </div>
    );
}

function ActiveBand({ busy, onAction }: Omit<ChatBandProps, 'conversation'>): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    return (
        <div className={BAND}>
            <span>{t('bandActive')}</span>
            <div className="flex flex-wrap gap-2">
                <Button
                    variant="secondary"
                    size="sm"
                    className={BAND_BUTTON}
                    disabled={busy}
                    onClick={(): void => {
                        onAction({ type: 'SKIP' });
                    }}
                >
                    {t('leaveForLater')}
                </Button>
                <FinishButton busy={busy} onAction={onAction} />
            </div>
        </div>
    );
}

export function ChatBand(props: ChatBandProps): ReactElement {
    const { t }: UseTranslationResponse<'onboarding', undefined> = useTranslation('onboarding');
    if (props.conversation.status === CONVERSATION_STATUS.done) {
        return <div className={BAND}>{t('bandDone')}</div>;
    }
    if (props.conversation.status === CONVERSATION_STATUS.paused) {
        return <PausedBand {...props} />;
    }
    return <ActiveBand busy={props.busy} onAction={props.onAction} />;
}
