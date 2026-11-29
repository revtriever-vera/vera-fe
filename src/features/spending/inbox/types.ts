import type { ApiPaths } from '@/shared/lib/api/api-paths';

type Json<Operation> = Operation extends { responses: { 200: { content: { 'application/json': infer Body } } } } ? Body : never;

export type InboxAddress = Json<ApiPaths['/spending/inbox/address']['get']>;
export type InboxSettings = Json<ApiPaths['/spending/inbox/settings']['get']>;
export type InboxItemList = Json<ApiPaths['/spending/inbox/items']['get']>;
export type InboxItem = InboxItemList['items'][number];
export type InboxItemStatus = InboxItem['status'];
export type InboxStatusReason = NonNullable<InboxItem['statusReason']>;
export type InboxAttachment = InboxItem['attachments'][number];
export type InboxReading = NonNullable<InboxAttachment['reading']>;
export type InboxPreview = NonNullable<InboxReading['preview']>;
export type InboxPendingCount = Json<ApiPaths['/spending/inbox/items/pending-count']['get']>;
export type InboxConfirmBody = NonNullable<
    ApiPaths['/spending/inbox/items/{id}/confirm']['post']['requestBody']
>['content']['application/json'];
export type InboxConfirmResult = Json<ApiPaths['/spending/inbox/items/{id}/confirm']['post']>;
export type InboxConfirmedImport = InboxConfirmResult['imports'][number];
export type InboxSenderList = Json<ApiPaths['/spending/inbox/senders']['get']>;
export type InboxSender = InboxSenderList['senders'][number];

export const INBOX_STATUS = {
    received: 'received',
    ready: 'ready',
    needsPermission: 'needs_permission',
    capReached: 'cap_reached',
    unreadable: 'unreadable',
    newSender: 'new_sender',
    forwardingConfirmation: 'forwarding_confirmation',
    confirmed: 'confirmed'
} as const satisfies Readonly<Record<string, InboxItemStatus>>;

export const PENDING_STATUSES: ReadonlySet<InboxItemStatus> = new Set<InboxItemStatus>([
    INBOX_STATUS.ready,
    INBOX_STATUS.newSender,
    INBOX_STATUS.forwardingConfirmation
]);
