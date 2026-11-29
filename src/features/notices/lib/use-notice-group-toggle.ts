import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useUpdateNoticeGroup } from '../api/use-update-notice-group.mutation';
import { useNoticeFeedback, type NoticeFeedback } from './use-notice-feedback';

export interface NoticeGroupToggle {
    readonly pendingKey: string | null;
    readonly toggle: (key: string, enabled: boolean) => void;
}

export function useNoticeGroupToggle(): NoticeGroupToggle {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const feedback: NoticeFeedback = useNoticeFeedback();
    const mutation: ReturnType<typeof useUpdateNoticeGroup> = useUpdateNoticeGroup();
    return {
        pendingKey: mutation.isPending ? mutation.variables.key : null,
        toggle: (key: string, enabled: boolean): void => {
            mutation.mutate(
                { key, enabled },
                {
                    onSuccess: (): void => {
                        feedback.done(t(enabled ? 'toast.groupOn' : 'toast.groupOff'));
                    },
                    onError: feedback.failed
                }
            );
        }
    };
}
