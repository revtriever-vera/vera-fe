import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { FailureAlert } from '@/shared/ui/failure-alert';
import { Loading, Skeleton } from '@/shared/ui/skeleton';
import { useNoticePreferences } from '../api/use-notice-preferences.query';
import type { NoticePreferences } from '../types';
import { NoticeChannelRow } from './notice-channel-row';
import { NoticeGroupList } from './notice-group-list';
import { NoticePauseRow } from './notice-pause-row';
import { NoticeTypeList } from './notice-type-list';

const TITLE_ID: string = 'notices-title';

function PreferencesBody({ data }: { readonly data: NoticePreferences }): ReactElement {
    if (data.groups === undefined) {
        return <NoticeTypeList items={data.items} />;
    }
    return (
        <>
            {data.channel === undefined ? null : <NoticeChannelRow channel={data.channel} />}
            <NoticeGroupList groups={data.groups} />
            {data.pausedUntil === undefined ? null : <NoticePauseRow pausedUntil={data.pausedUntil} />}
        </>
    );
}

function CardHeading({ grouped }: { readonly grouped: boolean }): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    return (
        <div className="flex flex-col gap-1">
            <h2 id={TITLE_ID} className="text-base font-semibold text-content">
                {t('title')}
            </h2>
            <p className="text-sm text-pretty text-content-muted">{grouped ? t('rule') : t('description')}</p>
        </div>
    );
}

export function NoticePreferencesCard(): ReactElement {
    const { t }: UseTranslationResponse<'notices', undefined> = useTranslation('notices');
    const query: ReturnType<typeof useNoticePreferences> = useNoticePreferences();
    return (
        <Card role="region" aria-labelledby={TITLE_ID} className="flex flex-col gap-4">
            <CardHeading grouped={query.data?.groups !== undefined} />
            {query.isPending ? (
                <Loading label={t('loading')} className="flex flex-col gap-3">
                    <Skeleton className="h-10 w-full" />
                    <Skeleton className="h-10 w-full" />
                </Loading>
            ) : null}
            {query.isError ? <FailureAlert error={query.error} title={t('errors.load')} /> : null}
            {query.data === undefined ? null : <PreferencesBody data={query.data} />}
        </Card>
    );
}
