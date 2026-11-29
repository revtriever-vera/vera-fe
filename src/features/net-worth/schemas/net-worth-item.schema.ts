import type { TFunction } from 'i18next';
import { z } from 'zod';
import { MAX_INSTALLMENTS_LEFT, MAX_ITEM_NAME_LENGTH, MIN_INSTALLMENTS_LEFT, NET_WORTH_KINDS, type NetWorthKind } from '../types';

const WHOLE_NUMBER: RegExp = /^\d+$/;

export interface ItemFormInput {
    kind: NetWorthKind;
    valueMinor: number | null;
    valueDate: string | null;
    name: string;
    holder: string;
    installmentMinor: number | null;
    installmentsLeft: string;
}

export interface ValueFormInput {
    valueMinor: number | null;
    installmentsLeft: string;
}

export interface EditFormInput {
    name: string;
    holder: string;
    installmentMinor: number | null;
    recurringSeriesId: string;
}

export interface EndFormInput {
    endedOn: string | null;
}

function valueSchema(t: TFunction<'netWorth'>): z.ZodType<number | null> {
    return z
        .number()
        .nullable()
        .refine((value: number | null): boolean => value !== null && value > 0, { message: t('form.errors.valueRequired') });
}

function pastDateSchema(t: TFunction<'netWorth'>, today: string): z.ZodType<string | null> {
    return z
        .string()
        .nullable()
        .refine((value: string | null): boolean => value !== null, { message: t('form.errors.dateRequired') })
        .refine((value: string | null): boolean => value === null || value <= today, { message: t('form.errors.dateFuture') });
}

function installmentMinorSchema(t: TFunction<'netWorth'>): z.ZodType<number | null> {
    return z
        .number()
        .nullable()
        .refine((value: number | null): boolean => value === null || value > 0, { message: t('form.errors.installmentPositive') });
}

export function isInstallmentsLeft(value: string): boolean {
    const trimmed: string = value.trim();
    if (trimmed === '') {
        return true;
    }
    const count: number = Number(trimmed);
    return WHOLE_NUMBER.test(trimmed) && count >= MIN_INSTALLMENTS_LEFT && count <= MAX_INSTALLMENTS_LEFT;
}

function installmentsLeftSchema(t: TFunction<'netWorth'>): z.ZodType<string> {
    return z.string().refine(isInstallmentsLeft, {
        message: t('form.errors.installmentsLeftRange', { min: MIN_INSTALLMENTS_LEFT, max: MAX_INSTALLMENTS_LEFT })
    });
}

function nameSchema(t: TFunction<'netWorth'>): z.ZodType<string> {
    return z
        .string()
        .trim()
        .max(MAX_ITEM_NAME_LENGTH, t('form.errors.nameTooLong', { max: MAX_ITEM_NAME_LENGTH }));
}

export function createItemSchema(t: TFunction<'netWorth'>, today: string): z.ZodType<ItemFormInput> {
    return z.object({
        kind: z.enum(NET_WORTH_KINDS),
        valueMinor: valueSchema(t),
        valueDate: pastDateSchema(t, today),
        name: nameSchema(t),
        holder: z.string(),
        installmentMinor: installmentMinorSchema(t),
        installmentsLeft: installmentsLeftSchema(t)
    });
}

export function createValueSchema(t: TFunction<'netWorth'>): z.ZodType<ValueFormInput> {
    return z.object({ valueMinor: valueSchema(t), installmentsLeft: installmentsLeftSchema(t) });
}

export function createEditSchema(t: TFunction<'netWorth'>): z.ZodType<EditFormInput> {
    return z.object({
        name: nameSchema(t),
        holder: z.string(),
        installmentMinor: installmentMinorSchema(t),
        recurringSeriesId: z.string()
    });
}

export function createEndSchema(t: TFunction<'netWorth'>, today: string): z.ZodType<EndFormInput> {
    return z.object({ endedOn: pastDateSchema(t, today) });
}
