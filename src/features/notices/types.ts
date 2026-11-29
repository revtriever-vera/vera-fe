import type { ApiPaths } from '@/shared/lib/api/api-paths';

type PreferencesResponse = ApiPaths['/notifications/preferences']['get']['responses']['200']['content']['application/json'];

export type NoticePreference = PreferencesResponse['items'][number];
export type NoticeGroupSetting = PreferencesResponse['groups'][number];
export type NoticeChannelState = PreferencesResponse['channel'];
export type NoticeChannel = NoticeChannelState['current'];
export type NoticePreferences = Pick<PreferencesResponse, 'items'> & Partial<Omit<PreferencesResponse, 'items'>>;
export type UpdateNoticeBody = NonNullable<ApiPaths['/notifications/preferences']['patch']['requestBody']>['content']['application/json'];
export type UpdateNoticeGroupBody = NonNullable<ApiPaths['/notifications/groups']['patch']['requestBody']>['content']['application/json'];
export type UpdateNoticeChannelBody = NonNullable<
    ApiPaths['/notifications/channel']['patch']['requestBody']
>['content']['application/json'];
export type NoticePause = ApiPaths['/notifications/pause']['post']['responses']['200']['content']['application/json'];
export type UnsubscribeResult = ApiPaths['/notifications/unsubscribe/{token}']['post']['responses']['200']['content']['application/json'];
export type NoticeFeed = ApiPaths['/notifications/feed']['get']['responses']['200']['content']['application/json'];
export type NoticeFeedItem = NoticeFeed['items'][number];
export type NoticeFeedSeen = ApiPaths['/notifications/feed/seen']['post']['responses']['200']['content']['application/json'];
