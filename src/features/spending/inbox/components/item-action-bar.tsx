import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { useItemActions, type ItemActions } from '../lib/use-item-actions';
import { INBOX_STATUS, type InboxItem, type InboxItemStatus } from '../types';

export type ItemDialog = 'save' | 'discard';

export interface ItemActionBarProps {
    readonly item: InboxItem;
    readonly canEdit: boolean;
    readonly onOpen: (dialog: ItemDialog) => void;
}

interface PrimaryProps {
    readonly item: InboxItem;
    readonly disabled: boolean;
    readonly actions: ItemActions;
    readonly onOpen: (dialog: ItemDialog) => void;
}

const SILENT: ReadonlySet<InboxItemStatus> = new Set<InboxItemStatus>([INBOX_STATUS.received, INBOX_STATUS.confirmed]);

function PrimaryAction({ item, disabled, actions, onOpen }: PrimaryProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const blocked: boolean = disabled || actions.busy;
    switch (item.status) {
        case INBOX_STATUS.ready:
            return (
                <Button
                    disabled={disabled}
                    onClick={(): void => {
                        onOpen('save');
                    }}
                >
                    {t('actions.save')}
                </Button>
            );
        case INBOX_STATUS.newSender:
            return (
                <Button disabled={blocked} loading={actions.busy} onClick={actions.accept}>
                    {t('actions.accept')}
                </Button>
            );
        case INBOX_STATUS.needsPermission:
            return (
                <Button disabled={blocked} loading={actions.busy} onClick={actions.read}>
                    {t('actions.read')}
                </Button>
            );
        case INBOX_STATUS.capReached:
            return (
                <Button variant="secondary" disabled={blocked} loading={actions.busy} onClick={actions.read}>
                    {t('actions.readNow')}
                </Button>
            );
        default:
            return null;
    }
}

export function ItemActionBar({ item, canEdit, onOpen }: ItemActionBarProps): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const actions: ItemActions = useItemActions(item.id);
    if (SILENT.has(item.status)) {
        return null;
    }
    return (
        <div className="flex flex-col gap-2">
            {item.status === INBOX_STATUS.needsPermission ? <p className="text-2xs text-content-subtle">{t('reasons.readCost')}</p> : null}
            <div className="flex flex-wrap items-center gap-2">
                <PrimaryAction item={item} disabled={!canEdit} actions={actions} onOpen={onOpen} />
                <Button
                    variant="ghost"
                    disabled={!canEdit}
                    onClick={(): void => {
                        onOpen('discard');
                    }}
                >
                    {t('actions.discard')}
                </Button>
            </div>
        </div>
    );
}
