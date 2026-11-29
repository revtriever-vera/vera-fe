import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useUpdateNoticeChannel } from '../api/use-update-notice-channel.mutation';
import type { NoticeChannel } from '../types';
import { useNoticeFeedback, type NoticeFeedback } from './use-notice-feedback';

export interface NoticeChannelControls {
    readonly busy: boolean;
    readonly choose: (channel: NoticeChannel) => void;
}

export function useNoticeChannel(): NoticeChannelControls {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const feedback: NoticeFeedback = useNoticeFeedback();
    const mutation: ReturnType<typeof useUpdateNoticeChannel> = useUpdateNoticeChannel();
    return {
        busy: mutation.isPending,
        choose: (channel: NoticeChannel): void => {
            mutation.mutate(
                { channel },
                {
                    onSuccess: (): void => {
                        feedback.done(t(`channel.chosen.${channel}`));
                    },
                    onError: feedback.failed
                }
            );
        }
    };
}
