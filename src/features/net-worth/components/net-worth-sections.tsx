import { useId, useState, type ReactElement } from 'react';
import { Plus } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useRole } from '@/app/providers/use-role';
import { Button } from '@/shared/ui/button';
import { InfoHint } from '@/shared/ui/info-hint';
import type { NetWorthGroups } from '../lib/net-worth-groups';
import type { ItemAction } from '../lib/use-net-worth-dialogs';
import type { NetWorthItem, NetWorthOverview } from '../types';
import { NetWorthItemRow } from './net-worth-item-row';

export interface NetWorthSectionsProps {
    readonly overview: NetWorthOverview;
    readonly groups: NetWorthGroups;
    readonly onAction: (action: ItemAction, item: NetWorthItem) => void;
    readonly onReopen: (item: NetWorthItem) => void;
    readonly onAdd: () => void;
}

type RowHandlers = Pick<NetWorthSectionsProps, 'onAction' | 'onReopen'> & { readonly overview: NetWorthOverview };

function Rows({ items, overview, onAction, onReopen }: RowHandlers & { readonly items: readonly NetWorthItem[] }): ReactElement[] {
    return items.map((item: NetWorthItem): ReactElement => (
        <NetWorthItemRow
            key={item.id}
            item={item}
            currency={overview.baseCurrency}
            asOf={overview.asOf}
            onAction={onAction}
            onReopen={onReopen}
        />
    ));
}

function Ended({ items, ...handlers }: RowHandlers & { readonly items: readonly NetWorthItem[] }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const [open, setOpen] = useState<boolean>(false);
    const listId: string = useId();
    return (
        <div className="flex flex-col gap-1">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={(): void => {
                    setOpen(!open);
                }}
                className="inline-flex min-h-8 items-center self-start rounded-control px-2 text-xs font-semibold text-accent-strong underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-accent"
            >
                {t(open ? 'sections.hideEnded' : 'sections.ended', { count: items.length })}
            </button>
            <ul id={listId} hidden={!open} aria-label={t('sections.endedLabel')} className="flex flex-col">
                <Rows items={items} {...handlers} />
            </ul>
        </div>
    );
}

function Heading({ id, onAdd }: { readonly id: string; readonly onAdd: () => void }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { canEdit } = useRole();
    return (
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-2">
            <h2 id={id} className="text-base font-semibold text-content">
                {t('sections.title')}
            </h2>
            <InfoHint title={t('sections.title')} text={t('sections.info')} />
            {canEdit ? (
                <Button size="sm" variant="secondary" className="ml-auto" onClick={onAdd}>
                    <Plus aria-hidden="true" className="size-3.5" />
                    {t('add')}
                </Button>
            ) : null}
        </div>
    );
}

export function NetWorthSections({ overview, groups, onAction, onReopen, onAdd }: NetWorthSectionsProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { canEdit } = useRole();
    const headingId: string = useId();
    const handlers: RowHandlers = { overview, onAction, onReopen };
    const active: readonly NetWorthItem[] = [...groups.assets, ...groups.debts];
    return (
        <section aria-labelledby={headingId} className="surface-card flex min-w-0 flex-col gap-2 p-5">
            <Heading id={headingId} onAdd={onAdd} />
            {active.length > 0 ? (
                <ul aria-labelledby={headingId} className="-mx-2 flex flex-col">
                    <Rows items={active} {...handlers} />
                </ul>
            ) : (
                <p className="text-sm text-content-muted">{canEdit ? t('empty.line') : t('empty.viewer')}</p>
            )}
            {groups.ended.length > 0 ? <Ended items={groups.ended} {...handlers} /> : null}
        </section>
    );
}
