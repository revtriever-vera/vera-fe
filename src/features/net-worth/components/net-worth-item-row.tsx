import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useModules } from '@/app/providers/use-modules';
import { useRole } from '@/app/providers/use-role';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { Money } from '@/shared/ui/money';
import { itemName } from '../lib/item-name';
import { KIND_ICONS } from '../lib/kind-icons';
import { useNetWorthPeople, type NetWorthPeople } from '../lib/net-worth-people';
import { monthsSince } from '../lib/stale-months';
import type { ItemAction } from '../lib/use-net-worth-dialogs';
import { NET_WORTH_SIDE, type NetWorthItem, type NetWorthPerson } from '../types';
import { BrokenLinkNotice, EstimateNotice } from './debt-notices';
import { ItemActionsMenu } from './item-actions-menu';
import { RowShell } from './row-shell';
import { SeriesSuggestion } from './series-suggestion';

export interface NetWorthItemRowProps {
    readonly item: NetWorthItem;
    readonly currency: string;
    readonly asOf: string;
    readonly onAction: (action: ItemAction, item: NetWorthItem) => void;
    readonly onReopen: (item: NetWorthItem) => void;
}

function HolderName({ holderUserId }: { readonly holderUserId: string | null }): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { people, multi }: NetWorthPeople = useNetWorthPeople();
    if (!multi) {
        return null;
    }
    const person: NetWorthPerson | undefined = people.find((candidate: NetWorthPerson): boolean => candidate.userId === holderUserId);
    return <span>{person?.name ?? t('row.wholeAccount')}</span>;
}

function EndedLine({ item }: { readonly item: NetWorthItem }): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    if (item.endedOn === null) {
        return null;
    }
    return <span>{t('row.endedOn', { date: formatIsoDate(item.endedOn, locale) })}</span>;
}

function hasMeta(item: NetWorthItem, multi: boolean): boolean {
    return multi || item.endedOn !== null || item.estimated || item.linkBroken || item.stale;
}

function RowMeta({ item, asOf }: { readonly item: NetWorthItem; readonly asOf: string }): ReactElement | null {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { multi }: NetWorthPeople = useNetWorthPeople();
    const active: boolean = item.endedOn === null;
    if (!hasMeta(item, multi)) {
        return null;
    }
    return (
        <>
            <HolderName holderUserId={item.holderUserId} />
            <EndedLine item={item} />
            {active && item.estimated ? <EstimateNotice item={item} onAct={null} /> : null}
            {active && item.linkBroken ? <BrokenLinkNotice item={item} onAct={null} /> : null}
            {item.stale ? <Badge tone="caution">{t('row.stale', { count: monthsSince(item.valueDate, asOf) })}</Badge> : null}
        </>
    );
}

function useShowsSuggestion(item: NetWorthItem): boolean {
    const { canEdit } = useRole();
    const { modules } = useModules();
    return canEdit && modules.spending && item.endedOn === null && item.suggestedSeries.length > 0;
}

function RowValue({ item, currency }: { readonly item: NetWorthItem; readonly currency: string }): ReactElement {
    if (item.side === NET_WORTH_SIDE.debt) {
        return <Money amountMinor={-item.valueMinor} currency={currency} className="text-critical" />;
    }
    return <Money amountMinor={item.valueMinor} currency={currency} />;
}

export function NetWorthItemRow({ item, currency, asOf, onAction, onReopen }: NetWorthItemRowProps): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { canEdit } = useRole();
    const suggests: boolean = useShowsSuggestion(item);
    const name: string = itemName(t, item);
    const act = (action: ItemAction): void => {
        onAction(action, item);
    };
    const actions: ReactElement | null = canEdit ? (
        <ItemActionsMenu
            name={name}
            ended={item.endedOn !== null}
            estimated={item.estimated}
            onAction={act}
            onReopen={(): void => {
                onReopen(item);
            }}
        />
    ) : null;
    return (
        <RowShell
            icon={KIND_ICONS[item.kind]}
            name={name}
            muted={item.endedOn !== null}
            meta={<RowMeta item={item} asOf={asOf} />}
            value={<RowValue item={item} currency={currency} />}
            onOpen={
                canEdit && item.endedOn === null
                    ? (): void => {
                          act('edit');
                      }
                    : null
            }
            actions={actions}
            footer={suggests ? <SeriesSuggestion item={item} /> : null}
        />
    );
}
