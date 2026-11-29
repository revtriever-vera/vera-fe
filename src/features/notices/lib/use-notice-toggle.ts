import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useUpdateNoticePreference } from '../api/use-update-notice-preference.mutation';
import { useNoticeFeedback, type NoticeFeedback } from './use-notice-feedback';

export interface NoticeToggle {
    readonly pendingType: string | null;
    readonly toggle: (type: string, enabled: boolean) => void;
}

export function useNoticeToggle(): NoticeToggle {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const feedback: NoticeFeedback = useNoticeFeedback();
    const mutation: ReturnType<typeof useUpdateNoticePreference> = useUpdateNoticePreference();
    return {
        pendingType: mutation.isPending ? mutation.variables.type : null,
        toggle: (type: string, enabled: boolean): void => {
            mutation.mutate(
                { type, enabled },
                {
                    onSuccess: (): void => {
                        feedback.done(t(enabled ? 'toast.on' : 'toast.off'));
                    },
                    onError: feedback.failed
                }
            );
        }
    };
}
