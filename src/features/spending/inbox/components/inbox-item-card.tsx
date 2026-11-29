import { useState, type ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { Card } from '@/shared/ui/card';
import { formatDayOf, formatReceivedAt } from '../lib/format-inbox-date';
import { STATUS_TONES, readyAttachments, type ReadyAttachment } from '../lib/item-view';
import type { InboxItem } from '../types';
import { AttachmentPreview } from './attachment-preview';
import { DiscardItemDialog } from './discard-item-dialog';
import { ItemActionBar, type ItemDialog } from './item-action-bar';
import { ItemStatusNote } from './item-status-note';
import { SaveItemDialog } from './save-item-dialog';

export interface InboxItemCardProps {
    readonly item: InboxItem;
    readonly canEdit: boolean;
}

function ItemHeader({ item }: { readonly item: InboxItem }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const locale: SupportedLocale = useLocale();
    return (
        <div className="flex flex-wrap items-start justify-between gap-2">
            <div className="flex min-w-0 flex-col gap-0.5">
                <h3 className="text-sm font-semibold break-words text-content">{item.subject ?? t('item.noSubject')}</h3>
                <span className="text-2xs break-all text-content-muted">{item.from}</span>
                <span className="text-2xs text-content-subtle">
                    {t('item.receivedAt', { date: formatReceivedAt(item.receivedAt, locale) })} ·{' '}
                    {t('item.expiresAt', { date: formatDayOf(item.expiresAt, locale) })}
                </span>
            </div>
            <Badge tone={STATUS_TONES[item.status]} className="whitespace-nowrap">
                {t(`item.status.${item.status}`)}
            </Badge>
        </div>
    );
}

function ItemDialogs({
    item,
    open,
    onClose
}: {
    readonly item: InboxItem;
    readonly open: ItemDialog | null;
    readonly onClose: () => void;
}): ReactElement | null {
    if (open === 'save') {
        return <SaveItemDialog item={item} onClose={onClose} />;
    }
    if (open === 'discard') {
        return <DiscardItemDialog itemId={item.id} onClose={onClose} />;
    }
    return null;
}

export function InboxItemCard({ item, canEdit }: InboxItemCardProps): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const [open, setOpen] = useState<ItemDialog | null>(null);
    const ready: readonly ReadyAttachment[] = readyAttachments(item.attachments);
    return (
        <li>
            <Card className="flex flex-col gap-3">
                <ItemHeader item={item} />
                {ready.map((entry: ReadyAttachment): ReactElement => (
                    <AttachmentPreview key={entry.attachment.id} ready={entry} />
                ))}
                <ItemStatusNote item={item} />
                {item.attachmentsDiscarded > 0 ? (
                    <p className="text-2xs text-content-muted">{t('item.discarded', { count: item.attachmentsDiscarded })}</p>
                ) : null}
                <ItemActionBar item={item} canEdit={canEdit} onOpen={setOpen} />
            </Card>
            <ItemDialogs
                item={item}
                open={open}
                onClose={(): void => {
                    setOpen(null);
                }}
            />
        </li>
    );
}
