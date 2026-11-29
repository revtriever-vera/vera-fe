import type { ReactElement } from 'react';
import { useRole } from '@/app/providers/use-role';
import type { NetWorthDialogs } from '../lib/use-net-worth-dialogs';
import { DeleteItemDialog } from './delete-item-dialog';
import { EditItemModal } from './edit-item-modal';
import { EndItemModal } from './end-item-modal';
import { ItemFormModal } from './item-form-modal';
import { ConfirmBalanceModal, UpdateValueModal, type ItemModalProps } from './update-value-modal';

export interface NetWorthDialogHostProps {
    readonly dialogs: NetWorthDialogs;
    readonly today: string;
}

const ITEM_DIALOGS: Readonly<Record<'update' | 'confirm' | 'edit' | 'delete', (props: ItemModalProps) => ReactElement>> = {
    update: UpdateValueModal,
    confirm: ConfirmBalanceModal,
    edit: EditItemModal,
    delete: DeleteItemDialog
};

export function NetWorthDialogHost({ dialogs, today }: NetWorthDialogHostProps): ReactElement | null {
    const { canEdit } = useRole();
    const { dialog } = dialogs;
    if (!canEdit || dialog === null) {
        return null;
    }
    if (dialog.type === 'add') {
        return <ItemFormModal initialKind={dialog.kind} today={today} onClose={dialogs.close} onCreated={dialogs.created} />;
    }
    if (dialog.type === 'end') {
        return <EndItemModal key={dialog.item.id} item={dialog.item} today={today} onClose={dialogs.close} />;
    }
    const Dialog: (props: ItemModalProps) => ReactElement = ITEM_DIALOGS[dialog.type];
    return <Dialog key={dialog.item.id} item={dialog.item} onClose={dialogs.close} />;
}
