import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import { useModules } from '@/app/providers/use-modules';
import { useRole } from '@/app/providers/use-role';
import { formatIsoDate } from '@/shared/lib/format/date';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { Badge } from '@/shared/ui/badge';
import { Button } from '@/shared/ui/button';
import { Money } from '@/shared/ui/money';
import { itemName } from '../lib/item-name';
import { KIND_ICONS } from '../lib/kind-icons';
import { useNetWorthPeople, type NetWorthPeople } from '../lib/net-worth-people';
import { monthsSince } from '../lib/stale-months';
import type { ItemAction } from '../lib/use-net-worth-dialogs';
import type { NetWorthItem, NetWorthPerson } from '../types';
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

function StaleNotice({
    item,
    asOf,
    onUpdate
}: {
    readonly item: NetWorthItem;
    readonly asOf: string;
    readonly onUpdate: (() => void) | null;
}): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    return (
        <>
            <Badge tone="caution">{t('row.stale', { count: monthsSince(item.valueDate, asOf) })}</Badge>
            {onUpdate === null ? null : (
                <Button variant="secondary" size="sm" aria-label={t('row.updateNamed', { name: itemName(t, item) })} onClick={onUpdate}>
                    {t('row.update')}
                </Button>
            )}
        </>
    );
}

type Act = ((action: ItemAction) => void) | null;

function bound(act: Act, action: ItemAction): (() => void) | null {
    if (act === null) {
        return null;
    }
    return (): void => {
        act(action);
    };
}

function DateLine({ item }: { readonly item: NetWorthItem }): ReactElement {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const locale: SupportedLocale = useLocale();
    if (item.endedOn !== null) {
        return <span>{t('row.endedOn', { date: formatIsoDate(item.endedOn, locale) })}</span>;
    }
    return <span>{t('row.informedOn', { date: formatIsoDate(item.valueDate, locale) })}</span>;
}

function RowMeta({ item, asOf, act }: { readonly item: NetWorthItem; readonly asOf: string; readonly act: Act }): ReactElement {
    const active: boolean = item.endedOn === null;
    return (
        <>
            <HolderName holderUserId={item.holderUserId} />
            {active && item.estimated ? <EstimateNotice item={item} onAct={bound(act, 'confirm')} /> : <DateLine item={item} />}
            {active && item.linkBroken ? <BrokenLinkNotice item={item} onAct={bound(act, 'edit')} /> : null}
            {item.stale ? <StaleNotice item={item} asOf={asOf} onUpdate={bound(act, 'update')} /> : null}
        </>
    );
}

function useShowsSuggestion(item: NetWorthItem): boolean {
    const { canEdit } = useRole();
    const { modules } = useModules();
    return canEdit && modules.spending && item.endedOn === null && item.suggestedSeries.length > 0;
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
            meta={<RowMeta item={item} asOf={asOf} act={canEdit ? act : null} />}
            value={<Money amountMinor={item.valueMinor} currency={currency} />}
            actions={actions}
            footer={suggests ? <SeriesSuggestion item={item} /> : null}
        />
    );
}
