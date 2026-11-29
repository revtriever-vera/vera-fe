import { HOLDER_WHOLE_ACCOUNT, type CreateNetWorthItemBody, type NetWorthKind, type UpdateNetWorthItemBody } from '../types';
import type { EditFormInput, ItemFormInput } from '../schemas/net-worth-item.schema';

export interface BodyContext {
    readonly defaultName: string;
    readonly multi: boolean;
    readonly today: string;
}

export function emptyItemValues(kind: NetWorthKind, today: string, defaultName: string): ItemFormInput {
    return { kind, valueMinor: null, valueDate: today, name: defaultName, holder: HOLDER_WHOLE_ACCOUNT };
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

export function createItemBody(values: ItemFormInput, context: BodyContext): CreateNetWorthItemBody {
    const name: string | null = nameOrNull(values.name, context.defaultName);
    return {
        kind: values.kind,
        valueMinor: values.valueMinor ?? 0,
        ...(values.valueDate === null || values.valueDate === context.today ? {} : { valueDate: values.valueDate }),
        ...(name === null ? {} : { name }),
        ...holderOf(values.holder, context.multi)
    };
}

export function editItemBody(values: EditFormInput, defaultName: string, multi: boolean): UpdateNetWorthItemBody {
    return { name: nameOrNull(values.name, defaultName), ...holderOf(values.holder, multi) };
}
