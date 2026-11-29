import type { BadgeProps } from '@/shared/ui/badge';
import { INBOX_STATUS, type InboxAttachment, type InboxItemStatus, type InboxPreview } from '../types';

export const STATUS_TONES: Readonly<Record<InboxItemStatus, NonNullable<BadgeProps['tone']>>> = {
    received: 'neutral',
    ready: 'accent',
    needs_permission: 'caution',
    cap_reached: 'caution',
    unreadable: 'critical',
    new_sender: 'caution',
    forwarding_confirmation: 'accent',
    confirmed: 'positive'
};

export interface ReadyAttachment {
    readonly attachment: InboxAttachment;
    readonly preview: InboxPreview;
}

export function readyAttachments(attachments: readonly InboxAttachment[]): readonly ReadyAttachment[] {
    return attachments.flatMap((attachment: InboxAttachment): ReadyAttachment[] =>
        attachment.reading?.status === 'ready' && attachment.reading.preview !== null
            ? [{ attachment, preview: attachment.reading.preview }]
            : []
    );
}

export function firstPreview(attachments: readonly InboxAttachment[]): InboxPreview | null {
    return readyAttachments(attachments)[0]?.preview ?? null;
}

export function needsReadAction(status: InboxItemStatus): boolean {
    return status === INBOX_STATUS.needsPermission || status === INBOX_STATUS.capReached;
}
