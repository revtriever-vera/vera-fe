import type { ReactElement } from 'react';
import { useTranslation, type UseTranslationResponse } from 'react-i18next';
import type { BillingState } from '@/shared/lib/billing/billing-context';
import { formatDayMonth } from '@/shared/lib/billing/billing-dates';
import { useBilling } from '@/shared/lib/billing/use-billing';
import { useLocale } from '@/shared/lib/i18n';
import type { SupportedLocale } from '@/shared/lib/locale';
import { AiLimitReached } from '@/shared/ui/ai-limit-reached';
import { Alert } from '@/shared/ui/alert';
import { CopyField } from '@/shared/ui/copy-field';
import { INBOX_STATUS, type InboxItem, type InboxStatusReason } from '../types';

const MONTHLY_CAP: InboxStatusReason = 'monthly_cap';

function NoteText({ text, tone = 'muted' }: { readonly text: string; readonly tone?: 'muted' | 'critical' }): ReactElement {
    return <p className={tone === 'critical' ? 'text-sm text-critical' : 'text-sm text-content-muted'}>{text}</p>;
}

function MonthlyCapNote(): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    const locale: SupportedLocale = useLocale();
    const billing: BillingState = useBilling();
    const resetsAt: string | null = billing.usage?.resetsAt ?? null;
    if (billing.plan === 'free') {
        return <AiLimitReached resetsAt={resetsAt} />;
    }
    const detail: string =
        resetsAt === null
            ? t('reasons.monthlyCapPremiumNoDate')
            : t('reasons.monthlyCapPremium', { date: formatDayMonth(resetsAt, locale) });
    return <Alert tone="caution" title={t('reasons.monthly_cap')} detail={detail} />;
}

function ForwardingNote({ code }: { readonly code: string | null }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    if (code === null) {
        return <NoteText text={t('item.forwardingNoCode')} />;
    }
    return (
        <div className="flex flex-col gap-2">
            <NoteText text={t('item.forwarding')} />
            <CopyField value={code} copyLabel={t('actions.copyCode')} className="max-w-xs" />
        </div>
    );
}

function ReasonNote({ reason, tone }: { readonly reason: InboxStatusReason | null; readonly tone: 'muted' | 'critical' }): ReactElement {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    return <NoteText text={t(`reasons.${reason ?? 'unreadable'}`)} tone={tone} />;
}

export function ItemStatusNote({ item }: { readonly item: InboxItem }): ReactElement | null {
    const { t }: UseTranslationResponse<'spendingInbox', undefined> = useTranslation('spendingInbox');
    switch (item.status) {
        case INBOX_STATUS.received:
            return <NoteText text={t('item.reading')} />;
        case INBOX_STATUS.newSender:
            return <NoteText text={t('item.newSender')} />;
        case INBOX_STATUS.forwardingConfirmation:
            return <ForwardingNote code={item.forwardingCode} />;
        case INBOX_STATUS.unreadable:
            return <ReasonNote reason={item.statusReason} tone="critical" />;
        case INBOX_STATUS.needsPermission:
            return <ReasonNote reason={item.statusReason} tone="muted" />;
        case INBOX_STATUS.capReached:
            return item.statusReason === MONTHLY_CAP ? <MonthlyCapNote /> : <ReasonNote reason={item.statusReason} tone="muted" />;
        case INBOX_STATUS.confirmed:
            return <NoteText text={t('item.confirmed')} />;
        default:
            return null;
    }
}
