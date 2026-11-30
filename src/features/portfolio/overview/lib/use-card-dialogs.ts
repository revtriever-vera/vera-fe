import { useEffect, useState } from 'react';
import { useNavigate, useSearch, type UseNavigateResult } from '@tanstack/react-router';
import { useRole } from '@/app/providers/use-role';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { majorToMinor } from '../../contribution/lib/amount-minor';
import { contributionAmountSchema, netWorthDialogSchema } from '../schemas/card-dialog.schema';
import { NET_WORTH_DIALOGS, type CardDialog, type NetWorthDialog } from './card-dialog';

export interface CardDialogs {
    readonly dialog: CardDialog;
    readonly openContribute: (amountMinor: number | null) => void;
    readonly openTargets: () => void;
    readonly close: () => void;
}

interface DialogRequest {
    readonly open: NetWorthDialog | undefined;
    readonly amount: number | undefined;
}

function useDialogRequest(): DialogRequest {
    const open: NetWorthDialog | undefined = useSearch({
        strict: false,
        select: (search: Record<string, unknown>): NetWorthDialog | undefined => netWorthDialogSchema.parse(search.open)
    });
    const amount: number | undefined = useSearch({
        strict: false,
        select: (search: Record<string, unknown>): number | undefined => contributionAmountSchema.parse(search.amount)
    });
    return { open, amount };
}

function requestedDialog(request: DialogRequest, currency: string, locale: SupportedLocale): CardDialog {
    if (request.open === NET_WORTH_DIALOGS.targets) {
        return { kind: 'targets' };
    }
    return { kind: 'contribute', amountMinor: request.amount === undefined ? null : majorToMinor(request.amount, currency, locale) };
}

function useOpenFromUrl(currency: string, open: (dialog: CardDialog) => void): void {
    const request: DialogRequest = useDialogRequest();
    const navigate: UseNavigateResult<string> = useNavigate();
    const locale: SupportedLocale = useLocale();
    const { canEdit } = useRole();
    const { open: wanted, amount } = request;
    useEffect((): void => {
        if (wanted === undefined) {
            return;
        }
        if (canEdit) {
            open(requestedDialog({ open: wanted, amount }, currency, locale));
        }
        void navigate({ to: '/net-worth', search: (previous) => ({ ...previous, open: undefined, amount: undefined }), replace: true });
    }, [wanted, amount, canEdit, currency, locale, navigate, open]);
}

export function useCardDialogs(currency: string): CardDialogs {
    const [dialog, setDialog] = useState<CardDialog>(null);
    useOpenFromUrl(currency, setDialog);
    return {
        dialog,
        openContribute: (amountMinor: number | null): void => {
            setDialog({ kind: 'contribute', amountMinor });
        },
        openTargets: (): void => {
            setDialog({ kind: 'targets' });
        },
        close: (): void => {
            setDialog(null);
        }
    };
}
