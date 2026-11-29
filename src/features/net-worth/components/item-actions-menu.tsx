import type { ReactElement } from 'react';
import { MoreHorizontal } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { DropdownMenu, type DropdownItem } from '@/shared/ui/dropdown-menu';
import type { ItemAction } from '../lib/use-net-worth-dialogs';

export interface ItemActionsMenuProps {
    readonly name: string;
    readonly ended: boolean;
    readonly onAction: (action: ItemAction) => void;
    readonly onReopen: () => void;
}

const TRIGGER: string =
    'inline-flex size-9 shrink-0 items-center justify-center rounded-control text-content-muted transition-colors hover:bg-surface-muted hover:text-content focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent';

function useMenuItems({ ended, onAction, onReopen }: Omit<ItemActionsMenuProps, 'name'>): readonly DropdownItem[] {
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
    return [item('update', t('menu.update')), item('edit', t('menu.edit')), item('end', t('menu.end')), item('delete', t('menu.delete'))];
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
