import {
    HOLDER_WHOLE_ACCOUNT,
    NO_SERIES,
    type AddNetWorthValueBody,
    type CreateNetWorthItemBody,
    type NetWorthItem,
    type NetWorthKind,
    type UpdateNetWorthItemBody
} from '../types';
import type { EditFormInput, ItemFormInput, ValueFormInput } from '../schemas/net-worth-item.schema';
import { isDebtKind, isLinkableKind } from './debt-kinds';

export interface BodyContext {
    readonly defaultName: string;
    readonly multi: boolean;
    readonly today: string;
}

export interface EditContext {
    readonly defaultName: string;
    readonly multi: boolean;
    readonly item: Pick<NetWorthItem, 'kind' | 'installmentMinor' | 'recurringSeriesId'>;
}

export function emptyItemValues(kind: NetWorthKind, today: string, defaultName: string): ItemFormInput {
    return {
        kind,
        valueMinor: null,
        valueDate: today,
        name: defaultName,
        holder: HOLDER_WHOLE_ACCOUNT,
        installmentMinor: null,
        installmentsLeft: ''
    };
}

export function nameOrNull(name: string, defaultName: string): string | null {
    const trimmed: string = name.trim();
    return trimmed === '' || trimmed === defaultName ? null : trimmed;
}

function holderOf(holder: string, multi: boolean): { holderUserId?: string | null } {
    if (!multi) {
        return {};
    }
    return { holderUserId: holder === HOLDER_WHOLE_ACCOUNT ? null : holder };
}

function installmentsLeftOf(installmentsLeft: string): { installmentsLeft?: number } {
    const trimmed: string = installmentsLeft.trim();
    return trimmed === '' ? {} : { installmentsLeft: Number(trimmed) };
}

function installmentsOf(values: ItemFormInput): Pick<CreateNetWorthItemBody, 'installmentMinor' | 'installmentsLeft'> {
    if (!isDebtKind(values.kind)) {
        return {};
    }
    return {
        ...(values.installmentMinor === null ? {} : { installmentMinor: values.installmentMinor }),
        ...installmentsLeftOf(values.installmentsLeft)
    };
}

export function createItemBody(values: ItemFormInput, context: BodyContext): CreateNetWorthItemBody {
    const name: string | null = nameOrNull(values.name, context.defaultName);
    return {
        kind: values.kind,
        valueMinor: values.valueMinor ?? 0,
        ...(values.valueDate === null || values.valueDate === context.today ? {} : { valueDate: values.valueDate }),
        ...(name === null ? {} : { name }),
        ...holderOf(values.holder, context.multi),
        ...installmentsOf(values)
    };
}

export function valueBody(values: ValueFormInput, kind: NetWorthKind): AddNetWorthValueBody {
    return { valueMinor: values.valueMinor ?? 0, ...(isDebtKind(kind) ? installmentsLeftOf(values.installmentsLeft) : {}) };
}

function linkOf(values: EditFormInput, item: EditContext['item']): Pick<UpdateNetWorthItemBody, 'installmentMinor' | 'recurringSeriesId'> {
    const seriesId: string | null = values.recurringSeriesId === NO_SERIES ? null : values.recurringSeriesId;
    return {
        ...(isDebtKind(item.kind) && values.installmentMinor !== item.installmentMinor
            ? { installmentMinor: values.installmentMinor }
            : {}),
        ...(isLinkableKind(item.kind) && seriesId !== item.recurringSeriesId ? { recurringSeriesId: seriesId } : {})
    };
}

export function editItemBody(values: EditFormInput, context: EditContext): UpdateNetWorthItemBody {
    return {
        name: nameOrNull(values.name, context.defaultName),
        ...holderOf(values.holder, context.multi),
        ...linkOf(values, context.item)
    };
}
