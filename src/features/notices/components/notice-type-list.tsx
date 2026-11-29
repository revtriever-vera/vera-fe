import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { noticeDescription, noticeTitle } from '../lib/notice-text';
import { useNoticeToggle, type NoticeToggle } from '../lib/use-notice-toggle';
import type { NoticePreference } from '../types';
import { NoticeSwitchRow } from './notice-switch-row';

export interface NoticeTypeListProps {
    readonly items: readonly NoticePreference[];
}

export function NoticeTypeList({ items }: NoticeTypeListProps): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const toggle: NoticeToggle = useNoticeToggle();
    return (
        <ul className="flex flex-col divide-y divide-border">
            {items.map((item: NoticePreference): ReactElement => (
                <NoticeSwitchRow
                    key={item.type}
                    title={noticeTitle(t, item.type)}
                    detail={noticeDescription(t, item.type)}
                    checked={item.enabled}
                    busy={toggle.pendingType === item.type}
                    onCheckedChange={(next: boolean): void => {
                        toggle.toggle(item.type, next);
                    }}
                />
            ))}
        </ul>
    );
}
