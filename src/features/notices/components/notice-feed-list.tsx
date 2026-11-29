import type { ReactElement } from 'react';
import { Link } from '@tanstack/react-router';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { formatDayMonth } from '@/shared/lib/billing/billing-dates';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { buttonVariants } from '@/shared/ui/button';
import { Modal } from '@/shared/ui/modal';
import type { NoticeFeedItem } from '../types';
import { NoticeFeedText } from './notice-feed-text';

const SETTINGS_PARAMS: { readonly tab: string } = { tab: 'preferences' };

export interface NoticeFeedListProps {
    readonly items: readonly NoticeFeedItem[];
    readonly onClose: () => void;
}

function FeedRow({ item, onClose }: { readonly item: NoticeFeedItem; readonly onClose: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const locale: SupportedLocale = useLocale();
    const date: string = formatDayMonth(item.createdAt, locale);
    return (
        <li className="flex flex-col gap-0.5 py-3">
            <span className={item.seen ? 'text-xs text-content-muted' : 'text-xs font-semibold text-content'}>
                {item.seen ? date : t('feed.dateUnseen', { date })}
            </span>
            <NoticeFeedText item={item} className="text-sm text-pretty" onNavigate={onClose} />
        </li>
    );
}

export function NoticeFeedList({ items, onClose }: NoticeFeedListProps): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const footer: ReactElement = (
        <Link to="/settings/$tab" params={SETTINGS_PARAMS} onClick={onClose} className={buttonVariants({ variant: 'secondary' })}>
            {t('feed.settings')}
        </Link>
    );
    return (
        <Modal title={t('feed.listTitle')} onClose={onClose} footer={footer}>
            <ul className="flex flex-col divide-y divide-border">
                {items.map((item: NoticeFeedItem): ReactElement => (
                    <FeedRow key={item.id} item={item} onClose={onClose} />
                ))}
            </ul>
        </Modal>
    );
}
