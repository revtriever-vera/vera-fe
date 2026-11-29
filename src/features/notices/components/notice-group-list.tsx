import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { noticeGroupExample, noticeGroupTitle } from '../lib/notice-text';
import { useNoticeGroupToggle, type NoticeGroupToggle } from '../lib/use-notice-group-toggle';
import type { NoticeGroupSetting } from '../types';
import { NoticeSwitchRow } from './notice-switch-row';

export interface NoticeGroupListProps {
    readonly groups: readonly NoticeGroupSetting[];
}

export function NoticeGroupList({ groups }: NoticeGroupListProps): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const toggle: NoticeGroupToggle = useNoticeGroupToggle();
    return (
        <ul className="flex flex-col divide-y divide-border">
            {groups.map((group: NoticeGroupSetting): ReactElement => (
                <NoticeSwitchRow
                    key={group.key}
                    title={noticeGroupTitle(t, group.key)}
                    detail={noticeGroupExample(t, group.key)}
                    checked={group.enabled}
                    busy={toggle.pendingKey === group.key}
                    onCheckedChange={(next: boolean): void => {
                        toggle.toggle(group.key, next);
                    }}
                />
            ))}
        </ul>
    );
}
