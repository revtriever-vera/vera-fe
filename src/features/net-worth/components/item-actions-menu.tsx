import type { ReactElement } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { DropdownMenu, type DropdownItem } from '@/shared/ui/dropdown-menu';
import type { ItemAction } from '../lib/use-net-worth-dialogs';

export interface ItemActionsMenuProps {
    readonly name: string;
    readonly ended: boolean;
    readonly estimated?: boolean;
    readonly onAction: (action: ItemAction) => void;
    readonly onReopen: () => void;
}

const TRIGGER: string =
    'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface-muted hover:text-content';

function useMenuItems({ ended, estimated = false, onAction, onReopen }: Omit<ItemActionsMenuProps, 'name'>): readonly DropdownItem[] {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const item = (key: ItemAction, label: string): DropdownItem => ({
        key,
        label,
        onSelect: (): void => {
            onAction(key);
        }
    });
    if (ended) {
        return [{ key: 'reopen', label: t('menu.reopen'), onSelect: onReopen }, item('delete', t('menu.delete'))];
    }
    const first: DropdownItem = estimated ? item('confirm', t('row.confirm')) : item('update', t('menu.update'));
    return [first, item('edit', t('menu.edit')), item('end', t('menu.end')), item('delete', t('menu.delete'))];
}

export function ItemActionsMenu({ name, ...props }: ItemActionsMenuProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const items: readonly DropdownItem[] = useMenuItems(props);
    return (
        <DropdownMenu
            items={items}
            trigger={
                <button type="button" className={TRIGGER} aria-label={t('row.menu', { name })}>
                    <MoreHorizontal className="size-4" aria-hidden="true" />
                </button>
            }
        />
    );
}
