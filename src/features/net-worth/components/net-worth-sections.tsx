import { useId, useState, type ReactElement, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { cn } from '@/shared/lib/cn';
import { InfoHint } from '@/shared/ui/info-hint';
import type { NetWorthGroups } from '../lib/net-worth-groups';
import type { ItemAction } from '../lib/use-net-worth-dialogs';
import type { NetWorthItem, NetWorthOverview } from '../types';
import { InvestmentsRow } from './investments-row';
import { NetWorthItemRow } from './net-worth-item-row';

export interface NetWorthSectionsProps {
    readonly overview: NetWorthOverview;
    readonly groups: NetWorthGroups;
    readonly onAction: (action: ItemAction, item: NetWorthItem) => void;
    readonly onReopen: (item: NetWorthItem) => void;
    readonly emptySlot?: ReactNode;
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

function Group({ title, info, children }: { readonly title: string; readonly info: string; readonly children: ReactNode }): ReactElement {
    const headingId: string = useId();
    return (
        <section aria-labelledby={headingId} className="surface-card flex flex-col px-4 pt-3 pb-1">
            <div className="flex items-center gap-1.5">
                <h3 id={headingId} className="text-sm font-semibold text-content">
                    {title}
                </h3>
                <InfoHint title={title} text={info} />
            </div>
            <ul aria-labelledby={headingId} className="divide-y divide-border">
                {children}
            </ul>
        </section>
    );
}

function EndedGroup({ items, ...handlers }: RowHandlers & { readonly items: readonly NetWorthItem[] }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const [open, setOpen] = useState<boolean>(false);
    const listId: string = useId();
    return (
        <section className="flex flex-col gap-1">
            <button
                type="button"
                aria-expanded={open}
                aria-controls={listId}
                onClick={(): void => {
                    setOpen(!open);
                }}
                className="inline-flex min-h-9 items-center gap-1 self-start rounded-control px-1 text-sm font-semibold text-content-muted hover:text-content"
            >
                <ChevronDown
                    aria-hidden="true"
                    className={cn('size-4 transition-transform motion-reduce:transition-none', open && 'rotate-180')}
                />
                {t('sections.ended', { count: items.length })}
            </button>
            <ul id={listId} hidden={!open} className="surface-card divide-y divide-border px-4">
                <Rows items={items} {...handlers} />
            </ul>
        </section>
    );
}

function SectionsHeading({ id }: { readonly id: string }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <div className="flex items-center gap-1.5">
            <h2 id={id} className="text-base font-semibold text-content">
                {t('sections.title')}
            </h2>
            <InfoHint title={t('sections.title')} text={t('sections.info')} />
        </div>
    );
}

export function NetWorthSections({ overview, groups, onAction, onReopen, emptySlot = null }: NetWorthSectionsProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const headingId: string = useId();
    const handlers: RowHandlers = { overview, onAction, onReopen };
    const hasAssets: boolean = overview.investments.included || groups.assets.length > 0;
    return (
        <section aria-labelledby={headingId} className="flex flex-col gap-4">
            <SectionsHeading id={headingId} />
            {emptySlot}
            {hasAssets ? (
                <Group title={t('sections.assets')} info={t('sections.assetsInfo')}>
                    {overview.investments.included ? <InvestmentsRow overview={overview} /> : null}
                    <Rows items={groups.assets} {...handlers} />
                </Group>
            ) : null}
            {groups.debts.length > 0 ? (
                <Group title={t('sections.debts')} info={t('sections.debtsInfo')}>
                    <Rows items={groups.debts} {...handlers} />
                </Group>
            ) : null}
            {groups.ended.length > 0 ? <EndedGroup items={groups.ended} {...handlers} /> : null}
        </section>
    );
}
