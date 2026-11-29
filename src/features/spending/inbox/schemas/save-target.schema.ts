import type { TFunction } from 'i18next';
import { z } from 'zod';
import type { AccountView } from '../../types';
import type { InboxConfirmBody } from '../types';

export const SAVE_MODES = ['existing', 'new'] as const;

export type SaveMode = (typeof SAVE_MODES)[number];

const NAME_MAX_LENGTH: number = 80;

export interface SaveTargetValues {
    mode: SaveMode;
    accountId: string;
    newAccountName: string;
}

export function createSaveTargetSchema(t: TFunction<'spendingInbox'>): z.ZodType<SaveTargetValues> {
    return z
        .object({
            mode: z.enum(SAVE_MODES),
            accountId: z.string(),
            newAccountName: z.string().trim().max(NAME_MAX_LENGTH, t('save.errors.nameTooLong'))
        })
        .superRefine((values: SaveTargetValues, context: z.RefinementCtx): void => {
            if (values.mode === 'existing' && values.accountId === '') {
                context.addIssue({ code: z.ZodIssueCode.custom, path: ['accountId'], message: t('save.errors.accountRequired') });
            }
            if (values.mode === 'new' && values.newAccountName === '') {
                context.addIssue({ code: z.ZodIssueCode.custom, path: ['newAccountName'], message: t('save.errors.nameRequired') });
            }
        });
}

export function defaultSaveTarget(
    accounts: readonly AccountView[],
    suggestedAccountId: string | null,
    institution: string | null
): SaveTargetValues {
    const suggested: boolean = accounts.some((account: AccountView): boolean => account.id === suggestedAccountId);
    return {
        mode: accounts.length === 0 ? 'new' : 'existing',
        accountId: suggested && suggestedAccountId !== null ? suggestedAccountId : '',
        newAccountName: institution ?? ''
    };
}

export function toConfirmBody(values: SaveTargetValues): InboxConfirmBody {
    return values.mode === 'existing' ? { accountId: values.accountId } : { newAccountName: values.newAccountName };
}
