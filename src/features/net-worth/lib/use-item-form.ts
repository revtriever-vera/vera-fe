import { useEffect, useMemo, useState } from 'react';
import { useForm, type UseFormReturn } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { z } from 'zod';
import { useCreateNetWorthItem } from '../api/use-net-worth-item.mutations';
import { createItemSchema, type ItemFormInput } from '../schemas/net-worth-item.schema';
import { NET_WORTH_KIND, type NetWorthKind } from '../types';
import { createItemBody, emptyItemValues } from './item-form-values';
import { useNetWorthPeople, type NetWorthPeople } from './net-worth-people';
import { useSubmitAlert, type SubmitAlert } from './use-submit-alert';

export interface ItemFormParams {
    readonly initialKind: NetWorthKind | null;
    readonly today: string;
    readonly onCreated: (kind: NetWorthKind) => void;
}

export interface ItemFormState {
    readonly form: UseFormReturn<ItemFormInput>;
    readonly kind: NetWorthKind | null;
    readonly today: string;
    readonly busy: boolean;
    readonly alertMessage: string | null;
    readonly pick: (kind: NetWorthKind | null) => void;
    readonly submit: () => Promise<void>;
}

function useKindForm(initialKind: NetWorthKind | null, today: string): Pick<ItemFormState, 'form' | 'kind' | 'pick'> {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const [kind, setKind] = useState<NetWorthKind | null>(initialKind);
    const schema: z.ZodType<ItemFormInput> = useMemo((): z.ZodType<ItemFormInput> => createItemSchema(t, today), [t, today]);
    const start: NetWorthKind = initialKind ?? NET_WORTH_KIND.fgts;
    const form: UseFormReturn<ItemFormInput> = useForm<ItemFormInput>({
        resolver: zodResolver(schema),
        mode: 'onTouched',
        defaultValues: emptyItemValues(start, today, t(`kinds.${start}`))
    });
    useEffect((): void => {
        if (kind !== null) {
            form.setFocus('valueMinor');
        }
    }, [kind, form]);
    const pick = (next: NetWorthKind | null): void => {
        if (next !== null) {
            form.reset(emptyItemValues(next, today, t(`kinds.${next}`)));
        }
        setKind(next);
    };
    return { form, kind, pick };
}

export function useItemForm({ initialKind, today, onCreated }: ItemFormParams): ItemFormState {
    const { t }: UseTranslationResponse<'netWorth', undefined> = useTranslation('netWorth');
    const { multi }: NetWorthPeople = useNetWorthPeople();
    const create: ReturnType<typeof useCreateNetWorthItem> = useCreateNetWorthItem();
    const { alertMessage, run }: SubmitAlert = useSubmitAlert();
    const { form, kind, pick } = useKindForm(initialKind, today);
    const save = async (values: ItemFormInput): Promise<void> => {
        const body: ReturnType<typeof createItemBody> = createItemBody(values, { defaultName: t(`kinds.${values.kind}`), multi, today });
        const isFollowUp: boolean = values.kind === NET_WORTH_KIND.realEstate || values.kind === NET_WORTH_KIND.vehicle;
        if (await run(() => create.mutateAsync(body), isFollowUp ? null : 'toasts.created')) {
            onCreated(values.kind);
        }
    };
    return { form, kind, today, busy: create.isPending, alertMessage, pick, submit: form.handleSubmit(save) };
}
