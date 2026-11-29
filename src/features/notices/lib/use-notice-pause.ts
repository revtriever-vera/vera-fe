import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { usePauseNotices, useResumeNotices } from '../api/use-notice-pause.mutations';
import { useNoticeFeedback, type NoticeFeedback } from './use-notice-feedback';

export interface NoticePauseControls {
    readonly busy: boolean;
    readonly pause: () => void;
    readonly resume: () => void;
}

export function useNoticePause(): NoticePauseControls {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const feedback: NoticeFeedback = useNoticeFeedback();
    const pause: ReturnType<typeof usePauseNotices> = usePauseNotices();
    const resume: ReturnType<typeof useResumeNotices> = useResumeNotices();
    return {
        busy: pause.isPending || resume.isPending,
        pause: (): void => {
            pause.mutate(undefined, {
                onSuccess: (): void => {
                    feedback.done(t('pause.paused'));
                },
                onError: feedback.failed
            });
        },
        resume: (): void => {
            resume.mutate(undefined, {
                onSuccess: (): void => {
                    feedback.done(t('pause.resumed'));
                },
                onError: feedback.failed
            });
        }
    };
}
